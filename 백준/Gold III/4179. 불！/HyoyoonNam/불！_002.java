import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int R = Integer.parseInt(st.nextToken());
        int C = Integer.parseInt(st.nextToken());

        char[][] mat = new char[R][C];
        for (int i = 0; i < R; i++) {
            String row = br.readLine();
            for (int j = 0; j < C; j++) {
                mat[i][j] = row.charAt(j);
            }
        }

        boolean[][] visited = new boolean[R][C];
        // {row, col, dist}
        Deque<int[]> queue = new ArrayDeque<>();
        // {row, col, turn}
        Deque<int[]> fire = new ArrayDeque<>();
        for (int i = 0; i < R; i++) {
            for (int j = 0; j < C; j++) {
                if (mat[i][j] == '#') continue;
                if (mat[i][j] == 'J') {
                    queue.offer(new int[]{i, j, 1});
                    visited[i][j] = true;
                }
                if (mat[i][j] == 'F') fire.offer(new int[]{i, j, 1});
            }
        }

        int[][] delta = {
                {1, 0},
                {-1, 0},
                {0, 1},
                {0, -1}
        };

        int turn = 1;
        while (!queue.isEmpty()) {
            while (!fire.isEmpty() && fire.peek()[2] == turn) {
                int[] f = fire.poll();
//                mat[f[0]][f[1]] = 'F';

                for (int[] d : delta) {
                    int nextRow = f[0] + d[0];
                    int nextCol = f[1] + d[1];
                    if (nextRow < 0 || nextRow >= R) continue;
                    if (nextCol < 0 || nextCol >= C) continue;
                    if (mat[nextRow][nextCol] == '#') continue;
                    if (mat[nextRow][nextCol] == 'F') continue;

                    mat[nextRow][nextCol] = 'F';
                    fire.offer(new int[]{nextRow, nextCol, f[2] + 1});
                }
            }

            while (!queue.isEmpty() && queue.peek()[2] == turn) {
                int[] curr = queue.poll();
                if (isEnd(curr, R, C)) {
                    System.out.println(curr[2]);
                    return;
                }

                for (int[] d : delta) {
                    int nextRow = curr[0] + d[0];
                    int nextCol = curr[1] + d[1];
                    if (nextRow < 0 || nextRow >= R) continue;
                    if (nextCol < 0 || nextCol >= C) continue;
                    if (mat[nextRow][nextCol] == '#') continue;
                    if (mat[nextRow][nextCol] == 'F') continue;
                    if (visited[nextRow][nextCol]) continue;

                    visited[nextRow][nextCol] = true;
                    mat[nextRow][nextCol] = 'J';
                    queue.offer(new int[]{nextRow, nextCol, curr[2] + 1});
                }
            }

            turn += 1;
        }

        System.out.println("IMPOSSIBLE");
    }

    static boolean isEnd(int[] curr, int R, int C) {
        return curr[0] == 0 || curr[0] == R - 1 || curr[1] == 0 || curr[1] == C - 1;
    }
}
