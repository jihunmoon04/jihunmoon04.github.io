// 강의 PDF p.30 — 수동 배치(setLayout(null))로 Frame 안에 Panel 포함하기
import java.awt.*;

public class FrameWithPanel extends Frame {
    public FrameWithPanel (String str) {
        super(str);
    }
    public static void main (String args[]) {
        FrameWithPanel fr = new FrameWithPanel("Frame with Panel");
        Panel pan = new Panel();
        fr.setSize(200,200);
        fr.setBackground(Color.blue);
        // 프레임의 기본 배치 관리자를 끄고 자식의 위치와 크기를 직접 관리한다.
        fr.setLayout(null);
        // 패널의 크기를 정한다. 이 호출만으로 패널이 창에 붙지는 않는다.
        pan.setSize(100,100);
        pan.setBackground(Color.yellow);
        // 패널을 프레임에 추가해야 실제로 화면에 표시된다.
        fr.add(pan);
        // 창 닫기 버튼 이벤트를 처리할 리스너를 등록한다.
        WindowDestroyer listener = new WindowDestroyer();
        fr.addWindowListener(listener);
        fr.setVisible(true);
    }
}
