// 강의자료 p.10: 문자를 하나씩 읽고 EOF까지 출력한다.
import java.io.FileReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class FileReaderDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/sample.txt";
        // 쓰기 예제와 같은 문자셋으로 파일을 읽는다.
        try (FileReader fr = new FileReader(path, StandardCharsets.UTF_8)) {
            int ch;
            // EOF를 먼저 확인한 뒤 문자로 바꿔 출력한다.
            while ((ch = fr.read()) != -1) {
                System.out.print((char) ch);
            }
        }
    }
}
