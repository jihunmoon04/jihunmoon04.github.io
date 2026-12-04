// 강의 PDF p.19 — Toolkit으로 GIF 이미지를 읽어 원본 크기와 지정 크기로 그리기
import java.awt.*;

public class grImage extends Frame {
    // JVM을 시작한 작업 폴더를 기준으로 GIF 경로를 해석한다.
    Image img = Toolkit.getDefaultToolkit().getImage( "images/haema.GIF");
    public grImage(String str) {
        super(str);
        img = Toolkit.getDefaultToolkit().getImage( "images/haema.GIF");
    }

    public void paint(Graphics g) {
        // (10, 30) 위치에 이미지 원본 크기 그대로 출력한다.
        g.drawImage(img, 10, 30, this);
        // 뒤의 400, 150은 끝점이 아니라 출력 너비와 높이다.
        g.drawImage(img , 100, 100, 400, 150, this);
        // 확대된 이미지의 실제 차지 영역을 테두리 사각형으로 표시한다.
        g.drawRect(100,100,400,150);
    }
    public static void main(String[] args) {
        Frame frm =  new grImage("Image Processing");
        frm.setSize(500, 300);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
