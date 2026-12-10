import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectSolutions, problemKey, readMetadata, selectSolutions } from '../scripts/solutions.mjs';
import { latestPerPerson } from '../scripts/repositories.mjs';

const config = { members: { learner: {} } };
const metadata = '# [Bronze V] A+B - 1000\n[문제 링크](https://www.acmicpc.net/problem/1000/)\n### 제출 일자\n2026년 1월 1일 10:00:00\n';

test('문제 URL의 www, 끝 슬래시, 쿼리를 같은 문제로 찾는다', () => {
  assert.equal(problemKey('https://www.acmicpc.net/problem/1000/?from=study'), 'baekjoon/1000');
  assert.equal(problemKey('https://school.programmers.co.kr/learn/courses/30/lessons/123?language=mysql'), 'programmers/123');
  assert.equal(problemKey('https://example.com/problem/1000'), null);
});

test('README 앞의 개인 메모를 허용하고 제출 시간을 한국 시간으로 읽는다', () => {
  const parsed = readMetadata(`개인 메모\n${metadata}`, 'README.md');
  assert.equal(parsed.submittedAt, '2026-01-01T01:00:00.000Z');
  assert.equal(parsed.difficulty, '브론즈');
  assert.throws(() => readMetadata(metadata.replace(' - 1000', ' - 1001'), 'README.md'), /번호/);
});

test('문제 분류와 프로그래머스 분류 경로를 읽고 뒤의 문제 설명은 섞지 않는다', () => {
  const boj = readMetadata(`${metadata}### 분류\n\n그리디, 정렬\n\n### 문제 설명\n문제 본문`, 'README.md');
  assert.deepEqual(boj.topics, ['그리디', '정렬']);
  const programmers = readMetadata('# [level 2] Test - 123\n[문제 링크](https://school.programmers.co.kr/learn/courses/30/lessons/123)\n### 구분\n코딩테스트 연습 > 해시\n### 제출 일자\n2026년 1월 1일 10:00:00', 'README.md');
  assert.deepEqual(programmers.topics, ['코딩테스트 연습', '해시']);
});

test('파일명보다 커밋 순서를 우선하며 예제, 옛 폴더, 다른 참여자는 제외한다', () => {
  const dir = '백준/Bronze V/1000. A+B/learner';
  const files = [`${dir}/A_002.java`, `${dir}/A_010.java`, `${dir}/input.txt`, `${dir}/README.md`, `${dir.replace('/learner', '')}/A.java`, `${dir.replace('/learner', '/other')}/A.java`];
  const records = selectSolutions(files, [[`${dir}/A_002.java`], [`${dir}/A_010.java`]], config.members, file => file.endsWith('README.md') ? metadata : 'class Main {}');
  assert.equal(records.length, 1);
  assert.equal(records[0].file, `${dir}/A_002.java`);
});

test('같은 커밋의 번호가 붙은 파일은 숫자로 비교하고 SQL DB로 분리한다', () => {
  const dir = '프로그래머스/2/123. Test/learner';
  const files = [`${dir}/Test_002.sql`, `${dir}/Test_010.sql`];
  const records = selectSolutions(files, [files], config.members, file => file.endsWith('README.md') ? '# [level 2] Test - 123\n[문제 링크](https://school.programmers.co.kr/learn/courses/30/lessons/123)' : 'SELECT 1;');
  assert.equal(records[0].file, files[1]);
  assert.equal(records[0].kind, 'sql');
});

test('개인 저장소는 등록한 사람으로 연결하고 다른 사람의 하위 폴더는 읽지 않는다', () => {
  const dir = '백준/Bronze/1000. A+B';
  const files = [`${dir}/A.java`, `${dir}/other/A.java`];
  const reads = [];
  const records = selectSolutions(files, [files], config.members, file => { reads.push(file); return metadata; }, { author: 'learner' });
  assert.equal(records.length, 1);
  assert.equal(records[0].author, 'learner');
  assert.deepEqual(reads, [`${dir}/README.md`]);
});

