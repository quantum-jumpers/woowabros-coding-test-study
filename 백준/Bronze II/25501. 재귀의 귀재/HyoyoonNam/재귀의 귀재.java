import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int N = Integer.parseInt(br.readLine());
        StringBuilder sb = new StringBuilder();
        while (N-- > 0) {
            String s = br.readLine();
            int[] result = isPalindrome(s);
            sb.append(result[0]).append(' ').append(result[1]).append('\n');
        }

        System.out.println(sb.toString());
    }

    static int[] isPalindrome(String s){
        int[] result = recursion(s, 0, s.length() - 1, 1);
        return new int[]{result[0], result[1]};
    }

    static int[] recursion(String s, int l, int r, int depth){
        if(l >= r) return new int[]{1, depth};
        else if(s.charAt(l) != s.charAt(r)) return new int[]{0, depth};
        else return recursion(s, l+1, r-1, depth + 1);
    }
}
