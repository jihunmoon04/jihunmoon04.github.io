// 강의 PDF p.17
import java.awt.*;

public class grMunJaYul extends Frame {
    public grMunJaYul(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        setBackground(Color.white);
        //white background
        g.drawString("문자열 출력", 10,40);
        Font fnt = new Font("바탕체", Font.BOLD, 30);
        // 이미 만든 Font 객체를 현재 Graphics에 적용한다.
        g.setFont(fnt);
        g.drawString("자바를 잡아라 !", 10,70);
        g.setFont(new Font("바탕체", Font.BOLD + Font.ITALIC, 50));
        String str = "JAVA Java 자바";
        // 140은 글자 기준선의 y 좌표다.
        g.drawString(str, 10,140);
    }

    public static void main(String[] args) {
        Frame frm =  new grMunJaYul("String");
        // frame construction
        frm.setSize(500, 300);
        // size of the frame
        WindowDestroyer listener = new WindowDestroyer();
        // window destroy button
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
