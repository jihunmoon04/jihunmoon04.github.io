// 7강 강의자료 25~27쪽 — 1초마다 이벤트 스레드로 캔버스 색상을 바꾸는 타이머 예제
import java.awt.Canvas;
import java.awt.Color;
import java.awt.EventQueue;
import java.awt.Frame;

public class thTimer1 extends Frame {
    public thTimer1(String title) {
        super(title);
        Canvas canvas = new Canvas();
        add(canvas);
        setSize(500, 300);
        addWindowListener(new WindowDestroyer());
        new Timer(canvas, 1000).start();
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> new thTimer1("Timer").setVisible(true));
    }

    // 25쪽의 Timer 틀에서 주기적으로 호출하는 작업을 PalCho로 완성한다.
    private static final class Timer extends Thread {
        private final Canvas tcvas;
        private final int msec;
        private boolean pal;

        Timer(Canvas canvas, int interval) {
            tcvas = canvas;
            msec = interval;
        }

        @Override
        public void run() {
            try {
                while (true) {
                    // 현재 타이머 스레드에서 다음 갱신 간격만큼 기다린다.
                    sleep(msec);
                    // 색 변경 작업을 AWT 이벤트 처리 스레드에 예약한다.
                    EventQueue.invokeLater(this::PalCho);
                }
            } catch (InterruptedException e) {
                interrupt();
            }
        }

        private void PalCho() {
            tcvas.setBackground(pal ? Color.RED : Color.GREEN);
            // 다음 호출에서 반대 색을 쓰도록 상태를 뒤집는다.
            pal = !pal;
            tcvas.repaint();
        }
    }
}
