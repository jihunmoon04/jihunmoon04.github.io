// 강의 PDF p.11 — drawOval·drawArc·fillArc로 타원과 부채꼴 호 그리기
import java.awt.*;

public class grOvalArc extends Frame {
    public grOvalArc(String str) {
        super(str);
    }    public void paint(Graphics g) {
        // 지정한 사각형(x=10, y=30, width=150, height=250)에 내접하는 타원 테두리를 그린다.
        g.drawOval(10,30, 150,250);
        // 150×250 사각형에 내접하는 타원에서 30도(3시 방향 기준 반시계)부터 270도만큼 호 테두리를 그린다.
        g.drawArc(200,30, 150,250,  30, 270);
        // 같은 크기(150×250)의 타원에서 같은 각도 범위의 부채꼴 내부를 현재 전경색으로 채운다.
        g.fillArc(400, 30, 150, 250,  30, 270);
    }
    public static void main(String[] args) {
        Frame frm =  new grOvalArc("oval/arc/colored arc");
        // 프레임 크기를 600×300으로 설정하고 닫기 리스너를 등록한다.
        frm.setSize(600, 300);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
