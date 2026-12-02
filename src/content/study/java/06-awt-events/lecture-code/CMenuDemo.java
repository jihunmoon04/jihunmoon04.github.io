// 6강 강의자료 p.64-65
import java.awt.*;
import java.awt.event.*;

public class CMenuDemo implements ActionListener, ItemListener {
    private Frame f;
    Color saek;
    CheckboxMenuItem pal, cho, pa;
    public CMenuDemo() {
        f = new Frame("Checkbox Menu TEST");
        MenuBar jumenu = new MenuBar();
        Menu m1 = new Menu("색깔", true);
        pal = new CheckboxMenuItem("빨강");
        pa = new CheckboxMenuItem("파랑");
        cho = new CheckboxMenuItem("초록");
        MenuItem m14 = new MenuItem("종료");
        m1.add(pal);
        // addition in menu m1
        m1.add(pa);
        m1.add(cho);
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
        // 켜짐과 꺼짐을 관찰할 메뉴 항목이다.
        pal.addItemListener(this);
        pa.addItemListener(this);
        cho.addItemListener(this);
        // 한 번 실행되는 종료 명령에는 ActionListener를 등록한다.
        m14.addActionListener(this);
        m21.addActionListener(this);
        m22.addActionListener(this);
        f.setMenuBar(jumenu);
        // setMenuBar in frame
        f.setBackground(Color.white);
        // frame background color : white
        f.setSize(200,200);
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void itemStateChanged(ItemEvent e) {
        int r=0,g=0,b=0;
        if (pal.getState()) r=255;
        // by each menu set
        if (cho.getState()) g=255;
        if (pa.getState())  b=255;
        // 현재 선택된 채널의 RGB 조합을 화면에 적용한다.
        f.setBackground(new Color(r, g, b));
        // change of background color
        f.repaint();
    }

    public void actionPerformed(ActionEvent e) {
        if (e.getActionCommand().equals("종료")) System.exit(0);
    }

    public static void main(String[] args) {
        new CMenuDemo();
    }
}
