# LLD: Interview Problems

## Parking Lot
**Requirements:** several floors, spot types (bike, car, truck), tickets, fees.
**Classes:** `ParkingLot → Floor → Spot`, `Vehicle`, `Ticket`, `SpotAssignmentStrategy`, `FeeStrategy`, `Payment`.
**Patterns:** Strategy (fees, picking a spot), Factory (vehicle).
**Edge cases:** lot full, two gates taking the same spot (lock), lost ticket.
**Follow-up:** add EV charging spots without changing old code.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
ParkingLot ◆── Floor ◆── Spot (type, free)
ParkingLot ◆── Ticket (id, spot, entryTime)
ParkingLot ──> <<SpotStrategy>> pick(vehicle)
ParkingLot ──> <<FeeStrategy>>  fee(ticket, now)
Vehicle ◁── Bike, Car, Truck
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Logging Framework
**Requirements:** levels (DEBUG..ERROR), several destinations (console, file), format.
**Classes:** `Logger`, `LogLevel`, `Appender`, `Formatter`, `LogRecord`.
**Patterns:** Singleton/Factory (logger), Strategy (formatter), Observer or a list (appenders), Chain of Responsibility.
**Edge cases:** thread safety, async logging with bounded queue, file rotation.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Logger (minLevel) ◇── * <<Appender>> append(line)
<<Appender>> ◁┄┄ ConsoleAppender, FileAppender
Appender ──> <<Formatter>> format(record)
LogLevel: DEBUG < INFO < WARN < ERROR
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Traffic Signal System
**Requirements:** 4 roads, red/yellow/green, timings, emergency override.
**Classes:** `Intersection`, `Signal`, `SignalState`, `Controller`, `TimingPolicy`.
**Patterns:** State (light), Strategy (timing), Observer (display).
**Edge cases:** two conflicting roads must never be green together.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Intersection (current, ticksLeft) ◆── * Signal (road, colour)
Signal ──> SignalState: GREEN → YELLOW → RED → GREEN
Intersection ──> <<TimingPolicy>> greenTime(road)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Vending Machine
**Requirements:** items, stock, coins/notes, change, cancel.
**States:** Idle → HasMoney → Dispensing → Idle; SoldOut.
**Classes:** `VendingMachine`, `State`, `Inventory`, `Item`, `CashRegister`.
**Patterns:** State, Chain of Responsibility (giving change).
**Edge cases:** no change available, not enough money, item sold out.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
VendingMachine ◆── Inventory ◇── * Item (price, stock)
VendingMachine ◆── CashBox (coins)
VendingMachine ──> <<State>> insert(), select(), cancel()
<<State>> ◁┄┄ Idle, HasMoney, Dispensing
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Task Management System
**Requirements:** create tasks, assign, status, priority, due date, comments, search.
**Classes:** `Task`, `User`, `Project`, `TaskRepository`, `NotificationService`.
**Patterns:** State (status), Observer (notify), Command (undo), Strategy (sorting).
**Edge cases:** invalid transition (Done → Todo), two people editing at once (version).
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
TaskBoard ◇── * Task (title, priority, status, assignee)
Task ──> User
TaskBoard ──> <<Notifier>> notify(user, task)
Status: TODO ⇄ DOING → DONE
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Pub/Sub System
**Requirements:** topics, publish, subscribe, every subscriber gets the message.
**Classes:** `Broker`, `Topic`, `Message`, `Subscriber`, `Subscription` (offset).
**Patterns:** Observer, Producer-Consumer.
**Edge cases:** a slow subscriber must not block others (one queue each), retry, ordering, at-least-once.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Broker ◆── * Topic (log of messages)
Topic ◆── * Subscription (name, offset)
Publisher ──> Broker <── Subscriber
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## ATM Machine
**Requirements:** card, PIN, balance, withdraw, deposit.
**Classes:** `ATM`, `ATMState`, `Card`, `Account`, `BankService`, `CashDispenser`, `Transaction`.
**Patterns:** State, Chain of Responsibility (notes), Command (transaction).
**Edge cases:** 3 wrong PINs, not enough cash, account debited but no cash (reversal).
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
ATM ◆── CashDispenser (notes)
ATM ──> <<ATMState>> Idle, HasCard, LoggedIn
ATM ──> <<BankService>> check(pin), debit(amount)
Card ──> Account (balance)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Hotel Management System
**Requirements:** room search, booking, check-in/out, payment, cancel.
**Classes:** `Hotel`, `Room`, `RoomType`, `Booking`, `Guest`, `PricingStrategy`.
**Patterns:** Strategy (pricing), Observer (notify), Factory.
**Edge cases:** date overlap, double booking (transaction/lock), refund policy.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Hotel ◆── * Room (type, price)
Hotel ◆── * Booking (from, to)
Booking ──> Room, Guest
Hotel ──> <<PricingStrategy>> price(room, dates)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Elevator System
**Requirements:** several lifts, floor buttons, buttons inside, capacity.
**Classes:** `ElevatorController`, `Elevator`, `Request`, `Direction`, `SchedulingStrategy`.
**Patterns:** Strategy (SCAN, nearest), State (moving, idle, maintenance).
**Edge cases:** overload, fire mode, starvation.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
ElevatorController ◇── * Elevator (floor, direction, pending)
ElevatorController ──> <<Scheduler>> choose(request, elevators)
Elevator ──> State: IDLE, UP, DOWN, MAINTENANCE
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Digital Wallet
**Requirements:** add money, transfer, balance, history.
**Classes:** `Wallet`, `User`, `Transaction`, `Ledger`, `PaymentMethod`.
**Key point:** store money as integer paise; double-entry ledger; idempotency key; transfer atomic; always lock in id order.
**Edge cases:** two transfers at once, a half-done transfer.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
WalletService ◆── Ledger ◆── * Entry (user, amount, time)
WalletService ──> <<IdempotencyStore>> seen(key)
Balance = sum of a user's entries
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Ride Booking App
**Requirements:** rider request, nearby drivers, match, trip, fare.
**Classes:** `Rider`, `Driver`, `Trip`, `MatchingStrategy`, `FareStrategy`, `LocationService`.
**Patterns:** Strategy, State (trip), Observer (updates).
**Edge cases:** two trips for one driver, cancel, surge.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
RideService ◇── * Driver (location, busy)
RideService ◆── * Trip (rider, from, to, status)
RideService ──> <<MatchingStrategy>> pick(drivers, pickup)
RideService ──> <<FareStrategy>> fare(trip)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Music Streaming Platform
**Requirements:** songs, search, playlist, play/pause/next, recommendations.
**Classes:** `Song`, `Artist`, `Album`, `Playlist`, `Player`, `PlayQueue`, `RecommendationStrategy`.
**Patterns:** State (player), Iterator (playlist, shuffle), Strategy, Observer.
**Edge cases:** empty queue, offline download, free vs premium.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Player ──> Playlist ◇── * Song ──> Artist, Album
Player ──> <<PlayerState>> Stopped, Playing, Paused
Player ──> <<OrderStrategy>> InOrder, Shuffle, RepeatOne
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Splitwise
**Requirements:** group, expense, equal/exact/percent split, who owes whom how much.
**Classes:** `User`, `Group`, `Expense`, `SplitStrategy`, `BalanceSheet`.
**Key point:** keep a net balance per user; matching the biggest debtor and creditor with a heap means fewer transactions.
**Edge cases:** percentages total 100, rounding of paise.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Group ◇── * User
Group ◆── * Expense (payer, amount)
Expense ──> <<SplitStrategy>> Equal, Exact, Percent
BalanceSheet (net amount per user)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Movie Ticket Booking (BookMyShow)
**Requirements:** city, theatre, show, pick seats, pay.
**Classes:** `Theatre`, `Screen`, `Show`, `ShowSeat`, `Booking`, `SeatLockProvider`, `Payment`.
**Key point:** lock the seat for 5–10 min (TTL), release it if payment fails.
**Edge cases:** two users on one seat (optimistic lock), success after a payment timeout.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Theatre ◆── * Screen ◆── * Show ◆── * ShowSeat (status)
Booking ──> Show, * ShowSeat, User
Show ──> <<SeatLockProvider>> lock(seats, ttl)
Booking ──> <<PaymentGateway>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Chess
**Requirements:** board, pieces, turns, check, checkmate.
**Classes:** `Game`, `Board`, `Cell`, `Piece` (each type has its own `canMove`), `Player`, `Move`.
**Patterns:** polymorphism, Command (undo), Factory.
**Edge cases:** castling, en passant, promotion, moving your own king into check.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Game ──> 2 Player
Game ◆── Board ◇── * Piece (colour)
Piece ◁── King, Queen, Rook, Bishop, Knight, Pawn
Piece: canMove(board, from, to)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Snake and Ladder
**Classes:** `Board`, `Jump` (snake or ladder), `Player`, `Dice`, `Game`.
**Key point:** a turn queue; a jump map `start → end`; a dice interface so tests can use a fake dice.
**Edge cases:** going past 100, jump cycles, many players.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Game ◆── Board (jumps: start → end)
Game ◇── * Player (position)
Game ──> <<Dice>> roll()
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Tic Tac Toe
**Classes:** `Board`, `Player`, `Game`, `WinningStrategy`.
**Key point:** keep a counter per row, column and diagonal to check a win in O(1).
**Follow-up:** N×N, bot player.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Game ◆── Board (n × n)
Game ──> 2 Player (symbol)
Game ──> <<WinningStrategy>> isWin(move)  (counters per line)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Amazon Locker
**Requirements:** a locker chosen by package size, OTP, expiry.
**Classes:** `LockerStation`, `Locker`, `Package`, `OtpService`, `AllocationStrategy`.
**Edge cases:** no locker of that size free (give a bigger one), OTP expiry, wrong OTP limit.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
LockerStation ◆── * Locker (size)
LockerStation ──> <<AllocationStrategy>> pick(package)
LockerStation ──> OtpService
Locker ──> Package (arrivedAt)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## LRU Cache
**Requirements:** `get` and `put` in O(1); when full, remove the least recently used.
**Design:** HashMap + doubly linked list. In JavaScript the insertion order of `Map` also works.
**Follow-up:** thread safety, LFU, TTL.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
LRUCache ◆── HashMap (key → Node)
LRUCache ◆── DoublyLinkedList (most recent ⇄ least recent)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Rate Limiter (LLD)
**Algorithms:** fixed window, sliding log, sliding counter, token bucket, leaky bucket.
**Classes:** `RateLimiter.allow(key)`, `Clock`, `Store`.
**Edge cases:** double burst at the window boundary, many servers (Redis + atomic script).
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
RateLimiter ──> <<Algorithm>> allow(key)
<<Algorithm>> ◁┄┄ FixedWindow, SlidingLog, TokenBucket
RateLimiter ──> <<Store>> (memory or Redis), <<Clock>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Food Delivery (Swiggy/Zomato)
**Classes:** `Restaurant`, `Menu`, `Cart`, `Order`, `DeliveryPartner`, `AssignmentStrategy`, `Payment`.
**Patterns:** State (order), Observer (tracking), Strategy (assigning, pricing, offers).
**Edge cases:** item out of stock after ordering, partner cancels, two restaurants in one cart.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Restaurant ◆── Menu ◇── * MenuItem (price, stock)
Order ◆── * OrderLine ──> MenuItem
Order ──> State: PLACED → PREPARING → OUT → DELIVERED
Order ──> DeliveryPartner  (<<AssignmentStrategy>>)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.
