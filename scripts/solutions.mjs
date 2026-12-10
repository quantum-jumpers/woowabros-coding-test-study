import { execFileSync } from 'node:child_process';
import { extname, posix } from 'node:path';

const languages = { '.java': 'java', '.sql': 'sql', '.py': 'python', '.js': 'javascript', '.ts': 'typescript', '.cpp': 'c++', '.c': 'c', '.kt': 'kotlin', '.go': 'go', '.rs': 'rust', '.cs': 'c#' };

export function problemKey(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    const boj = url.pathname.match(/^\/problem\/(\d+)\/?$/);
    const programmers = url.pathname.match(/^\/learn\/courses\/30\/lessons\/(\d+)\/?$/);
    if (host === 'acmicpc.net' && boj) return `baekjoon/${boj[1]}`;
    if (host === 'school.programmers.co.kr' && programmers) return `programmers/${programmers[1]}`;
  } catch { /* 문제 링크가 아닌 값은 동기화 대상에서 제외한다. */ }
  return null;
}

export function readMetadata(markdown, file) {
  const title = markdown.match(/^#\s+\[([^\]]+)\]\s+(.+?)\s+-\s+(\d+)\s*$/m);
  const link = markdown.match(/\[문제 링크\]\((https?:\/\/[^)]+)\)/);
  if (!title || !link || !problemKey(link[1])) throw new Error(`문제 정보를 읽을 수 없습니다: ${file}`);
  const key = problemKey(link[1]);
  if (key.split('/')[1] !== title[3]) throw new Error(`문제 번호가 다릅니다: ${file}`);
  const date = markdown.match(/### 제출 일자\s+(\d{4})년\s+(\d{1,2})월\s+(\d{1,2})일\s+(\d{2}:\d{2}:\d{2})/);
  const submittedAt = date ? new Date(`${date[1]}-${date[2].padStart(2, '0')}-${date[3].padStart(2, '0')}T${date[4]}+09:00`).toISOString() : null;
  const tier = title[1].match(/^(Bronze|Silver|Gold|Platinum|Diamond|Ruby)\b/)?.[1];
  const difficulty = tier ? { Bronze: '브론즈', Silver: '실버', Gold: '골드', Platinum: '플레티넘', Diamond: '다이아몬드', Ruby: '루비' }[tier]
    : title[1].replace(/^level\s*/i, 'Lv. ');
  const section = markdown.split(/^### (?:분류|구분)\s*$/m)[1]?.split(/^### /m)[0] ?? '';
  const topics = section.split(/[,>\n]/).map(topic => topic.normalize('NFKC').replace(/\s+/g, ' ').trim()).filter(Boolean);
  return { key, title: title[2], url: key.startsWith('baekjoon/') ? `https://acmicpc.net/problem/${title[3]}` : `https://school.programmers.co.kr/learn/courses/30/lessons/${title[3]}`, difficulty, submittedAt, topics };
}

export function selectSolutions(files, commits, members, read, { author, committedAt = new Map() } = {}) {
  const candidates = new Map();
  for (const file of files) {
    const parts = file.split('/');
    const language = languages[extname(file)];
    if (!['백준', '프로그래머스'].includes(parts[0]) || !language) continue;
    if (author ? parts.length !== 4 || !Object.hasOwn(members, author) : parts.length !== 5 || !Object.hasOwn(members, parts[3])) continue;
    const dir = posix.dirname(file);
    const group = candidates.get(dir) ?? [];
    group.push({ file, language });
    candidates.set(dir, group);
  }
  const rank = new Map();
  commits.forEach((paths, index) => paths.forEach(file => { if (!rank.has(file)) rank.set(file, index); }));
  const records = [];
  for (const [dir, group] of candidates) {
    group.sort((a, b) => (rank.get(a.file) ?? Infinity) - (rank.get(b.file) ?? Infinity) || b.file.localeCompare(a.file, 'en', { numeric: true }));
    const latest = group[0];
    const metadata = readMetadata(read(`${dir}/README.md`), `${dir}/README.md`);
    const parts = dir.split('/');
    const expectedSite = parts[0] === '백준' ? 'baekjoon' : 'programmers';
    if (metadata.key !== `${expectedSite}/${parts[2].match(/^\d+/)?.[0]}`) throw new Error(`경로와 문제 링크가 다릅니다: ${dir}`);
    records.push({ ...metadata, ...latest, author: author ?? parts[3], committedAt: committedAt.get(latest.file) ?? 0,
      kind: latest.language === 'sql' ? 'sql' : 'programming', site: parts[0] });
  }
  const identities = new Set();
  for (const record of records) {
    const identity = `${record.key}/${record.author}`;
    if (identities.has(identity)) throw new Error(`같은 문제의 참여자 폴더가 중복됩니다: ${identity}`);
    identities.add(identity);
  }
  return records;
}

export function collectSolutions(root, members, options = {}) {
  const git = args => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 });
  // 작업 디렉터리를 만들지 않고 Git 객체만 읽는다. 심볼릭 링크와 서브모듈은 따라가지 않는다.
  const blobs = new Map(git(['ls-tree', '-r', '-z', 'HEAD']).split('\0').filter(Boolean).flatMap(entry => {
    const match = entry.match(/^100(?:644|755) blob ([a-f0-9]{40})\t([\s\S]+)$/);
    return match ? [[match[2], match[1]]] : [];
  }));
  const committedAt = new Map();
  const revisions = new Map();
  const commits = git(['log', '--first-parent', '--diff-merges=first-parent', '--format=%x01%H %ct', '--name-only', '-z', '--', '백준/', '프로그래머스/'])
    .split('\x01').filter(Boolean).map(commit => {
      const [header, ...paths] = commit.split('\0');
      const [revision, timestamp] = header.split(' ');
      const files = paths.map(s => s.replace(/^\n+/, '')).filter(Boolean);
      files.forEach(file => { if (!committedAt.has(file)) { committedAt.set(file, Number(timestamp)); revisions.set(file, revision); } });
      return files;
    });
  const revision = git(['rev-parse', 'HEAD']).trim();
  return selectSolutions([...blobs.keys()], commits, members, file => {
    const blob = blobs.get(file);
    if (!blob) throw new Error(`일반 파일이 없습니다: ${file}`);
    return git(['cat-file', 'blob', blob]);
  }, { ...options, committedAt }).map(record => ({ ...record, blob: blobs.get(record.file), revision: revisions.get(record.file) ?? revision, repository: options.repository }));
}
