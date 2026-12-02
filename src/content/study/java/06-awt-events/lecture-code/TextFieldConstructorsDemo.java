// 6강 강의자료 p.35 (이미지 안 코드; 실행용 Frame/main 보완)
import java.awt.*;

public class TextFieldConstructorsDemo {
    public static void main(String[] args) {
        Frame f = new Frame("TextField Constructors");
        f.setLayout(new FlowLayout());
        TextField tf1, tf2, tf3, tf4;
        // 초기 문자열과 열 수를 지정하지 않는 형태다.
        tf1 = new TextField();
        tf2 = new TextField("", 20);
        tf3 = new TextField("Hello!");
        // 초기 문자열과 열 수를 함께 전달한다.
        tf4 = new TextField("Hello", 30);
        f.add(new Label("tf1"));
        f.add(tf1);
        f.add(new Label("tf2"));
        f.add(tf2);
        f.add(new Label("tf3"));
        f.add(tf3);
        f.add(new Label("tf4"));
        f.add(tf4);
        f.addWindowListener(new WindowDestroyer());
        f.setSize(600, 180);
        f.setVisible(true);
    }
}
