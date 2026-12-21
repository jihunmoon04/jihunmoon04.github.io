// 6강 강의자료 p.39 (이미지 안 코드; 실행용 Frame/main 보완) — 단일 선택 List에 10개 항목 추가하기
import java.awt.*;

public class PlanetListDemo {
    public static void main(String[] args) {
        Frame cnt = new Frame("Planet List");
        // 한 번에 보이는 줄 수를 4로 지정하고 다중 선택은 끈다.
        List lst = new List(4, false);
        lst.add("Mercury");
        lst.add("Venus");
        lst.add("Earth");
        lst.add("JavaSoft");
        lst.add("Mars");
        lst.add("Jupiter");
        lst.add("Saturn");
        lst.add("Uranus");
        lst.add("Neptune");
        lst.add("Pluto");
        cnt.add(lst);
        cnt.addWindowListener(new WindowDestroyer());
        cnt.pack();
        cnt.setVisible(true);
    }
}
