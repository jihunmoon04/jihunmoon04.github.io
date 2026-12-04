// 강의 PDF p.9 — drawLine·drawRect·fillRect·drawRoundRect·fillRoundRect로 기본 선·사각형 그리기
import java.awt.*;

public class grLineRect extends Frame {
    public grLineRect(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        // 앞의 두 수(x1, y1)와 뒤의 두 수(x2, y2)가 각각 직선의 두 끝점을 이룬다.
        g.drawLine(10, 30, 400,30);
        // (10, 50)에 너비 80, 높이 200인 테두리 사각형을, (110, 50)에 같은 크기의 채워진 사각형을 그린다.
        g.drawRect(10, 50,  80,200);
        g.fillRect(110,50,  80,200);
        // 마지막 두 값(10, 30 / 30, 10)은 둥근 모서리 호의 가로·세로 지름이다.
        g.drawRoundRect(200,50, 80,200, 10,30);
        g.fillRoundRect(300,50, 80,200, 30,10);
    }
    public static void main(String[] args) {
        Frame frm =  new grLineRect("선/사각형");
        // 프레임 전체 크기를 500×300 픽셀로 지정한다.
        frm.setSize(500, 300);
        // 창 닫기 버튼 클릭 시 프로그램을 종료하는 리스너를 등록한다.
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
