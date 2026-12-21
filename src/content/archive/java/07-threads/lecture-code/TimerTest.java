// 7강 강의자료 36~39쪽 — 6개 도시 시간대를 독립 데몬 타이머 스레드로 표시하는 시계 예제
import java.awt.Canvas;
import java.awt.Color;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.GridLayout;
import java.util.Calendar;
import java.util.TimeZone;

public class TimerTest extends Frame {
    public TimerTest() {
        super("TimerTest");
        setLayout(new GridLayout(2, 3));
        add(new ClockCanvas("Seoul", "Asia/Seoul"));
        add(new ClockCanvas("Chicago", "America/Chicago"));
        add(new ClockCanvas("London", "Europe/London"));
        add(new ClockCanvas("Moscow", "Europe/Moscow"));
        add(new ClockCanvas("Paris", "Europe/Paris"));
        add(new ClockCanvas("Beijing", "Asia/Shanghai"));
        setSize(450, 300);
        setBackground(Color.GRAY);
        addWindowListener(new WindowDestroyer());
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> new TimerTest().setVisible(true));
    }

    private interface Timed {
        void tick(Timer t);
    }

    private static final class Timer extends Thread {
        private final Timed target;
        private final int interval;

        Timer(Timed target, int interval) {
            this.target = target;
            this.interval = interval;
            // 타이머 시작 전에 데몬으로 설정한다.
            setDaemon(true);
        }

        @Override
        public void run() {
            try {
                while (true) {
                    sleep(interval);
                    // 한 번의 대기가 끝나면 현재 타이머 스레드에서 대상 Canvas의 tick을 부른다.
                    target.tick(this);
                }
            } catch (InterruptedException e) {
                interrupt();
            }
        }
    }

    private static final class ClockCanvas extends Canvas implements Timed {
        private static final int BASE_X = 10;
        private static final int BASE_Y = 10;
        private static final int DIAMETER = 100;
        private static final int CENTER = BASE_X + DIAMETER / 2;

        private final String city;
        private final TimeZone timeZone;
        private volatile int seconds;

        ClockCanvas(String city, String zoneId) {
            this.city = city;
            timeZone = TimeZone.getTimeZone(zoneId);
            Timer timer = new Timer(this, 1000);
            tick(timer);
            timer.start();
        }

        @Override
        public void paint(Graphics g) {
            g.setColor(Color.WHITE);
            g.fillOval(BASE_X, BASE_Y, DIAMETER, DIAMETER);

            int time = seconds;
            // 초 단위 값을 12시간 주기의 시침 각도로 변환한다.
            double hourAngle = 2 * Math.PI * (time - 3 * 60 * 60) / (12 * 60 * 60);
            double minuteAngle = 2 * Math.PI * (time - 15 * 60) / (60 * 60);
            double secondAngle = 2 * Math.PI * (time - 15) / 60;

            g.setColor(Color.BLACK);
            drawHand(g, hourAngle, 30);
            drawHand(g, minuteAngle, 40);
            g.setColor(Color.BLUE);
            drawHand(g, secondAngle, 45);
            g.setColor(Color.BLACK);
            g.drawString(city, BASE_X, BASE_Y + DIAMETER + 10);
        }

        private void drawHand(Graphics g, double angle, int length) {
            g.drawLine(CENTER, CENTER,
                    CENTER + (int) (length * Math.cos(angle)),
                    CENTER + (int) (length * Math.sin(angle)));
        }

        @Override
        public void tick(Timer t) {
            // 강의의 (시 - LOCAL + offset) 대신 도시 시간대의 시 값을 읽는다.
            // 같은 현재 시점을 이 도시의 현지 시각 필드로 읽는다.
            Calendar rightNow = Calendar.getInstance(timeZone);
            seconds = rightNow.get(Calendar.HOUR) * 60 * 60
                    + rightNow.get(Calendar.MINUTE) * 60
                    + rightNow.get(Calendar.SECOND);
            repaint();
        }
    }
}
