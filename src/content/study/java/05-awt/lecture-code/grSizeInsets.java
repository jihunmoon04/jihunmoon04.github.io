// 강의 PDF p.21
import java.awt.*;

public class grSizeInsets extends Frame {
    public grSizeInsets(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        setBackground(Color.white);
        Dimension d  = getSize();
        // 창 장식과 경계에 쓰인 상하좌우 여백을 읽는다.
        Insets    in = getInsets();
        // width, height of client domain in frame
        int cpok = d.width - in.left - in.right;
        int cnpi = d.height - in.top - in.bottom;
        Image img =  Toolkit.getDefaultToolkit().getImage( "images/cha.GIF");
        // 그리기 시작점과 계산한 이미지 크기는 별개의 값이다.
        g.drawImage(img, 30,30, cpok,cnpi, this);
        g.drawString("d.width  : " + d.width, 10,40);
        g.drawString("d.height : " + d.height,10,60);
        g.drawString("in.left  : " + in.left,   10,80);
        g.drawString("in.right : " + in.right,10,100);
        g.drawString("in.top   : " + in.top,  10,120);
        g.drawString("in.bottom: " + in.bottom, 10,140);
    }

    public static void main(String[] args) {
        Frame frm =  new grSizeInsets("프레임/요소 크기에 관한 정보");
        frm.setSize(500, 300);
        WindowDestroyer  listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
