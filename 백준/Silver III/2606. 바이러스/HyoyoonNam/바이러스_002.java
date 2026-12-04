import java.io.*;
import java.util.*;

public class Main {

    static int answer = 0;
    static boolean[] visited;
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int N = Integer.parseInt(br.readLine());
        int M = Integer.parseInt(br.readLine());
        visited = new boolean[N + 1];

        List<List<Integer>> adj = new ArrayList<>(N + 1);
        for (int i = 0; i <= N; i++) adj.add(new ArrayList<>());
        for (int i = 1; i <= M; i++) {
            StringTokenizer st = new StringTokenizer(br.readLine());
            int v1 = Integer.parseInt(st.nextToken());
            int v2 = Integer.parseInt(st.nextToken());
            adj.get(v1).add(v2);
            adj.get(v2).add(v1);
        }

        visited[1] = true;
        dfs(1, adj);
        System.out.println(answer);
    }

    static void dfs(Integer curr, List<List<Integer>> adj) {
        // System.out.println("=== 감염원 " + curr + " ===");
        List<Integer> adjVertex = adj.get(curr);
        for (int next : adjVertex) {
            if (visited[next]) continue;
            // System.out.printf("%d 감염됨!%n", next);
            visited[next] = true;
            answer++;
            dfs(next, adj);
        }
    }
}
