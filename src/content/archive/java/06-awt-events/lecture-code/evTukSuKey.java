// 6강 강의자료 p.14 — getKeyCode()로 방향키·수정 키·End 키를 구분해 원 이동 그리기
import java.awt.*;
import java.awt.event.*;

public class evTukSuKey implements  KeyListener {
    private Frame f;
    private int x=250,y=150;
    public evTukSuKey () {
        f = new Frame("KeyEvent Test");
        f.setBackground(Color.white);
        f.addKeyListener(this);
        f.setSize(500,300);
        WindowDestroyer listener =  new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void keyPressed(KeyEvent e) {
        int   l=10;
        char c = e.getKeyChar();
        // 방향키나 End 같은 특수 키를 식별하는 값이다.
        int keyCode = e.getKeyCode();
        // 현재 이벤트에서 함께 눌린 수정 키를 나타내는 비트 마스크다.
        int modifiers = e.getModifiersEx();
        Graphics g = f.getGraphics();
        // l은 호출마다 10으로 초기화되므로, Shift(16) 또는 Ctrl(17) 이벤트는 그 순간 그리는 원 크기만 키우고 다음 방향키 이동에는 유지되지 않는다.
        if (keyCode == 16)
        l +=10;
        if (keyCode == 17)
        l +=20;
        // 방향키(상·하·좌·우)와 End(35) 가상 키 코드에 따라 좌표를 이동하거나 종료한다.
        switch (keyCode) {
            case 38   : y -= l;
            break;
            case 40   : y += l;
            break;
            case 37   : x -= l;
            break;
            case 39   : x += l;
            break;
            case 35    : System.exit(0);
        }
        // 현재 좌표와 이 콜백의 지역 크기 l로 채워진 원을 그린다.
        g.fillOval(x, y, l,l);
    }

    public void keyTyped(KeyEvent e) {
    }

    public void keyReleased(KeyEvent e) {
    }

    public static void main(String[] args) {
        evTukSuKey  mf = new evTukSuKey ();
    }
}
