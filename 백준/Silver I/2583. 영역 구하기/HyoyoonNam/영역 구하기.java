import java.util.*; import java.io.*;
// 자동 포함: java.util.*, java.io.*

// step 1. 직사각형을 bfs로 채운다.
// step 2. 빈 영역을 bfs로 센다.
class Solution {
    
    static final boolean DEBUG_MODE = false;
    
    public String[] solution(int m, int n, int k, int[][] rects) {
        int count = 0;
        List<Integer> list = new ArrayList<>();
        String[] answer = new String[2];

        int[][] mat = new int[m][n];

        // step 1
		for (int i = 0; i < k; i++) {
            int[] rect = rects[i];
            int x1 = rect[0], y1 = rect[1];
            int x2 = rect[2], y2 = rect[3];
            // error: y2, x2는 꼭짓점의 좌표이므로 등호로 포함하면 안 된다.
            for (int row = y1; row < y2; row++) {
                for (int col = x1; col < x2; col++) {
                    mat[row][col] = 1;
                }
            }
        }

        int[][] delta = {
            {1, 0},
            {-1, 0},
            {0, 1},
            {0, -1}
        };
        boolean[][] visited = new boolean[m][n];
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (mat[i][j] == 1) continue;
                if (visited[i][j]) continue;
                print("start=(%d, %d)%n", i, j);

                count += 1;
                int size = 1;
                Deque<int[]> queue = new ArrayDeque<>();
                // {row, col}
                queue.offer(new int[]{i, j});
                visited[i][j] = true;
                while (!queue.isEmpty()) {
                    int[] curr = queue.poll();
                    for (int[] d : delta) {
                        int nextRow = curr[0] + d[0];
                        int nextCol = curr[1] + d[1];
                        if (nextRow < 0 || nextRow >= m || nextCol < 0 || nextCol >= n) continue;
                        if (mat[nextRow][nextCol] == 1) continue;
                        if (visited[nextRow][nextCol]) continue;
                        print("  (%d, %d)%n", nextRow, nextCol);

                        visited[nextRow][nextCol] = true;
                        size += 1;
                        queue.offer(new int[]{nextRow, nextCol});
                    }
                }

                // size
                list.add(size);
            }
        }

        Collections.sort(list);
        answer[0] = String.valueOf(count);
        StringBuilder sb = new StringBuilder();
        for (Integer size : list) {
            sb.append(size).append(' ');
        }
        answer[1] = sb.toString().strip();
        
        return answer;
    }

    static void print(String format, Object... args) {
        if (DEBUG_MODE) System.out.printf(format, args);
    }
}


// ---- 입출력 코드 ----
public class Main {
    static byte[] __cib_d;
    static int __cib_p, __cib_n;
    static RuntimeException __cib_fail() { return new RuntimeException("__cib_input"); }
    static boolean __cib_ws(byte c) { return c == ' ' || c == '\n' || c == '\r' || c == '\t'; }
    static boolean __cib_more() {
        while (__cib_p < __cib_n && __cib_ws(__cib_d[__cib_p])) __cib_p++;
        return __cib_p < __cib_n;
    }
    static String __cib_tok() {
        if (!__cib_more()) throw __cib_fail();
        int s = __cib_p;
        while (__cib_p < __cib_n && !__cib_ws(__cib_d[__cib_p])) __cib_p++;
        return new String(__cib_d, s, __cib_p - s, java.nio.charset.StandardCharsets.UTF_8);
    }
    static long __cib_ll() {
        if (!__cib_more()) throw __cib_fail();
        boolean neg = false;
        if (__cib_d[__cib_p] == '-' || __cib_d[__cib_p] == '+') neg = __cib_d[__cib_p++] == '-';
        if (__cib_p >= __cib_n || __cib_ws(__cib_d[__cib_p])) throw __cib_fail();
        long v = 0;
        while (__cib_p < __cib_n && !__cib_ws(__cib_d[__cib_p])) {
            int c = __cib_d[__cib_p++] - '0';
            if (c < 0 || c > 9) throw __cib_fail();
            v = v * 10 - c;
        }
        return neg ? v : -v;
    }
    static int __cib_int() { return (int) __cib_ll(); }
    static double __cib_dbl() { return Double.parseDouble(__cib_tok()); }
    static void __cib_nl() {
        if (__cib_p > 0 && __cib_d[__cib_p - 1] != '\n') {
            while (__cib_p < __cib_n && __cib_d[__cib_p] != '\n') __cib_p++;
            if (__cib_p < __cib_n) __cib_p++;
        }
        for (;;) {
            int q = __cib_p;
            while (q < __cib_n && __cib_d[q] != '\n' && __cib_ws(__cib_d[q])) q++;
            if (q < __cib_n && __cib_d[q] == '\n') __cib_p = q + 1;
            else break;
        }
    }
    static String __cib_line() {
        if (__cib_p >= __cib_n) throw __cib_fail();
        int e = __cib_p;
        while (e < __cib_n && __cib_d[e] != '\n') e++;
        String s = new String(__cib_d, __cib_p, e - __cib_p, java.nio.charset.StandardCharsets.UTF_8);
        __cib_p = e;
        return s.trim();
    }
    static String[] __cib_rest() {
        String s = __cib_line();
        return s.isEmpty() ? new String[0] : s.split("\\s+");
    }
    static boolean __cib_has() {
        int q = __cib_p;
        while (q < __cib_n && __cib_ws(__cib_d[q])) q++;
        return q < __cib_n;
    }

    public static void main(String[] __cib_a) throws Exception {
        java.io.InputStream __cib_in = System.in;
        java.io.ByteArrayOutputStream __cib_b = new java.io.ByteArrayOutputStream();
        byte[] __cib_buf = new byte[1 << 16];
        int __cib_k0;
        while ((__cib_k0 = __cib_in.read(__cib_buf)) > 0) __cib_b.write(__cib_buf, 0, __cib_k0);
        __cib_d = __cib_b.toByteArray();
        __cib_n = __cib_d.length;
        StringBuilder __cib_o = new StringBuilder();
        int __cib_cases = 0;
        {
            int __cib_v0 = 0;
            int __cib_v1 = 0;
            int __cib_v2 = 0;
            int[][] __cib_v3 = null;
            try {
                __cib_v0 = __cib_int();
                __cib_v1 = __cib_int();
                __cib_v2 = __cib_int();
                __cib_v3 = new int[(int) (__cib_v2)][(int) (4)]; for (int[] __cib_r : __cib_v3) for (int __cib_j = 0; __cib_j < __cib_r.length; __cib_j++) __cib_r[__cib_j] = __cib_int();
            } catch (RuntimeException __cib_e) {
                throw __cib_fail();
            }
            String[] __cib_r = new Solution().solution(__cib_v0, __cib_v1, __cib_v2, __cib_v3);
            if (__cib_cases++ > 0) __cib_o.append('\n');
            for (int __cib_j = 0; __cib_j < __cib_r.length; __cib_j++) {
                if (__cib_j > 0) __cib_o.append("\n");
                __cib_o.append(__cib_r[__cib_j]);
            }
        }
        if (__cib_cases > 0) __cib_o.append('\n');
        System.out.print(__cib_o);
        System.out.flush();
    }
}
