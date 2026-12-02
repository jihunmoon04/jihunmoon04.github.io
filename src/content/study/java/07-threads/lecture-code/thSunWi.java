// 7강 강의자료 24쪽의 actionPerformed를 20~22쪽 예제에 적용
import java.awt.EventQueue;
import java.awt.event.ActionEvent;

public class thSunWi extends thPgwinCha {
    public thSunWi() {
        super("thSunWi");
    }

    @Override
    public void actionPerformed(ActionEvent evt) {
        if ("펭귄".equals(evt.getActionCommand())) {
            thIdong pgwin = new thIdong(cvas, "/pgwin.gif", 0);
            // 펭귄은 기본 우선순위 5를 받는다.
            pgwin.setPriority(Thread.NORM_PRIORITY);
            pgwin.start();
        } else if ("차".equals(evt.getActionCommand())) {
            thIdong cha = new thIdong(cvas, "/CHA.GIF", 1);
            // 자동차는 기본값보다 2 높은 7을 받는다.
            cha.setPriority(Thread.NORM_PRIORITY + 2);
            cha.start();
        } else if ("종료".equals(evt.getActionCommand())) {
            System.exit(0);
        }
    }

    public static void main(String[] args) {
        EventQueue.invokeLater(() -> new thSunWi().setVisible(true));
    }
}
