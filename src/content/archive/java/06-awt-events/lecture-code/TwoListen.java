// 6강 강의자료 p.19-20 — MouseMotionListener와 MouseListener를 동시에 구현해 드래그/진입/이탈 처리
import java.awt.*;
import java.awt.event.*;

public class TwoListen implements  MouseMotionListener, MouseListener {
    private TextField tf;
    private Frame f;
    public TwoListen () {
        f = new Frame("Two mouse listeners example");
        f.add(new Label ("Click and drag the mouse"), BorderLayout.NORTH);
        tf = new TextField(30);
        f.add(tf, BorderLayout.SOUTH);
        // 이동·드래그 계열 이벤트를 등록한다.
        f.addMouseMotionListener(this);
        // 클릭·버튼·진입·이탈 계열을 같은 객체에 등록한다.
        f.addMouseListener(this);
        f.setSize(300,200);
        // 창 닫기 버튼 클릭 시 프로그램을 종료하는 리스너를 등록한다.
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
    }

    // 드래그 시 이벤트가 발생한 컴포넌트 기준 좌표를 읽는다.
    public void mouseDragged(MouseEvent e) {
        String s = "Mouse dragging: X = " + e.getX() + " Y = " + e.getY();
        tf.setText(s);
    }

    public void mouseEntered(MouseEvent e) {
        String s = "The mouse Entered";
        tf.setText(s);
    }

    public void mouseExited(MouseEvent e) {
        String s = "The mouse has left the building";
        tf.setText(s);
    }

    public void mouseMoved(MouseEvent e) {
    }

    public void mouseReleased(MouseEvent e) {
    }

    public void mouseClicked(MouseEvent e) {
    }

    public void mousePressed(MouseEvent e) {
    }

    public static void main(String args[]) {
        TwoListen two = new TwoListen();
    }
}
