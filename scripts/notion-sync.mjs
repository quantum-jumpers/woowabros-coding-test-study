import { pathToFileURL } from 'node:url';
import { problemKey } from './solutions.mjs';
import { programmingTypes } from './programming-types.mjs';
import { collectRepositories, repositoryPattern } from './repositories.mjs';

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseConfig(value) {
  let config;
  try { config = JSON.parse(value); } catch { throw new Error('NOTION_SYNC_CONFIG에 올바른 JSON이 필요합니다.'); }
  if (!uuid.test(config?.dataSources?.programming) || !uuid.test(config?.dataSources?.sql) || !uuid.test(config?.grassPageId)
    || !config.members || !Object.keys(config.members).length) throw new Error('Notion 데이터 소스와 참여자 설정을 확인하세요.');
  for (const [author, member] of Object.entries(config.members)) {
    if (!/^[a-z\d-]+$/i.test(author) || !uuid.test(member.notionUserId) || !uuid.test(member.grassPageId)) throw new Error('참여자 설정을 확인하세요.');
  }
  if (new Set(Object.values(config.members).map(member => member.notionUserId.replaceAll('-', '').toLowerCase())).size !== Object.keys(config.members).length) {
    throw new Error('한 Notion 사용자는 하나의 참여자 키로 등록하세요.');
  }
  if (config.repositories !== undefined && (!Array.isArray(config.repositories) || config.repositories.some(source =>
    !repositoryPattern.test(source?.repository ?? '') || !Object.hasOwn(config.members, source?.member)))) throw new Error('개인 저장소와 참여자 연결을 확인하세요.');
  if (new Set((config.repositories ?? []).map(source => source.repository.toLowerCase())).size !== (config.repositories ?? []).length) throw new Error('개인 저장소가 중복되어 있습니다.');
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

export function propertyChanges(page, record, config, typeOptions = [], sourceUrl) {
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
  if (sourceUrl) {
    const existing = previous['GitHub 풀이']?.rich_text ?? [];
    if (existing.some(part => part.type !== 'text' || !part.text)) throw new Error('GitHub 풀이 속성에는 텍스트 링크만 사용할 수 있습니다.');
    const entries = existing.map(part => ({ type: 'text', text: { ...part.text }, ...(part.annotations ? { annotations: part.annotations } : {}) }));
    const own = entries.filter(part => part.text.content === record.author && part.text.link?.url?.startsWith('https://github.com/'));
    if (own.length > 1) throw new Error('한 참여자의 GitHub 풀이 링크가 중복되어 있습니다.');
    if (own.length) {
      if (own[0].text.link.url !== sourceUrl) { own[0].text.link = { url: sourceUrl }; properties['GitHub 풀이'] = { rich_text: entries }; }
    } else {
      if (entries.length) entries.push({ type: 'text', text: { content: ', ' } });
      entries.push({ type: 'text', text: { content: record.author, link: { url: sourceUrl } } });
      properties['GitHub 풀이'] = { rich_text: entries };
    }
    if (entries.length > 100) throw new Error('GitHub 풀이 링크가 너무 많습니다. 기존 링크는 변경하지 않았습니다.');
  }
  return properties;
}

export async function syncSolutions(api, records, config, { repository, revision, dryRun = false, log = console.log, deadline = Infinity } = {}) {
  // 외부 저장소의 값도 쓰기 전에 모두 확인한다.
  for (const record of records) {
    if (!repositoryPattern.test(record.repository ?? repository ?? '') || !/^[a-f0-9]{40}$/.test(record.revision ?? revision ?? '')
      || !Object.hasOwn(config.members, record.author)) throw new Error('GitHub 저장소와 커밋, 참여자 정보가 필요합니다.');
  }
  // 쓰기를 시작하기 전에 두 DB와 잔디 관계 대상의 접근 권한을 확인한다.
  let typeOptions = [];
  for (const [kind, id] of Object.entries(config.dataSources)) {
    const schema = await api.request('GET', `data_sources/${id}`);
    if (schema.properties?.['GitHub 풀이']?.type !== 'rich_text') throw new Error('두 DB에 GitHub 풀이 텍스트 속성이 필요합니다.');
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
    if (Date.now() >= deadline) { log('이번 실행의 저장을 마쳤습니다. 남은 풀이는 다음 실행에서 이어갑니다.'); break; }
    const identity = `${record.kind}/${record.key}`;
    let page = pages.get(identity);
    const sourceUrl = `https://github.com/${record.repository ?? repository}/blob/${record.revision ?? revision}/${record.file.split('/').map(encodeURIComponent).join('/')}`;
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
        properties: propertyChanges(null, record, config, typeOptions, sourceUrl),
      });
      pages.set(identity, page);
      result.created++;
      log(`${record.key}: 새 페이지 저장`);
      continue;
    }
    let properties = propertyChanges(page, record, config, typeOptions, sourceUrl);
    // 바꿀 페이지만 다시 읽고, 조회 후 추가된 다른 참여자와 수동 기록을 보존한다.
    if (Object.keys(properties).length) {
      page = await api.request('GET', `pages/${page.id}`);
      properties = propertyChanges(page, record, config, typeOptions, sourceUrl);
    }
    const changed = Object.keys(properties).length > 0;
    if (!dryRun && changed) page = await api.request('PATCH', `pages/${page.id}`, { properties });
    pages.set(identity, page);
    result[changed ? 'updated' : 'unchanged']++;
    if (changed) log(`${record.key}: ${dryRun ? '링크와 참여자 갱신 예정' : '링크와 참여자 반영'}`);
  }
  return result;
}

async function main() {
  const config = parseConfig(process.env.NOTION_SYNC_CONFIG);
  const records = collectRepositories(process.cwd(), config, process.env.GITHUB_REPOSITORY);
  if (!records.length) throw new Error('반영할 풀이가 없습니다. 참여자 폴더 설정을 확인하세요.');
  const dryRun = process.env.NOTION_DRY_RUN === 'true';
  const result = await syncSolutions(new NotionAPI(process.env.NOTION_TOKEN), records, config, {
    repository: process.env.GITHUB_REPOSITORY, dryRun,
    deadline: Date.now() + 16 * 60_000,
  });
  console.log(`새 문제 ${result.created}, 갱신 ${result.updated}, 변경 없음 ${result.unchanged}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
