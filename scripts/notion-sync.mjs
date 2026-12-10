import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { collectSolutions, problemKey } from './solutions.mjs';
import { programmingTypes } from './programming-types.mjs';

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const plain = rich => (rich ?? []).map(part => part.plain_text ?? part.text?.content ?? '').join('');
const normalizeNewlines = text => text.replace(/\r\n?/g, '\n');

export function parseConfig(value) {
  let config;
  try { config = JSON.parse(value); } catch { throw new Error('NOTION_SYNC_CONFIG에 올바른 JSON이 필요합니다.'); }
  if (!uuid.test(config?.dataSources?.programming) || !uuid.test(config?.dataSources?.sql) || !uuid.test(config?.grassPageId)
    || !config.members || !Object.keys(config.members).length) throw new Error('Notion 데이터 소스와 참여자 설정을 확인하세요.');
  for (const [author, member] of Object.entries(config.members)) {
    if (!/^[a-z\d-]+$/i.test(author) || !uuid.test(member.notionUserId) || !uuid.test(member.grassPageId)) throw new Error('참여자 설정을 확인하세요.');
  }
  return config;
}

export class NotionAPI {
  constructor(token, { fetcher = fetch, sleep = pause } = {}) {
    if (!token) throw new Error('NOTION_TOKEN이 필요합니다.');
    this.token = token;
    this.fetcher = fetcher;
    this.sleep = sleep;
  }
  async request(method, path, body) {
    for (let attempt = 0; ; attempt++) {
      await this.sleep(400);
      let response;
      try {
        response = await this.fetcher(`https://api.notion.com/v1/${path}`, {
          method, headers: { Authorization: `Bearer ${this.token}`, 'Notion-Version': '2026-03-11', 'Content-Type': 'application/json' },
          body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30_000), redirect: 'error',
        });
      } catch { throw new Error('Notion 요청이 완료되지 않았습니다. 다시 실행하면 저장된 상태부터 이어갑니다.'); }
      if (attempt < 3 && (response.status === 429 || (method === 'GET' && response.status >= 500))) {
        const delay = Number(response.headers.get('retry-after'));
        await this.sleep(Math.min(60_000, Number.isFinite(delay) && delay > 0 ? delay * 1000 : 1000 * 2 ** attempt));
        continue;
      }
      if (!response.ok) throw new Error(`Notion 요청 실패 (HTTP ${response.status}). 연결 권한과 설정을 확인하세요.`);
      return response.json();
    }
  }
  async list(method, path, body) {
    const results = [];
    let cursor;
    do {
      const result = await this.request(method, method === 'GET' ? `${path}?page_size=100${cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : ''}` : path,
        method === 'POST' ? { ...body, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) } : undefined);
      results.push(...result.results);
      if (result.has_more && (!result.next_cursor || result.next_cursor === cursor)) throw new Error('Notion 목록의 다음 페이지를 읽을 수 없습니다.');
      cursor = result.has_more ? result.next_cursor : null;
    } while (cursor);
    return results;
  }
}

export function richText(value) {
  const result = [];
  // UTF-16 서로게이트 쌍을 나누지 않으면서 API의 2,000자 제한을 지킨다.
  let chunk = '';
  for (const char of value) {
    if (chunk.length + char.length > 2000) { result.push({ type: 'text', text: { content: chunk } }); chunk = ''; }
    chunk += char;
  }
  if (chunk || !result.length) result.push({ type: 'text', text: { content: chunk } });
  return result;
}

export function propertyChanges(page, record, config, typeOptions = []) {
  const previous = page?.properties ?? {};
  const member = config.members[record.author];
  const properties = {};
  if (!page) {
    properties['문제 이름'] = { title: richText(record.title) };
    properties['링크'] = { url: record.url };
    properties['출처'] = { select: { name: record.site } };
    properties['난이도'] = { select: { name: record.difficulty } };
    if (record.submittedAt) properties['날짜'] = { date: { start: record.submittedAt } };
  }
  if (record.kind === 'programming' && !previous['유형']?.multi_select?.length) {
    const types = programmingTypes(record.topics ?? [], typeOptions);
    if (types.length) properties['유형'] = { multi_select: types };
  }
  for (const [name, type, id] of [['참여자', 'people', member.notionUserId], ['참여자 잔디', 'relation', member.grassPageId], ['잔디 집계', 'relation', config.grassPageId]]) {
    if (previous[name]?.has_more) throw new Error('관계 속성의 전체 값을 읽어야 합니다. 기존 연결은 변경하지 않았습니다.');
    const values = previous[name]?.[type] ?? [];
    if (!values.some(item => item.id.replaceAll('-', '') === id.replaceAll('-', ''))) properties[name] = { [type]: [...values.map(item => ({ id: item.id })), { id }] };
  }
  return properties;
}

function codeBlock(record, sourceUrl) {
  return { object: 'block', type: 'code', code: {
    language: record.language, rich_text: richText(record.code), caption: [{ type: 'text', text: { content: 'GitHub 원문', link: { url: sourceUrl } } }],
  } };
}

