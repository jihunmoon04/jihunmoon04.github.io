// 강의 PDF p.11
import java.awt.*;

public class grOvalArc extends Frame {
    public grOvalArc(String str) {
        super(str);
    }    public void paint(Graphics g) {
        // 지정한 사각형에 맞춰 타원의 테두리를 그린다.
        g.drawOval(10,30, 150,250);
        // oval
        // 30도에서 시작하여 270도만큼 반시계 방향으로 그린다.
        g.drawArc(200,30, 150,250,  30, 270);
        // arc
        // 같은 각도 범위를 안쪽까지 채운다.
        g.fillArc(400, 30, 150, 250,  30, 270);
    }   // colored arc
    public static void main(String[] args) {
        Frame frm =  new grOvalArc("oval/arc/colored arc");
        // frame construction
        frm.setSize(600, 300);
        // size of the frame : 600*300(pixel)
        WindowDestroyer listener = new WindowDestroyer();
        // window destroy button
        frm.addWindowListener(listener);
        frm.setVisible(true);
        // indication of frame
    }
}
