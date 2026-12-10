import test from 'node:test';
import assert from 'node:assert/strict';
import { NotionAPI, parseConfig, propertyChanges, richText, syncSolutions } from '../scripts/notion-sync.mjs';

const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const config = { dataSources: { programming: id(1), sql: id(2) }, grassPageId: id(3), members: { learner: { notionUserId: id(4), grassPageId: id(5) } } };
const options = { repository: 'example/study', revision: 'a'.repeat(40), log() {} };
const typeOptions = [{ id: 'implementation', name: 'Implementation' }, { id: 'dp', name: 'DP' }];
const record = { key: 'baekjoon/1000', title: 'A+B', url: 'https://acmicpc.net/problem/1000', difficulty: '브론즈', submittedAt: '2026-01-01T01:00:00.000Z', author: 'learner', kind: 'programming', site: '백준', file: '백준/Bronze V/1000. A+B/learner/A+B.java', language: 'java', code: 'class Main {}', topics: ['구현', '수학'] };

class FakeNotion {
  constructor() { this.pages = []; this.blocks = new Map(); this.writes = []; this.next = 20; }
  async request(method, path, body) {
    if (method === 'GET' && path.startsWith('data_sources/')) return { properties: { 유형: { type: 'multi_select', multi_select: { options: typeOptions } } } };
    if (method === 'GET' && path.startsWith('pages/')) return structuredClone(this.pages.find(p => p.id === path.split('/')[1]) ?? {});
    this.writes.push({ method, path, body: structuredClone(body) });
    if (method === 'POST' && path === 'pages') {
      const page = { id: id(this.next++), properties: body.properties, parent: body.parent };
      this.pages.push(page);
      this.append(page.id, body.children);
      return structuredClone(page);
    }
    if (method === 'PATCH' && path.startsWith('pages/')) {
      const page = this.pages.find(p => p.id === path.split('/')[1]);
      Object.assign(page.properties, body.properties);
      return structuredClone(page);
    }
    const blockId = path.split('/')[1];
    if (path.endsWith('/children')) { this.append(blockId, body.children); return {}; }
    for (const blocks of this.blocks.values()) {
      const block = blocks.find(b => b.id === blockId);
      if (block) { block.code = structuredClone(body.code); return {}; }
    }
    throw new Error(`Unexpected ${method} ${path}`);
  }
  append(parent, children) {
    const blocks = this.blocks.get(parent) ?? [];
    for (const child of structuredClone(children)) {
      child.id = id(this.next++);
      if (child.toggle?.children) { this.append(child.id, child.toggle.children); delete child.toggle.children; }
      blocks.push(child);
    }
    this.blocks.set(parent, blocks);
  }
  async list(method, path) {
    if (method === 'POST') return structuredClone(this.pages.filter(p => p.parent.data_source_id === path.split('/')[1]));
    return structuredClone(this.blocks.get(path.split('/')[1]) ?? []);
  }
}

test('설정에 실제 UUID와 참여자가 없으면 쓰기 전에 멈춘다', () => {
  assert.deepEqual(parseConfig(JSON.stringify(config)), config);
  assert.throws(() => parseConfig('{}'));
  assert.throws(() => parseConfig('not json'));
});

test('긴 코드와 이모지의 UTF-16 쌍을 손실 없이 나눈다', () => {
  const code = 'a'.repeat(1999) + '😀'.repeat(1500);
  const chunks = richText(code);
  assert.equal(chunks.map(p => p.text.content).join(''), code);
  assert.ok(chunks.every(p => p.text.content.length <= 2000 && !/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/.test(p.text.content)));
});

test('기존 날짜, 분류, 다른 사람과 잔디 연결을 보존한다', () => {
  const page = { properties: { 날짜: { date: { start: '2026-01-01' } }, 유형: { multi_select: [{ name: 'DP' }] }, 참여자: { people: [{ id: id(99) }] }, '참여자 잔디': { relation: [{ id: id(98) }] } } };
  const changes = propertyChanges(page, record, config, typeOptions);
  assert.equal(changes.날짜, undefined);
  assert.equal(changes.유형, undefined);
  assert.deepEqual(changes.참여자.people.map(p => p.id), [id(99), id(4)]);
  assert.deepEqual(changes['참여자 잔디'].relation.map(p => p.id), [id(98), id(5)]);
  assert.throws(() => propertyChanges({ properties: { '참여자 잔디': { has_more: true } } }, record, config), /전체/);
});

test('프로그래밍의 빈 유형에만 기존 옵션 ID를 넣고 SQL 유형은 지정하지 않는다', () => {
  const programming = propertyChanges(null, record, config, typeOptions);
  assert.deepEqual(programming.유형, { multi_select: [{ id: 'implementation' }] });
  assert.equal(propertyChanges(null, { ...record, kind: 'sql', language: 'sql' }, config, typeOptions).유형, undefined);
  assert.equal(propertyChanges(null, { ...record, topics: ['등록되지 않은 분류'] }, config, typeOptions).유형, undefined);
});

test('이미 가져온 페이지의 빈 유형을 채우고 재실행 시 직접 고른 유형을 보존한다', async () => {
  const api = new FakeNotion();
  await syncSolutions(api, [record], config, options);
  delete api.pages[0].properties.유형;
  await syncSolutions(api, [record], config, options);
  assert.deepEqual(api.pages[0].properties.유형, { multi_select: [{ id: 'implementation' }] });
  api.pages[0].properties.유형 = { multi_select: [{ id: 'dp', name: 'DP' }] };
  const writes = api.writes.length;
  await syncSolutions(api, [record], config, options);
  assert.equal(api.writes.length, writes);
  assert.deepEqual(api.pages[0].properties.유형.multi_select, [{ id: 'dp', name: 'DP' }]);
});

