// 6강 강의자료 p.27 — Choice 드롭다운 목록과 ItemListener로 선택 항목 감지하기
import java.awt.*;
import java.awt.event.*;

public class ChoiceDemo implements ItemListener {
    private Frame f;
    public ChoiceDemo () {
        f = new Frame("Choice Example");
        Choice choice = new Choice();
        choice.addItem("First");
        choice.addItem("Second");
        choice.addItem("Third");
        // 선택 항목이 바뀔 때 이 객체가 알림을 받는다.
        choice.addItemListener(this);
        f.add(choice, BorderLayout.CENTER);
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void itemStateChanged(ItemEvent e) {
        // 이번에 선택된 항목을 메시지에 넣는다.
        if (e.getStateChange() == ItemEvent.SELECTED)System.out.println(e.getItem() + " Selected");
    }

    public static void main(String args[]) {
        ChoiceDemo c = new ChoiceDemo();
    }
}
