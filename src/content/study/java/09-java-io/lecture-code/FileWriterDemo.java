// 강의자료 p.9: 문자 배열을 파일에 쓴다.
import java.io.FileWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class FileWriterDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/writer-output.txt";
        String source = "File Writer \nDemonstration";
        char[] chars = new char[source.length()];
        // 문자열의 전체 범위를 문자 배열에 복사한다.
        source.getChars(0, source.length(), chars, 0);
        // UTF-8로 기록하고 블록을 벗어나면 스트림을 닫는다.
        try (FileWriter fw = new FileWriter(path, StandardCharsets.UTF_8)) {
            fw.write(chars);
        }
        System.out.println("Written: " + path);
    }
}
