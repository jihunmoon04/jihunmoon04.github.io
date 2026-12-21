// 강의 PDF p.13 — x/y 좌표 배열과 drawPolygon·fillPolygon으로 다각형 그리기
import java.awt.*;

public class grPolygon extends Frame {
    public grPolygon(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        // 시작점(30, 140)을 마지막에 한 번 더 포함한 꼭짓점 x, y 좌표 배열
        int[] x = {
            30, 200,  250, 400, 450,  30
        };
        int[] y = {
            140,  50,   70,  30, 140, 140
        };
        // 마지막 반복점을 빼도 drawPolygon은 시작점과 끝점을 자동으로 닫아 준다.
        g.drawPolygon(x, y, x.length-1);
        // x는 유지하고 모든 꼭짓점의 y를 150씩 늘려 전체 도형을 아래로 평행 이동한다.
        for (int i=0 ; i<x.length ; i++)           y[i] += 150;
        g.drawPolygon(x, y, x.length);
        // 다시 150 아래로 옮긴 뒤 점들을 연결해 만들어진 내부를 현재 색으로 채운다.
        for (int i=0 ; i<x.length ; i++)           y[i] += 150;
        g.fillPolygon(x, y, x.length-1);
    }

    public static void main(String[] args) {
        Frame frm =  new grPolygon("Polygon");
        frm.setSize(500, 480);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
