// 강의자료 p.27: 기본 자료형을 정해진 순서로 저장한다.
import java.io.DataOutputStream;
import java.io.FileOutputStream;
import java.io.IOException;

public class DataOutputStreamDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/typed-output.bin";
        // 기본 자료형을 정해진 바이트 형식으로 기록한다.
        try (DataOutputStream dos = new DataOutputStream(new FileOutputStream(path))) {
            // 읽는 쪽도 아래에 나오는 자료형의 순서대로 호출한다.
            dos.writeBoolean(false);
            dos.writeByte(Byte.MAX_VALUE);
            dos.writeChar('A');
            dos.writeDouble(Double.MAX_VALUE);
            dos.writeFloat(Float.MAX_VALUE);
            dos.writeInt(Integer.MAX_VALUE);
            dos.writeLong(Long.MAX_VALUE);
            dos.writeShort(Short.MAX_VALUE);
        }
        System.out.println("Written: " + path);
    }
}
