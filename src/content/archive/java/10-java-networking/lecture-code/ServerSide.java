// 강의자료 p.20
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;

public class ServerSide {
    public static void main(String[] args) throws IOException {
        int port = args.length > 0 ? Integer.parseInt(args[0]) : 5000;
        // 같은 PC에서만 연결할 수 있도록 루프백 주소에 바인딩한다.
        try (ServerSocket server = new ServerSocket(port, 50, InetAddress.getByName("127.0.0.1"))) {
            System.out.println("서버 대기 중: 127.0.0.1:" + server.getLocalPort());
            while (true) {
                // 접속을 기다리고 이 클라이언트와 통신할 소켓을 받는다.
                Socket client = server.accept();
                try (client; DataOutputStream output = new DataOutputStream(client.getOutputStream())) {
                    for (int value = 1; value <= 10; value++) {
                        // 정수 하나를 4바이트로 보낸다.
                        output.writeInt(value);
                    }
                } catch (IOException e) {
                    System.err.println("전송 실패: " + e.getMessage());
                }
            }
        }
    }
}
