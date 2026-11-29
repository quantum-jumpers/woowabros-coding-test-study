import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int N = Integer.parseInt(br.readLine());

        int[][] delta = {
                {-2, 1}, {-1, 2},
                {1, 2}, {2, 1},
                {2, -1}, {1, -2},
                {-1, -2}, {-2, -1}
        };

        while (N-- > 0) {
            StringTokenizer st;
            int L = Integer.parseInt(br.readLine());
            // {row, col, turn}
            Deque<int[]> queue = new ArrayDeque<>();
            boolean[][] visited = new boolean[L][L];
            st = new StringTokenizer(br.readLine());
            int[] start = {Integer.parseInt(st.nextToken()), Integer.parseInt(st.nextToken()), 0};
            st = new StringTokenizer(br.readLine());
            int[] end = {Integer.parseInt(st.nextToken()), Integer.parseInt(st.nextToken()), 0};

            queue.offer(start);
            while (!queue.isEmpty()) {
                int[] curr = queue.poll();
                if (curr[0] == end[0] && curr[1] == end[1]) {
                    System.out.println(curr[2]);
                    break;
                }

                for (int[] d : delta) {
                    int nextRow = curr[0] + d[0];
                    int nextCol = curr[1] + d[1];
                    if (nextRow < 0 || nextRow >= L || nextCol < 0 || nextCol >= L) continue;
                    if (visited[nextRow][nextCol]) continue;

                    visited[nextRow][nextCol] = true;
                    queue.offer(new int[]{nextRow, nextCol, curr[2] + 1});
                }
            }
        }
    }
}
