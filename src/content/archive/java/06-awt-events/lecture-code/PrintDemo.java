// 6강 강의자료 p.66-67 (66쪽의 인쇄/자원 정리를 67쪽 예제에 합침; 취소 처리 보완)
import java.awt.*;

public class PrintDemo extends Frame {
    public PrintDemo(String str) {
        super(str);
        add(new Label("JAVA Chapter 6 - Print Test", Label.CENTER));
        setSize(400, 200);
        addWindowListener(new WindowDestroyer());
    }

    public static void main(String[] args) {
        PrintDemo f = new PrintDemo("Print Test");
        f.setVisible(true);
        Toolkit t = f.getToolkit();
        // 인쇄 설정 대화상자를 사용해 작업을 연다. 취소되면 null이다.
        PrintJob job = t.getPrintJob(f, "MyPrintJob", null);
        if (job == null) return; // 사용자가 인쇄 대화상자를 취소하면 즉시 종료한다.
        try {
            Graphics g = job.getGraphics();
            if (g != null) {
                try {
                    // 창 자식의 내용을 화면이 아닌 인쇄용 Graphics에 그린다.
                    f.printComponents(g);
                } finally {
                    g.dispose();
                }
            }
        } finally {
            // 인쇄 그래픽을 반납한 뒤 인쇄 작업을 끝낸다.
            job.end();
        }
    }
}
