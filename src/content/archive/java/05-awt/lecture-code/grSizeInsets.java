// 강의 PDF p.21 — getSize()와 getInsets()로 프레임 실제 내부 영역 크기 계산 및 수치 출력
import java.awt.*;

public class grSizeInsets extends Frame {
    public grSizeInsets(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        setBackground(Color.white);
        // 창 전체 크기(제목 표시줄·테두리 포함)를 읽는다.
        Dimension d  = getSize();
        // 창 장식과 경계에 쓰인 상하좌우 여백을 읽는다.
        Insets    in = getInsets();
        // 전체 크기에서 여백을 빼서 실제 클라이언트(내부) 영역의 너비와 높이를 구한다.
        int cpok = d.width - in.left - in.right;
        int cnpi = d.height - in.top - in.bottom;
        Image img =  Toolkit.getDefaultToolkit().getImage( "images/cha.GIF");
        // 그리기 시작점과 계산한 이미지 크기는 별개의 값이다.
        g.drawImage(img, 30,30, cpok,cnpi, this);
        // 프레임 크기와 네 방향 여백 수치를 화면에 출력한다.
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
