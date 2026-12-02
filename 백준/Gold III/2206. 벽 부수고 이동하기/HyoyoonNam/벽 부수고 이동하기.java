import java.util.*; import java.io.*;
/*
0100
1110
1000
0000
0111
0000
 */
/*
0111
1111
1111
1110
 */
/*
case 1. 벽을 무조건 부숴야 되는 경우: -1 출력할 위기에서 하나 부수면 탈출이 가능한 경우
case 2. 벽을 무조건 부수지 않아야 하는 경우: 부숴봤자 여전히 -1인 경우
case 3. 탐색 필요: 어차피 탈출은 되는데 벽 하나 부숴서 최단 경로가 되는 경우
 */
class Solution {

    static final boolean DEBUG_MODE = false;
    static final int[][] delta = {
        {1, 0}, {-1, 0}, {0, 1}, {0, -1}
    };
    static boolean[][][] visited;
    
    public int solution(int n, int m, char[][] board) {
        visited = new boolean[n][m][2];
        Deque<int[]> queue = new ArrayDeque<>();
        // {row, col, breakWall_boolean, move}
        queue.offer(new int[]{0, 0, 0, 1});

        while (!queue.isEmpty()) {
            int[] curr = queue.poll();
            print("now=(%d, %d)%n", curr[0], curr[1]);
            if (curr[0] == n - 1 && curr[1] == m - 1) {
                return curr[3];
            }
            for (int[] d : delta) {
                int nextRow = curr[0] + d[0];
                int nextCol = curr[1] + d[1];
                if (nextRow < 0 || nextRow >= n || nextCol < 0 || nextCol >= m) continue;
                // 원래는 여기서 visited 처리를 하는데, 벽인 경우랑 분기로 처리해야 되어서 line 58로 옮김
                //if (visited[nextRow][nextCol]) continue;
                if (board[nextRow][nextCol] == '1') {
                    if (curr[2] == 1) {
                        print("(%d, %d) 벽에 막힘!%n", nextRow, nextCol);
                        continue; // if alredy break
                    }
                    if (visited[nextRow][nextCol][1]) continue;
                    visited[nextRow][nextCol][1] = true;
                    print("(%d, %d) 부숨!%n", nextRow, nextCol);
                    queue.offer(new int[]{nextRow, nextCol, 1, curr[3] + 1});
                    continue;
                }

                if (visited[nextRow][nextCol][curr[2]]) continue;
                visited[nextRow][nextCol][curr[2]] = true;
                queue.offer(new int[]{nextRow, nextCol, curr[2], curr[3] + 1});
            }
        }
        
        return -1;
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
            char[][] __cib_v2 = null;
            try {
                __cib_v0 = __cib_int();
                __cib_v1 = __cib_int();
                __cib_v2 = new char[(int) (__cib_v0)][]; for (int __cib_i = 0; __cib_i < __cib_v2.length; __cib_i++) __cib_v2[__cib_i] = __cib_tok().toCharArray();
            } catch (RuntimeException __cib_e) {
                throw __cib_fail();
            }
            int __cib_r = new Solution().solution(__cib_v0, __cib_v1, __cib_v2);
            if (__cib_cases++ > 0) __cib_o.append('\n');
            __cib_o.append(__cib_r);
        }
        if (__cib_cases > 0) __cib_o.append('\n');
        System.out.print(__cib_o);
        System.out.flush();
    }
}
