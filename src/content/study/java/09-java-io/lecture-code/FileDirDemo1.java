// 강의자료 p.5: 디렉터리의 항목을 확인한다.
import java.io.File;

public class FileDirDemo1 {
    public static void main(String[] args) {
        // 인자가 없으면 작업 디렉터리를 확인한다.
        File directory = new File(args.length > 0 ? args[0] : ".");
        if (!directory.isDirectory()) {
            System.out.println(directory + " is not a directory");
            return;
        }
        System.out.println("Directory: " + directory.getAbsolutePath());
        // 디렉터리 바로 아래 항목의 이름만 얻는다.
        String[] names = directory.list();
        if (names == null) {
            System.out.println("Could not list directory contents.");
            return;
        }
        for (String name : names) {
            // 부모 경로와 항목 이름을 결합해 종류를 조회한다.
            File item = new File(directory, name);
            String type = item.isDirectory() ? "directory" : item.isFile() ? "file" : "unknown";
            System.out.println(name + " : " + type);
        }
    }
}
