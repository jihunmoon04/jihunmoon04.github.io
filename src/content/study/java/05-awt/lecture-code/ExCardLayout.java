// 강의 PDF p.40–41 — CardLayout으로 여러 패널을 겹쳐 두고 클릭할 때마다 다음 카드로 전환
import java.awt.*;
import java.awt.event.*;

public class ExCardLayout implements MouseListener {
    private CardLayout myCard = new CardLayout();
    private Frame f;
    public ExCardLayout () {
        f = new Frame("Card Test");
        // 카드 한 장씩 보여 주는 CardLayout을 프레임에 설정한다.
        f.setLayout(myCard);
        Panel p1 = new Panel();
        Panel p2 = new Panel();
        Panel p3 = new Panel();
        Panel p4 = new Panel();
        Label lb1 = new Label("This is the first Panel");
        p1.setBackground(Color.yellow);
        p1.add(lb1);
        Label lb2 = new Label("This is the second Panel");
        p2.setBackground(Color.green);
        p2.add(lb2);
        Label lb3 = new Label("This is the third Panel");
        p3.setBackground(Color.white);
        p3.add(lb3);
        Label lb4 = new Label("This is the fourth Panel");
        p4.setBackground(Color.blue);
        p4.add(lb4);
        // 이 객체를 첫 패널에 등록한다. 나머지 세 패널에도 같은 객체를 등록한다.
        p1.addMouseListener(this);
        p2.addMouseListener(this);
        p3.addMouseListener(this);
        p4.addMouseListener(this);
        // 각 패널에 이름표("First" ~ "Fourth")를 붙여 카드 스택에 추가한다.
        f.add(p1, "First");
        f.add(p2, "Second");
        f.add(p3, "Third");
        f.add(p4, "Fourth");
        // 처음 화면에 "First" 카드를 먼저 표시한다.
        myCard.show(f, "First");
        f.setSize(200,200);
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void mousePressed(MouseEvent e) {
        // 이벤트가 발생한 시점에 같은 컨테이너의 다음 카드를 표시한다.
        myCard.next(f);
    }

    public void mouseReleased(MouseEvent e) {
    }

    public void mouseClicked(MouseEvent e) {
    }

    public void mouseEntered(MouseEvent e) {
    }

    public void mouseExited(MouseEvent e) {
    }

    public static void main(String args[]) {
        ExCardLayout mf = new ExCardLayout();
    }
}
