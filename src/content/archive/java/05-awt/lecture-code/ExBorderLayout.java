// 강의 PDF p.36 — BorderLayout으로 다섯 방향(NORTH, SOUTH, EAST, WEST, CENTER)에 버튼 배치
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
        // 상·하·좌·우 영역에 각각 버튼을 배치한다.
        f.add(bn, BorderLayout.NORTH);
        f.add(bs, BorderLayout.SOUTH);
        f.add(be, BorderLayout.EAST);
        f.add(bw, BorderLayout.WEST);
        // 다른 영역이 배치된 뒤 남은 가운데 공간을 채운다.
        f.add(bc, BorderLayout.CENTER);
        f.setSize(200,200);
        // 창 닫기 버튼 클릭 시 프로그램을 종료하는 리스너를 등록한다.
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }
}
