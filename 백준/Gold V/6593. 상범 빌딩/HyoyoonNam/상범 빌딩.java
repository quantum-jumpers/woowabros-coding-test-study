// Time taken to solve: 35m 41s

import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));

        while (true) {
            String temp = br.readLine();
            // System.out.println("line=" + temp);
            StringTokenizer st = new StringTokenizer(temp);
            int L = Integer.parseInt(st.nextToken()),
                R = Integer.parseInt(st.nextToken()),
                C = Integer.parseInt(st.nextToken());
            if (L == 0 && R == 0 && C == 0) break;
    		char[][][] mat = new char[R][C][L];
    
            // {row, col, height, move}
            int[] start = new int[4];
            for (int height = 0; height < L; height++) {
                for (int row = 0; row < R; row++) {
                    String line = br.readLine();
                    for (int col = 0; col < C; col++) {
                        char ch = line.charAt(col);
                        mat[row][col][height] = ch;
                        if (ch == 'S') {
                            start[0] = row;
                            start[1] = col;
                            start[2] = height;
                            start[3] = 0;
                        }
                    }
                }
                br.readLine();
            }
    
            int[][] delta = {
                {1, 0, 0}, {-1, 0, 0},
                {0, 1, 0}, {0, -1, 0},
                {0, 0, 1}, {0, 0, -1}
            };
    
            boolean[][][] visited = new boolean[R][C][L];
            Deque<int[]> queue = new ArrayDeque<>();
            queue.offer(start);
            boolean found = false;
            while (!queue.isEmpty()) {
                int[] curr = queue.poll();
                if (mat[curr[0]][curr[1]][curr[2]] == 'E') {
                    System.out.printf("Escaped in %d minute(s).%n", curr[3]);
                    found = true;
                    break;
                }
    
                for (int[] d : delta) {
                    int nextRow = curr[0] + d[0];
                    int nextCol = curr[1] + d[1];
                    int nextHeight = curr[2] + d[2];
                    if (nextRow < 0 || nextRow >= R ||
                        nextCol < 0 || nextCol >= C ||
                        nextHeight < 0 || nextHeight >= L) {
                        continue;
                        }
                    if (visited[nextRow][nextCol][nextHeight]) continue;
                    if (mat[nextRow][nextCol][nextHeight] == '#') continue;
    
                    visited[nextRow][nextCol][nextHeight] = true;
                    queue.offer(new int[]{nextRow, nextCol, nextHeight, curr[3] + 1});
                }
            }
    
            if (!found) System.out.println("Trapped!");
        }
    }
}
