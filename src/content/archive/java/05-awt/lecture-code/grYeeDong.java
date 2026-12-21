// 강의 PDF p.25–26: 슬라이드의 불필요한 닫는 괄호 수정 — 무작위 배경 위에서 XOR 모드로 그림 지우고 이동하기
import java.awt.*;

public class grYeeDong extends Frame {
    Image haema = Toolkit.getDefaultToolkit().getImage ("images/haema.GIF");
    public grYeeDong(String str) {
        super(str);
        setBackground(Color.white);
    }
    public void paint(Graphics g) {
        Dimension d  = getSize();
        Insets    in = getInsets();
        // 실제 내부 그리기 영역의 너비와 높이를 구한다.
        int cpok = d.width - in.left - in.right;
        int cnpi = d.height - in.top - in.bottom;
        int x,y,l, R,G,B, i;
        // 무작위 색과 크기의 작은 원 500개를 먼저 그려 복잡한 배경을 만든다.
        for (i=0 ; i<500 ; i++) {
            x = (int)(Math.random()*cpok);
            y = (int)(Math.random()*cnpi);
            l = (int)(Math.random()*10);
            R = (int)(Math.random()*255);
            G = (int)(Math.random()*255);
            B = (int)(Math.random()*255);
            g.setColor( new Color(R, G, B) );
            g.fillOval(x,y, l,l);
        }  x = 10;
        // 이후 같은 설정에서 두 번 적용하면 배경을 복원할 수 있다.
        g.setXORMode(Color.white);
        for (i=0 ; x+100<cpok-20 ; i++)
        {
            // 현재 x 위치에 이미지를 그린다. (반환값을 확인하지 않으므로 비동기 로드 중에는 일부만 그려질 수 있다.)
            g.drawImage(haema, x,30, 100, 200, this);
            // 이동 장면을 눈으로 확인하기 위해 잠시 지연한다.
            for (int j=0 ; j<30000 ; j++)
            ;
            // 같은 위치에 한 번 더 그려 직전 이미지를 지우고 배경 원을 복원한다. (로딩 완료 전에는 복원이 불완전할 수 있다.)
            g.drawImage(haema, x,30, 100, 200, this);
            // 기존 좌표에서 배경을 복원한 뒤에만 x를 이동시킨다.
            x += 10;
        }
        // 최종 도착 위치에 이미지를 다시 남겨 둔다.
        g.drawImage(haema, x,30, 100, 200, this);
    }

    public static void main(String[] args) {
        Frame frm =  new grYeeDong("그림이동");
        // 프레임 크기를 500×300으로 지정하고 닫기 리스너를 연결한다.
        frm.setSize(500, 300);
        WindowDestroyer listener = new WindowDestroyer();
        frm.addWindowListener(listener);
        frm.setVisible(true);
    }
}
