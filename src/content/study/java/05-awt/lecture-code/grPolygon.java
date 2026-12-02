// 강의 PDF p.13
import java.awt.*;

public class grPolygon extends Frame {
    public grPolygon(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        int[] x = {
            30, 200,  250, 400, 450,  30
        };
        // starting point
        int[] y = {
            140,  50,   70,  30, 140, 140
        };
        //end point
        // 마지막에 반복한 점을 빼도 윤곽은 닫힌다.
        g.drawPolygon(x, y, x.length-1);
        // folded line
        // x는 유지하고 모든 꼭짓점의 y를 늘려 전체 모양을 아래로 옮긴다.
        for (int i=0 ; i<x.length ; i++)           y[i] += 150;
        g.drawPolygon(x, y, x.length);
        // polygon
        for (int i=0 ; i<x.length ; i++)           y[i] += 150;
        // 점들을 연결해 만들어진 내부를 현재 색으로 채운다.
        g.fillPolygon(x, y, x.length-1);
        // colored polygon
    }

    public static void main(String[] args) {
        Frame frm =  new grPolygon("Polygon");
        frm.setSize(500, 480);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
