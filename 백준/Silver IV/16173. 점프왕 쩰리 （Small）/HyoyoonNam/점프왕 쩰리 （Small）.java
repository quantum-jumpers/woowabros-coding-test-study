import java.io.*;
import java.util.*;

// 나가는 게 막히는 게 아니라, 패배 처리.
// 지정된 칸 수만큼 '무조건' 움직여야 된다.
// sol 1. bfs
public class Main {

    static final String REACHED = "HaruHaru";
    static final String UN_REACHED = "Hing";
    
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
		final int N = Integer.parseInt(br.readLine());
        final int[][] mat = new int[N][N];
        for (int i = 0; i < N; i++) {
            StringTokenizer st = new StringTokenizer(br.readLine());
            for (int j = 0; j < N; j++) {
                mat[i][j] = Integer.parseInt(st.nextToken());
            }
        }
        final int[][] delta = {
            {1, 0}, {0, 1}
        };
        final boolean[][] visited = new boolean[N][N];
        final int[] start = {0, 0};
        final int[] end = {N - 1, N - 1};

		Deque<int[]> Q = new ArrayDeque<>();
        visited[start[0]][start[1]] = true;
        Q.offer(start);

        while (!Q.isEmpty()) {
            int[] curr = Q.poll();
            if (curr[0] == end[0] && curr[1] == end[1]) {
                System.out.println(REACHED);
                return;
            }

            int jump = mat[curr[0]][curr[1]];
            for (int[] d : delta) {
                int nextRow = curr[0] + d[0] * jump;
                int nextCol = curr[1] + d[1] * jump;
                if (nextRow >= N || nextCol >= N) continue;
                if (visited[nextRow][nextCol]) continue;

                visited[nextRow][nextCol] = true;
                Q.offer(new int[]{nextRow, nextCol});
            }
        }

        System.out.println(UN_REACHED);
    }
}
