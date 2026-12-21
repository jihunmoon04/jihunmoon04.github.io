// 6강 강의자료 p.공통 보조 클래스
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;
/** 강의 예제가 공통으로 사용하는 창 닫기 리스너 (5강에서 가져온 보조 클래스). */ public class WindowDestroyer extends WindowAdapter {
    // 등록한 창을 닫으려 할 때만 이 콜백에 들어온다.
    @Override     public void windowClosing(WindowEvent e) {
        // 이 실습 전체를 종료한다.
        System.exit(0);
    }
}
