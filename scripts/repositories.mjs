import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectSolutions } from './solutions.mjs';

export const repositoryPattern = /^[a-z\d](?:[a-z\d-]*[a-z\d])?\/(?!\.{1,2}$)[a-z\d_.-]+$/i;

export function latestPerPerson(records) {
  const latest = new Map();
  for (const record of records) {
    const key = `${record.kind}/${record.key}/${record.author}`;
    const previous = latest.get(key);
    if (!previous || record.committedAt > previous.committedAt) latest.set(key, record);
    else if (record.committedAt === previous.committedAt && (record.blob !== previous.blob || record.language !== previous.language)) {
      throw new Error(`같은 시각의 풀이를 고를 수 없습니다: ${record.key}/${record.author}`);
    }
  }
  return [...latest.values()];
}

export function collectRepositories(root, config, repository) {
  if (!repositoryPattern.test(repository ?? '')) throw new Error('GitHub 저장소 이름을 확인하세요.');
  const records = collectSolutions(root, config.members, { repository });
  const temporary = mkdtempSync(join(tmpdir(), 'notion-sources-'));
  try {
    for (const [index, source] of (config.repositories ?? []).entries()) {
      const target = join(temporary, String(index));
      // 공개 저장소만 사용한다. 외부 Git 프로세스에는 Notion 인증정보를 전달하지 않는다.
      const env = { PATH: process.env.PATH, LANG: 'C.UTF-8', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: '/bin/false' };
      try {
        execFileSync('git', ['-c', 'core.hooksPath=/dev/null', 'clone', '--bare', '--single-branch', '--quiet', '--',
          `https://github.com/${source.repository}.git`, target], { env, stdio: 'pipe', timeout: 120_000 });
        const solutions = collectSolutions(target, config.members, { repository: source.repository, author: source.member });
        if (!solutions.length) throw new Error('풀이가 없습니다.');
        records.push(...solutions);
      } catch { throw new Error('개인 저장소를 읽지 못했습니다. 공개 여부와 백준허브 폴더, README 형식을 확인하세요.'); }
    }
    return latestPerPerson(records);
  } finally { rmSync(temporary, { recursive: true, force: true }); }
}
