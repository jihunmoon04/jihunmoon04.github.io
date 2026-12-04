// 강의 PDF p.6 — 창 닫기 요청 시 JVM을 종료하는 WindowAdapter 구현
import java.awt.*;
import java.awt.event.*;

/********************************************************************
* Frame에 이 클래스의 객체를 리스너로 등록하면,
* 사용자가 창의 닫기 버튼을 눌렀을 때 프로그램을 종료한다.
********************************************************************/
// WindowAdapter를 상속하면 WindowListener의 7개 메서드 중 필요한 windowClosing()만 재정의하면 된다.
public class WindowDestroyer extends WindowAdapter {
    // 닫기 요청을 받았을 때 AWT가 이 메서드를 호출한다.
    public void windowClosing(WindowEvent e) {
        // 강의 예제에서 사용하는 종료 정책이다. 열린 창과 관계없이 JVM을 종료한다.
        System.exit(0);
    }
}
