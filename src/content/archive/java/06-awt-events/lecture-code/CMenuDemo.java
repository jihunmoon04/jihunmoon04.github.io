// 6강 강의자료 p.64-65 — CheckboxMenuItem(ItemListener)과 MenuItem(ActionListener)을 함께 쓰는 RGB 배경 메뉴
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
        // 첫 번째 메뉴 m1에 체크박스 메뉴 항목과 구분선, 종료 항목을 차례로 추가한다.
        m1.add(pal);
        m1.add(pa);
        m1.add(cho);
        m1.addSeparator();
        m1.add(m14);
        jumenu.add(m1);
        // 두 번째 메뉴 "모양"을 만들어 메뉴 표시줄에 추가한다.
        Menu m2 = new Menu("모양");
        MenuItem m21 = new MenuItem("사각형");
        MenuItem m22 = new MenuItem("육면체");
        m2.add(m21);
        m2.add(m22);
        jumenu.add(m2);
        // 켜짐과 꺼짐을 관찰할 메뉴 항목이다.
        pal.addItemListener(this);
        pa.addItemListener(this);
        cho.addItemListener(this);
        // 한 번 실행되는 종료 명령에는 ActionListener를 등록한다.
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

    public void itemStateChanged(ItemEvent e) {
        int r=0,g=0,b=0;
        // 각 체크 메뉴 항목의 선택 여부를 읽어 RGB 채널 값을 정한다.
        if (pal.getState()) r=255;
        if (cho.getState()) g=255;
        if (pa.getState())  b=255;
        // 현재 선택된 채널의 RGB 조합을 프레임 배경에 적용하고 다시 그린다.
        f.setBackground(new Color(r, g, b));
        f.repaint();
    }

    public void actionPerformed(ActionEvent e) {
        if (e.getActionCommand().equals("종료")) System.exit(0);
    }

    public static void main(String[] args) {
        new CMenuDemo();
    }
}
