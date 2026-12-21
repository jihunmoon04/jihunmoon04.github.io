// 강의자료 p.24~29
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CopyOnWriteArrayList;

public class ChatServer {
    public static void main(String[] args) throws IOException {
        int port = args.length > 0 ? Integer.parseInt(args[0]) : 5001;
        ChatRoom room = new ChatRoom();
        try (ServerSocket server = new ServerSocket(port, 50, InetAddress.getByName("127.0.0.1"))) {
            System.out.println("waiting room: 127.0.0.1:" + server.getLocalPort());
            while (true) {
                Socket socket = server.accept();
                // 한 연결의 입력 대기가 다음 접속을 막지 않도록 작업을 분리한다.
                new Thread(new Chatter(socket, room)).start();
            }
        }
    }

    private static class ChatRoom {
        private final CopyOnWriteArrayList<PrintWriter> members = new CopyOnWriteArrayList<>();

        void join(PrintWriter member) {
            members.add(member);
        }

        void leave(PrintWriter member) {
            members.remove(member);
        }

        void broadcast(String message) {
            // 순회 시작 시점의 방 참가자에게 받은 줄을 전달한다.
            for (PrintWriter member : members) {
                member.println(message);
            }
        }
    }

    private record Chatter(Socket socket, ChatRoom room) implements Runnable {
        @Override
        public void run() {
            try (socket;
                    BufferedReader input = new BufferedReader(
                            new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                    PrintWriter output = new PrintWriter(socket.getOutputStream(), true, StandardCharsets.UTF_8)) {
                // 이 참가자의 출력 스트림을 방에 등록한다.
                room.join(output);
                try {
                    String message;
                    while ((message = input.readLine()) != null) {
                        room.broadcast(message);
                    }
                } finally {
                    // 입력이 끝나거나 예외가 나면 방에서 제거한다.
                    room.leave(output);
                }
            } catch (IOException e) {
                System.err.println("채팅 연결 종료: " + e.getMessage());
            }
        }
    }
}
