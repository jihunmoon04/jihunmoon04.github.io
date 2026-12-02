// 6강 강의자료 p.49-50
import java.awt.*;
import java.awt.event.*;

public class DialogDemo implements ActionListener {
    private Frame f;
    private Dialog   saekDlg;
    private Button pal, cho, pa, done;
    public DialogDemo() {
        f = new Frame("Dialog Test");
        // 대화상자의 소유자는 f이며 false이면 부모 창과 함께 조작할 수 있다.
        saekDlg = new Dialog(f, "프레임 바탕색 설정", false);
        // dialog box saekDlg const.
        pal = new Button("빨강");
        saekDlg.add(pal);
        cho = new Button("초록");
        saekDlg.add(cho);
        pa  = new Button("파랑");
        saekDlg.add(pa);
        done = new Button("확인");
        saekDlg.add(done);
        pal.addActionListener(this);
        cho.addActionListener(this);
        pa.addActionListener(this);
        done.addActionListener(this);
        saekDlg.setLayout(new FlowLayout(FlowLayout.RIGHT));
        saekDlg.setBackground(Color.lightGray);
        // background change
        saekDlg.addWindowListener(new WindowAdapter() {
            public void windowClosing(WindowEvent e) {
                saekDlg.dispose();
            }
        });
        saekDlg.pack();
        f.setSize(200,200);
        WindowDestroyer listener = new WindowDestroyer();
        f.addWindowListener(listener);
        f.setVisible(true);
        saekDlg.setVisible(true);
    }

    public void actionPerformed(ActionEvent e) {
        int r=0,g=0,b=0;
        if (e.getActionCommand().equals("빨강")) r=255;
        if (e.getActionCommand().equals("초록")) g=255;
        if (e.getActionCommand().equals("파랑"))  b=255;
        // 확인 버튼에서는 배경을 새로 바꾸지 않고 대화상자만 닫는다.
        if(e.getActionCommand().equals("확인")) {
            saekDlg.dispose();
            return;
        }
        f.setBackground(new Color(r, g, b));
        // background change
        f.repaint();
        // frame renewal
    }

    public static void main(String[] args) {
        DialogDemo dd = new DialogDemo();
        // frame construction
    }
}
