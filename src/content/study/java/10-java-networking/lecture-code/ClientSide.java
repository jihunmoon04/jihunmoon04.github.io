// 강의자료 p.21
import java.io.DataInputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;

public class ClientSide {
    public static void main(String[] args) throws IOException {
        String host = args.length > 0 ? args[0] : "127.0.0.1";
        int port = args.length > 1 ? Integer.parseInt(args[1]) : 5000;
        try (Socket client = new Socket()) {
            // 서버 주소와 포트에 연결한다.
            client.connect(new InetSocketAddress(host, port), 5000);
            // 연결 후 소켓에서 읽을 때 적용할 시간 제한을 설정한다.
            client.setSoTimeout(5000);
            try (DataInputStream input = new DataInputStream(client.getInputStream())) {
                // 서버가 보낸 형식과 개수에 맞춰 정수를 열 번 읽는다.
                for (int i = 0; i < 10; i++) {
                    System.out.println("data from server " + input.readInt());
                }
            }
        }
    }
}
