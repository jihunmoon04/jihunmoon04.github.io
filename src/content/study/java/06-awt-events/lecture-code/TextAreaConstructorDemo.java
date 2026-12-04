// 6강 강의자료 p.30 (이미지 안 코드; 실행용 Frame/main 보완) — TextArea(초기 문자열, 행 수, 열 수) 생성자 확인
import java.awt.*;

public class TextAreaConstructorDemo {
    public static void main(String[] args) {
        Frame f = new Frame("TextArea Constructor");
        // 초기 문자열, 표시 행 수, 표시 열 수의 순서다.
        f.add(new TextArea("Hello", 5, 40));
        f.addWindowListener(new WindowDestroyer());
        f.pack();
        f.setVisible(true);
    }
}
