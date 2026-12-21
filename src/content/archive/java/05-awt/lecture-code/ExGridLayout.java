// 강의 PDF p.38 — 3행 2열 GridLayout 격자에 버튼 6개를 순서대로 배치
import java.awt.*;

public class ExGridLayout extends Frame {
    public ExGridLayout (String str) {
        super(str);
    }

    public static void main(String args[]) {
        ExGridLayout f = new ExGridLayout("Simple GridLayout Example");
        // 3행을 두고, 여섯 버튼을 배치하면 한 행에 두 개씩 들어간다.
        f.setLayout(new GridLayout(3,2));
        Button b1 = new Button("B1");
        Button b2 = new Button("B2");
        Button b3 = new Button("B3");
        Button b4 = new Button("B4");
        Button b5 = new Button("B5");
        Button b6 = new Button("B6");
        // 추가 순서(왼쪽→오른쪽, 위→아래)대로 3×2 칸을 채운다.
        f.add(b1);
        f.add(b2);
        f.add(b3);
        f.add(b4);
        f.add(b5);
        f.add(b6);
        // 격자의 선호 크기에 맞춰 창 크기를 정한다.
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }
}
