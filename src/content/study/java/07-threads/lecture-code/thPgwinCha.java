// 7강 강의자료 20~22쪽 — 펭귄(pgwin.gif)과 차(CHA.GIF)를 각각 독립 스레드로 움직이는 애니메이션 창
import java.awt.BorderLayout;
import java.awt.Button;
import java.awt.Canvas;
import java.awt.Color;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.Panel;
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.CopyOnWriteArrayList;
import javax.imageio.ImageIO;

public class thPgwinCha extends Frame implements ActionListener {
    protected final MotionCanvas cvas = new MotionCanvas();

    public thPgwinCha() {
        this("thPgwinCha");
    }

    protected thPgwinCha(String title) {
        super(title);
        cvas.setBackground(Color.WHITE);
        add(cvas, BorderLayout.CENTER);

        Panel buttons = new Panel();
        for (String label : new String[] {"펭귄", "차", "종료"}) {
            Button button = new Button(label);
            button.addActionListener(this);
            buttons.add(button);
        }
        add(buttons, BorderLayout.SOUTH);

        setSize(500, 300);
        addWindowListener(new WindowDestroyer());
    }

    @Override
    public void actionPerformed(ActionEvent evt) {
        switch (evt.getActionCommand()) {
            // 버튼 이벤트는 AWT에서 처리하고 실제 이동은 새 스레드에 맡긴다.
            case "펭귄" -> new thIdong(cvas, "/pgwin.gif", 0).start();
            case "차" -> new thIdong(cvas, "/CHA.GIF", 1).start();
            case "종료" -> System.exit(0);
        }
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> new thPgwinCha().setVisible(true));
    }

    static final class MotionCanvas extends Canvas {
        private final List<thIdong> sprites = new CopyOnWriteArrayList<>();

        @Override
        public void paint(Graphics g) {
            for (thIdong sprite : sprites) {
                // AWT가 새로 그릴 때 객체의 현재 위치를 사용한다.
                g.drawImage(sprite.img, sprite.x, sprite.y, this);
            }
        }
    }

    static final class thIdong extends Thread {
        private final MotionCanvas cvas;
        private final BufferedImage img;
        private final int y;
        private volatile int x;
        private int step = 3;

        thIdong(MotionCanvas cvas, String imgfile, int row) {
            this.cvas = cvas;
            y = 30 + 100 * row;
            try {
                img = ImageIO.read(Objects.requireNonNull(
                        thPgwinCha.class.getResource(imgfile), imgfile));
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }

        @Override
        public void run() {
            cvas.sprites.add(this);
            try {
                while (!isInterrupted()) {
                    IDong();
                    // 현재 이동 스레드를 약 0.03초 동안 대기 상태로 둔다.
                    Thread.sleep(30); // 슬라이드 주석의 0.03초
                }
            } catch (InterruptedException e) {
                interrupt();
            } finally {
                cvas.sprites.remove(this);
                cvas.repaint();
            }
        }

        private void IDong() {
            int lastX = Math.max(0, cvas.getWidth() - img.getWidth());
            int nextX = x + step;
            if (nextX < 0 || nextX > lastX) {
                step = -step;
            }
            x = Math.clamp(nextX, 0, lastX);
            cvas.repaint();
        }
    }
}
