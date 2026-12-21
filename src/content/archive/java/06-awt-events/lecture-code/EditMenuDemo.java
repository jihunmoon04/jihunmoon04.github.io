// 6강 강의자료 p.60 (부분 코드; 실행용 Frame/main 보완)
import java.awt.*;

public class EditMenuDemo {
    public static void main(String[] args) {
        Frame f = new Frame("Edit Menu");
        // 프레임에 붙일 메뉴 표시줄을 만든다.
        MenuBar mb = new MenuBar();
        Menu editMenu = new Menu("Edit");
        editMenu.add(new MenuItem("Copy"));
        // Copy와 Paste 사이에 선택할 수 없는 구분선을 넣는다.
        editMenu.addSeparator();
        editMenu.add(new MenuItem("Paste"));
        mb.add(editMenu);
        f.setMenuBar(mb);
        f.addWindowListener(new WindowDestroyer());
        f.setSize(300, 200);
        f.setVisible(true);
    }
}
