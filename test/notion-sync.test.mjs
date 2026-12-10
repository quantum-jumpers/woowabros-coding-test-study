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
    if (method === 'GET' && path.startsWith('data_sources/')) return { properties: { 'GitHub 풀이': { type: 'rich_text' }, 유형: { type: 'multi_select', multi_select: { options: typeOptions } } } };
    if (method === 'GET' && path.startsWith('pages/')) return structuredClone(this.pages.find(p => p.id === path.split('/')[1]) ?? {});
    this.writes.push({ method, path, body: structuredClone(body) });
    if (method === 'POST' && path === 'pages') {
      const page = { id: id(this.next++), properties: body.properties, parent: body.parent };
      this.pages.push(page);
      if (body.children) this.append(page.id, body.children);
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
  const team = structuredClone(config);
  team.repositories = [{ repository: 'example/personal', member: 'learner' }];
  assert.deepEqual(parseConfig(JSON.stringify(team)), team);
  for (const repository of ['https://example.com/repo', '../repo', 'example/..', 'example/repo/extra']) {
    assert.throws(() => parseConfig(JSON.stringify({ ...team, repositories: [{ repository, member: 'learner' }] })));
  }
  assert.throws(() => parseConfig(JSON.stringify({ ...team, repositories: [{ repository: 'example/personal', member: 'unknown' }] })));
  assert.throws(() => parseConfig(JSON.stringify({ ...team, repositories: [...team.repositories, ...team.repositories] })));
  assert.throws(() => parseConfig(JSON.stringify({ ...config, members: { ...config.members, alias: config.members.learner } })));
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

test('링크만 저장하고 재제출 시 본인 링크만 갱신하며 기존 본문은 읽거나 수정하지 않는다', async () => {
  const api = new FakeNotion();
  assert.deepEqual(await syncSolutions(api, [record], config, options), { created: 1, updated: 0, unchanged: 0 });
  const page = api.pages[0];
  const manual = { id: id(900), type: 'paragraph', paragraph: { rich_text: richText('직접 적은 설명') } };
  api.blocks.set(page.id, [manual]);
  const writes = api.writes.length;
  assert.deepEqual(await syncSolutions(api, [record], config, options), { created: 0, updated: 0, unchanged: 1 });
  assert.equal(api.writes.length, writes);
  await syncSolutions(api, [{ ...record, revision: 'b'.repeat(40), code: 'class Main { int n; }' }], config, options);
  assert.equal(api.pages.length, 1);
  assert.equal(api.blocks.get(page.id).length, 1);
  assert.deepEqual(api.blocks.get(page.id)[0], manual);
  const links = page.properties['GitHub 풀이'].rich_text;
  assert.equal(links.length, 1);
  assert.match(links[0].text.link.url, /\/blob\/b{40}\//);
  assert.ok(api.writes.every(write => write.path === 'pages' || write.path.startsWith('pages/')));
});

test('이미 작성한 solve 토글은 남기고 풀이 링크 속성만 추가한다', async () => {
  const api = new FakeNotion();
  api.pages.push({ id: id(10), parent: { data_source_id: id(1) }, properties: { 링크: { url: 'https://www.acmicpc.net/problem/1000/' }, ...propertyChanges(null, record, config) } });
  api.append(id(10), [{ type: 'toggle', toggle: { rich_text: richText('solve'), children: [{ type: 'code', code: { language: 'java', rich_text: richText('수동 기록') } }] } }]);
  const original = structuredClone(api.blocks.get(id(10)));
  await syncSolutions(api, [record], config, options);
  assert.deepEqual(api.blocks.get(id(10))[0], original[0]);
  assert.equal(api.pages.length, 1);
  assert.equal(api.blocks.get(id(10)).length, 1);
  assert.equal(api.pages[0].properties['GitHub 풀이'].rich_text[0].text.content, 'learner');
});

test('다른 문제의 새 커밋 때문에 기존 풀이 링크가 바뀌지 않는다', async () => {
  const api = new FakeNotion();
  const committed = { ...record, revision: 'c'.repeat(40) };
  await syncSolutions(api, [committed], config, options);
  const writes = api.writes.length;
  assert.deepEqual(await syncSolutions(api, [committed], config, { ...options, revision: 'd'.repeat(40) }), { created: 0, updated: 0, unchanged: 1 });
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
  assert.equal(api.pages[0].properties['GitHub 풀이'].rich_text.length, 1);
});

test('개인 저장소의 두 사람이 같은 문제를 풀어도 링크와 잔디를 함께 유지한다', async () => {
  const api = new FakeNotion();
  const team = structuredClone(config);
  team.members.second = { notionUserId: id(6), grassPageId: id(7) };
  const second = { ...record, author: 'second', repository: 'second/solutions', revision: 'e'.repeat(40), file: '백준/Bronze/1000. A+B/A+B.java' };
  await syncSolutions(api, [record, second], team, options);
  assert.equal(api.pages.length, 1);
  const properties = api.pages[0].properties;
  assert.deepEqual(properties.참여자.people.map(p => p.id), [id(4), id(6)]);
  assert.deepEqual(properties['참여자 잔디'].relation.map(p => p.id), [id(5), id(7)]);
  const links = properties['GitHub 풀이'].rich_text.filter(part => part.text.link);
  assert.deepEqual(links.map(part => part.text.content), ['learner', 'second']);
  assert.equal(links[1].text.link.url, `https://github.com/second/solutions/blob/${'e'.repeat(40)}/${second.file.split('/').map(encodeURIComponent).join('/')}`);
  const firstLink = structuredClone(links[0]);
  await syncSolutions(api, [{ ...second, revision: 'f'.repeat(40) }], team, options);
  assert.deepEqual(properties['GitHub 풀이'].rich_text[0], firstLink);
  const writes = api.writes.length;
  await syncSolutions(api, [record, { ...second, revision: 'f'.repeat(40) }], team, options);
  assert.equal(api.writes.length, writes);
});

test('개인 저장소에서도 SQL은 SQL DB에 연결하며 본문을 복사하지 않는다', async () => {
  const api = new FakeNotion();
  await syncSolutions(api, [{ ...record, kind: 'sql', language: 'sql' }], config, options);
  assert.equal(api.pages[0].parent.data_source_id, config.dataSources.sql);
  assert.equal(api.pages[0].properties.유형, undefined);
  assert.equal(api.blocks.size, 0);
});

test('실행 시간을 다 쓰면 저장한 페이지를 보존하고 다음 실행에서 나머지를 가져온다', async () => {
  const api = new FakeNotion();
  await syncSolutions(api, [record], config, { ...options, deadline: 0 });
  assert.equal(api.writes.length, 0);
  await syncSolutions(api, [record], config, options);
  assert.equal(api.pages.length, 1);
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
