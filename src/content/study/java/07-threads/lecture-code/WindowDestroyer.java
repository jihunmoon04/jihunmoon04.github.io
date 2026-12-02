// 7강 강의자료 12, 15, 21, 26, 36쪽에서 사용하는 공통 리스너
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

public class WindowDestroyer extends WindowAdapter {
    @Override
    // 닫기 요청을 받아 GUI부터 실행 중인 JVM까지 정리하는 이 실습의 진입점이다.
    public void windowClosing(WindowEvent e) {
        // 창을 닫을 때 이 실습의 JVM을 명시적으로 종료한다.
        System.exit(0);
    }
}
