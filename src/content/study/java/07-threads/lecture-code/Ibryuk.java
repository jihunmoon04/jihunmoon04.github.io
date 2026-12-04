// 7강 강의자료 7~9쪽 — BufferedReader와 try-catch 반복 검증으로 문자열·문자·정수·실수 입력 도우미 구현
import java.io.BufferedReader;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;

public class Ibryuk {
    private static final BufferedReader INPUT =
            new BufferedReader(new InputStreamReader(System.in));

    public static String munJaYul(String msg) {
        System.out.print(msg);
        System.out.flush();
        return readString();
    }

    public static char munJa(String msg) {
        String line = munJaYul(msg);
        return line.isEmpty() ? 'a' : line.charAt(0);
    }

    public static int jungSoo(String msg) {
        System.out.print(msg);
        System.out.flush();
        while (true) {
            try {
                return Integer.parseInt(readString().trim());
            // 문자열의 숫자 변환에 실패했으므로 다시 입력받는다.
            } catch (NumberFormatException e) {
                System.out.println("JungSooRul IbRyuk!");
            }
        }
    }

    public static double silSoo(String msg) {
        System.out.print(msg);
        System.out.flush();
        while (true) {
            try {
                return Double.parseDouble(readString().trim());
            } catch (NumberFormatException e) {
                System.out.println("SilSooRul IbRyuk!");
            }
        }
    }

    public static String readString() {
        try {
            String line = INPUT.readLine();
            if (line == null) {
                throw new EOFException("입력이 끝났습니다.");
            }
            return line;
        // 입력 장치 또는 스트림에서 발생한 오류를 여기서 처리한다.
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
