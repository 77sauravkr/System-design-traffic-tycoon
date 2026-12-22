# LLD: Interview Problems

## Search Autocomplete (LLD)
**Requirements:** suggest the top k queries for a prefix, ranked by popularity.
**Key point:** a trie narrows to the prefix; at scale, store the top k at each node and update it offline.
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Autocomplete ◆── Trie ◆── * TrieNode (children, count)
Autocomplete ──> <<Ranking>> order(matches)
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.

## Simple Search Engine
**Requirements:** index documents, search by several words, rank the results.
**Key point:** an inverted index maps word → documents, so a search never scans every document.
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
**Class diagram:** `◆` owns, `◇` has, `──>` uses, `◁` extends or implements.
```
Repository ◆── * Commit (snapshot, parent)
Repository ◆── * Branch ──> Commit
Repository ──> HEAD, WorkingTree
```
**Code:** press 🧪 Practice below; the Solution tab has working code with tests.
