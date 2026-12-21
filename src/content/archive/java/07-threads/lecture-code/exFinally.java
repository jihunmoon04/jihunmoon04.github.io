// 7강 강의자료 6쪽 — try-catch-finally로 예외 발생 여부와 무관하게 정리 문장 실행
public class exFinally {
    public static void main(String[] args) {
        String[] str = {"JAVA", "Java", "java"};
        int idx = Ibryuk.jungSoo("idx...? ");

        try {
            // 입력 인덱스가 범위를 벗어나면 ArrayIndexOutOfBoundsException이 발생한다.
            System.out.println(str[idx]);
        } catch (RuntimeException e) {
            System.out.println(e);
        // 정상 출력이나 예외 처리 뒤에 공통으로 실행할 코드를 둔다.
        } finally {
            System.out.println("\nSilHaeng JongRyo !");
        }
    }
}
