// 7강 강의자료 12~13쪽 — 별도 스레드 없이 이벤트 처리 스레드(EDT)에서 공을 움직여 응답 멈춤 비교하기
import java.awt.BorderLayout;
import java.awt.Button;
import java.awt.Canvas;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.Panel;
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.util.ArrayList;
import java.util.List;

public class Bounce extends Frame implements ActionListener {
    protected final BallCanvas canvas = new BallCanvas();

    public Bounce(String title) {
        super(title);
        add(canvas, BorderLayout.CENTER);

        Panel buttons = new Panel();
        Button start = new Button("Start");
        Button close = new Button("Close");
        start.addActionListener(this);
        close.addActionListener(this);
        buttons.add(start);
        buttons.add(close);
        add(buttons, BorderLayout.SOUTH);

        setSize(400, 300);
        addWindowListener(new WindowDestroyer());
    }

    @Override
    public void actionPerformed(ActionEvent evt) {
        if ("Start".equals(evt.getActionCommand())) {
            startBall();
        } else if ("Close".equals(evt.getActionCommand())) {
            System.exit(0);
        }
    }

    protected void startBall() {
        // 이벤트 처리 스레드에서 호출하므로 1000번 이동하는 동안 버튼 처리가 대기한다.
        // 일반 메서드 호출이므로 Start를 받은 이벤트 처리 스레드가 이동을 끝까지 실행한다.
        new Ball(canvas, Color.BLACK).bounce();
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> new Bounce("Bounce").setVisible(true));
    }

    static final class BallCanvas extends Canvas {
        private final List<Ball> balls = new ArrayList<>();

        synchronized void addBall(Ball ball) {
            balls.add(ball);
        }

        synchronized void removeBall(Ball ball) {
            balls.remove(ball);
        }

        @Override
        public synchronized void paint(Graphics g) {
            for (Ball ball : balls) {
                ball.draw(g);
            }
        }
    }

    static final class Ball {
        private static final int XSIZE = 20;
        private static final int YSIZE = 20;

        private final BallCanvas box;
        private final Color color;
        private int x;
        private int y;
        private int dx = 2;
        private int dy = 2;

        Ball(BallCanvas box, Color color) {
            this.box = box;
            this.color = color;
        }

        private void draw(Graphics g) {
            g.setColor(color);
            g.fillOval(x, y, XSIZE, YSIZE);
        }

        private void move() {
            Dimension size = box.getSize();
            int maxX = Math.max(0, size.width - XSIZE);
            int maxY = Math.max(0, size.height - YSIZE);

            x += dx;
            y += dy;
            if (x < 0 || x >= maxX) {
                x = Math.clamp(x, 0, maxX);
                dx = -dx;
            }
            if (y < 0 || y >= maxY) {
                y = Math.clamp(y, 0, maxY);
                dy = -dy;
            }
        }

        void bounce() {
            boolean onEventThread = EventQueue.isDispatchThread();
            box.addBall(this);
            try {
                for (int i = 0; i < 1000; i++) {
                    synchronized (box) {
                        move();
                        if (onEventThread) {
                            // Bounce의 이벤트 스레드가 바쁜 동안에도 그림을 갱신한다.
                            Graphics g = box.getGraphics();
                            if (g != null) {
                                try {
                                    box.update(g);
                                } finally {
                                    g.dispose();
                                }
                            }
                        }
                    }
                    if (!onEventThread) {
                        box.repaint();
                    }
                    // 호출한 스레드가 5ms를 기준으로 잠든다. 이 예제에서는 이벤트 처리 스레드다.
                    Thread.sleep(5);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } finally {
                box.removeBall(this);
                box.repaint();
            }
        }
    }
}
