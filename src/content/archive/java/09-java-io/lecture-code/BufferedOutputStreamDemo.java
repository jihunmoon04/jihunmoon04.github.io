// 강의자료 p.22: 버퍼를 연결하여 바이트 0~4를 쓴다.
import java.io.BufferedOutputStream;
import java.io.FileOutputStream;
import java.io.IOException;

public class BufferedOutputStreamDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/buffered-bytes-output.bin";
        // 파일 출력 스트림 위에서 바이트를 모아 전달한다.
        try (BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream(path))) {
            // 버퍼를 붙여도 한 번에 기록하는 값의 형식은 같다.
            for (int i = 0; i < 5; i++) bos.write(i);
        }
        System.out.println("ByteStreamFile is created: " + path);
    }
}
