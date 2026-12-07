import java.io.*;
import java.util.*;

// 1번이 사장이다.
// 1번의 상사는 -1이다.
// 직속 상사의 번호는 자신의 번호보다 작다.
public class Main {

    static boolean[] visited;
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int N = Integer.parseInt(st.nextToken());
        int M = Integer.parseInt(st.nextToken());
        visited = new boolean[N + 1];
        // i번 직원의 직속 부하들을 가진다.
        List<List<Integer>> adj = new ArrayList<>(N + 1);
        for (int i = 0; i <= N; i++) adj.add(new ArrayList<>());

        // 칭찬받은 리스트
        st = new StringTokenizer(br.readLine());
        int[] cong = new int[N + 1];
        for (int i = 1; i <= N; i++) cong[i] = Integer.parseInt(st.nextToken());

        for (int i = 2; i <= N; i++) {
            int parent = cong[i];
            adj.get(parent).add(i);
        }

        int[] answer = new int[N + 1];
        for (int i = 1; i <= M; i++) {
            st = new StringTokenizer(br.readLine());
            int e = Integer.parseInt(st.nextToken());
            int w = Integer.parseInt(st.nextToken());
            answer[e] += w;
//            System.out.printf("<%d번을 %d만큼 칭찬한다>%n", e, w);

            // O(N * M)의 원인
//            dfs(e, w, adj, answer);
        }

        dfs(1, 0, adj, answer);

        StringBuilder sb = new StringBuilder(2 * N);
        for (int i = 1; i <= N; i++) sb.append(answer[i]).append(' ');
        System.out.println(sb.toString());
    }

    static void dfs(int curr, int weight, List<List<Integer>> adj, int[] answer) {
        answer[curr] += weight;

        List<Integer> children = adj.get(curr);
//        System.out.printf("  <%d번의 자식들을 칭찬한다>%n", curr);
        for (int c : children) {
//            answer[c] += weight;
//            System.out.printf("    %d번이 %d만큼 칭찬 받음%n", c, weight);
            // 부모의 누적 칭찬을 전달
            dfs(c, answer[curr], adj, answer);
        }
    }
}
