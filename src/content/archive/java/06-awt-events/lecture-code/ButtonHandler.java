// 6강 강의자료 p.5 (TestButton의 리스너)
import java.awt.event.*;

public class ButtonHandler implements  ActionListener {
    // 버튼이 활성화될 때 AWT가 이 진입점을 호출한다.
    public void actionPerformed(ActionEvent e) {
        System.out.println("Action occurred");
        // 이 예제에서는 명령을 따로 지정하지 않아 버튼 레이블을 받는다.
        System.out.println("Button's label is :" + e.getActionCommand());
    }
}
