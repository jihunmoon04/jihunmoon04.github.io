// 6강 강의자료 p.22 — Button 클릭 ActionEvent 처리 예제
import java.awt.*;
import java.awt.event.*;

public class ButtonDemo implements ActionListener {
    private Frame f;
    public ButtonDemo () {
        f = new Frame("Button Example");
        Button b = new Button("sample");
        // 이 화면을 구성하는 객체 자신이 콜백을 받는다.
        b.addActionListener(this);
        f.add(b);
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void actionPerformed(ActionEvent e) {
        System.out.println("Button press received.");
        // 버튼 레이블에 해당하는 명령 문자열을 읽는다.
        System.out.println("Button's action command is: " + e.getActionCommand());
    }

    public static void main(String args[]) {
        ButtonDemo bd = new ButtonDemo();
    }
}
