import test from 'node:test';
import assert from 'node:assert/strict';
import { programmingTypes } from '../scripts/programming-types.mjs';

const names = ['BFS', 'DFS', 'Graph', 'Tree', 'DP', 'Backtracking', 'Recursion', 'Greedy', 'Sorting', 'Hash', 'String', 'Implementation'];
const options = names.map(name => ({ name, id: `option-${name}` }));
const choose = topics => programmingTypes(topics, options).map(option => options.find(value => value.id === option.id).name);

test('중복되는 상위 분류와 BFS, DFS 대안을 함께 붙이지 않는다', () => {
  assert.deepEqual(choose(['너비 우선 탐색', '깊이 우선 탐색', '그래프', '그래프 탐색', '구현']), ['BFS']);
  assert.deepEqual(choose(['백트래킹', '깊이 우선 탐색', '재귀', '그래프']), ['Backtracking']);
});

test('핵심 유형 두 개를 우선하고 문자열 입력만으로 태그를 늘리지 않는다', () => {
  assert.deepEqual(choose(['그리디', '정렬']), ['Greedy', 'Sorting']);
  assert.deepEqual(choose(['깊이 우선 탐색', '다이나믹 프로그래밍', '트리', '트리DP', '그래프']), ['DP', 'Tree']);
  assert.deepEqual(choose(['해시를 사용한 집합과 맵', '구현', '문자열']), ['Hash']);
  assert.deepEqual(choose(['정렬', '문자열']), ['Sorting', 'String']);
});

test('현재 Notion 선택지에 있는 ID만 사용하고 선택지가 없으면 새로 만들지 않는다', () => {
  assert.deepEqual(programmingTypes(['그리디', '정렬'], [{ name: 'Sorting', id: 'existing-sort' }]), [{ id: 'existing-sort' }]);
  assert.deepEqual(programmingTypes(['알 수 없는 분류'], options), []);
  assert.deepEqual(programmingTypes(['그리디'], []), []);
});

test('사이트 분류의 공백과 영문 대소문자를 정리한다', () => {
  assert.deepEqual(choose(['너비　우선 탐색', '그래프']), ['BFS']);
  assert.deepEqual(choose(['sorting', 'String']), ['Sorting', 'String']);
});
