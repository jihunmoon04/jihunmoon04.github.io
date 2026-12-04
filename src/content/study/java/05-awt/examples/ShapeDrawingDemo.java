import java.awt.Canvas;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.EventQueue;
import java.awt.Font;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

// Graphics의 선·사각형·타원·호·다각형·색상·글꼴 메서드를 한 화면에 그리는 예제
public class ShapeDrawingDemo extends Canvas {
    @Override
    public void paint(Graphics graphics) {
        // 1. 선과 사각형 (draw*: 윤곽선, fill*: 내부 채움)
        graphics.setColor(Color.BLACK);
        graphics.drawLine(10, 20, 480, 20);
        graphics.drawRect(10, 35, 80, 55);
        graphics.fillRect(110, 35, 80, 55);
        // 마지막 두 인자는 모서리 둥근 호의 가로·세로 지름이다.
        graphics.drawRoundRect(210, 35, 80, 55, 10, 30);
        graphics.fillRoundRect(310, 35, 80, 55, 30, 10);

        // 2. 타원(원 포함)과 호(시작 각도 30°, 반시계 방향 270° 회전)
        graphics.drawOval(10, 105, 100, 70);
        graphics.drawArc(130, 105, 100, 70, 30, 270);
        graphics.fillArc(250, 105, 100, 70, 30, 270);
        graphics.fillOval(380, 105, 70, 70);

        // 3. 다각형과 원점 이동(translate): 앞 5점만 쓰면 마지막 점과 첫 점을 자동으로 잇는다.
        int[] x = {10, 50, 70, 95, 140, 10};
        int[] y = {250, 190, 205, 185, 250, 250};
        graphics.drawPolygon(x, y, x.length - 1);
        graphics.translate(155, 0);
        graphics.drawPolygon(x, y, x.length);
        graphics.translate(155, 0);
        graphics.fillPolygon(x, y, x.length - 1);
        // 다음 도형 좌표가 밀리지 않도록 이동한 원점을 되돌린다.
        graphics.translate(-310, 0);

        // 4. 색상 지정: 기본 상수(Color.RED)와 RGB 값(new Color(r, g, b))
        graphics.setColor(Color.RED);
        graphics.drawRect(10, 275, 80, 35);
        graphics.setColor(new Color(150, 200, 250));
        graphics.fillRect(110, 275, 80, 35);

        // 5. 글꼴과 문자열 출력: drawString의 y 좌표는 글자의 기준선(baseline)이다.
        graphics.setColor(Color.BLACK);
        graphics.drawString("Default font", 10, 340);
        graphics.setFont(new Font("Dialog", Font.BOLD, 30));
        graphics.drawString("Bold 30 pt", 10, 380);
        graphics.setFont(new Font("Dialog", Font.BOLD | Font.ITALIC, 36));
        graphics.drawString("Bold italic 36 pt", 10, 430);
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> {
            Frame window = new Frame("AWT - Shapes, Color and Text");
            ShapeDrawingDemo drawing = new ShapeDrawingDemo();
            drawing.setBackground(new Color(255, 252, 221));
            // Canvas가 원하는 크기를 알려주고 window.pack()으로 창 크기를 자동 맞춤한다.
            drawing.setPreferredSize(new Dimension(500, 455));
            window.add(drawing);
            window.pack();
            window.addWindowListener(new WindowAdapter() {
                @Override
                public void windowClosing(WindowEvent event) {
                    window.dispose();
                }
            });
            window.setVisible(true);
        });
    }
}
