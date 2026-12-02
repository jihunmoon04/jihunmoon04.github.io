// 강의 PDF p.6
import java.awt.*;
import java.awt.event.*;
/********************************************************************
*If you register an object of this class as a listener to any object
*of the class Frame, then if the user clicks the close-window button
*in the Frame, the object of this class will end the program and
*close the Frame. (It will also respond to other "closing window"
*events, but you need not worry about that now.)
********************************************************************/
public class WindowDestroyer extends WindowAdapter {
    // 닫기 요청을 받았을 때 AWT가 이 메서드를 호출한다.
    public void windowClosing(WindowEvent e) {
        // 강의 예제에서 사용하는 종료 정책이다. 열린 창과 관계없이 JVM을 종료한다.
        System.exit(0);
    }
}
