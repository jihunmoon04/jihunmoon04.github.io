// 7강 강의자료 23쪽의 부분 코드를 BounceThread에 적용한 예제
import java.awt.Color;
import java.awt.EventQueue;

public class BouncePriority extends BounceThread {
    public BouncePriority() {
        super("BouncePriority");
    }

    @Override
    protected void startBall() {
        Ball b = new Ball(canvas, Color.black);
        // 실행을 시작하기 전에 기본 우선순위 5를 지정한다.
        b.setPriority(Thread.NORM_PRIORITY);
        // 스레드의 시작과 우선순위 설정은 별개의 호출이다.
        b.start();
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> new BouncePriority().setVisible(true));
    }
}
