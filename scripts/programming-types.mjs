const aliases = new Map([
  ['너비 우선 탐색', 'BFS'], ['깊이 우선 탐색', 'DFS'], ['다이나믹 프로그래밍', 'DP'],
  ['위상 정렬', 'Topological Sort'], ['백트래킹', 'Backtracking'], ['그리디', 'Greedy'],
  ['정렬', 'Sorting'], ['재귀', 'Recursion'], ['트리', 'Tree'], ['트리DP', 'DP'],
  ['스택', 'Stack'], ['해시를 사용한 집합과 맵', 'Hash'], ['해시', 'Hash'],
  ['문자열', 'String'], ['배열', 'Array'], ['그래프', 'Graph'], ['그래프 탐색', 'Graph'],
  ['시뮬레이션', 'Simulation'], ['구현', 'Implementation'], ['사칙연산', 'Implementation'],
]);

const priority = ['Topological Sort', 'DP', 'Backtracking', 'Greedy', 'Tree', 'Sorting', 'Hash', 'Stack', 'Prefix Product', 'BFS', 'DFS', 'Recursion', 'Simulation', 'String', 'Array', 'Graph', 'Implementation'];
const normalize = text => text.normalize('NFKC').replace(/\s+/g, ' ').trim();

export function programmingTypes(topics, options) {
  const allowed = new Map(options.filter(option => option.id && option.name).map(option => [option.name, option]));
  const candidates = new Set(topics.map(topic => {
    const name = normalize(topic);
    return aliases.get(name) ?? priority.find(value => value.toLowerCase() === name.toLowerCase());
  }).filter(name => allowed.has(name)));
  if (candidates.has('Backtracking')) { candidates.delete('DFS'); candidates.delete('BFS'); candidates.delete('Recursion'); }
  if (candidates.has('BFS')) candidates.delete('DFS');
  if (['BFS', 'DFS', 'Tree', 'Topological Sort', 'Backtracking'].some(name => candidates.has(name))) candidates.delete('Graph');
  if (candidates.size > 1) candidates.delete('Implementation');
  // 문자열이 입력 자료형에 불과한 경우에는 별도 유형을 덧붙이지 않는다.
  if (candidates.size > 1 && !['Sorting', 'DP', 'Recursion'].some(name => candidates.has(name))) candidates.delete('String');
  return priority.filter(name => candidates.has(name)).slice(0, 2).map(name => ({ id: allowed.get(name).id }));
}
