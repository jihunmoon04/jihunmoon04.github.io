// 6강 강의자료 p.54-55
import java.awt.*;

public class FDialogDemo extends Frame {
    Image   img;
    boolean hdae;
    String fname;
    public  FDialogDemo(String str) {
        super(str);
        setBackground(Color.white);
        // 열기용 운영체제 파일 대화상자를 준비한다.
        FileDialog fDlg = new FileDialog(this, "이미지파일",  FileDialog.LOAD);
        fDlg.setVisible(true);
        // 취소 시 파일명이 null이므로 경로를 결합하지 않는다.
        if (fDlg.getFile() != null) {
            fname = new java.io.File(fDlg.getDirectory(), fDlg.getFile()).getPath();
            img = Toolkit.getDefaultToolkit().getImage(fname);
        }
        fDlg.dispose();
    }

    public void paint(Graphics g) {
        // 파일을 선택했을 때 얻은 이미지만 화면에 그린다.
        if (img != null) g.drawImage(img, 100, 100,this);
    }

    public static void main(String[] args) {
        FDialogDemo frm =  new FDialogDemo("파일 대화상자");
        //frame construction
        frm.setSize(500, 300);
        // frame size : 500*300(pixel)
        frm.setVisible(true);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
    }
}
