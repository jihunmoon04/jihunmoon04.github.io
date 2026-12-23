"""함수의 인자: 전달 방식, 가변 기본값, *args와 **kwargs"""


def show(title):
    print(f"\n[{title}]")


def change(items):
    items.append(4)


def replace(items):
    items = [0]


show("내용을 바꾸기와 이름을 옮기기")
nums = [1, 2, 3]
change(nums)
print("change 뒤:", nums)
replace(nums)
print("replace 뒤:", nums)


def add_shared(item, box=[]):
    box.append(item)
    return box


def add_fresh(item, box=None):
    if box is None:
        box = []
    box.append(item)
    return box


show("가변 기본값")
print("box=[]  :", list(add_shared("a")), list(add_shared("b")))
print("box=None:", add_fresh("a"), add_fresh("b"))
print("함수가 가지고 있는 기본값:", add_shared.__defaults__)


def resize(image, /, width, *, keep_ratio=True):
    return image, width, keep_ratio


show("넘기는 방법 제한하기")
print(resize("a.png", 100), resize("a.png", width=100, keep_ratio=False))
for call in (lambda: resize("a.png", 100, False), lambda: resize(image="a.png", width=1)):
    try:
        call()
    except TypeError as e:
        print("TypeError:", e)


def collect_all(first, *args, **kwargs):
    return first, args, kwargs


show("모으기와 풀기")
values, options = [1, 2], {"color": "red"}
print(collect_all(1, 2, 3, color="red"))
print(collect_all(*values, **options))
print(collect_all(values, options))


def collect(x, acc=[], *, reset=False):
    if reset:
        acc = []
    acc.append(x)
    return acc


show("확인 문제")
print(list(collect(1)), list(collect(2)), list(collect(3, reset=True)), list(collect(4)))
