import java.awt.BorderLayout;
import java.awt.Button;
import java.awt.CardLayout;
import java.awt.Color;
import java.awt.EventQueue;
import java.awt.FlowLayout;
import java.awt.Frame;
import java.awt.GridLayout;
import java.awt.Insets;
import java.awt.Label;
import java.awt.Panel;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

// 수동 배치(null), Flow, Border, Grid, Card, 중첩 Panel 레이아웃을 인자로 골라 실행하는 예제
public class LayoutDemo {
    // 레이아웃을 끄고(null) 좌표를 직접 지정하기 위해 Panel을 Frame 안쪽에 배치한다.
    private static Panel configurePanel(Frame frame) {
        frame.setLayout(null);
        frame.setBackground(Color.BLUE);
        Panel panel = new Panel();
        panel.setBackground(Color.YELLOW);
        panel.add(new Button("OK"));
        frame.add(panel);
        frame.setSize(300, 230);
        return panel;
    }

    // FlowLayout: 추가한 순서대로 가로로 나열하고 줄이 차면 다음 줄로 넘긴다.
    private static void configureFlow(Frame frame) {
        frame.setLayout(new FlowLayout());
        frame.add(new Button("Press Me"));
        frame.add(new Button("Don't Press Me"));
        frame.pack();
    }

    // BorderLayout: 동·서·남·북·중앙 5개 영역으로 나누어 배치한다.
    private static void configureBorder(Frame frame) {
        frame.setLayout(new BorderLayout(4, 4));
        frame.add(new Button("North"), BorderLayout.NORTH);
        frame.add(new Button("South"), BorderLayout.SOUTH);
        frame.add(new Button("East"), BorderLayout.EAST);
        frame.add(new Button("West"), BorderLayout.WEST);
        frame.add(new Button("Center"), BorderLayout.CENTER);
        frame.setSize(340, 220);
    }

    // GridLayout: 3행 2열의 균등한 격자 칸에 순서대로 컴포넌트를 채운다.
    private static void configureGrid(Frame frame) {
        frame.setLayout(new GridLayout(3, 2, 4, 4));
        for (int number = 1; number <= 6; number++) {
            frame.add(new Button("B" + number));
        }
        frame.pack();
    }

    // CardLayout: 여러 Panel을 겹쳐 두고 클릭할 때마다 다음 카드를 보여준다.
    private static void configureCards(Frame frame) {
        CardLayout cards = new CardLayout();
        frame.setLayout(cards);
        String[] names = {"First", "Second", "Third", "Fourth"};
        Color[] colors = {Color.YELLOW, Color.GREEN, Color.WHITE, Color.BLUE};
        MouseAdapter advance = new MouseAdapter() {
            @Override
            public void mousePressed(MouseEvent event) {
                cards.next(frame);
            }
        };
        for (int index = 0; index < names.length; index++) {
            Panel card = new Panel();
            card.setBackground(colors[index]);
            Label label = new Label(names[index] + " card");
            if (colors[index].equals(Color.BLUE)) {
                label.setForeground(Color.WHITE);
            }
            card.add(label);
            card.addMouseListener(advance);
            frame.add(card, names[index]);
        }
        cards.show(frame, "First");
        frame.setSize(350, 220);
    }

    // 복합 배치: BorderLayout의 NORTH 영역에 FlowLayout을 쓰는 Panel을 넣어 도구 모음을 만든다.
    private static void configureNested(Frame frame) {
        frame.setLayout(new BorderLayout());
        frame.add(new Button("West"), BorderLayout.WEST);
        frame.add(new Button("WorkSpace Region"), BorderLayout.CENTER);
        Panel toolbar = new Panel();
        toolbar.add(new Button("File"));
        toolbar.add(new Button("Help"));
        frame.add(toolbar, BorderLayout.NORTH);
        frame.pack();
    }

    private static void open(String mode) {
        Frame frame = new Frame("AWT - " + mode);
        frame.addWindowListener(new WindowAdapter() {
            @Override
            public void windowClosing(WindowEvent event) {
                frame.dispose();
            }
        });
        if (mode.equals("panel")) {
            Panel panel = configurePanel(frame);
            // 이 예제에서는 창을 표시해 OS 장식 여백이 잡힌 뒤 getInsets()로 제목 표시줄 아래 좌표를 잡는다. (pack()만으로도 장식 프레임의 피어가 생성될 수 있다.)
            frame.setVisible(true);
            Insets insets = frame.getInsets();
            panel.setBounds(insets.left, insets.top, 100, 100);
            panel.validate();
            return;
        }
        switch (mode) {
            case "flow" -> configureFlow(frame);
            case "border" -> configureBorder(frame);
            case "grid" -> configureGrid(frame);
            case "card" -> configureCards(frame);
            case "nested" -> configureNested(frame);
        }
        frame.setVisible(true);
    }

    public static void main(String[] args) {
        String mode = args.length == 0 ? "flow" : args[0];
        switch (mode) {
            case "panel", "flow", "border", "grid", "card", "nested" ->
                    EventQueue.invokeLater(() -> open(mode));
            default -> System.err.println("Usage: java LayoutDemo [panel|flow|border|grid|card|nested]");
        }
    }
}