test('초기 가져오기, 재실행, 코드 변경에서 페이지와 토글을 중복 생성하지 않는다', async () => {
  const api = new FakeNotion();
  assert.deepEqual(await syncSolutions(api, [record], config, options), { created: 1, updated: 0, unchanged: 0 });
  const page = api.pages[0];
  const manual = { id: id(900), type: 'paragraph', paragraph: { rich_text: richText('직접 적은 설명') } };
  api.blocks.get(page.id).unshift(manual);
  const writes = api.writes.length;
  assert.deepEqual(await syncSolutions(api, [record], config, options), { created: 0, updated: 0, unchanged: 1 });
  assert.equal(api.writes.length, writes);
  await syncSolutions(api, [{ ...record, code: 'class Main { int n; }' }], config, options);
  assert.equal(api.pages.length, 1);
  assert.equal(api.blocks.get(page.id).length, 2);
  assert.deepEqual(api.blocks.get(page.id)[0], manual);
  const toggle = api.blocks.get(page.id)[1];
  assert.equal(api.blocks.get(toggle.id)[0].code.rich_text[0].text.content, 'class Main { int n; }');
});

test('이미 작성한 solve 토글은 남기고 동기화 영역만 추가한다', async () => {
  const api = new FakeNotion();
  api.pages.push({ id: id(10), parent: { data_source_id: id(1) }, properties: { 링크: { url: 'https://www.acmicpc.net/problem/1000/' }, ...propertyChanges(null, record, config) } });
  api.append(id(10), [{ type: 'toggle', toggle: { rich_text: richText('solve'), children: [{ type: 'code', code: { language: 'java', rich_text: richText('수동 기록') } }] } }]);
  const original = structuredClone(api.blocks.get(id(10)));
  await syncSolutions(api, [record], config, options);
  assert.deepEqual(api.blocks.get(id(10))[0], original[0]);
  assert.equal(api.pages.length, 1);
  assert.equal(api.blocks.get(id(10)).length, 2);
});

test('Notion이 CRLF를 LF로 저장해도 같은 코드를 다시 갱신하지 않는다', async () => {
  const api = new FakeNotion();
  const windowsCode = { ...record, code: 'class Main {\r\n}\r\n' };
  await syncSolutions(api, [windowsCode], config, options);
  const toggle = api.blocks.get(api.pages[0].id)[0];
  api.blocks.get(toggle.id)[0].code.rich_text = richText('class Main {\n}\n');
  const writes = api.writes.length;
  assert.deepEqual(await syncSolutions(api, [windowsCode], config, options), { created: 0, updated: 0, unchanged: 1 });
  assert.equal(api.writes.length, writes);
});

test('dry run과 중복 페이지는 쓰지 않는다', async () => {
  const api = new FakeNotion();
  await syncSolutions(api, [record], config, { ...options, dryRun: true });
  assert.equal(api.writes.length, 0);
  const properties = propertyChanges(null, record, config);
  api.pages.push(...[id(10), id(11)].map(pageId => ({ id: pageId, properties, parent: { data_source_id: id(1) } })));
  await assert.rejects(syncSolutions(api, [record], config, options), /중복/);
  assert.equal(api.writes.length, 0);
});

test('dry run에서도 같은 새 문제는 한 번만 만들 대상으로 센다', async () => {
  const api = new FakeNotion();
  const team = structuredClone(config);
  team.members.second = { notionUserId: id(6), grassPageId: id(7) };
  const result = await syncSolutions(api, [record, { ...record, author: 'second' }], team, { ...options, dryRun: true });
  assert.deepEqual(result, { created: 1, updated: 1, unchanged: 0 });
  assert.equal(api.writes.length, 0);
});

test('타임아웃 뒤 재실행하면 이미 저장된 페이지를 재사용한다', async () => {
  const api = new FakeNotion();
  const request = api.request.bind(api);
  let fail = true;
  api.request = async (...args) => {
    const response = await request(...args);
    if (args[0] === 'POST' && args[1] === 'pages' && fail) { fail = false; throw new Error('response lost'); }
    return response;
  };
  await assert.rejects(syncSolutions(api, [record], config, options));
  await syncSolutions(api, [record], config, options);
  assert.equal(api.pages.length, 1);
  assert.equal(api.blocks.get(api.pages[0].id).length, 1);
});

test('목록을 끝까지 읽고 요청 제한은 재시도하며 생성의 서버 오류는 중복 재시도하지 않는다', async () => {
  let calls = 0;
  const api = new NotionAPI('secret', { sleep: async () => {}, fetcher: async url => {
    calls++;
    if (calls === 1) return new Response('', { status: 429, headers: { 'Retry-After': '1' } });
    return Response.json(url.includes('start_cursor=') ? { results: [2], has_more: false } : { results: [1], has_more: true, next_cursor: 'next' });
  } });
  assert.deepEqual(await api.list('GET', 'blocks/test/children'), [1, 2]);
  assert.equal(calls, 3);
  let creates = 0;
  const failing = new NotionAPI('secret', { sleep: async () => {}, fetcher: async () => { creates++; return new Response('private response with secret', { status: 503 }); } });
  await assert.rejects(failing.request('POST', 'pages', {}), error => error.message.includes('503') && !error.message.includes('private'));
  assert.equal(creates, 1);
});
