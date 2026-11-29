import java.io.*;
import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String[] RC = br.readLine().split(" ");
        int R = Integer.parseInt(RC[0]);
        int C = Integer.parseInt(RC[1]);

        Deque<int[]> queue = new ArrayDeque<>();
        Deque<int[]> fires = new ArrayDeque<>();
        boolean[][] visited = new boolean[R][C];
        char[][] mat = new char[R][C];
        for (int i = 0; i < R; i++) {
            String row = br.readLine();
            for (int j = 0; j < C; j++) {
                char ch = row.charAt(j);
                mat[i][j] = ch;
                if (ch == 'J') {
                    visited[i][j] = true;
                    queue.offer(new int[]{i, j, 1});
                }
                if (ch == 'F') {
                    fires.offer(new int[]{i, j, 1});
                }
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
            while (!fires.isEmpty() && fires.peek()[2] == turn) {
                int[] fire = fires.poll();
                for (int[] d : delta) {
                    int nextRow = fire[0] + d[0];
                    int nextCol = fire[1] + d[1];
                    if (nextRow < 0 || nextRow >= R || nextCol < 0 || nextCol >= C) continue;
                    if (mat[nextRow][nextCol] == '#' || mat[nextRow][nextCol] == 'F') continue;
                    mat[nextRow][nextCol] = 'F';
                    fires.offer(new int[]{nextRow, nextCol, fire[2] + 1});
                }
            }

//            System.out.printf("[turn %d 불]%n", turn);

            while (!queue.isEmpty() && queue.peek()[2] == turn) {
                int[] curr = queue.poll();
                if (curr[0] == 0 || curr[0] == R - 1 || curr[1] == 0 || curr[1] == C - 1) {
                    System.out.println(curr[2]);
                    return;
                }
                for (int[] d : delta) {
                    int nextRow = curr[0] + d[0];
                    int nextCol = curr[1] + d[1];
                    if (nextRow < 0 || nextRow >= R || nextCol < 0 || nextCol >= C) continue;
                    if (mat[nextRow][nextCol] == '#' || mat[nextRow][nextCol] == 'F') continue;
                    if (visited[nextRow][nextCol]) continue;
//                    if (nextRow == 0 || nextRow == R - 1 || nextCol == 0 || nextCol == C - 1) {
//                        System.out.printf("J가 (%d,%d)에 도착!%n", nextRow, nextCol);
//                        System.out.println(curr[2] + 1);
//                        return;
//                    }
                    visited[nextRow][nextCol] = true;
                    mat[nextRow][nextCol] = 'J';
                    queue.offer(new int[]{nextRow, nextCol, curr[2] + 1});
                }
            }

            turn += 1;
        }

        System.out.println("IMPOSSIBLE");
    }
}
