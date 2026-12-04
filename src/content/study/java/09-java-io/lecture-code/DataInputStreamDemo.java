// 강의자료 p.28: 기본 자료형을 쓴 순서와 같은 순서로 읽는다.
import java.io.DataInputStream;
import java.io.FileInputStream;
import java.io.IOException;

public class DataInputStreamDemo {
    public static void main(String[] args) throws IOException {
        String path = args.length > 0 ? args[0] : "data/sample-typed.bin";
        // 쓴 형식대로 바이트를 읽어 기본 자료형으로 되돌린다.
        try (DataInputStream dis = new DataInputStream(new FileInputStream(path))) {
            // 첫 번째 값은 boolean이다. 이어지는 값도 순서대로 읽는다.
            System.out.println("Boolean : " + dis.readBoolean());
            System.out.println("Byte.MAX_VALUE : " + dis.readByte());
            System.out.println("Character : " + dis.readChar());
            System.out.println("Double.MAX_VALUE : " + dis.readDouble());
            System.out.println("Float.MAX_VALUE : " + dis.readFloat());
            System.out.println("Integer.MAX_VALUE : " + dis.readInt());
            System.out.println("Long.MAX_VALUE : " + dis.readLong());
            System.out.println("Short.MAX_VALUE : " + dis.readShort());
        }
    }
}
