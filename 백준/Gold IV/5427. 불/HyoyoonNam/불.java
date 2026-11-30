import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int tc = Integer.parseInt(br.readLine());

        int[][] delta = {
                {1, 0},
                {-1, 0},
                {0, 1},
                {0, -1}
        };

        StringTokenizer st;
        while (tc-- > 0) {
            Deque<int[]> queue = new ArrayDeque<>();
            Deque<int[]> fires = new ArrayDeque<>();
            st = new StringTokenizer(br.readLine());
            int W = Integer.parseInt(st.nextToken());
            int H = Integer.parseInt(st.nextToken());
            boolean[][] visited = new boolean[H][W];
            char[][] mat = new char[H][W];

            int turn = 1;
            for (int i = 0; i < H; i++) {
                String row = br.readLine();
                for (int j = 0; j < W; j++) {
                    char ch = row.charAt(j);
                    mat[i][j] = ch;
                    if (ch == '@') {
                        queue.offer(new int[]{i, j, turn});
                        visited[i][j] = true; // added
                    }
                    if (ch == '*') fires.offer(new int[]{i, j, turn});
                }
            }

            boolean found = false;
            while (!queue.isEmpty()) {
                while (!fires.isEmpty() && fires.peek()[2] == turn) {
                    int[] curr = fires.poll();
                    for (int[] d : delta) {
                        int nextRow = curr[0] + d[0];
                        int nextCol = curr[1] + d[1];
                        if (nextRow < 0 || nextRow >= H || nextCol < 0 || nextCol >= W) continue;
                        if (mat[nextRow][nextCol] == '#' || mat[nextRow][nextCol] == '*') continue;
                        mat[nextRow][nextCol] = '*';
                        fires.offer(new int[]{nextRow, nextCol, curr[2] + 1});
                    }
                }

                while (!queue.isEmpty() && queue.peek()[2] == turn) {
                    int[] curr = queue.poll();
                    if (curr[0] == 0 || curr[0] == H - 1 || curr[1] == 0 || curr[1] == W - 1) {
                        System.out.println(curr[2]);
                        found = true;
                        break;
                    }
                    for (int[] d : delta) {
                        int nextRow = curr[0] + d[0];
                        int nextCol = curr[1] + d[1];
                        if (nextRow < 0 || nextRow >= H || nextCol < 0 || nextCol >= W) continue;
                        if (mat[nextRow][nextCol] == '#' || mat[nextRow][nextCol] == '*') continue;
                        if (visited[nextRow][nextCol]) continue;
                        visited[nextRow][nextCol] = true;
                        queue.offer(new int[]{nextRow, nextCol, curr[2] + 1});
                    }
                }
                if (found) break;
                turn += 1;
            }

            if (!found) System.out.println("IMPOSSIBLE");
        }
    }
}
