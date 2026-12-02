// 6강 강의자료 p.14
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
        if (keyCode == 16)  // VK_SHIFT
        l +=10;
        if (keyCode == 17)  // VK_CONTROL
        l +=20;
        switch (keyCode) {
            case 38   : y -= l;
            break;
            // VK_UP
            case 40   : y += l;
            break;
            // VK_DOWN
            case 37   : x -= l;
            break;
            // VK_LEFT
            case 39   : x += l;
            break;
            // VK_RIGHT
            case 35    : System.exit(0);
        }
        // 현재 좌표와 이 콜백의 지역 크기로 원을 그린다.
        g.fillOval(x, y, l,l);
        // draw oval
    }

    public void keyTyped(KeyEvent e) {
    }

    public void keyReleased(KeyEvent e) {
    }

    public static void main(String[] args) {
        evTukSuKey  mf = new evTukSuKey ();
    }
}
