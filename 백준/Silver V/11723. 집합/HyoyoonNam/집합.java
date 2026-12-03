import java.io.*;
import java.util.*;

public class Main {

    static final Set<Integer> ALL = new HashSet<>();
    static {
        for (int i = 1; i <= 20; i++) ALL.add(i);
    }
    public static void main(String[] args) throws IOException {
        StringBuilder sb = new StringBuilder();
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int M = Integer.parseInt(br.readLine());

        Set<Integer> set = new HashSet<>();
        while (M-- > 0) {
            StringTokenizer st = new StringTokenizer(br.readLine());
            String op = st.nextToken();
            if (op.equals("all")) {
                set.addAll(ALL);
                continue;
            }
            if (op.equals("empty")) {
                set.clear();
                continue;
            }

            int x = Integer.parseInt(st.nextToken());
            if (op.equals("add")) {
                set.add(x);
                continue;
            }

            boolean hasX = set.contains(x);
            if (op.equals("remove")) {
                if (hasX) set.remove(x);
            } else if (op.equals("check")) {
                if (hasX) sb.append('1').append('\n');
                else sb.append('0').append('\n');
            } else if (op.equals("toggle")) {
                if (hasX) set.remove(x);
                else set.add(x);
            }
        }

        System.out.println(sb.toString());
    }
}
