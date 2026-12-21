// 강의 PDF p.3 — 제목과 크기만 지정한 빈 Frame 창 띄우기
// AWT의 Frame 등 기본 GUI 클래스를 불러온다.
import java.awt.*;

class NotHellowWorld1 {
    public static void main(String[] args) {
        // 제목 표시줄이 "ex window"인 빈 최상위 창 객체를 생성한다.
        Frame f = new Frame("ex window");
        // 너비와 높이를 정한다. 이 단계에서는 창이 화면에 표시되지 않는다.
        f.setSize(300, 200);
        // 크기를 지정한 창을 화면에 표시한다. (닫기 리스너가 없어 콘솔에서 Ctrl+C로 종료한다.)
        f.setVisible(true);
    }
}
