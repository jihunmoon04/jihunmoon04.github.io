// 강의자료 p.20: 바이트를 하나씩 읽어 숫자로 출력한다.
import java.io.FileInputStream;
import java.io.IOException;

public class FileInputStreamDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/sample-bytes.bin";
        try (FileInputStream fis = new FileInputStream(path)) {
            // 0~255와 EOF인 -1을 구별하기 위해 int로 받는다.
            int value;
            while ((value = fis.read()) != -1) System.out.println(value);
        }
        System.out.println("ByteStreamFile is read and printed");
    }
}
