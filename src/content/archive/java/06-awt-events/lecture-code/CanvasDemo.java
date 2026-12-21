// 6강 강의자료 p.28-29 — Canvas 키 입력으로 배경색을 순환 전환하는 예제
import java.awt.*;
import java.awt.event.*;

public class CanvasDemo extends Canvas implements KeyListener {
    private int index;
    Color colors[] = {
        Color.red, Color.green, Color.blue
    };
    public CanvasDemo () {
        super();
    }

    public void paint(Graphics g) {
        g.setColor(colors[index]);
        g.fillRect(0, 0, getSize().width, getSize().height);
    }

    public void keyTyped(KeyEvent e) {
        // 문자 입력을 받을 때 상태를 한 칸 옮긴다.
        index++;
        if (index == colors.length) index = 0;
        // 바뀐 index를 다음 paint 호출에서 읽도록 다시 그리기를 요청한다.
        repaint();
    }

    public void keyPressed(KeyEvent e) {
    }

    public void keyReleased(KeyEvent e) {
    }

    public static void main(String args[]) {
        Frame f = new Frame("Canvas Example");
        CanvasDemo can = new CanvasDemo();
        can.setSize(150,150);
        f.add(can, BorderLayout.CENTER);
        can.addKeyListener(can);
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
        // 창을 표시한 뒤 Canvas에 키 입력 포커스를 요청한다.
        can.requestFocusInWindow();
    }
}
