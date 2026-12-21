// 강의 PDF p.4 — Frame의 paint()를 재정의해 반복 사각형을 그리는 예제
// Graphics, Frame 등 AWT 기본 클래스를 불러온다.
import java.awt.*;
// WindowAdapter, WindowEvent 등 창 이벤트 클래스를 불러온다.
import java.awt.event.*;

// Frame을 상속받아 paint() 메서드에서 직접 도형을 그리는 예제
public class grPrgYeJe extends Frame {
    public grPrgYeJe(String str) {
        // 부모 클래스(Frame)의 생성자에 창 제목을 전달한다.
        super(str);
    }

    // 창이 처음 열리거나 크기가 바뀌어 다시 그려야 할 때 AWT가 자동으로 호출한다.
    public void paint(Graphics g) {
        // 왼쪽 위를 오른쪽 아래로 20씩 옮기고 너비와 높이를 40씩 줄인다.
        // i = 7부터는 높이가 음수가 되어 화면에 그려지지 않는다.
        for (int i=0 ; i<30 ; i++) g.drawRect(10+i*20,10+i*20 ,450-i*40,250-i*40);
    }

    public static void main(String[] args) {
        // 사용자 정의 Frame 인스턴스 생성
        grPrgYeJe frm =  new grPrgYeJe(" example of Graphic program");
        // 창 크기 지정: 너비 500, 높이 300 픽셀
        frm.setSize(500, 300);
        // 창 닫기 버튼을 처리할 리스너 객체 생성
        WindowDestroyer listener = new WindowDestroyer();
        // 닫기 동작을 처리할 객체를 이 프레임에 등록한다.
        frm.addWindowListener(listener);
        // 창을 화면에 표시하면 AWT가 내부적으로 paint(g)를 호출한다.
        frm.setVisible(true);
    }
}
