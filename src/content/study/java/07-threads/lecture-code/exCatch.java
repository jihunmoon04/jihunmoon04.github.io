// 7강 강의자료 5쪽 — 여러 실행 예외를 상위 catch 블록으로 처리하는 예제
public class exCatch {
    public static void main(String[] args) {
        String[] str = {"JAVA", "Java", "java"};
        int idx = Ibryuk.jungSoo("idx...? ");

        try {
            // 배열 검사에 실패하면 바로 catch로 가고 다음 두 줄은 실행되지 않는다.
            String s = str[idx];
            System.out.println(s);
            // idx가 0인 경우 앞의 문자열은 이미 출력된 상태다.
            int x = 100 / idx; // idx가 0이면 ArithmeticException
        // 두 예외의 공통 상위 타입으로 잡아서 콘솔에 표시한다.
        } catch (RuntimeException e) {
            System.out.println(e);
        }
    }
}
