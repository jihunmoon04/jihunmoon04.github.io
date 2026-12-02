// 강의 PDF p.33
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
        WindowDestroyer listener = new WindowDestroyer();
        // window destroy button
        f.addWindowListener(listener);
        f.setVisible(true);
    }
}
