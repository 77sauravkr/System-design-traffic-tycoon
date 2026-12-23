# LLD: Interview Problems

## Search Autocomplete (LLD)
**Requirements:** suggest the top k queries for a prefix, ranked by popularity.
**Key point:** a trie narrows to the prefix; at scale, store the top k at each node and update it offline.
**How the main flow runs:** `suggest("ca")` walks the trie c → a, then collects the words below, best first. `record("cat")` adds one to the count of the word.
**Decisions to explain:** collecting on every request is slow for short prefixes, since "c" has half the dictionary below it. Keeping the top k in each node makes reading O(length), and a write then updates every node on its path.
**What to test:** an empty prefix, a prefix nobody has, equal counts (say how you break the tie), upper and lower case.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Autocomplete ◆── Trie ◆── * TrieNode (children, count)
Autocomplete ──> <<Ranking>> order(matches)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Simple Search Engine
**Requirements:** index documents, search by several words, rank the results.
**Key point:** an inverted index maps word → documents, so a search never scans every document.
**How the main flow runs:** adding a document cuts the text into words and writes `word → {doc: count}`. A search takes the list for each word, keeps documents that have all of them, scores them and sorts.
**Decisions to explain:** TF-IDF in one line: a word counts more if it is often in this text and rare in the others. Start with the shortest list when you intersect. Use the same tokenizer for texts and questions.
**What to test:** a word nobody has, the same document added twice, deleting a document.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
SearchEngine ◆── InvertedIndex (word → postings)
SearchEngine ──> <<Tokenizer>> words(text)
SearchEngine ──> <<Ranking>> score(doc, query)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Coffee Vending Machine
**Requirements:** a menu of drinks, shared ingredients, payment, refills.
**Key point:** recipes are data, so a new drink needs no new code; check all ingredients before using any.
**How the main flow runs:** choose a drink → is every ingredient there? → take the payment → take all ingredients in one step → make the drink. If something is low, tell the staff.
**Decisions to explain:** check and take must be one step under a lock when the machine has several outlets, or two drinks share the last milk. Extras such as "extra shot" are a Decorator that adds to price and recipe.
**What to test:** the last cup, one ingredient missing (nothing may be used up), a refill above the maximum.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
CoffeeMachine ◆── Inventory (ingredient → amount)
CoffeeMachine ◇── * Recipe (price, needs)
CoffeeMachine ──> <<PaymentMethod>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Inventory Management System
**Requirements:** products in several warehouses, receive, ship, transfer, low stock alerts.
**Key point:** stock can never go negative; alert once when the total crosses the reorder level.
**How the main flow runs:** `receive(sku, warehouse, 10)` adds, `ship` takes away if there is enough, `transfer` does both in one transaction. After each change the total is compared with the reorder level.
**Decisions to explain:** store movements (+10, -3) as rows and not only the current number; then you can explain every difference at stocktaking. Split "in the house" from "reserved": what you can sell is the difference.
**What to test:** shipping more than there is, a transfer to the same place, no second alert while it stays low.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Inventory ◇── * Product (reorderAt)
Product ◆── * StockLevel (warehouse, qty)
Inventory ──> <<StockObserver>> onLow(product)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Library Management System
**Requirements:** books and copies, borrow, return, fines, reservations.
**Key point:** a Book is the title; a BookCopy is the physical item that gets lent.
**How the main flow runs:** find the book → is a copy free? → create a loan with a due date → on return, close the loan and compute the fine → if someone waits, keep the copy for the first in the queue and tell them.
**Decisions to explain:** Book and BookCopy are separate, or you cannot say which of the three copies is lost. The fine is a strategy, since students and staff may differ.
**What to test:** the sixth book when five are allowed, returning on the due date, a reservation for a book that is on the shelf.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Library ◇── * Book ◆── * BookCopy
Library ◆── * Loan (copy, member, date)
Library ──> <<FinePolicy>>
Book ──> ReservationQueue
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Restaurant Management System
**Requirements:** tables, seating, orders, kitchen queue, billing.
**Key point:** the kitchen queue is first in, first out; the bill belongs to the table session.
**How the main flow runs:** guests arrive → the smallest table that fits → an order with lines → every line goes to the kitchen queue → cooked, served → the bill adds up all lines of this visit → paid, and the table is free.
**Decisions to explain:** the bill belongs to a *visit*, not to the table, or the next guests pay for the last. Each line has its own status, because the soup is ready before the fish.
**What to test:** two orders on one bill, cancelling a line that is already cooking, a group larger than any table.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Restaurant ◆── * Table (seats)
Restaurant ◇── Menu ◇── * MenuItem
Table ──> Order ◆── * OrderLine
Kitchen ──> Queue of OrderLine
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Stack Overflow
**Requirements:** questions, answers, votes, accepted answer, reputation, tags.
**Key point:** one vote per user per post; reputation is derived from votes, so it cannot drift.
**How the main flow runs:** ask a question with tags → others answer → a vote is stored as (user, post, +1 or -1) → the author accepts one answer. Points are the sum over votes and accepted answers.
**Decisions to explain:** Question and Answer share a parent, `Post`, with text, author, votes and comments. Computing the points from the votes means that taking back a vote is just deleting a row.
**What to test:** voting for yourself, changing + to -, accepting a second answer (the first loses the mark).
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
User ──> * Post
Post ◁── Question, Answer
Post ◆── * Vote (user, value)
Question ──> 0..1 accepted Answer, * Tag
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Social Network
**Requirements:** friend requests, posts, news feed, mutual friends.
**Key point:** the friend graph is a set per user; at scale the feed is built by fan-out.
**How the main flow runs:** send a request → the other accepts → each is added to the other's set → a post goes to the author's list → the feed merges the newest posts of all friends.
**Decisions to explain:** friendship goes both ways, so change both sides together. Merging k sorted lists with a heap gives the first 20 posts without sorting everything. Mutual friends are the overlap of two sets.
**What to test:** two requests in opposite directions, unfriending, posts only for friends.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
User ◇── * User (friends)
User ──> * FriendRequest, * Post
FeedService ──> <<FeedStrategy>> build(user)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Learning Platform
**Requirements:** courses, lessons, enrollment, progress, certificates.
**Key point:** progress is per enrollment, not per course; keep completed lessons in a set.
**How the main flow runs:** enrol → open a lesson → mark it done (added to a set, so twice counts once) → progress = done ÷ all → at 100% and with the quiz passed, a certificate is made once.
**Decisions to explain:** progress belongs to the enrolment, since each student has their own. What if a lesson is added later? Then 100% drops to 95%; decide whether the certificate stays (it should).
**What to test:** a course without lessons (no division by zero), a lesson of another course, two certificates.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Course ◆── * Lesson
Enrollment ──> User, Course (completed lessons)
CertificateService ──> Enrollment
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Cricinfo (live cricket)
**Requirements:** ball by ball scoring, strike rotation, live updates.
**Key point:** each ball is an event; the scoreboard and commentary are observers of it.
**How the main flow runs:** a scorer enters a ball (runs, extra, wicket) → the innings updates the score, the batter and the bowler → odd runs swap the batters, and so does the end of an over → all listeners get the event.
**Decisions to explain:** store the balls and compute the score from them. A wrong ball can then be corrected, and everything after it is right again. A wide or a no-ball counts a run but not one of the six balls.
**What to test:** a wide as the last ball of an over, a wicket with a run, all out.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Match ◆── * Innings ◆── * Over ◆── * Ball
Innings ──> 2 Batter, 1 Bowler
Match ──> <<ScoreObserver>> onBall(ball)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## LinkedIn
**Requirements:** profiles, connections, degrees of separation, job matching.
**Key point:** connection degree is a breadth first search on the graph.
**How the main flow runs:** to find the degree between two people, search in rings: friends (1st), friends of friends (2nd), then 3rd, and stop there. Jobs are ranked by how many needed skills the profile has.
**Decisions to explain:** search from both sides at once: with 500 friends each, three rings are 125 million people, while two meeting halves look at far fewer. Nobody shows more than "3rd+", which keeps it cheap.
**What to test:** yourself (degree 0), no connection at all, someone who has blocked you.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
User ◆── Profile (skills, experience)
User ◇── * User (connections)
Company ──> * JobPost
JobMatcher ──> <<MatchStrategy>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Notification System (LLD)
**Requirements:** email, SMS and push, user preferences, retries, no duplicates.
**Key point:** each channel is a strategy behind one interface; an id makes sending idempotent.
**How the main flow runs:** `notify(user, message, id)` → has this id been sent? Then stop → which channels does the user allow? → send on each → on failure try again with a growing pause, then the next channel.
**Decisions to explain:** remember the id per channel, so that a retry after "mail worked, SMS failed" does not send the mail again. Templates are separate from channels: an SMS needs the short text.
**What to test:** a user who has switched off everything, a channel that throws, the same id twice.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
NotificationService ◇── * <<Channel>> send(user, msg)
<<Channel>> ◁┄┄ Email, Sms, Push
NotificationService ──> Preferences, DedupeStore
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Chat Application
**Requirements:** rooms, messages, unread list, read receipts.
**Key point:** a message is read only when every other member has read it.
**How the main flow runs:** send to a room → the message gets the next number in this room → it goes to all members who are online → each client reports "read up to 57" → a message is read when the smallest such number of all others has reached it.
**Decisions to explain:** one number per member ("read up to") instead of a tick for every message and person saves a huge number of rows. Unread = last number - read number.
**What to test:** a member who joins later, leaving the room, reports that arrive in the wrong order.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
ChatService ◆── * ChatRoom ◇── * User
ChatRoom ◆── * Message (status)
ChatService ──> <<DeliveryChannel>> push(user, msg)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Payment Gateway
**Requirements:** pay through several banks, failover, refunds, no double charge.
**Key point:** an idempotency key per payment. A timeout means unknown in real life: check the status before trying another bank. Here a throw means the bank was never reached.
**How the main flow runs:** `pay(order, amount, key)` → known key: return the old payment → the routing strategy sorts the banks → try the first → success: save. Clearly refused: tell the user. Not reached: next bank.
**Decisions to explain:** keep three answers apart: yes, no and *unknown*. After "unknown" ask for the status, or you may charge at two banks. Refunds are their own rows and may never add up to more than the payment.
**What to test:** two refunds above the total, the same key with another amount (an error), all banks down.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Gateway ◇── * <<BankAdapter>> charge(amount)
Gateway ◆── * Payment (key, status)
Gateway ──> <<RoutingStrategy>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Online Stock Exchange
**Requirements:** limit orders, matching, partial fills.
**Key point:** price then time priority; real engines use a heap or a map of price levels and one thread per symbol.
**How the main flow runs:** a buy order for 10 at 101 arrives → the cheapest seller asks 100 → trade at 100, since the waiting order sets the price → anything left goes on to the next seller, or waits in the book.
**Decisions to explain:** two heaps give the best price at once, but cancelling is slow; a sorted map of price → queue handles both. One thread per share means no locks and a clear order of events.
**What to test:** a partly filled order, two orders at the same price (first come, first served), buying from yourself.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Exchange ◆── * OrderBook (per symbol)
OrderBook ◆── buy queue, sell queue of Order
OrderBook ──> * Trade
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Shopping Cart
**Requirements:** add and remove items, coupons, total.
**Key point:** discounts are strategies, so a new coupon type does not change the cart.
**How the main flow runs:** add an item (the same product raises the number) → subtotal = price × number over all lines → the discount strategy lowers it → tax → total.
**Decisions to explain:** the cart holds product ids and numbers and looks up prices when showing them; only the order freezes prices. If several coupons are allowed, fix their order: 10% and then 100 off is not the same as the reverse.
**What to test:** number 0 removes the line, a discount bigger than the total (never below 0), an expired coupon.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Cart ◆── * CartItem ──> Product
Cart ──> 0..1 <<Discount>> apply(subtotal)
<<Discount>> ◁┄┄ Flat, Percent
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Online Shopping (Amazon)
**Requirements:** catalog, search, stock reservation, checkout, orders.
**Key point:** reserve stock before payment and release it if payment fails.
**How the main flow runs:** search → cart → checkout: reserve every item, all or none → pay → confirm the order and lower the stock, or release the reservation.
**Decisions to explain:** checkout is a facade over stock, payment and orders, so the screen makes one call. The order has its own states, and a return is a new flow, not a step backwards.
**What to test:** one of three items is gone, a payment that fails after the reservation, two buyers for the last item.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Store ◇── * Product (stock)
Store ──> SearchService, InventoryService
Checkout ──> <<PaymentProvider>>
Order ◆── * OrderLine
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Car Rental System
**Requirements:** search by type and dates, reserve, return, late fees.
**Key point:** two bookings clash when each starts before the other ends.
**How the main flow runs:** search by type and dates → leave out cars with an overlapping booking → reserve → pick up (note distance and fuel) → return → price = days × rate + late fee + fuel.
**Decisions to explain:** the customer books a type; the exact car is given at pick-up, so one broken car does not ruin a booking. Leave an hour between two bookings for cleaning.
**What to test:** returning late into someone else's booking, a booking where the end is before the start, exactly 24 hours is one day.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
RentalService ◇── * Car (type, rate)
RentalService ◆── * Booking (car, from, to)
RentalService ──> <<PricingStrategy>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Meeting Scheduler
**Requirements:** book rooms for people, no clashes, cancel.
**Key point:** check the people as well as the room for overlaps.
**How the main flow runs:** `book(people, from, to)` → is every person free? → the smallest room with enough seats that is free → save the meeting for the room and for each person → send invitations.
**Decisions to explain:** keep the meetings of each room sorted by start; then you only need to look at the neighbours, found by binary search in O(log n). For "find a free time", merge all busy blocks and look at the gaps.
**What to test:** meetings that touch (10–11 and 11–12 are fine), someone in two teams, cancelling one of a series.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Scheduler ◇── * Room (seats)
Scheduler ◆── * Meeting (from, to)
Meeting ◇── * User
Scheduler ──> <<RoomStrategy>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Online Auction System
**Requirements:** bids, minimum price, end time, outbid alerts.
**Key point:** extending the end time stops last second sniping; bids on one auction must be serialised.
**How the main flow runs:** `bid(auction, user, amount)` → still open? Not the seller? At least the highest bid plus the step? → save it, tell the person who was leading → a bid in the last minute moves the end by two minutes.
**Decisions to explain:** bids on one auction go through one lock or one queue, or two people both believe they lead. "Automatic bidding up to 500" is a strategy that answers for the user.
**What to test:** two equal bids (the first wins), a bid one millisecond after the end, an auction nobody bid on.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
AuctionService ◆── * Auction (seller, endsAt)
Auction ◆── * Bid
Auction ──> <<BidObserver>> onOutbid(user)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## URL Shortener (LLD)
**Requirements:** short codes, custom alias, expiry, click count.
**Key point:** Base62 of a counter never collides; aliases must be checked.
**How the main flow runs:** `shorten(url)` → is the address valid? → the next number in Base62 → save. `resolve(code)` → not there or expired: an error → count the click, return the address.
**Decisions to explain:** should the same address always give the same code? Then you need a second map, and two users share one click count. Usually no. The generator is passed in: a counter, random or a hash.
**What to test:** an alias that is taken, an alias equal to a future counter code, an expired link.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Shortener ──> <<CodeGenerator>> next()
Shortener ◆── * Link (url, expiry, clicks)
Shortener ──> <<Store>>
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## In-Memory File System
**Requirements:** folders, files, read, write, list, delete, size.
**Key point:** Composite: a folder and a file share one interface.
**How the main flow runs:** `/docs/a.txt` is cut at the slashes → walk from the root, map by map → create, read, list or delete at the end. `mkdir -p` creates what is missing on the way.
**Decisions to explain:** computing the size each time is simple; storing it in every folder is fast to read, but each write must go up to the root. A path walker in one place saves the same code in every command.
**What to test:** `/`, a double slash, a folder with the name of a file, deleting a folder that is not empty.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
<<Node>> size(), name
<<Node>> ◁┄┄ File, Directory
Directory ◆── * Node
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Task Scheduler
**Requirements:** run tasks at a time, repeat, cancel.
**Key point:** a min heap by run time plus worker threads; one failing task must not stop the rest.
**How the main flow runs:** the heap has the next task on top. A worker sleeps until its time → takes it off → runs it inside a try → if it repeats, puts it back with the next time. Adding an earlier task must wake the sleeper.
**Decisions to explain:** "every 10 minutes" from the planned start keeps the rhythm; from the end of the last run avoids overlaps. Cancel by marking the task and skipping it when it comes up, since searching a heap is O(n).
**What to test:** two tasks at the same time, a task that throws, cancelling one that is running.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Scheduler ◆── PriorityQueue of Task (runAt)
Task ──> <<Job>> run()
Scheduler ◇── * Worker
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Version Control System
**Requirements:** commit, log, branch, checkout.
**Key point:** a commit is a snapshot with a parent; a branch is only a pointer to a commit.
**How the main flow runs:** `commit(message)` saves a snapshot of all files with the current commit as its parent, then moves the branch to it. `checkout(branch)` loads the snapshot its commit has. `log` walks from parent to parent.
**Decisions to explain:** storing each file under the hash of its content means unchanged files are not stored twice, so full snapshots are cheap. A merge commit has two parents; its base is the nearest commit both have in common.
**What to test:** a commit without changes, switching with unsaved work, a branch name that exists.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Repository ◆── * Commit (snapshot, parent)
Repository ◆── * Branch ──> Commit
Repository ──> HEAD, WorkingTree
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.
