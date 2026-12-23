# LLD: Interview Problems

## Parking Lot
**Requirements:** several floors, spot types (bike, car, truck), tickets, fees.
**Classes:** `ParkingLot → Floor → Spot`, `Vehicle`, `Ticket`, `SpotAssignmentStrategy`, `FeeStrategy`, `Payment`.
**Patterns:** Strategy (fees, picking a spot), Factory (vehicle).
**Edge cases:** lot full, two gates taking the same spot (lock), lost ticket.
**Follow-up:** add EV charging spots without changing old code.
**How the main flow runs:** a car arrives → `lot.enter(vehicle)` asks the spot strategy for the nearest free spot that fits → the spot is taken in one atomic step → a ticket with spot and time comes back. On `lot.leave(ticket)` the fee strategy computes the price from the time, the payment runs, and only then is the spot free again.
**Decisions to explain:** keep a queue of free spots per type, so finding one is O(1) instead of a walk through all floors. May a bike use a car spot when bike spots are full? Ask; it changes `canFit`.
**What to test:** the last spot, a full lot, the same ticket used twice, a stay of 61 minutes when billing is per hour.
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
**How the main flow runs:** `logger.error("…")` → is the level high enough? If not, stop before building the text → make a record with time, level and message → give it to each appender → each formats and writes it.
**Decisions to explain:** should a full queue block the program or drop logs? For debug logs drop, for audit logs block. Each appender may have its own level: everything to the file, only errors to mail.
**What to test:** an appender that throws must not stop the others, a message below the level, two threads writing at once.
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
**How the main flow runs:** one controller has the list of phases. On every tick it lowers the time left. At zero, green becomes yellow, then red; after a second with all red the next road turns green.
**Decisions to explain:** one controller decides, not each light for itself, because the safety rule (never two greens that cross) is about all of them. An emergency vehicle ends the current green through yellow, never with a jump.
**What to test:** on every tick at most one direction is not red; an emergency during yellow; the timing policy returns 0.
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
**How the main flow runs:** insert coins (the balance grows) → choose A3 → is it there, is the money enough, can we give change? → lower the stock, give item and change → back to idle. Cancel returns the same coins.
**Decisions to explain:** check everything before you change anything, so a failed sale leaves no trace. Giving change with the largest coin first works for normal coin systems, but may fail when a coin is used up; then a small search is needed.
**What to test:** exact money, no change left, choosing twice quickly, cancelling after nothing was inserted.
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
**How the main flow runs:** create a task (TODO) → assign it, the user is told → `moveTo(DOING)` checks the allowed steps → every change is added to the history, which gives you both undo and an activity list.
**Decisions to explain:** the allowed steps are data (a map), so another team can have its own flow. Search with small filter objects that can be joined. For two editors: compare the version and say "changed by someone else".
**What to test:** DONE straight from TODO, assigning to someone who left, sorting tasks without a due date.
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
**How the main flow runs:** `publish(topic, msg)` adds the message to the topic's log and gets a number. Every subscription remembers its own position and reads from there. After handling, it moves the position forward.
**Decisions to explain:** one log and many positions is cheaper than copying the message into many queues, and a new subscriber can read from the start. The price: decide when old messages are deleted.
**What to test:** a subscriber that joins late, one that throws (it gets the message again), a slow one that must not delay the rest.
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
**How the main flow runs:** insert card → enter PIN, the bank checks it → choose an amount → can the machine pay it with its notes? → the bank takes the money from the account → notes come out → a receipt, and the card is returned.
**Decisions to explain:** check the notes *before* the bank books, and book *before* notes come out. If the machine jams after the booking, send a reversal with the same transaction id, again and again until it is confirmed.
**What to test:** 3 wrong PINs, 700 with only 500 notes left, pulling the card out in the middle.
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
**How the main flow runs:** search by dates and type → for each room check that no booking overlaps → book in one transaction → check in gives a room number → check out makes the bill.
**Decisions to explain:** two stays overlap when `a.from < b.to` and `b.from < a.to`. With `<`, someone can leave and another arrive on the same day. Book a *type* of room and choose the number at check-in, which leaves the hotel more freedom.
**What to test:** back-to-back stays, two people taking the last room, a cancel one hour before the free limit.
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
**How the main flow runs:** someone on floor 5 presses "up" → the controller asks the scheduler for the best lift → that lift adds floor 5 to its stops → on each tick it moves one floor, opens where a stop is, and turns round when nothing is left in its direction.
**Decisions to explain:** SCAN (finish one direction, then turn) avoids starving far floors, which "always the nearest" can do. A lift going up should take an "up" call on its way, not a "down" call.
**What to test:** a call while passing the floor, all lifts full, one lift in maintenance with open stops.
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
**How the main flow runs:** `transfer(from, to, amount, key)` → is the key known? Return the old result → lock both wallets, smaller id first → is there enough? → write two entries, minus and plus → save the result under the key.
**Decisions to explain:** the balance is the sum of the entries. You may keep a copy for speed, but the entries are the truth, and the sum over all users must always be zero (with an outside account for money coming in).
**What to test:** 100 transfers at once in both directions, amount 0 or below, sending to yourself, the same key twice.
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
**How the main flow runs:** request a ride → filter free drivers close by → the matching strategy picks one → driver and trip change state together → arrived, started, finished → the fare strategy computes the price → the driver is free again.
**Decisions to explain:** marking the driver as busy must be one atomic step, or two riders get the same one. Surge is a wrapper (Decorator) round the normal fare, so it can be switched off.
**What to test:** no driver near, the driver refuses, cancelling before and after the driver arrives.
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
**How the main flow runs:** choose a playlist → the player gets an iterator from the order strategy → `play()` starts the song → at the end `next()` asks the iterator → listeners (screen, play counter) hear about it.
**Decisions to explain:** shuffle mixes the list once and walks through it, so no song comes twice before all were played. Picking at random each time would repeat songs. "Previous" needs a history, not the playlist order.
**What to test:** next on the last song, removing the song that is playing, pressing pause twice.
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
**How the main flow runs:** Asha pays 900 for three → the split strategy returns 300 each → balances: Asha +600, the others -300 each → "settle up" matches the biggest plus with the biggest minus until all are zero.
**Decisions to explain:** 100 split by three is 34 + 33 + 33 in whole paise; give the rest to the first ones and never lose it. The sum of all balances must always be 0. Finding the true minimum of payments is very hard in general; the greedy way needs at most n - 1.
**What to test:** percentages that add up to 99, a payer who does not take part, deleting an expense.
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
**How the main flow runs:** choose a show → see the seats → `lock(show, seats, user)` takes all or none → pay → `confirm` checks that the locks are still ours and marks them sold → tickets. If the time runs out, the seats are free again by themselves.
**Decisions to explain:** `ShowSeat` is its own class: seat A5 exists once in the room, but once per show for booking. Store the end time in the lock and compare it on reading, so no cleaner has to run on time.
**What to test:** two users with seats that partly overlap, a payment after the lock ended, unlocking someone else's seat.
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
**How the main flow runs:** `move(from, to)` → is it this player's piece and turn? → `piece.canMove` checks the shape of the move and the path → make the move, and if your own king is now in check, take it back → change turns → does the other side have any legal move? None and in check: mate. None and not in check: stalemate.
**Decisions to explain:** a move is an object that remembers what it captured, which gives you undo, and undo makes the check test easy.
**What to test:** a pinned piece, a knight jumping over others, castling through check.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Game ──> 2 Player
Game ◆── Board ◇── * Piece (colour)
Piece ◁── King, Queen, Rook, Bishop, Knight, Pawn
Piece: canMove(board, from, to)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Snake and Ladder
**Requirements:** 100 cells, snakes, ladders, several players, first to reach 100 wins.
**Classes:** `Board`, `Jump` (snake or ladder), `Player`, `Dice`, `Game`.
**Key point:** a turn queue; a jump map `start → end`; a dice interface so tests can use a fake dice.
**Edge cases:** going past 100, jump cycles, many players.
**How the main flow runs:** take the player at the front of the queue → roll → new position; past 100, stay → look in the jump map → 100 reached? The game is over. If not, the player goes to the back of the queue.
**Decisions to explain:** a snake and a ladder are the same thing, a jump from one cell to another, so one map is enough. The dice is passed in: tests use a fake one that rolls 6, 3, 1.
**What to test:** landing exactly on 100, a ladder that ends at a snake's head, a jump starting at 100 must be refused.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Game ◆── Board (jumps: start → end)
Game ◇── * Player (position)
Game ──> <<Dice>> roll()
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Tic Tac Toe
**Requirements:** two players take turns on a board, three in a row wins, a full board is a draw.
**Classes:** `Board`, `Player`, `Game`, `WinningStrategy`.
**Key point:** keep a counter per row, column and diagonal to check a win in O(1).
**Follow-up:** N×N, bot player.
**How the main flow runs:** `play(row, col)` → is the cell free and the game still open? → place the sign → add +1 for X or -1 for O to the row, the column and maybe the diagonals → any counter at +n or -n wins → n × n moves without a winner is a draw.
**Decisions to explain:** scanning the board costs O(n²) per move, counters O(1). The price: undo must also take the counters back.
**What to test:** a win with the last free cell (not a draw), the same cell twice, a move after the end.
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
**How the main flow runs:** a parcel arrives → choose the smallest free locker that fits → store it, make a code and its end date → the customer types the code → right and in time: the door opens and the locker is free. After three days the courier takes the parcel back.
**Decisions to explain:** save only a hash of the code. Count wrong tries per locker, not per person, since you do not know who is typing. "Smallest that fits" keeps large lockers for large parcels.
**What to test:** all small ones taken, a code used twice, a code on the wrong station.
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
**How the main flow runs:** `get(key)`: the map gives the node, the node moves to the front, return its value. `put`: if the key exists, change the value and move it; if not, add it at the front, and when there are too many, remove the last node and its key from the map.
**Decisions to explain:** the list must be linked both ways to take out a node in O(1). The node keeps its own key, or you could not delete it from the map. Two empty nodes at the ends remove all special cases.
**What to test:** size 1, putting an existing key into a full cache (nothing may be thrown out), a stored value of 0 or null.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
LRUCache ◆── HashMap (key → Node)
LRUCache ◆── DoublyLinkedList (most recent ⇄ least recent)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Rate Limiter (LLD)
**Requirements:** `allow(key)` answers yes or no, several algorithms, safe with many threads.
**Algorithms:** fixed window, sliding log, sliding counter, token bucket, leaky bucket.
**Classes:** `RateLimiter.allow(key)`, `Clock`, `Store`.
**Edge cases:** double burst at the window boundary, many servers (Redis + atomic script).
**How the main flow runs:** find the bucket of this key → add tokens for the time since the last call, up to the size → at least one there? Take it and answer yes, else no. No timer is needed; the refill is computed on each call.
**Decisions to explain:** pass the clock in, so a test can jump ahead a minute. Lock per key, not for everything. Remove buckets that have been full for a while, or the map grows for ever.
**What to test:** exactly the limit, one more, a refill after half the time, two keys that must not affect each other.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
RateLimiter ──> <<Algorithm>> allow(key)
<<Algorithm>> ◁┄┄ FixedWindow, SlidingLog, TokenBucket
RateLimiter ──> <<Store>> (memory or Redis), <<Clock>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Food Delivery (Swiggy/Zomato)
**Requirements:** menus, a cart, orders, a partner who delivers, live status, payment.
**Classes:** `Restaurant`, `Menu`, `Cart`, `Order`, `DeliveryPartner`, `AssignmentStrategy`, `Payment`.
**Patterns:** State (order), Observer (tracking), Strategy (assigning, pricing, offers).
**Edge cases:** item out of stock after ordering, partner cancels, two restaurants in one cart.
**How the main flow runs:** the cart accepts dishes of one restaurant → `placeOrder` checks stock and prices again and copies the prices into the order → pay → the restaurant accepts → the assignment strategy picks a partner → each status change tells customer and restaurant.
**Decisions to explain:** order lines store the price of that moment; a new menu price must not change old bills. Offers are strategies, and it must be clear whether they can be combined.
**What to test:** a dish that sells out in between, cancelling while cooking, no partner free.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Restaurant ◆── Menu ◇── * MenuItem (price, stock)
Order ◆── * OrderLine ──> MenuItem
Order ──> State: PLACED → PREPARING → OUT → DELIVERED
Order ──> DeliveryPartner  (<<AssignmentStrategy>>)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.
