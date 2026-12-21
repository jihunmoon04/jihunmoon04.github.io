// 강의자료 p.13
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.Reader;
import java.net.URI;
import java.net.URL;
import java.net.URLConnection;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.Date;

public class urlConnectionTest {
    public static void main(String[] args) throws IOException {
        // 기본값은 프로젝트에 함께 둔 HTML 파일의 URL이다.
        URL address = args.length > 0 ? URI.create(args[0]).toURL()
                : Path.of("data", "sample.html").toUri().toURL();
        Charset charset = args.length > 1 ? Charset.forName(args[1]) : StandardCharsets.UTF_8;
        URLConnection connection = address.openConnection();
        connection.setConnectTimeout(5000);
        connection.setReadTimeout(5000);

        // 본문 바이트를 얻고 지정한 문자셋으로 디코딩한다.
        try (InputStream input = connection.getInputStream();
                Reader reader = new InputStreamReader(input, charset)) {
            System.out.println("Document Type : " + connection.getContentType());
            long modified = connection.getLastModified();
            System.out.println("Last Modified : " + (modified == 0 ? "unknown" : new Date(modified)));
            long length = connection.getContentLengthLong();
            System.out.println("Document Length : " + (length < 0 ? "unknown" : length + " bytes"));
            System.out.println(" ===== Contents ===== ");

            // Content-Length가 없어도 EOF까지 읽을 수 있다.
            char[] buffer = new char[4096];
            int count;
            while ((count = reader.read(buffer)) != -1) {
                // 이번에 읽은 개수만큼만 출력한다.
                System.out.print(new String(buffer, 0, count));
            }
        }
    }
}
