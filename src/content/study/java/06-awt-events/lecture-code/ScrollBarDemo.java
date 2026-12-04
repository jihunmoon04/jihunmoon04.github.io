// 6강 강의자료 p.57-59 — RGB Scrollbar 세 개와 AdjustmentListener로 배경색 실시간 조절
import java.awt.*;
import java.awt.event.*;

public class ScrollBarDemo implements AdjustmentListener {
    private Frame f;
    private Scrollbar rScr, gScr, bScr;
    private Label     rLbl, gLbl, bLbl;
    public ScrollBarDemo() {
        f = new Frame("ScrollBar Test");
        Panel p = new Panel();
        // 2행 3열 격자에 위쪽은 레이블, 아래쪽은 R/G/B 스크롤바를 배치한다.
        p.setLayout(new GridLayout(2,3, 5,0));
        f.setSize(500,300);
        f.add("North", p);
        p.add(rLbl = new Label("빨강"));
        p.add(gLbl = new Label("초록"));
        p.add(bLbl = new Label("파랑"));
        // 표시량 1과 최댓값 256을 주어 실제 색 값은 0~255가 된다.
        p.add(rScr = new Scrollbar(Scrollbar.HORIZONTAL,  50, 1, 0, 256));
        p.add(gScr = new Scrollbar(Scrollbar.HORIZONTAL, 100, 1, 0, 256));
        p.add(bScr = new Scrollbar(Scrollbar.HORIZONTAL, 200, 1, 0, 256));
        // 값 변화 콜백을 등록한다. 초록과 파랑에도 같은 객체를 등록한다.
        rScr.addAdjustmentListener(this);
        gScr.addAdjustmentListener(this);
        bScr.addAdjustmentListener(this);
        // 스크롤바 빈 영역(트랙)을 클릭했을 때 한 번에 30씩 증감하도록 지정한다.
        rScr.setBlockIncrement(30);
        gScr.setBlockIncrement(30);
        bScr.setBlockIncrement(30);
        // 각 스크롤바 바탕에 색상 힌트를 입힌다.
        rScr.setBackground(Color.red);
        gScr.setBackground(Color.green);
        bScr.setBackground(Color.blue);
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    public void adjustmentValueChanged(AdjustmentEvent e) {
        if (  e.getAdjustmentType() == AdjustmentEvent.UNIT_INCREMENT   ||  e.getAdjustmentType() == AdjustmentEvent.BLOCK_INCREMENT  ||  e.getAdjustmentType() == AdjustmentEvent.UNIT_DECREMENT ||  e.getAdjustmentType() == AdjustmentEvent.BLOCK_DECREMENT ||  e.getAdjustmentType() == AdjustmentEvent.TRACK) {
            // 어느 스크롤바에서 이벤트가 왔든 세 채널 값을 함께 읽는다.
            int r = rScr.getValue();
            int g = gScr.getValue();
            int b = bScr.getValue();
            // 바뀐 RGB 값으로 프레임 배경과 각 채널 레이블 텍스트를 갱신하고 다시 그린다.
            f.setBackground(new Color(r, g, b));
            rLbl.setText("빨강 : " + r);
            gLbl.setText("초록 : " + g);
            bLbl.setText("파랑 : " + b);
            f.repaint();
        }
    }

    public static void main(String[] args) {
        ScrollBarDemo sb = new ScrollBarDemo();
    }
}
