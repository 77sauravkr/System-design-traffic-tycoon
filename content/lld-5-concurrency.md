# LLD: Concurrency

## Multithreading and Concurrency
**Concurrency:** several tasks make progress by taking turns. **Parallelism:** they truly run at once on several cores.
- A process has its own memory; threads share memory.
- Use concurrency for I/O work, parallelism for CPU work.
- JavaScript is one thread + an event loop; Java has real threads.
**One cook, two dishes:** a cook who stirs one pot and cuts for the other is concurrent. Two cooks are parallel. Reading from a disk is like waiting for water to boil: one cook is enough. Heavy sums need more cooks.
**Limits:** if 10% of the work cannot be shared, even endless cores make it at most 10 times faster (Amdahl's law).
**Question:** When does multithreading help on a single core?
**Answer:** When threads mostly wait. A server that waits 95 ms for the database and works 5 ms can serve about 20 requests at once on one core, because while one waits another works.

## Creating and managing threads
```java
Thread t = new Thread(() -> work());
t.start();   // do not call run() directly
t.join();    // wait for it to finish
```
- Java: `Runnable`, `Callable` (returns a result), `Future`, `CompletableFuture`.
- States: new, runnable, blocked, waiting, terminated.
**How to stop one:** you cannot kill it safely from outside. Ask it: set a flag or call `interrupt()`, and let the thread check it and clean up.
**A lost error:** an exception inside a thread does not reach the caller. With `Future.get()` it does. That is one good reason to use executors.
**Today in Java:** virtual threads are so light that one per request is fine again when the work is waiting.
**Question:** `start()` vs `run()`?
**Answer:** `run()` is a normal method call in the current thread; nothing happens side by side. `start()` creates a new thread and that thread calls `run()`. Calling `start()` twice throws an error.

## Thread Pools and Executors
A new thread per task is expensive. Create a few and feed them from a queue.
```java
ExecutorService pool = Executors.newFixedThreadPool(8);
Future<Integer> f = pool.submit(() -> compute());
pool.shutdown();
```
- CPU work: size ≈ cores. I/O work: more than that.
- An unbounded queue can fill memory; use a bounded queue + a rejection policy.
**A size for waiting work:** cores × (1 + waiting time ÷ working time). With 8 cores, 90 ms of waiting and 10 ms of work: 8 × 10 = 80 threads.
**When the pool is full:** throw an error, let the caller do the job itself (a gentle brake), or drop the oldest job.
**A classic trap:** a job waits for another job in the same full pool. Both wait for ever. Use separate pools.
**Question:** Build your own thread pool.
**Answer:** A blocking queue and N threads. Each runs `while (open) queue.take().run()` inside a try-catch, so that one bad job does not kill the thread. `submit` puts a job into the queue. `shutdown` stops new jobs and sends one stop signal for each thread.

## Thread Safety
Race condition: two threads read then write the same data and one update is lost.
`count++` is three steps: read, add, write.
- Protection: immutability, atomics (`AtomicInteger`), locks, concurrent collections, per-thread data.
- `volatile` gives visibility, not atomicity.
**See the race:** thread A reads count 5, thread B reads 5, A writes 6, B writes 6. Two clicks, one counted. It happens once in many thousand runs, so tests rarely show it.
**First choice: do not share.** Give each thread its own data and add up at the end. Second: make it unchangeable. Only then use locks.
**Question:** `HashMap` vs `ConcurrentHashMap`?
**Answer:** `HashMap` breaks when several threads write: lost entries, even endless loops in old versions. `ConcurrentHashMap` locks only a small part, so many can work together. But "check, then put" is still two steps, so use `putIfAbsent` or `compute`.

## Locks and Synchronization
- **synchronized / mutex:** one at a time.
- **ReentrantLock:** tryLock, timeout, fairness.
- **ReadWriteLock:** many readers or one writer.
- **Semaphore:** N permits (connection pool).
- **wait/notify, Condition:** sleep until a condition is true.
**Keep it short:** lock, change the shared data, unlock. No network call or disk access while you hold it. Always unlock in `finally`.
**A read-write lock** helps only when reads are many and long. For short ones a simple lock is often faster.
**Lock the right thing:** one lock per seat lets a thousand seats be booked at once; one lock for the cinema lets one.
**Question:** Mutex vs Semaphore?
**Answer:** A mutex has an owner: the thread that locked it must unlock it, and only one can be inside. A semaphore is a counter of permits, with no owner. With 10 permits, 10 threads can use the connection pool at the same time.

## Deadlock and Prevention
Two threads each wait for the other's lock and stop forever.
Four conditions together: mutual exclusion, hold and wait, no preemption, circular wait.
- Always take locks in the same order.
- `tryLock` + timeout.
- One bigger atomic operation.
Livelock: both keep backing off. Starvation: someone never gets a turn.
**See it:** A locks account 1 and wants 2. B locks account 2 and wants 1. Nobody lets go. The program does not crash, it just stands still.
**Find it:** take a thread dump (`jstack`); Java even writes "Found one Java-level deadlock". Databases notice it themselves and cancel one of the two, so your code must be ready to try again.
**Question:** How do you transfer between two bank accounts without deadlock?
**Answer:** Always lock the account with the smaller id first, whoever sends the money. Then nobody can hold 2 while waiting for 1. In a database you can do both updates in one transaction, also in id order.

## Producer Consumer
Producers put into a buffer, consumers take out. Producers wait when it is full, consumers when it is empty.
```java
BlockingQueue<Job> q = new ArrayBlockingQueue<>(100);
q.put(job);      // waits if full
Job j = q.take(); // waits if empty
```
This is the Queue + Workers part in the game.
**Why the queue has a limit:** without one a fast producer fills the memory and the program dies long after the real mistake. With a limit the producer simply waits, which slows it to the speed of the consumers.
**How to stop:** put one "poison" item per consumer into the queue. Whoever takes it, ends.
**Question:** Write a bounded buffer with `wait/notify`. Why `while` and not `if`? (Spurious wakeup.)
**Answer:** `while` because a thread can wake up without a reason, or another one may have taken the item first. So after waking it must check again. Use `notifyAll`, since `notify` could wake another producer instead of a consumer.

## Types of locking
- **Pessimistic:** lock first, then work. `SELECT ... FOR UPDATE`. When conflicts are frequent.
- **Optimistic:** check a version. `UPDATE ... WHERE id=? AND version=?`, retry on 0 rows. When conflicts are rare.
- **Distributed lock:** Redis/ZooKeeper, with expiry and a fencing token.
**The optimistic way in full:** read the row with version 7, work, then `UPDATE … SET …, version = 8 WHERE id = ? AND version = 7`. Zero rows: someone was faster. Read again and repeat, at most a few times.
**Which one:** a wiki page that two people rarely edit together: optimistic. The last seats of a big concert: pessimistic, or the retries eat all your time.
**Question:** Two people book the same seat on BookMyShow. What happens?
**Answer:** Both see it as free. Both send "hold this seat if it is still free". The database handles one row at a time, so one update changes 1 row and the other 0. The second person is told that the seat has just gone.
