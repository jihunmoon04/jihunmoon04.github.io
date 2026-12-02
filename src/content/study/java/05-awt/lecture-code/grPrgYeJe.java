// 강의 PDF p.4
import java.awt.*;
// Graphic Methods are mostly defined in java.awt
import java.awt.event.*;

public class grPrgYeJe extends Frame {
    public grPrgYeJe(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        // 왼쪽 위를 오른쪽 아래로 20씩 옮기고 너비와 높이를 40씩 줄인다.
        for (int i=0 ; i<30 ; i++) g.drawRect(10+i*20,10+i*20 ,450-i*40,250-i*40);
    }

    public static void main(String[] args) {
        grPrgYeJe frm =  new grPrgYeJe(" example of Graphic program");
        //frame construction
        frm.setSize(500, 300);
        // frame size : 500*300(pixel)
        WindowDestroyer listener = new WindowDestroyer();
        // window destroy button
        // 닫기 동작을 처리할 객체를 이 프레임에 등록한다.
        frm.addWindowListener(listener);
        frm.setVisible(true);
        // frame indication
    }
}
