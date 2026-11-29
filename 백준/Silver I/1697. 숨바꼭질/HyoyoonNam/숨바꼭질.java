import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int N = sc.nextInt();
        int K = sc.nextInt();

        boolean[] visited = new boolean[100_000 + 1];
        // {position, totalTime}
        Deque<int[]> queue = new ArrayDeque<>();
        queue.offer(new int[]{N, 0});
        visited[N] = true;

        while (!queue.isEmpty()) {
            int[] curr = queue.poll();
            if (curr[0] == K) {
                System.out.println(curr[1]);
                return;
            }

            int[] nextPositions = next(curr[0]);
            for (int next : nextPositions) {
                if (next < 0 || next > 100_000) continue;
                if (visited[next]) continue;
                visited[next] = true;
                queue.offer(new int[]{next, curr[1] + 1});
            }
        }

        System.out.println(-1);
    }

    static int[] next(int curr) {
        return new int[]{curr - 1, curr + 1, curr * 2};
    }
}
