// 6강 강의자료 p.61-62
import java.awt.*;
import java.awt.event.*;

public class MenuDemo implements ActionListener {
    private Frame f;
    Color saek = Color.white;
    public MenuDemo() {
        f = new Frame("MENU TEST");
        MenuBar jumenu = new MenuBar();
        Menu m1 = new Menu("색깔", true);
        // create menu 색깔
        MenuItem m11 = new MenuItem("빨강");
        MenuItem m12 = new MenuItem("파랑");
        MenuItem m13 = new MenuItem("초록");
        MenuItem m14 = new MenuItem("종료");
        m1.add(m11);
        // addition in menu m1
        m1.add(m12);
        m1.add(m13);
        m1.addSeparator();
        // menu separation line
        m1.add(m14);
        jumenu.add(m1);
        // addition of menu m1 in jumenu
        Menu m2 = new Menu("모양");
        // create menu 모양
        MenuItem m21 = new MenuItem("사각형");
        MenuItem m22 = new MenuItem("육면체");
        m2.add(m21);
        m2.add(m22);
        jumenu.add(m2);
        // addition of menu m2 in jumenu
        m11.addActionListener(this);
        m12.addActionListener(this);
        m13.addActionListener(this);
        m14.addActionListener(this);
        m21.addActionListener(this);
        m22.addActionListener(this);
        // 완성한 메뉴 표시줄을 프레임에 연결한다.
        f.setMenuBar(jumenu);
        // setMenuBar in frame
        f.setBackground(Color.white);
        // frame background color : white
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
