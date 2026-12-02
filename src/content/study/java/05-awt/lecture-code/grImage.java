// 강의 PDF p.19
import java.awt.*;

public class grImage extends Frame {
    // JVM을 시작한 작업 폴더를 기준으로 GIF 경로를 해석한다.
    Image img = Toolkit.getDefaultToolkit().getImage( "images/haema.GIF");
    public grImage(String str) {
        super(str);
        img = Toolkit.getDefaultToolkit().getImage( "images/haema.GIF");
    }

    public void paint(Graphics g) {
        g.drawImage(img, 10, 30, this);
        //normal size
        // 뒤의 400, 150은 끝점이 아니라 출력 너비와 높이다.
        g.drawImage(img , 100, 100, 400, 150, this);
        //enlargement
        g.drawRect(100,100,400,150);
    }  //border line
    public static void main(String[] args) {
        Frame frm =  new grImage("Image Processing");
        // frame construction
        frm.setSize(500, 300);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
