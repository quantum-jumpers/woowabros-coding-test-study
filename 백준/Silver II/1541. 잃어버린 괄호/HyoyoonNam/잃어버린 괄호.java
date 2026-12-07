import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String line = br.readLine();
        StringBuilder sb = new StringBuilder();
        Stack<Integer> S1 = new Stack<>();
        Stack<Character> S2 = new Stack<>();
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '-' || c == '+') {
                S1.push(Integer.parseInt(sb.toString()));
                sb = new StringBuilder();
                S2.push(c);
            } else {
                sb.append(String.valueOf(c));
            }
        }
        S1.push(Integer.parseInt(sb.toString()));

        int answer = 0;
        while (!S1.isEmpty()) {
            int sum = S1.pop();
            if (S1.isEmpty()) {
                answer += sum;
                break;
            }
            while (!S2.isEmpty() && S2.peek() == '+') {
                sum += S1.pop();
                S2.pop();
            }
            if (!S2.isEmpty() && S2.peek() == '-') {
                answer -= sum;
                S2.pop();
            } else {
                answer += sum;
            }
            sum = 0;
        }

        System.out.println(answer);

        /*
        System.out.printf("%d", S1.pop());
        while (!S1.isEmpty()) {
            Integer num = S1.pop();
            Character flag = S2.pop();
            System.out.printf("%s%d", flag, num);
        }
         */
    }
}
