// 강의자료 p.11
import java.net.MalformedURLException;
import java.net.URI;
import java.net.URL;

public class urlTest {
    public static void main(String[] args) throws MalformedURLException {
        String address = args.length > 0 ? args[0] : "http://sogang.ac.kr";
        // 입력 문자열을 URI로 해석하고 URL로 변환한다.
        URL location = URI.create(address).toURL();

        System.out.println("protocol : " + location.getProtocol());
        // 주소에 포트를 명시하지 않았다면 getPort()는 -1을 반환한다.
        System.out.println("port : " + location.getPort());
        System.out.println("host : " + location.getHost());
        System.out.println("file : " + location.getFile());
        System.out.println("URL " + location.toExternalForm());
    }
}
