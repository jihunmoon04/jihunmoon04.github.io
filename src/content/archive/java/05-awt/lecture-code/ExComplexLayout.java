// 강의 PDF p.42 — BorderLayout(Frame)과 FlowLayout(Panel)을 중첩한 복합 배치
import java.awt.*;

public class ExComplexLayout extends Frame {
    public ExComplexLayout (String str) {
        super(str);
    }

    public static void main(String args[]) {
        ExComplexLayout f = new ExComplexLayout("Complex Layout Example");
        // 바깥 프레임은 BorderLayout으로 전체 영역을 나눈다.
        f.setLayout(new BorderLayout());
        Button bw = new Button("West");
        Button bc = new Button("WorkSpace Region");
        f.add(bw, BorderLayout.WEST);
        f.add(bc, BorderLayout.CENTER);
        // 패널은 기본 FlowLayout으로 자기 자식을 배치한다.
        Panel p = new Panel();
        Button bfile = new Button("File");
        Button bhelp = new Button("Help");
        p.add(bfile);
        p.add(bhelp);
        // 패널 전체의 위치는 바깥 프레임의 BorderLayout이 결정한다.
        f.add(p, BorderLayout.NORTH);
        // 자식 컴포넌트 크기에 맞춰 프레임 크기를 자동 결정한다.
        f.pack();
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }
}
