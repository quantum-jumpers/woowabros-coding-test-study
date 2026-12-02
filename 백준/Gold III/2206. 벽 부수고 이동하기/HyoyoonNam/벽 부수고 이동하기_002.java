import java.util.*; import java.io.*;
// vertex에 대한 정의: 어떤 한 좌표(row, col)에는 벽을 부순 뒤에 방문 했을 수도, 그렇지 않을 수도 있다.
// 즉, 물리적 요소 뿐 아니라 논리적 요소까지 결합되어야 한 정점이다.
class Solution {

    // [row][col][break]
    // [1][1][0] = true <- (1,1)에 부순 적 없는 상태로 방문
    // [1][1][1] = true <- (1,1)에 부순 적 있는 상태로 방문
    static boolean[][][] visited;
    static int[][] delta = {
        {1, 0}, {-1, 0}, {0, 1}, {0, -1}
    };
    static int[] end;
    public int solution(int n, int m, char[][] board) {
        visited = new boolean[n][m][2];
        end = new int[]{n - 1, m - 1};
    
        // {row, col, break, dist}
		Deque<int[]> queue = new ArrayDeque<>();
        queue.offer(new int[]{0, 0, 0, 1});
		visited[0][0][0] = true;
		while (!queue.isEmpty()) {
            int[] curr = queue.poll();
            if (curr[0] == end[0] && curr[1] == end[1]) return curr[3];
            for (int[] d : delta) {
                int nextRow = curr[0] + d[0];
                int nextCol = curr[1] + d[1];

                if (nextRow < 0 || nextRow >= n || nextCol < 0 || nextCol >= m) continue;
                // already break a wall
            	if (curr[2] == 1) {
                	if (visited[nextRow][nextCol][1]) continue;
                    if (board[nextRow][nextCol] == '1') continue; // 더 이상 부술 수 없다.
                    visited[nextRow][nextCol][1] = true;
                    queue.offer(new int[]{nextRow, nextCol, 1, curr[3] + 1});
                    continue;
                }
                if (board[nextRow][nextCol] == '0') {
                    if (visited[nextRow][nextCol][0]) continue;
                    visited[nextRow][nextCol][0] = true;
                    queue.offer(new int[]{nextRow, nextCol, curr[2], curr[3] + 1});
                    continue;
                }
                if (board[nextRow][nextCol] == '1') {
                    if (visited[nextRow][nextCol][1]) continue;
                    visited[nextRow][nextCol][1] = true;
                    queue.offer(new int[]{nextRow, nextCol, 1, curr[3] + 1});
                }
            }
        }
        
        return -1;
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
