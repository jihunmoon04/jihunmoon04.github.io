// 강의자료 p.14: 한 줄씩 읽고 원본처럼 줄바꿈 없이 출력한다.
import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class BufferedReaderDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/sample.txt";
        // 파일 Reader를 감싸 줄 단위로 읽는다.
        try (BufferedReader br = new BufferedReader(new FileReader(path, StandardCharsets.UTF_8))) {
            String line;
            // 줄 끝은 문자열에서 빠지며, 더 읽을 줄이 없으면 null을 받는다.
            while ((line = br.readLine()) != null) {
                System.out.print(line);
            }
        }
        System.out.println();
    }
}
