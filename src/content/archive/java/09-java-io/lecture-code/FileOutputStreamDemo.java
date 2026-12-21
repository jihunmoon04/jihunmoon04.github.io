// 강의자료 p.19: 바이트 0~4를 파일에 쓴다.
import java.io.FileOutputStream;
import java.io.IOException;

public class FileOutputStreamDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/bytes-output.bin";
        // 기본 생성 방식은 기존 파일을 덮어쓴다.
        try (FileOutputStream fos = new FileOutputStream(path)) {
            // write(int)는 값의 하위 8비트만 한 바이트로 보낸다.
            for (int i = 0; i < 5; i++) fos.write(i);
        }
        System.out.println("ByteStreamFile is created: " + path);
    }
}
