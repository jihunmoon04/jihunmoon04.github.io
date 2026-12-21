// 7강 강의자료 14~16쪽 — 공마다 작업 스레드를 분리한 멀티스레드 바운스 예제
import java.awt.Color;
import java.awt.EventQueue;

public class BounceThread extends Bounce {
    public BounceThread() {
        this("BounceThread");
    }

    protected BounceThread(String title) {
        super(title);
    }

    @Override
    protected void startBall() {
        // 새 스레드가 공을 이동시키는 동안 이벤트 처리 스레드는 버튼을 처리한다.
        // 새 실행 흐름을 시작하고 현재 콜백은 이동 완료를 기다리지 않는다.
        new Ball(canvas, Color.BLACK).start();
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> new BounceThread().setVisible(true));
    }

    static class Ball extends Thread {
        private final Bounce.Ball motion;

        Ball(BallCanvas canvas, Color color) {
            motion = new Bounce.Ball(canvas, color);
        }

        @Override
        // 새 공 스레드에서 호출하는 진입 메서드다.
        public void run() {
            motion.bounce();
        }
    }
}
