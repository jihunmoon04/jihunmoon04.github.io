// 강의자료 p.6
import java.net.InetAddress;
import java.net.UnknownHostException;

public class AddressTest {
    public static void main(String[] args) throws UnknownHostException {
        // 현재 컴퓨터의 로컬 호스트 이름과 주소를 확인한다.
        InetAddress local = InetAddress.getLocalHost();
        System.out.println("Local Host Name : " + local.getHostName());
        System.out.println("Local Host IP Address : " + local.getHostAddress());

        String host = args.length > 0 ? args[0] : "sogang.ac.kr";
        String allAddressesHost = args.length > 1 ? args[1] : "www.ibm.com";

        System.out.println(host + " : " + InetAddress.getByName(host));
        // 한 도메인에 대응하는 주소가 여러 개일 수 있다.
        for (InetAddress address : InetAddress.getAllByName(allAddressesHost)) {
            System.out.println(address);
        }
    }
}
