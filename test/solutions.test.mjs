import test from 'node:test';
import assert from 'node:assert/strict';
import { problemKey, readMetadata, selectSolutions } from '../scripts/solutions.mjs';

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
