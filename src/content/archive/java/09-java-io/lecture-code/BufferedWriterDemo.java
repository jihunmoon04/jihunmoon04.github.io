// 강의자료 p.13: 문자 출력 스트림에 버퍼를 연결한다.
import java.io.BufferedWriter;
import java.io.FileWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class BufferedWriterDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/buffered-writer-output.txt";
        String source = "Buffered Writer \nDemonstration";
        char[] chars = new char[source.length()];
        source.getChars(0, source.length(), chars, 0);
        // FileWriter를 감싸 작은 쓰기 요청을 모을 수 있게 한다.
        try (BufferedWriter bw = new BufferedWriter(new FileWriter(path, StandardCharsets.UTF_8))) {
            // 문자 배열을 전달한다. 바깥 Writer를 닫을 때 남은 내용도 기록된다.
            bw.write(chars);
        }
        System.out.println("Written: " + path);
    }
}
