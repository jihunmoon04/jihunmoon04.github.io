import java.awt.Canvas;
import java.awt.Color;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

// Frame을 만들고 Canvas의 paint() 메서드로 겹치는 사각형을 그리는 예제
public class FramePaintDemo {
    public static void main(String[] args) {
        // AWT 창 생성과 화면 배치는 이벤트 디스패치 스레드(EDT)에서 실행한다.
        EventQueue.invokeLater(() -> {
            // 최상위 창 생성 (제목 표시줄 문구 지정)
            Frame window = new Frame("AWT - Frame and Paint");

            // 도형을 직접 그릴 Canvas 익명 하위 클래스 정의
            Canvas drawing = new Canvas() {
                @Override
                public void paint(Graphics graphics) {
                    // 시작 좌표를 (10, 10)부터 20px씩 안으로 옮기고,
                    // 가로·세로 크기는 양쪽 여백만큼 40px씩 줄여 7개의 사각형을 그린다.
                    for (int index = 0; index < 7; index++) {
                        int origin = 10 + index * 20;
                        graphics.drawRect(origin, origin, 450 - index * 40, 250 - index * 40);
                    }
                }
            };

            drawing.setBackground(Color.WHITE);
            window.add(drawing);
            // 창의 전체 크기(너비 520, 높이 340)를 정한다. 아직 화면에는 보이지 않는다.
            window.setSize(520, 340);

            // 창 닫기 버튼 클릭 시 창 자원을 해제하도록 WindowAdapter 등록
            window.addWindowListener(new WindowAdapter() {
                @Override
                public void windowClosing(WindowEvent event) {
                    window.dispose();
                }
            });

            // 모든 배치가 끝난 뒤 창을 화면에 표시한다.
            window.setVisible(true);
        });
    }
}
