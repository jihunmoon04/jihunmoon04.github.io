// 6강 강의자료 p.11-12 — KeyListener의 keyTyped에서 입력 문자와 코드값 화면에 출력하기
import java.awt.*;
import java.awt.event.*;

public class evKbd implements KeyListener {
    private Frame f;
    public evKbd() {
        f = new Frame("KeyEvent Test");
        f.setBackground(Color.white);
        // 포커스를 받은 프레임의 키 이벤트를 현재 객체로 받는다.
        f.addKeyListener(this);
        f.setSize(200,200);
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void keyTyped(KeyEvent e) {
        Graphics g = f.getGraphics();
        g.setFont(new Font("바탕체", Font.PLAIN, 20));
        // 직전에 출력한 글자를 지우기 위해 영역 전체를 배경색으로 지운다.
        g.clearRect(0,0, 200,200);
        g.drawString("키 : " + e.getKeyChar(), 30,100);
        // 입력 문자의 문자 코드((int) char)를 표시한다. 가상 키 코드(VK_*)를 반환하는 getKeyCode()와는 다르다.
        g.drawString("키코드 : " + (int) e.getKeyChar(), 30,130);
    }

    public void keyPressed(KeyEvent e) {
    }

    public void keyReleased(KeyEvent e) {
    }

    public static void main(String[] args) {
        evKbd mf = new evKbd();
    }
}
