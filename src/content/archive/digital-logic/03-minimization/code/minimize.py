"""Quine-McCluskey 방법과 페트릭 방법으로 최소 곱의 합을 모두 구한다.

사용법: python3 minimize.py 변수 최소항 [무관항]
  예) python3 minimize.py wxyz 0,1,2,5,8,15 6,7,10
"""
import sys
from itertools import combinations


def combine(a, b):
    """한 자리만 0과 1로 다르고 –의 자리가 같으면 합친 항을, 아니면 None을 돌려준다."""
    diff = [i for i in range(len(a)) if a[i] != b[i]]
    if len(diff) != 1 or "-" in (a[diff[0]], b[diff[0]]):
        return None
    return a[:diff[0]] + "-" + a[diff[0] + 1:]


def prime_implicants(n, terms):
    """더 합칠 수 없을 때까지 합치고, 한 번도 쓰이지 않은 항을 모은다."""
    current = {format(t, f"0{n}b") for t in terms}
    primes = set()
    while current:
        used, following = set(), set()
        for a, b in combinations(current, 2):
            if abs(a.count("1") - b.count("1")) == 1:
                merged = combine(a, b)
                if merged:
                    used |= {a, b}
                    following.add(merged)
        primes |= current - used
        current = following
    return sorted(primes)


def covers(term, m):
    bits = format(m, f"0{len(term)}b")
    return all(t in ("-", b) for t, b in zip(term, bits))


def cost(term):
    """게이트 입력의 수. 리터럴이 하나면 OR 게이트로 바로 들어간다."""
    literals = len(term) - term.count("-")
    return literals + (literals > 1)


def irredundant_covers(primes, minterms):
    """페트릭 방법: 열마다 (P1 + P2 + ...)를 곱하고 흡수 법칙으로 줄인다."""
    products = {frozenset()}
    for m in minterms:
        choices = [p for p in primes if covers(p, m)]
        expanded = {s | {p} for s in products for p in choices}
        products = {s for s in expanded if not any(t < s for t in expanded)}
    return products


def minimize(n, minterms, dont_cares=()):
    primes = prime_implicants(n, set(minterms) | set(dont_cares))
    found = irredundant_covers(primes, sorted(minterms))
    best = min(sum(map(cost, s)) for s in found)
    return primes, best, sorted(sorted(s) for s in found if sum(map(cost, s)) == best)


def expression(terms, names):
    def product(term):
        return "".join(v + ("'" if b == "0" else "") for v, b in zip(names, term) if b != "-")
    return " + ".join(product(t) or "1" for t in terms) or "0"


if __name__ == "__main__":
    names = sys.argv[1] if len(sys.argv) > 1 else "wxyz"
    lists = sys.argv[2:4] or ["0,1,2,3,5,7,8,10,14,15"]
    ones, free = ([int(v) for v in s.split(",") if v] for s in (lists + [""])[:2])
    primes, best, answers = minimize(len(names), ones, free)
    print("주항:", ", ".join(expression([p], names) for p in primes))
    print("비용:", best)
    for answer in answers:
        print("f =", expression(answer, names))
