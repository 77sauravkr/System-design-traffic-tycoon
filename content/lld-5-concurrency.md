# LLD: Concurrency

## Multithreading and Concurrency
**Concurrency:** several tasks make progress by taking turns. **Parallelism:** they truly run at once on several cores.
- A process has its own memory; threads share memory.
- Use concurrency for I/O work, parallelism for CPU work.
- JavaScript is one thread + an event loop; Java has real threads.
**Question:** When does multithreading help on a single core?

## Creating and managing threads
```java
Thread t = new Thread(() -> work());
t.start();   // do not call run() directly
t.join();    // wait for it to finish
```
- Java: `Runnable`, `Callable` (returns a result), `Future`, `CompletableFuture`.
- States: new, runnable, blocked, waiting, terminated.
**Question:** `start()` vs `run()`?

## Thread Pools and Executors
A new thread per task is expensive. Create a few and feed them from a queue.
```java
ExecutorService pool = Executors.newFixedThreadPool(8);
Future<Integer> f = pool.submit(() -> compute());
pool.shutdown();
```
- CPU work: size ≈ cores. I/O work: more than that.
- An unbounded queue can fill memory; use a bounded queue + a rejection policy.
**Question:** Build your own thread pool.

## Thread Safety
Race condition: two threads read then write the same data and one update is lost.
`count++` is three steps: read, add, write.
- Protection: immutability, atomics (`AtomicInteger`), locks, concurrent collections, per-thread data.
- `volatile` gives visibility, not atomicity.
**Question:** `HashMap` vs `ConcurrentHashMap`?

## Locks and Synchronization
- **synchronized / mutex:** one at a time.
- **ReentrantLock:** tryLock, timeout, fairness.
- **ReadWriteLock:** many readers or one writer.
- **Semaphore:** N permits (connection pool).
- **wait/notify, Condition:** sleep until a condition is true.
**Question:** Mutex vs Semaphore?

## Deadlock and Prevention
Two threads each wait for the other's lock and stop forever.
Four conditions together: mutual exclusion, hold and wait, no preemption, circular wait.
- Always take locks in the same order.
- `tryLock` + timeout.
- One bigger atomic operation.
Livelock: both keep backing off. Starvation: someone never gets a turn.
**Question:** How do you transfer between two bank accounts without deadlock?

## Producer Consumer
Producers put into a buffer, consumers take out. Producers wait when it is full, consumers when it is empty.
```java
BlockingQueue<Job> q = new ArrayBlockingQueue<>(100);
q.put(job);      // waits if full
Job j = q.take(); // waits if empty
```
This is the Queue + Workers part in the game.
**Question:** Write a bounded buffer with `wait/notify`. Why `while` and not `if`? (Spurious wakeup.)

## Types of locking
- **Pessimistic:** lock first, then work. `SELECT ... FOR UPDATE`. When conflicts are frequent.
- **Optimistic:** check a version. `UPDATE ... WHERE id=? AND version=?`, retry on 0 rows. When conflicts are rare.
- **Distributed lock:** Redis/ZooKeeper, with expiry and a fencing token.
**Question:** Two people book the same seat on BookMyShow. What happens?
