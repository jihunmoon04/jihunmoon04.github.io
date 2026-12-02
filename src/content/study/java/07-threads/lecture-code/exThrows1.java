// 7강 강의자료 4쪽
import java.io.IOException;

public class exThrows1 {
    // 읽기에서 발생할 수 있는 검사 예외를 이 메서드가 전파한다고 선언한다.
    public static void main(String[] args) throws IOException {
        System.out.print("MunJa...? ");
        System.out.flush(); // flush the console buffer

        int ch = System.in.read();
        // -1은 읽을 바이트가 남지 않았다는 뜻이다.
        if (ch != -1) {
            System.out.println((char) ch);
        }
    }
}
