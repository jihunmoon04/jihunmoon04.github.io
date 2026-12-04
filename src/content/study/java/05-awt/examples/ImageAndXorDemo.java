import java.awt.BorderLayout;
import java.awt.Button;
import java.awt.Canvas;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.EventQueue;
import java.awt.Frame;
import java.awt.Graphics;
import java.awt.Image;
import java.awt.Insets;
import java.awt.Label;
import java.awt.Panel;
import java.awt.Toolkit;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;
import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Random;

// 이미지 크기 조절, 창 안쪽 영역(Insets) 계산, XOR 모드를 이용한 도형 이동을 확인하는 예제
public class ImageAndXorDemo extends Canvas {
    private static final int START_X = 20;
    private static final int IMAGE_Y = 30;
    private static final int STEP = 50;

    private final BufferedImage icon = createIcon();
    private final BufferedImage scene = createScene();
    private final Image source;
    private int imageX = START_X;
    private boolean imageVisible = true;

    public ImageAndXorDemo(String path) {
        // 외부 이미지 경로가 없으면 직접 그린 icon을 기본 이미지로 사용한다.
        source = path == null ? icon : Toolkit.getDefaultToolkit().getImage(path);
        setBackground(Color.WHITE);
        setPreferredSize(new Dimension(500, 270));
        // 초기 위치에 XOR로 아이콘을 한 번 그려 둔다.
        toggleImage();
    }

    // XOR 모드에서 같은 위치에 같은 그림을 한 번 더 그리면 원래 배경이 복원된다.
    private void toggleImage() {
        Graphics graphics = scene.createGraphics();
        try {
            graphics.setXORMode(Color.WHITE);
            graphics.drawImage(icon, imageX, IMAGE_Y, null);
        } finally {
            graphics.dispose();
        }
    }

    // 버튼 클릭 시: 보이면 현재 위치를 지우고, 지워져 있으면 다음 좌표로 이동해 다시 그린다.
    private void advance() {
        if (imageVisible) {
            toggleImage();
        } else {
            imageX += STEP;
            if (imageX + icon.getWidth() > scene.getWidth() - START_X) {
                imageX = START_X;
            }
            toggleImage();
        }
        imageVisible = !imageVisible;
        repaint();
    }

    @Override
    public void paint(Graphics graphics) {
        graphics.drawString("Original size", 20, 20);
        graphics.drawString("Scaled image", 120, 20);

        // create(x, y, w, h)로 클리핑된 하위 Graphics를 만들어 원본 크기로 그린다.
        Graphics original = graphics.create(20, 30, 85, 100);
        try {
            original.drawImage(source, 0, 0, this);
        } finally {
            original.dispose();
        }

        // 너비 150, 높이 75를 지정해 이미지를 지정 크기에 맞게 늘여 그린다.
        graphics.drawImage(source, 120, 30, 150, 75, this);
        graphics.drawRect(120, 30, 150, 75);

        // 두 번째 사각형 전체에 XOR 모드를 적용해 첫 사각형(빨강)과 겹치는 곳과 흰 배경 위의 색 반전을 비교한다.
        graphics.drawString("XOR overlap", 315, 20);
        Graphics overlap = graphics.create(315, 30, 140, 75);
        try {
            overlap.setColor(Color.WHITE);
            overlap.fillRect(0, 0, 140, 75);
            overlap.setColor(Color.RED);
            overlap.fillRect(0, 0, 85, 45);
            overlap.setXORMode(Color.BLUE);
            overlap.fillRect(40, 20, 85, 45);
        } finally {
            overlap.dispose();
        }

        graphics.drawString("XOR movement", 20, 135);
        graphics.drawImage(scene, 20, 145, this);
    }

    // 기본 아이콘용 60x42 비트맵 생성
    private static BufferedImage createIcon() {
        BufferedImage image = new BufferedImage(60, 42, BufferedImage.TYPE_INT_RGB);
        Graphics graphics = image.createGraphics();
        try {
            graphics.setColor(new Color(35, 90, 180));
            graphics.fillRect(0, 0, image.getWidth(), image.getHeight());
            graphics.setColor(Color.YELLOW);
            graphics.fillOval(9, 6, 29, 29);
            graphics.setColor(Color.WHITE);
            graphics.drawLine(42, 8, 53, 32);
        } finally {
            graphics.dispose();
        }
        return image;
    }

    // 랜덤 원 500개로 배경 캔버스 생성 (XOR 지우기·복원을 눈으로 확인하기 위함)
    private static BufferedImage createScene() {
        BufferedImage image = new BufferedImage(460, 100, BufferedImage.TYPE_INT_RGB);
        Graphics graphics = image.createGraphics();
        Random random = new Random(5);
        try {
            graphics.setColor(new Color(235, 235, 235));
            graphics.fillRect(0, 0, image.getWidth(), image.getHeight());
            for (int index = 0; index < 500; index++) {
                int x = random.nextInt(image.getWidth());
                int y = random.nextInt(image.getHeight());
                int diameter = random.nextInt(10);
                graphics.setColor(new Color(random.nextInt(255), random.nextInt(255), random.nextInt(255)));
                graphics.fillOval(x, y, diameter, diameter);
            }
        } finally {
            graphics.dispose();
        }
        return image;
    }

    // 창 전체 크기에서 제목 표시줄·테두리(Insets)를 뺀 실제 내부 가용 크기를 계산한다.
    private static String describeSize(Frame window) {
        Dimension size = window.getSize();
        Insets insets = window.getInsets();
        int clientWidth = size.width - insets.left - insets.right;
        int clientHeight = size.height - insets.top - insets.bottom;
        return String.format("Frame %d x %d, inside %d x %d",
                size.width, size.height, clientWidth, clientHeight);
    }

    public static void main(String[] args) {
        String path = args.length == 0 ? null : args[0];
        if (path != null && !Files.isRegularFile(Path.of(path))) {
            System.err.println("Image file not found: " + path);
            return;
        }
        EventQueue.invokeLater(() -> {
            Frame window = new Frame("AWT - Images, Insets and XOR");
            ImageAndXorDemo demo = new ImageAndXorDemo(path);
            Panel controls = new Panel();
            Button advance = new Button("Advance XOR step");
            Label size = new Label();
            advance.addActionListener(event -> demo.advance());
            controls.add(advance);
            controls.add(size);
            window.add(demo, BorderLayout.CENTER);
            window.add(controls, BorderLayout.SOUTH);
            window.setSize(560, 390);
            window.setResizable(false);
            window.addWindowListener(new WindowAdapter() {
                @Override
                public void windowClosing(WindowEvent event) {
                    window.dispose();
                }
            });
            // 이 예제에서는 창을 표시한 뒤 OS 장식이 반영된 getInsets()로 실제 크기를 읽는다. (장식된 프레임은 pack()만으로도 피어가 생성될 수 있다.)
            window.setVisible(true);
            size.setText(describeSize(window));
        });
    }
}
