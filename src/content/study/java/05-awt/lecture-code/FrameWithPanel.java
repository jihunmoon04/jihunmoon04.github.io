// 강의 PDF p.30
import java.awt.*;

public class FrameWithPanel extends Frame {
    public FrameWithPanel (String str) {
        super(str);
    }  // Constructor
    public static void main (String args[]) {
        FrameWithPanel fr = new FrameWithPanel("Frame with Panel");
        Panel pan = new Panel();
        fr.setSize(200,200);
        fr.setBackground(Color.blue);
        // 프레임의 기본 배치를 끄고 자식의 위치와 크기를 직접 관리한다.
        fr.setLayout(null);
        // Override default layout mgr
        // 패널의 크기를 정한다. 이 호출만으로 패널이 창에 붙지는 않는다.
        pan.setSize(100,100);
        pan.setBackground(Color.yellow);
        fr.add(pan);
        WindowDestroyer listener = new WindowDestroyer();
        // window destroy button
        fr.addWindowListener(listener);
        fr.setVisible(true);
    }
}
