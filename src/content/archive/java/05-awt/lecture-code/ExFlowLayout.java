// 강의 PDF p.33 — FlowLayout으로 버튼을 왼쪽에서 오른쪽으로 차례대로 배치하고 pack()으로 창 크기 맞춤
import java.awt.*;

public class ExFlowLayout extends Frame {
    public ExFlowLayout (String str) {
        super(str);
    }

    public static void main(String args[]) {
        ExFlowLayout f = new ExFlowLayout("Simple FlowLayout Example");
        // 프레임 기본값인 BorderLayout을 FlowLayout으로 바꾼다.
        f.setLayout(new FlowLayout());
        Button b1 = new Button("Press Me");
        Button b2 = new Button("Don't Press Me");
        f.add(b1);
        f.add(b2);
        // 버튼의 선호 크기와 여백을 기준으로 창 크기를 계산한다.
        f.pack();
        // 창 닫기 버튼 이벤트를 처리할 리스너를 연결한다.
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }
}
