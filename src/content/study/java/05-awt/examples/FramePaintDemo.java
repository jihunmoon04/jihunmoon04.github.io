import java.awt.Canvas;
import java.awt.Color;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

public class FramePaintDemo {
    public static void main(String[] args) {
        EventQueue.invokeLater(() -> {
            Frame window = new Frame("AWT - Frame and Paint");
            Canvas drawing = new Canvas() {
                @Override
                public void paint(Graphics graphics) {
                    for (int index = 0; index < 7; index++) {
                        int origin = 10 + index * 20;
                        graphics.drawRect(origin, origin, 450 - index * 40, 250 - index * 40);
                    }
                }
            };
            drawing.setBackground(Color.WHITE);
            window.add(drawing);
            window.setSize(520, 340);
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
