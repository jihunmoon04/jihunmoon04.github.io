// 6강 강의자료 p.33-34 — TextArea에서 숫자 키 입력을 소비하는 KeyAdapter 예제
import java.awt.*;
import java.awt.event.*;

public class TextAreaDemo {
    private Frame f;
    private TextArea tf;
    public TextAreaDemo () {
        f = new Frame("TextArea");
        tf = new TextArea("Welcome to Sognag!", 5, 30);
        // 키 이벤트를 NameHandler로 보내도록 등록한다.
        tf.addKeyListener(new NameHandler());
        f.add(tf, BorderLayout.CENTER);
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    class NameHandler extends KeyAdapter {
        // 실제 입력된 문자로 한 번 더 판별한다. 붙여넣기는 이 경로를 항상 거치지 않는다.
        public void keyTyped(KeyEvent e) {
            // 숫자라면 이 키 이벤트를 소비한다.
            if (Character.isDigit(e.getKeyChar())) e.consume();
        }

        public void keyPressed(KeyEvent e) {
            char c = e.getKeyChar();
            if (Character.isDigit(c)) e.consume();
        }
    }

    public void keyTyped(KeyEvent e) {
    }

    public void keyReleased(KeyEvent e) {
    }

    public static void main(String args[]) {
        TextAreaDemo tfd = new TextAreaDemo();
    }
}
