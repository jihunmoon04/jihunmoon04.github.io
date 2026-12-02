// 강의 PDF p.15
import java.awt.*;

public class grColor extends Frame {
    public grColor(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        // 이 창의 배경색을 지정한다.
        setBackground(Color.yellow);
        g.setColor(Color.red);
        // set color of g object to red
        g.drawRect(10,30, 180,120);
        // rectangle of red borders
        // 이 다음 그리기 작업에서 사용할 RGB 색을 지정한다.
        g.setColor(new Color(150,200,250));
        // set color of g object to
        g.fillRect(10,160, 180,120);
        // r=150, g=200, b=250
    }

    public static void main(String[] args) {
        Frame frm =  new grColor("Set Color");
        frm.setSize(300, 300);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
