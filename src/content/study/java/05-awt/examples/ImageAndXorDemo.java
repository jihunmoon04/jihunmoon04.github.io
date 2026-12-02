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
        source = path == null ? icon : Toolkit.getDefaultToolkit().getImage(path);
        setBackground(Color.WHITE);
        setPreferredSize(new Dimension(500, 270));
        toggleImage();
    }

    private void toggleImage() {
        Graphics graphics = scene.createGraphics();
        try {
            graphics.setXORMode(Color.WHITE);
            graphics.drawImage(icon, imageX, IMAGE_Y, null);
        } finally {
            graphics.dispose();
        }
    }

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
        Graphics original = graphics.create(20, 30, 85, 100);
        try {
            original.drawImage(source, 0, 0, this);
        } finally {
            original.dispose();
        }
        graphics.drawImage(source, 120, 30, 150, 75, this);
        graphics.drawRect(120, 30, 150, 75);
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
            window.setVisible(true);
            size.setText(describeSize(window));
        });
    }
}
