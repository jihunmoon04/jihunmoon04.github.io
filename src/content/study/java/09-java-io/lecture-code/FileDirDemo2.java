// 강의자료 p.6: 경로와 파일 속성을 확인한다.
import java.io.File;

public class FileDirDemo2 {
    public static void main(String[] args) {
        // 경로 객체를 만든다. 파일의 존재 여부는 exists()로 확인한다.
        File f = new File(args.length > 0 ? args[0] : "data/sample.txt");
        System.out.println("getName(): " + f.getName());
        System.out.println("getPath(): " + f.getPath());
        System.out.println("getAbsolutePath(): " + f.getAbsolutePath());
        System.out.println("getParent(): " + f.getParent());
        System.out.println("exists(): " + f.exists());
        System.out.println("canWrite(): " + f.canWrite());
        System.out.println("canRead(): " + f.canRead());
        System.out.println("isDirectory(): " + f.isDirectory());
        System.out.println("isFile(): " + f.isFile());
        // 수정 시각은 밀리초 단위이며 파일 크기는 바이트 단위이다.
        System.out.println("lastModified(): " + f.lastModified());
        System.out.println("length(): " + f.length() + " bytes");
    }
}
