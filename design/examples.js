import {extraExamples} from './workshops.js';
import {deeperExamples} from './deeper.js';
// Each example is an independent Python program with executable checks.
export const examples={...extraExamples,
...deeperExamples,
identity:`class Playlist:
    def __init__(self):
        self.songs = []

morning, evening = Playlist(), Playlist()
morning.songs.append("Sunrise")
assert morning.songs == ["Sunrise"]
assert morning.songs is not evening.songs
assert evening.songs == []`,
encapsulation:`class Wallet:
    def __init__(self):
        self._balance = 30
        self.history = []

    def debit(self, amount):
        if not 0 < amount <= self._balance:
            return False
        self._balance -= amount
        self.history.append(amount)
        return True

wallet = Wallet()
assert not wallet.debit(40)
assert not wallet.debit(-5)
assert wallet.history == []
assert wallet.debit(30)`,
composition:`class Taxi:
    def __init__(self, fare, battery):
        self.fare = fare
        self.battery = battery

    def quote(self, km):
        return self.fare(km)

taxi = Taxi(lambda km: km * 20, "standard")
assert taxi.quote(3) == 60
taxi.battery = "long range"
assert taxi.quote(3) == 60`,
contracts:`from typing import Protocol

class Payment(Protocol):
    def pay(self, cents: int) -> bool: ...

class Voucher:
    def __init__(self, credit):
        self.credit = credit

    def pay(self, cents: int) -> bool:
        if not 0 < cents <= self.credit:
            return False
        self.credit -= cents
        return True

def checkout(method: Payment):
    return method.pay(500)

assert not checkout(Voucher(300))
assert checkout(Voucher(500))`,
solid:`def send_receipt(order, send):
    send(f"Receipt for {order}")

outbox = []
send_receipt(42, outbox.append)
assert outbox == ["Receipt for 42"]
# Another sender uses the same one-argument contract.
archive = set()
send_receipt(42, archive.add)
assert archive == set(outbox)`,
strategy:`def pricing_for(weekday):
    unit = 12 if weekday >= 5 else 10
    return lambda count: count * unit

saturday = pricing_for(5)
monday = pricing_for(0)
assert saturday(2) == 24
assert monday(2) == 20`,
adapter:`from time import perf_counter

def timed(quote, samples):
    def run(kg):
        start = perf_counter()
        try:
            return quote(kg)
        finally:
            samples.append(perf_counter() - start)
    return run

def provider(grams):
    return grams * 2

times = []
quote = timed(lambda kg: provider(round(kg * 1000)), times)
assert quote(2) == 4000
assert len(times) == 1`,
observer:`class Order:
    def __init__(self, listeners):
        self.state = "pending"
        self.listeners = listeners

    def paid(self):
        if self.state != "pending":
            return
        self.state = "paid"
        for notify in self.listeners:
            notify("paid")

mail, stats = [], []
order = Order([mail.append, stats.append])
order.paid()
order.paid()
assert mail == stats == ["paid"]`,
builder:`from dataclasses import dataclass

@dataclass(frozen=True)
class Export:
    format: str
    page: str | None = None

def build(options):
    if options["format"] == "csv" and options.get("page"):
        raise ValueError("CSV has no page size")
    return Export(**options)

settings = {"format": "pdf", "page": "A4"}
report = build(settings)
settings["page"] = "A3"
assert report.page == "A4"
assert build({"format": "csv"}).page is None`,
prototype:`template = {"title": "Plan", "layers": ["Base"]}
clone = {**template, "layers": template["layers"].copy()}
clone["layers"][0] = "Map"
assert template["layers"] == ["Base"]
assert template["layers"] is not clone["layers"]`,
facade:`def publish(title, valid, store):
    if not valid(title):
        return False
    store(title)
    return True

articles = []
def valid(title):
    return bool(title.strip())

assert not publish(" ", valid, articles.append)
assert publish("Map", valid, articles.append)
assert articles == ["Map"]`,
undo:`text = "red red"
history = []
start, end = 4, 7
history.append((start, text[start:end]))
text = text[:start] + text[end:]
assert text == "red "
offset, removed = history.pop()
text = text[:offset] + removed + text[offset:]
assert text == "red red" and not history`,
uml:`from dataclasses import dataclass, field

@dataclass
class Article:
    author_id: int
    tags: set[str] = field(default_factory=set)

first, second = Article(1), Article(1)
second.tags.update(["science", "history", "history"])
assert first.tags == set()
assert len(second.tags) == 2`,
lifecycle:`allowed = {"packed": "shipped", "shipped": "delivered"}
history = ["packed"]

def scan(event):
    if allowed.get(history[-1]) == event:
        history.append(event)

scan("delivered")
assert history == ["packed"]
for event in ["shipped", "delivered", "delivered"]:
    scan(event)
assert history == ["packed", "shipped", "delivered"]`,
fake:`def find_book(repository, code):
    book = repository.get(code)
    return "missing" if book is None else book

empty = {}
other = {8: "Algorithms"}
assert find_book(empty, 8) == "missing"
assert find_book(other, 8) == "Algorithms"
assert find_book(empty, 8) == "missing"`,
clock:`def valid_until(expiry, now):
    return now() < expiry

for instant, expected in [(59, True), (60, False), (61, False)]:
    assert valid_until(60, lambda: instant) == expected`,
counter:`from concurrent.futures import ThreadPoolExecutor
from threading import Lock

lock = Lock()
count = 0

def increment(_):
    global count
    with lock:
        count += 1

with ThreadPoolExecutor(max_workers=2) as pool:
    list(pool.map(increment, range(1000)))
assert count == 1000`,
'lock-order':`from threading import Lock

locks = {1: Lock(), 2: Lock()}
cash = {1: 30, 2: 20}

def move(src, dst, amount):
    if src == dst or amount <= 0:
        return False
    a, b = sorted([src, dst])
    with locks[a], locks[b]:
        if cash[src] < amount:
            return False
        cash[src] -= amount
        cash[dst] += amount
        return True

assert move(2, 1, 10)
assert move(1, 2, 10)
assert cash == {1: 30, 2: 20}`,
mailbox:`from queue import Queue, Full

buffer = Queue(maxsize=8)
for photo in range(8):
    buffer.put_nowait(photo)
try:
    buffer.put_nowait(8)
except Full:
    assert buffer.get() == 0
    buffer.task_done()
    buffer.put_nowait(8)
assert buffer.qsize() == 8`,
permits:`from threading import BoundedSemaphore

slots = BoundedSemaphore(3)
try:
    with slots:
        raise TimeoutError
except TimeoutError:
    pass

for _ in range(3):
    assert slots.acquire(blocking=False)
assert not slots.acquire(blocking=False)
for _ in range(3):
    slots.release()`,
parking:`from threading import Lock
from concurrent.futures import ThreadPoolExecutor

free = {7}
lock = Lock()

def allocate(gate):
    with lock:
        return free.pop() if free else None

with ThreadPoolExecutor(2) as gates:
    results = list(gates.map(allocate, ["east", "west"]))
assert results.count(7) == results.count(None) == 1`,
vending:`def dispense(stock, credit, delivered):
    price = 3
    if credit < price or stock < 1:
        return stock, credit, "refund"
    if delivered is None:
        return stock - 1, credit, "pending"
    if not delivered:
        return stock, credit, "refund"
    return stock - 1, credit - price, "sold"

assert dispense(1, 5, False) == (1, 5, "refund")
assert dispense(1, 5, True) == (0, 2, "sold")
assert dispense(1, 5, None)[2] == "pending"`,
elevator:`def going_up(floor, targets):
    above = {t for t in targets if t >= floor}
    below = set(targets) - above
    return sorted(above) + sorted(below, reverse=True)

assert going_up(2, [8, 4, 1]) == [4, 8, 1]
assert going_up(5, [2, 3, 3]) == [3, 2]`,
expenses:`def split(cents, people):
    base, extra = divmod(cents, people)
    return [base + int(i < extra) for i in range(people)]

shares = split(1000, 3)
assert shares == [334, 333, 333]
balances = [1000 - shares[0], -shares[1], -shares[2]]
assert sum(balances) == 0`,
four:`columns = [[] for _ in range(7)]

def drop(col, token):
    if not 0 <= col < len(columns) or len(columns[col]) >= 6:
        return None
    columns[col].append(token)
    return col, len(columns[col]) - 1

for row in range(6):
    assert drop(2, row % 2) == (2, row)
assert drop(2, 0) is None
assert drop(-1, 0) is None`,
filesystem:`from dataclasses import dataclass

@dataclass
class File:
    kb: int
    def size(self):
        return self.kb

@dataclass
class Folder:
    children: list
    def size(self):
        return sum(child.size() for child in self.children)

root = Folder([File(3), Folder([File(4)]), Folder([])])
assert root.size() == 7`,
logger:`def warn(record, sinks):
    safe = {"level": "warn", "code": record["code"]}
    for write in sinks:
        write(safe.copy())

console, file = [], []
warn({"code": 408, "private": "omit"}, [console.append, file.append])
assert console == file == [{"level": "warn", "code": 408}]`,
inventory:`stock = 6
alerts = []
for change in [-2, -1, 4, -3]:
    new = stock + change
    if new < 0:
        raise ValueError("Insufficient stock")
    if stock >= 5 > new:
        alerts.append(new)
    stock = new
assert alerts == [4, 4]`
};
