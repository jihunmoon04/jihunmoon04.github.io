// 6강 강의자료 p.37-38 — 한 줄 TextField에서 숫자 키 입력을 차단하는 예제
import java.awt.*;
import java.awt.event.*;

public class TextFieldDemo {
    private Frame f;
    private TextField tf;
    public TextFieldDemo () {
        f = new Frame("TextField");
        // 초기 문자열과 표시 열 수를 지정하는 한 줄 필드를 만든다.
        tf = new TextField("Single Line", 30);
        tf.addKeyListener(new NameHandler());
        f.add(tf, BorderLayout.CENTER);
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    class NameHandler extends KeyAdapter {
        // 입력한 문자를 검사하고 숫자에 해당하는 이벤트를 소비한다.
        public void keyTyped(KeyEvent e) {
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
        TextFieldDemo tfd = new TextFieldDemo();
    }
}
