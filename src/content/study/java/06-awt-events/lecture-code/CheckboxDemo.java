// 6강 강의자료 p.23-24 — 독립 Checkbox의 ItemEvent 상태 변화 처리 예제
import java.awt.*;
import java.awt.event.*;

public class CheckboxDemo implements ItemListener {
    private Frame f;
    public CheckboxDemo () {
        f = new Frame("Checkbox Example");
        // 그룹 없이 만든 독립 체크박스이며 초기 상태는 켜짐이다.
        Checkbox one = new Checkbox("One", true);
        Checkbox two = new Checkbox("Two", false);
        Checkbox three = new Checkbox("Three", false);
        one.addItemListener(this);
        two.addItemListener(this);
        three.addItemListener(this);
        f.setLayout(new FlowLayout());
        f.add(one);
        f.add(two);
        f.add(three);
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void itemStateChanged(ItemEvent e) {
        String state = "deselected";
        // 선택과 선택 해제 두 경우를 구별한다.
        if (e.getStateChange() == ItemEvent.SELECTED) {
            state = "selected";
        }
        System.out.println(e.getItem() + " " + state);
    }

    public static void main(String args[]) {
        CheckboxDemo bd = new CheckboxDemo();
    }
}
