// 6강 강의자료 p.63 (중간에 끝난 클래스의 뒷부분과 main 보완)
import java.awt.*;

public class mnCheck extends Frame {
    CheckboxMenuItem pal, cho, pa;
    public mnCheck() {
        setTitle("설정/해제 메뉴");
        MenuBar jumenu = new MenuBar();
        Menu m = new Menu("바탕색");
        pal = new CheckboxMenuItem("빨강");
        m.add(pal);
        cho = new CheckboxMenuItem("초록");
        m.add(cho);
        pa  = new CheckboxMenuItem("파랑");
        m.add(pa);
        m.addSeparator();
        m.add(new MenuItem("종료"));
        jumenu.add(m);
        setMenuBar(jumenu);
        // 어느 체크 항목이 바뀌어도 세 항목의 현재 상태를 다시 읽는다.
        java.awt.event.ItemListener listener = e -> setBackground(new Color( pal.getState() ? 255 : 0, cho.getState() ? 255 : 0, pa.getState() ? 255 : 0));
        // 상태 변화 리스너를 빨강 항목에 연결한다.
        pal.addItemListener(listener);
        cho.addItemListener(listener);
        pa.addItemListener(listener);
        m.getItem(m.getItemCount()-1).addActionListener(e -> System.exit(0));
        addWindowListener(new WindowDestroyer());
        setSize(300, 200);
        setVisible(true);
    }

    public static void main(String[] args) {
        new mnCheck();
    }
}
