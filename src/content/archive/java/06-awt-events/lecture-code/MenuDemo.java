// 6강 강의자료 p.61-62 — MenuBar, Menu, MenuItem으로 색깔 선택 메뉴 만들기
import java.awt.*;
import java.awt.event.*;

public class MenuDemo implements ActionListener {
    private Frame f;
    Color saek = Color.white;
    public MenuDemo() {
        f = new Frame("MENU TEST");
        MenuBar jumenu = new MenuBar();
        // 첫 번째 "색깔" 메뉴와 하위 메뉴 항목·구분선을 추가한다.
        Menu m1 = new Menu("색깔", true);
        MenuItem m11 = new MenuItem("빨강");
        MenuItem m12 = new MenuItem("파랑");
        MenuItem m13 = new MenuItem("초록");
        MenuItem m14 = new MenuItem("종료");
        m1.add(m11);
        m1.add(m12);
        m1.add(m13);
        m1.addSeparator();
        m1.add(m14);
        jumenu.add(m1);
        // 두 번째 "모양" 메뉴를 만들어 메뉴 표시줄에 추가한다.
        Menu m2 = new Menu("모양");
        MenuItem m21 = new MenuItem("사각형");
        MenuItem m22 = new MenuItem("육면체");
        m2.add(m21);
        m2.add(m22);
        jumenu.add(m2);
        m11.addActionListener(this);
        m12.addActionListener(this);
        m13.addActionListener(this);
        m14.addActionListener(this);
        m21.addActionListener(this);
        m22.addActionListener(this);
        // 완성한 메뉴 표시줄을 프레임에 연결하고 흰색 배경으로 초기화한다.
        f.setMenuBar(jumenu);
        f.setBackground(Color.white);
        f.setSize(200,200);
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void actionPerformed(ActionEvent e) {
        // 선택한 명령 문자열에 맞춰 배경색을 고른다.
        if      (e.getActionCommand().equals("빨강")) saek = Color.red;
        else if (e.getActionCommand().equals("초록")) saek = Color.green;
        else if (e.getActionCommand().equals("파랑")) saek = Color.blue;
        else if (e.getActionCommand().equals("종료")) System.exit(0);
        f.setBackground(saek);
        f.repaint();
    }

    public static void main(String[] args) {
        MenuDemo md = new MenuDemo();
    }
}
