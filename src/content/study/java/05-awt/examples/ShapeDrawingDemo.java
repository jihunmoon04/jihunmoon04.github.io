import java.awt.Canvas;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.EventQueue;
import java.awt.Font;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

public class ShapeDrawingDemo extends Canvas {
    @Override
    public void paint(Graphics graphics) {
        graphics.setColor(Color.BLACK);
        graphics.drawLine(10, 20, 480, 20);
        graphics.drawRect(10, 35, 80, 55);
        graphics.fillRect(110, 35, 80, 55);
        graphics.drawRoundRect(210, 35, 80, 55, 10, 30);
        graphics.fillRoundRect(310, 35, 80, 55, 30, 10);

        graphics.drawOval(10, 105, 100, 70);
        graphics.drawArc(130, 105, 100, 70, 30, 270);
        graphics.fillArc(250, 105, 100, 70, 30, 270);
        graphics.fillOval(380, 105, 70, 70);

        int[] x = {10, 50, 70, 95, 140, 10};
        int[] y = {250, 190, 205, 185, 250, 250};
        graphics.drawPolygon(x, y, x.length - 1);
        graphics.translate(155, 0);
        graphics.drawPolygon(x, y, x.length);
        graphics.translate(155, 0);
        graphics.fillPolygon(x, y, x.length - 1);
        graphics.translate(-310, 0);

        graphics.setColor(Color.RED);
        graphics.drawRect(10, 275, 80, 35);
        graphics.setColor(new Color(150, 200, 250));
        graphics.fillRect(110, 275, 80, 35);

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
