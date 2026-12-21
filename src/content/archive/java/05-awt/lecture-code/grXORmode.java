// 강의 PDF p.23 — setXORMode(Color)를 이용한 픽셀 색상 XOR 조합 동작 확인
import java.awt.*;

public class grXORmode extends Frame {
    public grXORmode(String str) {
        super(str);
        setBackground(Color.white);
    }

    public void paint(Graphics g) {
        // 기본 덮어쓰기(Paint) 모드로 빨간 사각형을 먼저 그린다.
        g.setColor(Color.red);
        g.fillRect(10,10, 200,100);
        // 새 색과 기존 픽셀을 XOR로 결합하도록 바꾼다.
        g.setXORMode(Color.blue);
        // 빨간 배경 위와 흰 배경 위의 XOR 연산 결과가 서로 다르게 나타난다.
        g.fillRect(100,50, 200,100);
    }

    public static void main(String[] args) {
        Frame frm =  new grXORmode("XOR MODE");
        frm.setSize(500, 300);
        // 창 닫기 버튼 이벤트를 처리할 리스너를 등록한다.
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
