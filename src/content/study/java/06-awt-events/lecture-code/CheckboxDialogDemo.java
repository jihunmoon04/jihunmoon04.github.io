// 6강 강의자료 p.46 (부분 코드; 실행용 클래스와 이벤트 처리 보완)
import java.awt.*;
import java.awt.event.*;

public class CheckboxDialogDemo extends Frame {
    public CheckboxDialogDemo() {
        super("Checkbox Dialog");
        // 현재 프레임을 소유자로 지정하고 false로 비모달 대화상자를 만든다.
        Dialog saekDlg = new Dialog(this, "프레임 바탕색 설정", false);
        saekDlg.setLayout(new FlowLayout());
        Checkbox palChk = new Checkbox("빨강");
        saekDlg.add(palChk);
        Checkbox choChk = new Checkbox("초록");
        saekDlg.add(choChk);
        Checkbox paChk = new Checkbox("파랑");
        saekDlg.add(paChk);
        Button done = new Button("확인");
        saekDlg.add(done);
        // 확인을 눌렀을 때 선택 상태를 읽어 배경에 적용한다.
        done.addActionListener(e -> {
            setBackground(new Color(palChk.getState() ? 255 : 0, choChk.getState() ? 255 : 0, paChk.getState() ? 255 : 0)); saekDlg.dispose();
        });
        saekDlg.addWindowListener(new WindowAdapter() {
            public void windowClosing(WindowEvent e) {
                saekDlg.dispose();
            }
        });
        addWindowListener(new WindowDestroyer());
        setSize(300, 200);
        setVisible(true);
        saekDlg.pack();
        saekDlg.setVisible(true);
    }

    public static void main(String[] args) {
        new CheckboxDialogDemo();
    }
}
