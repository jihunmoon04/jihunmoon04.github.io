// 강의 PDF p.17 — Font 설정(setFont)과 문자열 기준선(drawString) 위치 이해
import java.awt.*;

public class grMunJaYul extends Frame {
    public grMunJaYul(String str) {
        super(str);
    }

    public void paint(Graphics g) {
        // 창의 배경색을 흰색으로 설정하고 기본 글꼴로 문자열을 출력한다.
        setBackground(Color.white);
        g.drawString("문자열 출력", 10,40);
        Font fnt = new Font("바탕체", Font.BOLD, 30);
        // 이미 만든 Font 객체를 현재 Graphics에 적용한다.
        g.setFont(fnt);
        g.drawString("자바를 잡아라 !", 10,70);
        // BOLD + ITALIC 스타일을 결합한 50pt 글꼴을 적용한다.
        g.setFont(new Font("바탕체", Font.BOLD + Font.ITALIC, 50));
        String str = "JAVA Java 자바";
        // 140은 글자가 올라앉는 기준선(baseline)의 y 좌표다.
        g.drawString(str, 10,140);
    }

    public static void main(String[] args) {
        Frame frm =  new grMunJaYul("String");
        // 프레임 크기를 500×300으로 지정하고 닫기 리스너를 등록한다.
        frm.setSize(500, 300);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