export async function syncSolutions(api, records, config, { repository, revision, dryRun = false, log = console.log } = {}) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository ?? '') || !/^[a-f0-9]{40}$/.test(revision ?? '')) throw new Error('GitHub 저장소와 커밋 정보가 필요합니다.');
  // 쓰기를 시작하기 전에 두 DB와 잔디 관계 대상의 접근 권한을 확인한다.
  let typeOptions = [];
  for (const [kind, id] of Object.entries(config.dataSources)) {
    const schema = await api.request('GET', `data_sources/${id}`);
    if (kind === 'programming') {
      if (schema.properties?.['유형']?.type !== 'multi_select') throw new Error('프로그래밍 DB에 유형 multi_select 속성이 필요합니다.');
      typeOptions = schema.properties['유형'].multi_select.options;
    }
  }
  for (const id of new Set([config.grassPageId, ...Object.values(config.members).map(member => member.grassPageId)])) await api.request('GET', `pages/${id}`);
  const pages = new Map();
  for (const [kind, id] of Object.entries(config.dataSources)) {
    for (const page of await api.list('POST', `data_sources/${id}/query`, {})) {
      const key = problemKey(page.properties?.['링크']?.url);
      if (!key) continue;
      const identity = `${kind}/${key}`;
      if (pages.has(identity)) throw new Error('같은 문제 링크의 Notion 페이지가 중복되어 있습니다. 중복을 정리한 뒤 실행하세요.');
      pages.set(identity, page);
    }
  }
  const result = { created: 0, updated: 0, unchanged: 0 };
  const plannedPages = new Set();
  for (const record of records) {
    const identity = `${record.kind}/${record.key}`;
    let page = pages.get(identity);
    const label = `GitHub 최신 풀이 (${repository}, ${record.author})`;
    const sourceUrl = `https://github.com/${repository}/blob/${revision}/${record.file.split('/').map(encodeURIComponent).join('/')}`;
    const code = codeBlock(record, sourceUrl);
    if (record.kind === 'programming' && !page?.properties?.['유형']?.multi_select?.length && !programmingTypes(record.topics ?? [], typeOptions).length) {
      log(`${record.key}: 유형을 지정하지 못했습니다. 문제 분류와 Notion 선택지를 확인하세요.`);
    }
    if (!page) {
      if (dryRun) {
        const first = !plannedPages.has(identity);
        plannedPages.add(identity);
        result[first ? 'created' : 'updated']++;
        log(`${record.key}: ${first ? '새 페이지 예정' : '새 페이지에 참여자 추가 예정'}`);
        continue;
      }
      page = await api.request('POST', 'pages', {
        parent: { type: 'data_source_id', data_source_id: config.dataSources[record.kind] },
          properties: propertyChanges(null, record, config, typeOptions),
        children: [{ object: 'block', type: 'toggle', toggle: { rich_text: richText(label), children: [code] } }],
      });
      pages.set(identity, page);
      result.created++;
      log(`${record.key}: 새 페이지 저장`);
      continue;
    }
    // 현재 페이지를 다시 읽고, 수동으로 지정한 날짜, 이름, 분류는 건드리지 않는다.
    page = await api.request('GET', `pages/${page.id}`);
    const properties = propertyChanges(page, record, config, typeOptions);
    const blocks = await api.list('GET', `blocks/${page.id}/children`);
    const toggles = blocks.filter(block => block.type === 'toggle' && plain(block.toggle.rich_text) === label);
    if (toggles.length > 1) throw new Error('자동 동기화 영역이 중복되어 있습니다. 기존 내용은 변경하지 않았습니다.');
    let changed = Object.keys(properties).length > 0;
    if (toggles.length) {
      const children = await api.list('GET', `blocks/${toggles[0].id}/children`);
      if (children.length !== 1 || children[0].type !== 'code') throw new Error('자동 동기화 영역의 구성이 달라졌습니다. 수동으로 작성한 내용은 변경하지 않았습니다.');
      const existing = children[0].code;
      // 본문이 같으면 커밋 주소만 바꾸기 위해 Notion을 다시 편집하지 않는다.
      if (normalizeNewlines(plain(existing.rich_text)) !== normalizeNewlines(record.code) || existing.language !== record.language) {
        changed = true;
        if (!dryRun) await api.request('PATCH', `blocks/${children[0].id}`, { code: code.code });
      }
    } else {
      changed = true;
      if (!dryRun) await api.request('PATCH', `blocks/${page.id}/children`, { children: [{ object: 'block', type: 'toggle', toggle: { rich_text: richText(label), children: [code] } }] });
    }
    if (!dryRun && Object.keys(properties).length) await api.request('PATCH', `pages/${page.id}`, { properties });
    pages.set(identity, page);
    result[changed ? 'updated' : 'unchanged']++;
    log(`${record.key}: ${changed ? (dryRun ? '갱신 예정' : '최신 코드 반영') : '변경 없음'}`);
  }
  return result;
}

async function main() {
  const config = parseConfig(process.env.NOTION_SYNC_CONFIG);
  const records = collectSolutions(process.cwd(), config.members);
  if (!records.length) throw new Error('반영할 풀이가 없습니다. 참여자 폴더 설정을 확인하세요.');
  const result = await syncSolutions(new NotionAPI(process.env.NOTION_TOKEN), records, config, {
    repository: process.env.GITHUB_REPOSITORY, revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), dryRun: process.env.NOTION_DRY_RUN === 'true',
  });
  console.log(`새 문제 ${result.created}, 갱신 ${result.updated}, 변경 없음 ${result.unchanged}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
