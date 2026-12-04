// 강의자료 p.30~31
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

public class ChatClient {
    public static void main(String[] args) throws IOException {
        String host = args.length > 0 ? args[0] : "127.0.0.1";
        int port = args.length > 1 ? Integer.parseInt(args[1]) : 5001;

        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), 5000);
            BufferedReader input = new BufferedReader(
                    new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
            PrintWriter output = new PrintWriter(socket.getOutputStream(), true, StandardCharsets.UTF_8);

            System.out.println("채팅 연결됨. 종료하려면 /quit를 입력하세요.");
            // 키보드 송신을 분리해 수신과 동시에 진행한다.
            Thread writer = new Thread(() -> sendMessages(socket, output), "chat-keyboard");
            // 서버가 연결을 끊으면 키보드 입력 대기 중에도 종료한다.
            writer.setDaemon(true);
            writer.start();

            String message;
            // 메인 스레드는 서버의 메시지를 기다린다.
            while ((message = input.readLine()) != null) {
                System.out.println(message);
            }
        }
    }

    private static void sendMessages(Socket socket, PrintWriter output) {
        BufferedReader keyboard = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        try {
            String message;
            // 종료 명령은 콘솔에서 소비하고 메시지로 보내지 않는다.
            while ((message = keyboard.readLine()) != null && !message.equals("/quit")) {
                output.println(message);
                if (output.checkError()) {
                    break;
                }
            }
        } catch (IOException e) {
            System.err.println("키보드 입력 실패: " + e.getMessage());
        } finally {
            // 서버에 입력 종료를 알린 뒤 남은 수신 메시지는 메인 스레드에서 읽는다.
            try {
                socket.shutdownOutput();
            } catch (IOException e) {
                if (!socket.isClosed()) {
                    System.err.println("채팅 송신 종료: " + e.getMessage());
                }
            }
        }
    }
}
