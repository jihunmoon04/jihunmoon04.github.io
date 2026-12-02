// 강의 PDF p.36
import java.awt.*;

public class ExBorderLayout extends Frame {
    public ExBorderLayout (String str) {
        super(str);
    }

    public static void main(String args[]) {
        ExBorderLayout f = new ExBorderLayout("Simple BorderLayout Example");
        // 이 창의 자식을 다섯 영역에 배치한다.
        f.setLayout(new BorderLayout());
        Button bn = new Button("Bn");
        Button bs = new Button("Bs");
        Button be = new Button("Be");
        Button bw = new Button("Bw");
        Button bc = new Button("Bc");
        f.add(bn, BorderLayout.NORTH);
        f.add(bs, BorderLayout.SOUTH);
        f.add(be, BorderLayout.EAST);
        f.add(bw, BorderLayout.WEST);
        // 다른 영역이 배치된 뒤 남은 가운데 공간을 채운다.
        f.add(bc, BorderLayout.CENTER);
        f.setSize(200,200);
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }
}
