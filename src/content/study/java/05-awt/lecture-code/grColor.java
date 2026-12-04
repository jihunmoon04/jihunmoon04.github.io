// 강의 PDF p.15 — Component 배경색(setBackground)과 Graphics 전경색(setColor, RGB) 비교
import java.awt.*;

public class grColor extends Frame {
    public grColor(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        // 이 창의 배경색을 노란색으로 지정한다.
        setBackground(Color.yellow);
        // 이후 그리기 색을 빨간색으로 지정해 테두리만 그린다.
        g.setColor(Color.red);
        g.drawRect(10,30, 180,120);
        // 이 다음 그리기 작업에서 사용할 사용자 정의 RGB(150, 200, 250) 색을 지정한다.
        g.setColor(new Color(150,200,250));
        g.fillRect(10,160, 180,120);
    }

    public static void main(String[] args) {
        Frame frm =  new grColor("Set Color");
        frm.setSize(300, 300);
        // 창 닫기 버튼 이벤트를 처리할 리스너를 등록한다.
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
