// 강의 PDF p.23
import java.awt.*;

public class grXORmode extends Frame {
    public grXORmode(String str) {
        super(str);
        setBackground(Color.white);
    }

    public void paint(Graphics g) {
        g.setColor(Color.red);
        g.fillRect(10,10, 200,100);
        // red rectangle
        // 새 색과 기존 픽셀을 XOR로 결합하도록 바꾼다.
        g.setXORMode(Color.blue);
        // 빨간 배경 위와 흰 배경 위의 결과가 다르게 보인다.
        g.fillRect(100,50, 200,100);
    }

    public static void main(String[] args) {
        Frame frm =  new grXORmode("XOR MODE");
        // frame construction
        frm.setSize(500, 300);
        // size of the frame
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
        // indication of frame
    }
}
