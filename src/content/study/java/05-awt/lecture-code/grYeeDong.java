// 강의 PDF p.25–26: 슬라이드의 불필요한 닫는 괄호 수정
import java.awt.*;

public class grYeeDong extends Frame {
    Image haema = Toolkit.getDefaultToolkit().getImage ("images/haema.GIF");
    public grYeeDong(String str) {
        super(str);
        setBackground(Color.white);
    }     // frame background color -> white
    public void paint(Graphics g) {
        Dimension d  = getSize();
        Insets    in = getInsets();
        int cpok = d.width - in.left - in.right;
        // width, height
        int cnpi = d.height - in.top - in.bottom;
        int x,y,l, R,G,B, i;
        // draw circles with random color of 500
        for (i=0 ; i<500 ; i++) {
            x = (int)(Math.random()*cpok);
            y = (int)(Math.random()*cnpi);
            l = (int)(Math.random()*10);
            R = (int)(Math.random()*255);
            G = (int)(Math.random()*255);
            B = (int)(Math.random()*255);
            g.setColor( new Color(R, G, B) );
            g.fillOval(x,y, l,l);
        }  x = 10;
        // 이후 같은 설정에서 두 번 적용하면 배경을 복원할 수 있다.
        g.setXORMode(Color.white);
        for (i=0 ; x+100<cpok-20 ; i++)  // move haema to right direction
        {
            g.drawImage(haema, x,30, 100, 200, this);
            // draw haema
            for (int j=0 ; j<30000 ; j++)  // wait for a short time
            ;
            g.drawImage(haema, x,30, 100, 200, this);
            // delete haeme drawed
            // 기존 좌표에서 배경을 복원한 뒤에만 x를 이동시킨다.
            x += 10;
            // move to right direction
        } g.drawImage(haema, x,30, 100, 200, this);
        // redraw haema deleted
    }

    public static void main(String[] args) {
        Frame frm =  new grYeeDong("그림이동");
        // frame construction
        frm.setSize(500, 300);
        // size of the frame
        WindowDestroyer listener = new WindowDestroyer();
        // window destroy button
        frm.addWindowListener(listener);
        frm.setVisible(true);
        // indication of frame
    }
}
