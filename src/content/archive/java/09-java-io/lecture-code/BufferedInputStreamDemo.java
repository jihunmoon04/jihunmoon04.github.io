// 강의자료 p.23: 버퍼를 연결하여 바이트를 읽는다.
import java.io.BufferedInputStream;
import java.io.FileInputStream;
import java.io.IOException;

public class BufferedInputStreamDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/sample-bytes.bin";
        // 파일에서 읽은 바이트를 버퍼에 보관한다.
        try (BufferedInputStream bis = new BufferedInputStream(new FileInputStream(path))) {
            // 한 바이트의 값 또는 EOF인 -1을 읽는다.
            int value;
            while ((value = bis.read()) != -1) System.out.println(value);
        }
        System.out.println("ByteStreamFile is read and printed");
    }
}
