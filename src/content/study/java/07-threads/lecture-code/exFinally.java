// 7강 강의자료 6쪽
public class exFinally {
    public static void main(String[] args) {
        String[] str = {"JAVA", "Java", "java"};
        int idx = Ibryuk.jungSoo("idx...? ");

        try {
            System.out.println(str[idx]);
        } catch (RuntimeException e) {
            System.out.println(e);
        // 정상 출력이나 예외 처리 뒤에 공통으로 실행할 코드를 둔다.
        } finally {
            System.out.println("\nSilHaeng JongRyo !");
        }
    }
}
