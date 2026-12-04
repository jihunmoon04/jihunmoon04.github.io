// 6강 강의자료 p.5 — 별도 리스너 클래스(ButtonHandler)를 Button에 연결하는 위임 이벤트 모델 기초
import java.awt.*;

public class TestButton {
    public static void main(String args[]) {
        Frame f = new Frame("Test");
        Button b = new Button("Press Me");
        // 버튼에 처리 객체를 연결한다. 이 줄 자체는 이벤트를 발생시키지 않는다.
        b.addActionListener(new ButtonHandler());
        f.add(b,BorderLayout.CENTER);
        f.addWindowListener(new WindowDestroyer());
        f.pack();
        f.setVisible(true);
    }
}
