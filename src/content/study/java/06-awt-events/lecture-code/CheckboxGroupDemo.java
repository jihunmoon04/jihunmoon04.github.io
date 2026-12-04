// 6강 강의자료 p.25-26 — CheckboxGroup으로 단일 선택(라디오 버튼) 체크박스 묶기
import java.awt.*;
import java.awt.event.*;

public class CheckboxGroupDemo implements ItemListener {
    private Frame f;
    public CheckboxGroupDemo () {
        f = new Frame("CheckboxGroup Example");
        // 같은 그룹에 속한 체크박스들을 상호 배타적으로 묶는다.
        CheckboxGroup cbg = new CheckboxGroup();
        Checkbox one = new Checkbox("One", cbg, true);
        Checkbox two = new Checkbox("Two", cbg, false);
        Checkbox three = new Checkbox("Three", cbg, false);
        one.addItemListener(this);
        two.addItemListener(this);
        three.addItemListener(this);
        f.setLayout(new FlowLayout());
        f.add(one);
        f.add(two);
        f.add(three);
        f.pack();
        // 창 닫기 버튼 클릭 시 프로그램을 종료하는 리스너를 등록한다.
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void itemStateChanged(ItemEvent e) {
        // 이 예제는 SELECTED에 대해서만 출력한다.
        if (e.getStateChange() == ItemEvent.SELECTED) System.out.println(e.getItem() + " Selected");
    }

    public static void main(String args[]) {
        CheckboxGroupDemo bd = new CheckboxGroupDemo();
    }
}
