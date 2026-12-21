// 6강 강의자료 p.43 — 스크롤 가능한 다중 선택 List 컴포넌트 구성하기
import java.awt.*;
import java.awt.event.*;

public class ListDemo {
    private Frame f;
    private List l;
    public ListDemo () {
        f = new Frame("List");
        // 표시 줄 수는 4이며 true로 복수 선택을 허용한다.
        l = new List(4, true);
        l.add("Welcome");
        l.add("to");
        l.add("Sogang");
        l.add("University");
        f.add(l, BorderLayout.CENTER);
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public static void main(String args[]) {
        ListDemo tfd = new ListDemo();
    }
}