test('같은 사람의 여러 저장소에서는 최근 코드 파일을 선택하고 다른 사람은 남긴다', () => {
  const old = { key: 'baekjoon/1000', author: 'learner', kind: 'programming', committedAt: 1, blob: 'old', language: 'java' };
  const recent = { ...old, committedAt: 2, blob: 'new' };
  const other = { ...old, author: 'other' };
  assert.deepEqual(latestPerPerson([old, recent, other]), [recent, other]);
  assert.throws(() => latestPerPerson([old, { ...old, blob: 'different' }]), /같은 시각/);
});

test('Git 객체에서만 읽고 파일의 마지막 커밋을 링크에 사용하며 심볼릭 링크는 따라가지 않는다', () => {
  const root = mkdtempSync(join(tmpdir(), 'notion-git-test-'));
  const git = args => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd: root, encoding: 'utf8' }).trim();
  try {
    git(['init', '--quiet']);
    git(['config', 'user.name', 'Test']);
    git(['config', 'user.email', 'test@example.invalid']);
    const dir = '백준/Bronze/1000. A+B';
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, 'README.md'), metadata);
    writeFileSync(join(root, dir, 'A.java'), 'this file must never run');
    symlinkSync('/etc/passwd', join(root, dir, 'B.java'));
    git(['add', '.']);
    git(['commit', '--quiet', '-m', 'solution']);
    const first = git(['rev-parse', 'HEAD']);
    writeFileSync(join(root, 'README.md'), 'other problem upload');
    git(['add', '.']);
    git(['commit', '--quiet', '-m', 'unrelated']);
    const records = collectSolutions(root, config.members, { author: 'learner', repository: 'example/personal' });
    assert.equal(records.length, 1);
    assert.equal(records[0].revision, first);
    assert.equal(records[0].repository, 'example/personal');
    assert.ok(records[0].committedAt > 0);
    assert.equal(records[0].code, undefined);
    writeFileSync(join(root, dir, 'README.md'), 'uncommitted change');
    assert.equal(collectSolutions(root, config.members, { author: 'learner' })[0].title, 'A+B');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('병합 충돌에서 수정한 코드도 최신 풀이 파일로 연결한다', () => {
  const root = mkdtempSync(join(tmpdir(), 'notion-merge-test-'));
  const git = args => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd: root, encoding: 'utf8', stdio: 'pipe' }).trim();
  try {
    git(['init', '--quiet']);
    git(['config', 'user.name', 'Test']);
    git(['config', 'user.email', 'test@example.invalid']);
    const dir = '백준/Bronze/1000. A+B';
    const file = `${dir}/A.java`;
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, 'README.md'), metadata);
    writeFileSync(join(root, file), 'base\n');
    git(['add', '.']);
    git(['commit', '--quiet', '-m', 'base']);
    const main = git(['branch', '--show-current']);
    git(['switch', '--quiet', '-c', 'side']);
    writeFileSync(join(root, file), 'side\n');
    git(['commit', '--quiet', '-am', 'side']);
    git(['switch', '--quiet', main]);
    writeFileSync(join(root, file), 'main\n');
    git(['commit', '--quiet', '-am', 'main']);
    assert.throws(() => git(['merge', '--no-edit', 'side']));
    writeFileSync(join(root, file), 'resolved\n');
    git(['add', '.']);
    git(['commit', '--quiet', '-m', 'resolve']);
    const [record] = collectSolutions(root, config.members, { author: 'learner' });
    assert.equal(record.revision, git(['rev-parse', 'HEAD']));
    assert.equal(git(['rev-parse', `${record.revision}:${file}`]), git(['rev-parse', `HEAD:${file}`]));
    assert.equal(record.blob, git(['rev-parse', `${record.revision}:${file}`]));
  } finally { rmSync(root, { recursive: true, force: true }); }
});
