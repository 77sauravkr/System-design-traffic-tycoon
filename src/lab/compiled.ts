export type Compiled = 'java' | 'cpp';

/** One object: the first call is the constructor, the others are methods. `null` stands for a method without a result. */
export type Call = [name: string, args: unknown[], expected: unknown];

export interface CompiledChallenge {
  /** The class the learner writes. */
  entry: string;
  /** Java and C++ return plain values instead of throwing, so they have their own text. */
  brief: string;
  java: { starter: string; solution: string };
  cpp: { starter: string; solution: string };
  tests: [name: string, calls: Call[]][];
}

const N = null;

/** The most asked interview problems, also in Java and C++. They run on the code runner, not in the browser. */
export const COMPILED: Record<string, CompiledChallenge> = {
  lru: {
    entry: 'LRU',
    brief: `LRU(capacity)
- get(key): the value, or -1 if it is not there
- put(key, value): when there are too many entries, remove the least recently used one
Both must be O(1). Reading a key also counts as using it.`,
    java: {
      starter: `class LRU {
    LRU(int capacity) {}

    int get(int key) { return -1; }

    void put(int key, int value) {}
}`,
      solution: `class LRU {
    private static class Node {
        int key, value;
        Node prev, next;
        Node(int key, int value) { this.key = key; this.value = value; }
    }

    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();
    // Two empty ends, so adding and removing has no special cases.
    private final Node head = new Node(0, 0), tail = new Node(0, 0);

    LRU(int capacity) {
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    int get(int key) {
        Node node = map.get(key);
        if (node == null) return -1;
        unlink(node);
        addFirst(node);
        return node.value;
    }

    void put(int key, int value) {
        Node node = map.get(key);
        if (node != null) {
            unlink(node);
        } else {
            node = new Node(key, value);
            map.put(key, node);
        }
        node.value = value;
        addFirst(node);
        if (map.size() > capacity) {
            Node last = tail.prev;
            unlink(last);
            map.remove(last.key);
        }
    }

    private void unlink(Node node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }

    private void addFirst(Node node) {
        node.next = head.next;
        node.prev = head;
        head.next.prev = node;
        head.next = node;
    }
}`,
    },
    cpp: {
      starter: `class LRU {
public:
    LRU(int capacity) {}

    int get(int key) { return -1; }

    void put(int key, int value) {}
};`,
      solution: `class LRU {
    int capacity;
    list<pair<int, int>> items;                              // newest first
    unordered_map<int, list<pair<int, int>>::iterator> where;

public:
    LRU(int capacity) : capacity(capacity) {}

    int get(int key) {
        auto it = where.find(key);
        if (it == where.end()) return -1;
        items.splice(items.begin(), items, it->second);      // move to the front
        return it->second->second;
    }

    void put(int key, int value) {
        auto it = where.find(key);
        if (it != where.end()) {
            it->second->second = value;
            items.splice(items.begin(), items, it->second);
            return;
        }
        items.push_front({key, value});
        where[key] = items.begin();
        if ((int)items.size() > capacity) {
            where.erase(items.back().first);
            items.pop_back();
        }
    }
};`,
    },
    tests: [
      ['evicts the least recently used', [
        ['LRU', [2], N], ['put', [1, 1], N], ['put', [2, 2], N], ['get', [1], 1], ['put', [3, 3], N],
        ['get', [2], -1], ['get', [3], 3], ['get', [1], 1],
      ]],
      ['changing a key in a full cache removes nothing', [
        ['LRU', [2], N], ['put', [1, 1], N], ['put', [2, 2], N], ['put', [1, 10], N], ['get', [2], 2], ['get', [1], 10],
        ['put', [4, 4], N], ['get', [2], -1], ['get', [1], 10],
      ]],
      ['works with a capacity of one', [['LRU', [1], N], ['put', [1, 5], N], ['put', [2, 6], N], ['get', [1], -1], ['get', [2], 6]]],
    ],
  },

  parking: {
    entry: 'ParkingLot',
    brief: `ParkingLot(bikeSpots, carSpots)
- park(type, hour): type is "bike" or "car". Returns a ticket number (1, 2, 3 …), or -1 when no spot is free
- leave(ticket, hour): frees the spot and returns the fee: bike 10, car 20 per hour, at least one hour. -1 for a ticket that is not valid (any more)`,
    java: {
      starter: `class ParkingLot {
    ParkingLot(int bikeSpots, int carSpots) {}

    int park(String type, int hour) { return -1; }

    int leave(int ticket, int hour) { return -1; }
}`,
      solution: `interface FeeStrategy {
    int fee(String type, int hours);
}

class HourlyFee implements FeeStrategy {
    private final Map<String, Integer> rates = Map.of("bike", 10, "car", 20);

    public int fee(String type, int hours) { return Math.max(1, hours) * rates.get(type); }
}

class Ticket {
    final String type;
    final int start;
    Ticket(String type, int start) { this.type = type; this.start = start; }
}

class ParkingLot {
    private final Map<String, Integer> free = new HashMap<>();
    private final Map<Integer, Ticket> tickets = new HashMap<>();
    private final FeeStrategy fees = new HourlyFee();
    private int next = 1;

    ParkingLot(int bikeSpots, int carSpots) {
        free.put("bike", bikeSpots);
        free.put("car", carSpots);
    }

    int park(String type, int hour) {
        if (free.getOrDefault(type, 0) == 0) return -1;
        free.merge(type, -1, Integer::sum);
        tickets.put(next, new Ticket(type, hour));
        return next++;
    }

    int leave(int ticket, int hour) {
        Ticket t = tickets.remove(ticket);
        if (t == null) return -1;
        free.merge(t.type, 1, Integer::sum);
        return fees.fee(t.type, hour - t.start);
    }
}`,
    },
    cpp: {
      starter: `class ParkingLot {
public:
    ParkingLot(int bikeSpots, int carSpots) {}

    int park(string type, int hour) { return -1; }

    int leave(int ticket, int hour) { return -1; }
};`,
      solution: `struct Ticket {
    string type;
    int start;
};

class ParkingLot {
    unordered_map<string, int> freeSpots;
    unordered_map<string, int> rates;
    unordered_map<int, Ticket> tickets;
    int nextId = 1;

public:
    ParkingLot(int bikeSpots, int carSpots) {
        freeSpots["bike"] = bikeSpots;
        freeSpots["car"] = carSpots;
        rates["bike"] = 10;
        rates["car"] = 20;
    }

    int park(string type, int hour) {
        if (freeSpots[type] == 0) return -1;
        freeSpots[type]--;
        tickets[nextId] = Ticket{type, hour};
        return nextId++;
    }

    int leave(int ticket, int hour) {
        auto it = tickets.find(ticket);
        if (it == tickets.end()) return -1;
        Ticket t = it->second;
        tickets.erase(it);
        freeSpots[t.type]++;
        return max(1, hour - t.start) * rates[t.type];
    }
};`,
    },
    tests: [
      ['fills up and frees up', [
        ['ParkingLot', [1, 1], N], ['park', ['car', 1], 1], ['park', ['car', 1], -1], ['park', ['bike', 1], 2], ['leave', [1, 4], 60], ['park', ['car', 4], 3],
      ]],
      ['a ticket works only once, and a short stay costs one hour', [
        ['ParkingLot', [1, 0], N], ['park', ['bike', 7], 1], ['leave', [1, 7], 10], ['leave', [1, 8], -1], ['leave', [99, 8], -1], ['park', ['car', 9], -1],
      ]],
    ],
  },

  splitwise: {
    entry: 'Splitwise',
    brief: `Splitwise()
- addExpense(payer, amount, people): split in whole paise; the leftover paise go to the first people in the list
- balance(name): plus means they get money back, minus means they owe`,
    java: {
      starter: `class Splitwise {
    void addExpense(String payer, int amount, List<String> people) {}

    int balance(String name) { return 0; }
}`,
      solution: `class Splitwise {
    private final Map<String, Integer> net = new HashMap<>();

    void addExpense(String payer, int amount, List<String> people) {
        int share = amount / people.size();
        int extra = amount % people.size();
        net.merge(payer, amount, Integer::sum);
        for (int i = 0; i < people.size(); i++) {
            int part = share + (i < extra ? 1 : 0);
            net.merge(people.get(i), -part, Integer::sum);
        }
    }

    int balance(String name) { return net.getOrDefault(name, 0); }
}`,
    },
    cpp: {
      starter: `class Splitwise {
public:
    void addExpense(string payer, int amount, vector<string> people) {}

    int balance(string name) { return 0; }
};`,
      solution: `class Splitwise {
    unordered_map<string, int> net;

public:
    void addExpense(string payer, int amount, vector<string> people) {
        int n = people.size();
        int share = amount / n;
        int extra = amount % n;
        net[payer] += amount;
        for (int i = 0; i < n; i++) {
            net[people[i]] -= share + (i < extra ? 1 : 0);
        }
    }

    int balance(string name) {
        auto it = net.find(name);
        return it == net.end() ? 0 : it->second;
    }
};`,
    },
    tests: [
      ['splits with a leftover', [
        ['Splitwise', [], N], ['addExpense', ['a', 100, ['a', 'b', 'c']], N], ['balance', ['a'], 66], ['balance', ['b'], -33], ['balance', ['c'], -33], ['balance', ['nobody'], 0],
      ]],
      ['the payer need not take part', [
        ['Splitwise', [], N], ['addExpense', ['a', 101, ['b', 'c']], N], ['balance', ['a'], 101], ['balance', ['b'], -51], ['balance', ['c'], -50],
        ['addExpense', ['b', 51, ['b']], N], ['balance', ['b'], -51],
      ]],
    ],
  },

  'tic-tac-toe': {
    entry: 'TicTacToe',
    brief: `TicTacToe(n): an n × n board, a full line of n wins
- move(row, col, player): player is 1 or 2. Returns the player if this move wins, 3 if the board is now full without a winner, otherwise 0. Returns -1 if the cell is taken or the game is over
Check for a win in O(1), without scanning the board.`,
    java: {
      starter: `class TicTacToe {
    TicTacToe(int n) {}

    int move(int row, int col, int player) { return 0; }
}`,
      solution: `class TicTacToe {
    private final int n;
    private final boolean[][] taken;
    private final int[] rows, cols;     // +1 for player 1, -1 for player 2
    private int diagonal, anti, moves;
    private boolean over;

    TicTacToe(int n) {
        this.n = n;
        taken = new boolean[n][n];
        rows = new int[n];
        cols = new int[n];
    }

    int move(int row, int col, int player) {
        if (over || taken[row][col]) return -1;
        taken[row][col] = true;
        moves++;
        int by = player == 1 ? 1 : -1;
        rows[row] += by;
        cols[col] += by;
        if (row == col) diagonal += by;
        if (row + col == n - 1) anti += by;

        boolean won = Math.abs(rows[row]) == n || Math.abs(cols[col]) == n
                || Math.abs(diagonal) == n || Math.abs(anti) == n;
        over = won || moves == n * n;
        if (won) return player;
        return over ? 3 : 0;
    }
}`,
    },
    cpp: {
      starter: `class TicTacToe {
public:
    TicTacToe(int n) {}

    int move(int row, int col, int player) { return 0; }
};`,
      solution: `class TicTacToe {
    int n;
    vector<vector<int>> taken;
    vector<int> rows, cols;             // +1 for player 1, -1 for player 2
    int diagonal = 0, anti = 0, moves = 0;
    bool over = false;

public:
    TicTacToe(int n) : n(n), taken(n, vector<int>(n, 0)), rows(n, 0), cols(n, 0) {}

    int move(int row, int col, int player) {
        if (over || taken[row][col]) return -1;
        taken[row][col] = 1;
        moves++;
        int by = player == 1 ? 1 : -1;
        rows[row] += by;
        cols[col] += by;
        if (row == col) diagonal += by;
        if (row + col == n - 1) anti += by;

        bool won = abs(rows[row]) == n || abs(cols[col]) == n || abs(diagonal) == n || abs(anti) == n;
        over = won || moves == n * n;
        if (won) return player;
        return over ? 3 : 0;
    }
};`,
    },
    tests: [
      ['a row wins and ends the game', [
        ['TicTacToe', [3], N], ['move', [0, 0, 1], 0], ['move', [0, 0, 2], -1], ['move', [1, 1, 2], 0], ['move', [0, 1, 1], 0], ['move', [2, 2, 2], 0], ['move', [0, 2, 1], 1], ['move', [2, 0, 2], -1],
      ]],
      ['the second diagonal', [['TicTacToe', [2], N], ['move', [0, 1, 1], 0], ['move', [0, 0, 2], 0], ['move', [1, 0, 1], 1]]],
      ['a draw, and a win with the last free cell', [
        ['TicTacToe', [3], N], ['move', [0, 0, 1], 0], ['move', [0, 1, 2], 0], ['move', [0, 2, 1], 0], ['move', [1, 1, 2], 0], ['move', [1, 0, 1], 0],
        ['move', [1, 2, 2], 0], ['move', [2, 1, 1], 0], ['move', [2, 0, 2], 0], ['move', [2, 2, 1], 3],
      ]],
    ],
  },

  'snake-ladder': {
    entry: 'Game',
    brief: `Game(players, from, to): a snake or ladder leads from from[i] to to[i]. Everyone starts at 0.
- roll(dice): moves the player whose turn it is and returns the new position, after any jump. A move past 100 is not made. Then it is the next player's turn. Returns -1 when the game is over
- winner(): the player (1, 2 …) who reached 100, or 0`,
    java: {
      starter: `class Game {
    Game(int players, int[] from, int[] to) {}

    int roll(int dice) { return 0; }

    int winner() { return 0; }
}`,
      solution: `class Game {
    private static final int LAST = 100;
    private final int[] position;
    private final Map<Integer, Integer> jumps = new HashMap<>();
    private int turn, winner;

    Game(int players, int[] from, int[] to) {
        position = new int[players];
        for (int i = 0; i < from.length; i++) jumps.put(from[i], to[i]);
    }

    int roll(int dice) {
        if (winner != 0) return -1;
        int player = turn;
        turn = (turn + 1) % position.length;
        int next = position[player] + dice;
        if (next <= LAST) position[player] = jumps.getOrDefault(next, next);
        if (position[player] == LAST) winner = player + 1;
        return position[player];
    }

    int winner() { return winner; }
}`,
    },
    cpp: {
      starter: `class Game {
public:
    Game(int players, vector<int> from, vector<int> to) {}

    int roll(int dice) { return 0; }

    int winner() { return 0; }
};`,
      solution: `class Game {
    static const int LAST = 100;
    vector<int> position;
    unordered_map<int, int> jumps;
    int turn = 0, won = 0;

public:
    Game(int players, vector<int> from, vector<int> to) : position(players, 0) {
        for (int i = 0; i < (int)from.size(); i++) jumps[from[i]] = to[i];
    }

    int roll(int dice) {
        if (won) return -1;
        int player = turn;
        turn = (turn + 1) % (int)position.size();
        int next = position[player] + dice;
        if (next <= LAST) {
            auto jump = jumps.find(next);
            position[player] = jump == jumps.end() ? next : jump->second;
        }
        if (position[player] == LAST) won = player + 1;
        return position[player];
    }

    int winner() { return won; }
};`,
    },
    tests: [
      ['players take turns; ladders and snakes work', [
        ['Game', [2, [4, 31], [25, 5]], N], ['roll', [4], 25], ['roll', [3], 3], ['roll', [6], 5], ['roll', [1], 25], ['winner', [], 0],
      ]],
      ['needs the exact number to finish', [
        ['Game', [1, [6], [97]], N], ['roll', [6], 97], ['roll', [5], 97], ['winner', [], 0], ['roll', [3], 100], ['winner', [], 1], ['roll', [1], -1],
      ]],
    ],
  },

  vending: {
    entry: 'VendingMachine',
    brief: `VendingMachine(names, prices, stock): three lists of the same length
- insert(coin): adds to the inserted money
- select(name): hands out the item and returns the change. -1 if it is unknown or sold out, -2 if there is not enough money. After -1 or -2 the money stays in
- cancel(): returns the inserted money and sets it to 0
Change can always be paid here.`,
    java: {
      starter: `class VendingMachine {
    VendingMachine(String[] names, int[] prices, int[] stock) {}

    void insert(int coin) {}

    int select(String name) { return -1; }

    int cancel() { return 0; }
}`,
      solution: `class Item {
    final int price;
    int stock;
    Item(int price, int stock) { this.price = price; this.stock = stock; }
}

class VendingMachine {
    private static final int SOLD_OUT = -1, NOT_ENOUGH = -2;
    private final Map<String, Item> items = new HashMap<>();
    private int money;

    VendingMachine(String[] names, int[] prices, int[] stock) {
        for (int i = 0; i < names.length; i++) items.put(names[i], new Item(prices[i], stock[i]));
    }

    void insert(int coin) { money += coin; }

    int select(String name) {
        Item item = items.get(name);
        // Check everything first, change things only after that.
        if (item == null || item.stock == 0) return SOLD_OUT;
        if (money < item.price) return NOT_ENOUGH;
        item.stock--;
        money -= item.price;
        return cancel();
    }

    int cancel() {
        int back = money;
        money = 0;
        return back;
    }
}`,
    },
    cpp: {
      starter: `class VendingMachine {
public:
    VendingMachine(vector<string> names, vector<int> prices, vector<int> stock) {}

    void insert(int coin) {}

    int select(string name) { return -1; }

    int cancel() { return 0; }
};`,
      solution: `struct Item {
    int price = 0;
    int stock = 0;
};

class VendingMachine {
    unordered_map<string, Item> items;
    int money = 0;

public:
    VendingMachine(vector<string> names, vector<int> prices, vector<int> stock) {
        for (int i = 0; i < (int)names.size(); i++) items[names[i]] = Item{prices[i], stock[i]};
    }

    void insert(int coin) { money += coin; }

    int select(string name) {
        auto it = items.find(name);
        // Check everything first, change things only after that.
        if (it == items.end() || it->second.stock == 0) return -1;
        if (money < it->second.price) return -2;
        it->second.stock--;
        money -= it->second.price;
        return cancel();
    }

    int cancel() {
        int back = money;
        money = 0;
        return back;
    }
};`,
    },
    tests: [
      ['sells and gives change', [
        ['VendingMachine', [['cola', 'chips'], [30, 20], [1, 5]], N], ['insert', [20], N], ['select', ['cola'], -2], ['insert', [20], N], ['select', ['cola'], 10], ['cancel', [], 0],
      ]],
      ['keeps the money when it cannot sell', [
        ['VendingMachine', [['cola'], [30], [1]], N], ['insert', [30], N], ['select', ['cola'], 0], ['insert', [50], N], ['select', ['cola'], -1], ['select', ['tea'], -1], ['cancel', [], 50], ['cancel', [], 0],
      ]],
    ],
  },

  elevator: {
    entry: 'Elevator',
    brief: `Elevator(floor): it starts there, facing up
- request(floor): remember this stop. A request for the floor it is on is done at once
- step(): moves one floor and returns the floor it is on now. It keeps its direction while there are stops ahead and turns only when there are none (SCAN). Without stops it stays
- pending(): how many stops are left`,
    java: {
      starter: `class Elevator {
    Elevator(int floor) {}

    void request(int floor) {}

    int step() { return 0; }

    int pending() { return 0; }
}`,
      solution: `class Elevator {
    private final TreeSet<Integer> stops = new TreeSet<>();
    private int floor;
    private int direction = 1;

    Elevator(int floor) { this.floor = floor; }

    void request(int target) {
        if (target != floor) stops.add(target);
    }

    int step() {
        if (stops.isEmpty()) return floor;
        Integer ahead = direction > 0 ? stops.higher(floor) : stops.lower(floor);
        if (ahead == null) direction = -direction;
        floor += direction;
        stops.remove(floor);
        return floor;
    }

    int pending() { return stops.size(); }
}`,
    },
    cpp: {
      starter: `class Elevator {
public:
    Elevator(int floor) {}

    void request(int floor) {}

    int step() { return 0; }

    int pending() { return 0; }
};`,
      solution: `class Elevator {
    set<int> stops;
    int floor;
    int direction = 1;

public:
    Elevator(int start) : floor(start) {}

    void request(int target) {
        if (target != floor) stops.insert(target);
    }

    int step() {
        if (stops.empty()) return floor;
        bool ahead = direction > 0 ? *stops.rbegin() > floor : *stops.begin() < floor;
        if (!ahead) direction = -direction;
        floor += direction;
        stops.erase(floor);
        return floor;
    }

    int pending() { return (int)stops.size(); }
};`,
    },
    tests: [
      ['finishes one direction before it turns', [
        ['Elevator', [3], N], ['request', [5], N], ['request', [1], N], ['request', [4], N], ['pending', [], 3],
        ['step', [], 4], ['step', [], 5], ['step', [], 4], ['step', [], 3], ['step', [], 2], ['step', [], 1], ['step', [], 1], ['pending', [], 0],
      ]],
      ['takes a new stop on its way', [
        ['Elevator', [0], N], ['request', [3], N], ['request', [0], N], ['pending', [], 1], ['step', [], 1], ['request', [2], N], ['request', [0], N], ['step', [], 2], ['pending', [], 2], ['step', [], 3], ['step', [], 2],
      ]],
    ],
  },

  bookmyshow: {
    entry: 'Show',
    brief: `Show(seats, holdMinutes)
- hold(user, seats, now): keeps all the seats for this user until now + holdMinutes, or none of them. False if any seat is unknown, sold or held. When a hold runs out (now ≥ its end) the seat is free again
- pay(user, now): sells the seats this user still holds. False if there are none
- available(now): the free seats, in the order given at the start`,
    java: {
      starter: `class Show {
    Show(List<String> seats, int holdMinutes) {}

    boolean hold(String user, List<String> wanted, int now) { return false; }

    boolean pay(String user, int now) { return false; }

    List<String> available(int now) { return new ArrayList<>(); }
}`,
      solution: `class Seat {
    String user;
    int heldUntil;
    boolean sold;

    boolean isFree(int now) { return !sold && (user == null || now >= heldUntil); }

    boolean isHeldBy(String who, int now) { return !sold && who.equals(user) && now < heldUntil; }
}

class Show {
    private final Map<String, Seat> seats = new LinkedHashMap<>();
    private final int holdMinutes;

    Show(List<String> names, int holdMinutes) {
        this.holdMinutes = holdMinutes;
        for (String name : names) seats.put(name, new Seat());
    }

    // One lock for the show: checking and taking must be a single step.
    synchronized boolean hold(String user, List<String> wanted, int now) {
        for (String name : wanted) {
            Seat seat = seats.get(name);
            if (seat == null || !seat.isFree(now)) return false;
        }
        for (String name : wanted) {
            Seat seat = seats.get(name);
            seat.user = user;
            seat.heldUntil = now + holdMinutes;
        }
        return true;
    }

    synchronized boolean pay(String user, int now) {
        boolean any = false;
        for (Seat seat : seats.values()) {
            if (seat.isHeldBy(user, now)) {
                seat.sold = true;
                any = true;
            }
        }
        return any;
    }

    synchronized List<String> available(int now) {
        List<String> free = new ArrayList<>();
        for (Map.Entry<String, Seat> entry : seats.entrySet()) {
            if (entry.getValue().isFree(now)) free.add(entry.getKey());
        }
        return free;
    }
}`,
    },
    cpp: {
      starter: `class Show {
public:
    Show(vector<string> seats, int holdMinutes) {}

    bool hold(string user, vector<string> wanted, int now) { return false; }

    bool pay(string user, int now) { return false; }

    vector<string> available(int now) { return {}; }
};`,
      solution: `struct Seat {
    string user = "";
    int heldUntil = 0;
    bool sold = false;

    bool isFree(int now) { return !sold && (user.empty() || now >= heldUntil); }
};

class Show {
    vector<string> order;
    unordered_map<string, Seat> seats;
    int holdMinutes;

public:
    Show(vector<string> names, int minutes) : order(names), holdMinutes(minutes) {
        for (string& name : names) seats[name] = Seat();
    }

    // With several threads, checking and taking must happen under one lock.
    bool hold(string user, vector<string> wanted, int now) {
        for (string& name : wanted) {
            auto it = seats.find(name);
            if (it == seats.end() || !it->second.isFree(now)) return false;
        }
        for (string& name : wanted) {
            Seat& seat = seats[name];
            seat.user = user;
            seat.heldUntil = now + holdMinutes;
        }
        return true;
    }

    bool pay(string user, int now) {
        bool any = false;
        for (string& name : order) {
            Seat& seat = seats[name];
            if (!seat.sold && seat.user == user && now < seat.heldUntil) {
                seat.sold = true;
                any = true;
            }
        }
        return any;
    }

    vector<string> available(int now) {
        vector<string> free;
        for (string& name : order) {
            if (seats[name].isFree(now)) free.push_back(name);
        }
        return free;
    }
};`,
    },
    tests: [
      ['all seats or none', [
        ['Show', [['A1', 'A2', 'A3'], 8], N], ['hold', ['asha', ['A1', 'A2'], 0], true], ['hold', ['ravi', ['A3', 'A2'], 5], false], ['available', [5], ['A3']], ['hold', ['ravi', ['Z9'], 5], false],
      ]],
      ['a hold that ran out cannot be paid', [
        ['Show', [['A1', 'A2'], 8], N], ['hold', ['asha', ['A1'], 0], true], ['pay', ['asha', 8], false], ['hold', ['ravi', ['A1'], 8], true], ['pay', ['asha', 9], false], ['pay', ['ravi', 9], true], ['available', [100], ['A2']],
      ]],
    ],
  },

  logger: {
    entry: 'Logger',
    brief: `Logger(minLevel): levels from low to high are DEBUG, INFO, WARN, ERROR
- setLevel(level)
- log(level, message): keeps "[LEVEL] message", or drops it when the level is below the minimum
- lines(): everything kept so far
- lastErrors(n): the newest n ERROR lines, oldest first`,
    java: {
      starter: `class Logger {
    Logger(String minLevel) {}

    void setLevel(String level) {}

    void log(String level, String message) {}

    List<String> lines() { return new ArrayList<>(); }

    List<String> lastErrors(int n) { return new ArrayList<>(); }
}`,
      solution: `interface Appender {
    void append(String level, String line);
}

class MemoryAppender implements Appender {
    final List<String> lines = new ArrayList<>();
    public void append(String level, String line) { lines.add(line); }
}

class ErrorAppender implements Appender {
    final List<String> errors = new ArrayList<>();
    public void append(String level, String line) {
        if (level.equals("ERROR")) errors.add(line);
    }
}

class Logger {
    private static final List<String> LEVELS = List.of("DEBUG", "INFO", "WARN", "ERROR");
    private final MemoryAppender memory = new MemoryAppender();
    private final ErrorAppender errors = new ErrorAppender();
    private final List<Appender> appenders = List.of(memory, errors);
    private int min;

    Logger(String minLevel) { setLevel(minLevel); }

    void setLevel(String level) { min = LEVELS.indexOf(level); }

    void log(String level, String message) {
        if (LEVELS.indexOf(level) < min) return;
        String line = "[" + level + "] " + message;
        for (Appender appender : appenders) appender.append(level, line);
    }

    // Copies, so nobody outside can change the log.
    List<String> lines() { return new ArrayList<>(memory.lines); }

    List<String> lastErrors(int n) {
        int size = errors.errors.size();
        return new ArrayList<>(errors.errors.subList(Math.max(0, size - n), size));
    }
}`,
    },
    cpp: {
      starter: `class Logger {
public:
    Logger(string minLevel) {}

    void setLevel(string level) {}

    void log(string level, string message) {}

    vector<string> lines() { return {}; }

    vector<string> lastErrors(int n) { return {}; }
};`,
      solution: `class Logger {
    vector<string> kept, errors;
    int minimum = 0;

    int rank(string level) {
        vector<string> levels = {"DEBUG", "INFO", "WARN", "ERROR"};
        for (int i = 0; i < 4; i++) {
            if (levels[i] == level) return i;
        }
        return 0;
    }

public:
    Logger(string minLevel) { setLevel(minLevel); }

    void setLevel(string level) { minimum = rank(level); }

    void log(string level, string message) {
        if (rank(level) < minimum) return;
        string line = "[" + level + "] " + message;
        kept.push_back(line);
        if (level == "ERROR") errors.push_back(line);
    }

    vector<string> lines() { return kept; }

    vector<string> lastErrors(int n) {
        int size = errors.size();
        return vector<string>(errors.begin() + max(0, size - n), errors.end());
    }
};`,
    },
    tests: [
      ['drops low levels', [
        ['Logger', ['WARN'], N], ['log', ['INFO', 'hidden'], N], ['log', ['ERROR', 'disk full'], N], ['setLevel', ['DEBUG'], N], ['log', ['DEBUG', 'x'], N], ['lines', [], ['[ERROR] disk full', '[DEBUG] x']],
      ]],
      ['finds the newest errors', [
        ['Logger', ['INFO'], N], ['lastErrors', [2], []], ['log', ['ERROR', 'a'], N], ['log', ['WARN', 'b'], N], ['log', ['ERROR', 'c'], N], ['log', ['ERROR', 'd'], N],
        ['lastErrors', [2], ['[ERROR] c', '[ERROR] d']], ['lastErrors', [9], ['[ERROR] a', '[ERROR] c', '[ERROR] d']],
      ]],
    ],
  },

  pubsub: {
    entry: 'Broker',
    brief: `Broker()
- subscribe(topic, name): gets messages published from now on
- publish(topic, message)
- poll(topic, name): the messages this subscriber has not read yet, oldest first. Empty if there are none or it never subscribed
Keep each message once per topic, not once per subscriber.`,
    java: {
      starter: `class Broker {
    void subscribe(String topic, String name) {}

    void publish(String topic, String message) {}

    List<String> poll(String topic, String name) { return new ArrayList<>(); }
}`,
      solution: `class Topic {
    final List<String> log = new ArrayList<>();
    final Map<String, Integer> offsets = new HashMap<>();   // subscriber -> next message to read
}

class Broker {
    private final Map<String, Topic> topics = new HashMap<>();

    private Topic topic(String name) { return topics.computeIfAbsent(name, k -> new Topic()); }

    void subscribe(String topicName, String name) {
        Topic topic = topic(topicName);
        topic.offsets.putIfAbsent(name, topic.log.size());
    }

    void publish(String topicName, String message) { topic(topicName).log.add(message); }

    List<String> poll(String topicName, String name) {
        Topic topic = topic(topicName);
        Integer from = topic.offsets.get(name);
        if (from == null) return new ArrayList<>();
        topic.offsets.put(name, topic.log.size());
        return new ArrayList<>(topic.log.subList(from, topic.log.size()));
    }
}`,
    },
    cpp: {
      starter: `class Broker {
public:
    void subscribe(string topic, string name) {}

    void publish(string topic, string message) {}

    vector<string> poll(string topic, string name) { return {}; }
};`,
      solution: `struct Topic {
    vector<string> log;
    unordered_map<string, int> offsets;      // subscriber -> next message to read
};

class Broker {
    unordered_map<string, Topic> topics;

public:
    void subscribe(string topicName, string name) {
        Topic& topic = topics[topicName];
        topic.offsets.insert({name, (int)topic.log.size()});   // does nothing if already there
    }

    void publish(string topicName, string message) { topics[topicName].log.push_back(message); }

    vector<string> poll(string topicName, string name) {
        Topic& topic = topics[topicName];
        auto it = topic.offsets.find(name);
        if (it == topic.offsets.end()) return {};
        vector<string> fresh(topic.log.begin() + it->second, topic.log.end());
        it->second = (int)topic.log.size();
        return fresh;
    }
};`,
    },
    tests: [
      ['everyone reads at their own speed', [
        ['Broker', [], N], ['subscribe', ['news', 'a'], N], ['publish', ['news', 'hi'], N], ['subscribe', ['news', 'b'], N], ['publish', ['news', 'yo'], N],
        ['poll', ['news', 'a'], ['hi', 'yo']], ['poll', ['news', 'b'], ['yo']], ['poll', ['news', 'a'], []],
      ]],
      ['topics are separate and subscribing twice loses nothing', [
        ['Broker', [], N], ['subscribe', ['x', 'a'], N], ['publish', ['x', '1'], N], ['publish', ['y', '2'], N], ['subscribe', ['x', 'a'], N], ['poll', ['x', 'a'], ['1']], ['poll', ['y', 'a'], []],
      ]],
    ],
  },

  'token-bucket': {
    entry: 'Bucket',
    brief: `Bucket(capacity, perSecond): starts full
- allow(second): add perSecond tokens for every second since the last call, never above capacity. Then take one token and return true, or return false when there is none
Do not use a timer. The seconds never go back.`,
    java: {
      starter: `class Bucket {
    Bucket(int capacity, int perSecond) {}

    boolean allow(int second) { return false; }
}`,
      solution: `class Bucket {
    private final int capacity, perSecond;
    private long tokens;
    private int last;

    Bucket(int capacity, int perSecond) {
        this.capacity = capacity;
        this.perSecond = perSecond;
        this.tokens = capacity;
    }

    synchronized boolean allow(int second) {
        // Refill for the time that has passed instead of running a timer.
        tokens = Math.min(capacity, tokens + (long) (second - last) * perSecond);
        last = second;
        if (tokens == 0) return false;
        tokens--;
        return true;
    }
}`,
    },
    cpp: {
      starter: `class Bucket {
public:
    Bucket(int capacity, int perSecond) {}

    bool allow(int second) { return false; }
};`,
      solution: `class Bucket {
    long long capacity, perSecond, tokens;
    int last = 0;

public:
    Bucket(int capacity, int perSecond) : capacity(capacity), perSecond(perSecond), tokens(capacity) {}

    bool allow(int second) {
        // Refill for the time that has passed instead of running a timer.
        tokens = min(capacity, tokens + (second - last) * perSecond);
        last = second;
        if (tokens == 0) return false;
        tokens--;
        return true;
    }
};`,
    },
    tests: [
      ['allows a burst, then the steady rate', [
        ['Bucket', [2, 1], N], ['allow', [0], true], ['allow', [0], true], ['allow', [0], false], ['allow', [1], true], ['allow', [1], false],
      ]],
      ['never saves up more than its size', [
        ['Bucket', [3, 2], N], ['allow', [1000], true], ['allow', [1000], true], ['allow', [1000], true], ['allow', [1000], false], ['allow', [1001], true], ['allow', [1001], true], ['allow', [1001], false],
      ]],
    ],
  },

  'sliding-window': {
    entry: 'SlidingWindow',
    brief: `SlidingWindow(limit, window)
- allow(key, now): true if this key had fewer than limit accepted requests in the last window seconds. One made exactly window seconds ago no longer counts. Refused requests are not counted`,
    java: {
      starter: `class SlidingWindow {
    SlidingWindow(int limit, int window) {}

    boolean allow(String key, int now) { return false; }
}`,
      solution: `class SlidingWindow {
    private final int limit, window;
    private final Map<String, Deque<Integer>> accepted = new HashMap<>();

    SlidingWindow(int limit, int window) {
        this.limit = limit;
        this.window = window;
    }

    synchronized boolean allow(String key, int now) {
        Deque<Integer> times = accepted.computeIfAbsent(key, k -> new ArrayDeque<>());
        while (!times.isEmpty() && times.peekFirst() <= now - window) times.pollFirst();
        if (times.size() >= limit) return false;
        times.addLast(now);
        return true;
    }
}`,
    },
    cpp: {
      starter: `class SlidingWindow {
public:
    SlidingWindow(int limit, int window) {}

    bool allow(string key, int now) { return false; }
};`,
      solution: `class SlidingWindow {
    int limit, window;
    unordered_map<string, deque<int>> accepted;

public:
    SlidingWindow(int limit, int window) : limit(limit), window(window) {}

    bool allow(string key, int now) {
        deque<int>& times = accepted[key];
        while (!times.empty() && times.front() <= now - window) times.pop_front();
        if ((int)times.size() >= limit) return false;
        times.push_back(now);
        return true;
    }
};`,
    },
    tests: [
      ['forgets old requests one by one', [
        ['SlidingWindow', [2, 10], N], ['allow', ['a', 0], true], ['allow', ['a', 5], true], ['allow', ['a', 9], false], ['allow', ['a', 10], true], ['allow', ['a', 11], false], ['allow', ['a', 15], true],
      ]],
      ['keys do not affect each other', [['SlidingWindow', [1, 60], N], ['allow', ['a', 1], true], ['allow', ['b', 1], true], ['allow', ['a', 2], false], ['allow', ['b', 61], true]]],
    ],
  },

  wallet: {
    entry: 'Wallet',
    brief: `Wallet()
- add(user, amount)
- transfer(from, to, amount, key): true if the money moved. False for an amount of 0 or less, for the same user on both sides, or when there is not enough. The same key again returns the first answer and moves nothing
- balance(user)
- history(user): the user's changes in order, such as [100, -60]`,
    java: {
      starter: `class Wallet {
    void add(String user, int amount) {}

    boolean transfer(String from, String to, int amount, String key) { return false; }

    int balance(String user) { return 0; }

    List<Integer> history(String user) { return new ArrayList<>(); }
}`,
      solution: `class Wallet {
    // The ledger is the truth; a balance is the sum of its entries.
    private final Map<String, List<Integer>> ledger = new HashMap<>();
    private final Map<String, Boolean> done = new HashMap<>();

    void add(String user, int amount) { entries(user).add(amount); }

    synchronized boolean transfer(String from, String to, int amount, String key) {
        Boolean before = done.get(key);
        if (before != null) return before;
        boolean ok = amount > 0 && !from.equals(to) && balance(from) >= amount;
        if (ok) {
            entries(from).add(-amount);
            entries(to).add(amount);
        }
        done.put(key, ok);
        return ok;
    }

    int balance(String user) {
        int sum = 0;
        for (int amount : entries(user)) sum += amount;
        return sum;
    }

    List<Integer> history(String user) { return new ArrayList<>(entries(user)); }

    private List<Integer> entries(String user) { return ledger.computeIfAbsent(user, k -> new ArrayList<>()); }
}`,
    },
    cpp: {
      starter: `class Wallet {
public:
    void add(string user, int amount) {}

    bool transfer(string from, string to, int amount, string key) { return false; }

    int balance(string user) { return 0; }

    vector<int> history(string user) { return {}; }
};`,
      solution: `class Wallet {
    // The ledger is the truth; a balance is the sum of its entries.
    unordered_map<string, vector<int>> ledger;
    unordered_map<string, bool> done;

public:
    void add(string user, int amount) { ledger[user].push_back(amount); }

    bool transfer(string from, string to, int amount, string key) {
        auto before = done.find(key);
        if (before != done.end()) return before->second;
        bool ok = amount > 0 && from != to && balance(from) >= amount;
        if (ok) {
            ledger[from].push_back(-amount);
            ledger[to].push_back(amount);
        }
        done.insert({key, ok});
        return ok;
    }

    int balance(string user) {
        int sum = 0;
        for (int amount : ledger[user]) sum += amount;
        return sum;
    }

    vector<int> history(string user) { return ledger[user]; }
};`,
    },
    tests: [
      ['the same key moves money once', [
        ['Wallet', [], N], ['add', ['a', 100], N], ['transfer', ['a', 'b', 60, 'k1'], true], ['transfer', ['a', 'b', 60, 'k1'], true], ['balance', ['a'], 40], ['balance', ['b'], 60], ['history', ['a'], [100, -60]],
      ]],
      ['refuses bad transfers and remembers that', [
        ['Wallet', [], N], ['add', ['a', 50], N], ['transfer', ['a', 'b', 60, 'k1'], false], ['transfer', ['a', 'b', -5, 'k2'], false], ['transfer', ['a', 'a', 10, 'k3'], false],
        ['add', ['a', 100], N], ['transfer', ['a', 'b', 60, 'k1'], false], ['balance', ['a'], 150], ['history', ['b'], []],
      ]],
    ],
  },

  autocomplete: {
    entry: 'Autocomplete',
    brief: `Autocomplete(k)
- add(word): count one more search for this word
- suggest(prefix): up to k words that start with the prefix, most searched first, equal ones in alphabetical order
Use a trie.`,
    java: {
      starter: `class Autocomplete {
    Autocomplete(int k) {}

    void add(String word) {}

    List<String> suggest(String prefix) { return new ArrayList<>(); }
}`,
      solution: `class TrieNode {
    final Map<Character, TrieNode> next = new TreeMap<>();
    int count;
}

class Autocomplete {
    private final TrieNode root = new TrieNode();
    private final int k;

    Autocomplete(int k) { this.k = k; }

    void add(String word) {
        TrieNode node = root;
        for (char c : word.toCharArray()) node = node.next.computeIfAbsent(c, x -> new TrieNode());
        node.count++;
    }

    List<String> suggest(String prefix) {
        TrieNode node = root;
        for (char c : prefix.toCharArray()) {
            node = node.next.get(c);
            if (node == null) return new ArrayList<>();
        }
        Map<String, Integer> found = new HashMap<>();
        collect(node, new StringBuilder(prefix), found);
        List<String> words = new ArrayList<>(found.keySet());
        words.sort((a, b) -> {
            int byCount = found.get(b) - found.get(a);
            return byCount != 0 ? byCount : a.compareTo(b);
        });
        return new ArrayList<>(words.subList(0, Math.min(k, words.size())));
    }

    private void collect(TrieNode node, StringBuilder path, Map<String, Integer> found) {
        if (node.count > 0) found.put(path.toString(), node.count);
        for (Map.Entry<Character, TrieNode> entry : node.next.entrySet()) {
            path.append(entry.getKey());
            collect(entry.getValue(), path, found);
            path.deleteCharAt(path.length() - 1);
        }
    }
}`,
    },
    cpp: {
      starter: `class Autocomplete {
public:
    Autocomplete(int k) {}

    void add(string word) {}

    vector<string> suggest(string prefix) { return {}; }
};`,
      solution: `struct TrieNode {
    map<char, TrieNode*> next;
    int count = 0;
};

class Autocomplete {
    TrieNode* root = new TrieNode();
    int k;

    void collect(TrieNode* node, string path, vector<pair<int, string>>& found) {
        if (node->count > 0) found.push_back({-node->count, path});     // minus: most searched sorts first
        for (auto& entry : node->next) collect(entry.second, path + entry.first, found);
    }

public:
    Autocomplete(int k) : k(k) {}

    void add(string word) {
        TrieNode* node = root;
        for (char c : word) {
            if (!node->next.count(c)) node->next[c] = new TrieNode();
            node = node->next[c];
        }
        node->count++;
    }

    vector<string> suggest(string prefix) {
        TrieNode* node = root;
        for (char c : prefix) {
            if (!node->next.count(c)) return {};
            node = node->next[c];
        }
        vector<pair<int, string>> found;
        collect(node, prefix, found);
        sort(found.begin(), found.end());
        vector<string> words;
        for (int i = 0; i < (int)found.size() && i < k; i++) words.push_back(found[i].second);
        return words;
    }
};`,
    },
    tests: [
      ['ranks by count, then by letters', [
        ['Autocomplete', [2], N], ['add', ['car'], N], ['add', ['cat'], N], ['add', ['cat'], N], ['add', ['cab'], N], ['add', ['dog'], N], ['suggest', ['ca'], ['cat', 'cab']], ['suggest', ['d'], ['dog']],
      ]],
      ['unknown and empty prefixes', [['Autocomplete', [3], N], ['suggest', [''], []], ['add', ['b'], N], ['add', ['a'], N], ['suggest', ['x'], []], ['suggest', [''], ['a', 'b']], ['suggest', ['ab'], []]]],
    ],
  },

  'file-system': {
    entry: 'FileSystem',
    brief: `FileSystem(): paths look like "/docs/work"
- mkdir(path): creates the folder and all missing ones above it. False if a file is in the way
- write(path, text): creates or replaces a file. False if its folder does not exist or the path is a folder
- read(path): the text, or "" if there is no such file
- ls(path): the names in the folder, sorted; empty if there is no such folder
- size(path): number of letters of a file, or of everything in a folder; 0 if there is nothing`,
    java: {
      starter: `class FileSystem {
    boolean mkdir(String path) { return false; }

    boolean write(String path, String text) { return false; }

    String read(String path) { return ""; }

    List<String> ls(String path) { return new ArrayList<>(); }

    int size(String path) { return 0; }
}`,
      solution: `// Composite: a file and a folder answer the same question, size().
interface Entry {
    int size();
}

class TextFile implements Entry {
    String text = "";
    public int size() { return text.length(); }
}

class Folder implements Entry {
    final Map<String, Entry> children = new TreeMap<>();
    public int size() {
        int sum = 0;
        for (Entry child : children.values()) sum += child.size();
        return sum;
    }
}

class FileSystem {
    private final Folder root = new Folder();

    private List<String> parts(String path) {
        List<String> parts = new ArrayList<>();
        for (String part : path.split("/")) if (!part.isEmpty()) parts.add(part);
        return parts;
    }

    private Entry find(List<String> parts) {
        Entry at = root;
        for (String part : parts) {
            if (!(at instanceof Folder)) return null;
            at = ((Folder) at).children.get(part);
        }
        return at;
    }

    boolean mkdir(String path) {
        Folder at = root;
        for (String part : parts(path)) {
            Entry next = at.children.computeIfAbsent(part, k -> new Folder());
            if (!(next instanceof Folder)) return false;
            at = (Folder) next;
        }
        return true;
    }

    boolean write(String path, String text) {
        List<String> parts = parts(path);
        if (parts.isEmpty()) return false;
        String name = parts.remove(parts.size() - 1);
        Entry parent = find(parts);
        if (!(parent instanceof Folder)) return false;
        Entry file = ((Folder) parent).children.computeIfAbsent(name, k -> new TextFile());
        if (!(file instanceof TextFile)) return false;
        ((TextFile) file).text = text;
        return true;
    }

    String read(String path) {
        Entry entry = find(parts(path));
        return entry instanceof TextFile ? ((TextFile) entry).text : "";
    }

    List<String> ls(String path) {
        Entry entry = find(parts(path));
        return entry instanceof Folder ? new ArrayList<>(((Folder) entry).children.keySet()) : new ArrayList<>();
    }

    int size(String path) {
        Entry entry = find(parts(path));
        return entry == null ? 0 : entry.size();
    }
}`,
    },
    cpp: {
      starter: `class FileSystem {
public:
    bool mkdir(string path) { return false; }

    bool write(string path, string text) { return false; }

    string read(string path) { return ""; }

    vector<string> ls(string path) { return {}; }

    int size(string path) { return 0; }
};`,
      solution: `// One node type: a folder has children, a file has text.
struct Entry {
    bool folder = true;
    string text = "";
    map<string, Entry*> children;
};

class FileSystem {
    Entry* root = new Entry();

    vector<string> parts(string path) {
        vector<string> out;
        stringstream in(path);
        string part;
        while (getline(in, part, '/')) {
            if (!part.empty()) out.push_back(part);
        }
        return out;
    }

    Entry* find(vector<string> names) {
        Entry* at = root;
        for (string& name : names) {
            auto it = at->children.find(name);
            if (it == at->children.end()) return nullptr;
            at = it->second;
        }
        return at;
    }

    int sizeOf(Entry* entry) {
        int sum = entry->text.size();
        for (auto& child : entry->children) sum += sizeOf(child.second);
        return sum;
    }

public:
    bool mkdir(string path) {
        Entry* at = root;
        for (string& name : parts(path)) {
            if (!at->children.count(name)) at->children[name] = new Entry();
            at = at->children[name];
            if (!at->folder) return false;
        }
        return true;
    }

    bool write(string path, string text) {
        vector<string> names = parts(path);
        if (names.empty()) return false;
        string name = names.back();
        names.pop_back();
        Entry* parent = find(names);
        if (parent == nullptr || !parent->folder) return false;
        if (!parent->children.count(name)) {
            Entry* file = new Entry();
            file->folder = false;
            parent->children[name] = file;
        }
        Entry* file = parent->children[name];
        if (file->folder) return false;
        file->text = text;
        return true;
    }

    string read(string path) {
        Entry* entry = find(parts(path));
        return entry != nullptr && !entry->folder ? entry->text : "";
    }

    vector<string> ls(string path) {
        vector<string> names;
        Entry* entry = find(parts(path));
        if (entry == nullptr) return names;
        for (auto& child : entry->children) names.push_back(child.first);
        return names;
    }

    int size(string path) {
        Entry* entry = find(parts(path));
        return entry == nullptr ? 0 : sizeOf(entry);
    }
};`,
    },
    tests: [
      ['folders, files and sizes', [
        ['FileSystem', [], N], ['mkdir', ['/docs/work'], true], ['write', ['/docs/work/b.txt', 'hello'], true], ['write', ['/docs/a.txt', 'hi'], true], ['ls', ['/docs'], ['a.txt', 'work']],
        ['read', ['/docs/work/b.txt'], 'hello'], ['size', ['/docs'], 7], ['write', ['/docs/a.txt', ''], true], ['size', ['/'], 5],
      ]],
      ['refuses what cannot be', [
        ['FileSystem', [], N], ['write', ['/no/a.txt', 'x'], false], ['write', ['/a', 'x'], true], ['mkdir', ['/a/b'], false], ['write', ['/a/c', 'x'], false], ['mkdir', ['/d'], true], ['write', ['/d', 'x'], false],
        ['read', ['/d'], ''], ['ls', ['/nope'], []], ['size', ['/nope'], 0], ['ls', ['/'], ['a', 'd']],
      ]],
    ],
  },

  'url-shortener': {
    entry: 'Shortener',
    brief: `Shortener()
- shorten(url): the next number (1, 2, 3 …) in Base62 with the digits 0-9, a-z, A-Z. Every call gives a new code; skip codes that are taken by an alias
- alias(code, url): false if the code is taken
- resolve(code): the url, or ""
- clicks(code): how often it was resolved`,
    java: {
      starter: `class Shortener {
    String shorten(String url) { return ""; }

    boolean alias(String code, String url) { return false; }

    String resolve(String code) { return ""; }

    int clicks(String code) { return 0; }
}`,
      solution: `class Link {
    final String url;
    int clicks;
    Link(String url) { this.url = url; }
}

class Shortener {
    private static final String DIGITS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private final Map<String, Link> links = new HashMap<>();
    private long counter = 0;

    String shorten(String url) {
        String code;
        do code = base62(++counter); while (!alias(code, url));
        return code;
    }

    boolean alias(String code, String url) { return links.putIfAbsent(code, new Link(url)) == null; }

    String resolve(String code) {
        Link link = links.get(code);
        if (link == null) return "";
        link.clicks++;
        return link.url;
    }

    int clicks(String code) {
        Link link = links.get(code);
        return link == null ? 0 : link.clicks;
    }

    private String base62(long n) {
        StringBuilder out = new StringBuilder();
        while (n > 0) {
            out.append(DIGITS.charAt((int) (n % 62)));
            n /= 62;
        }
        return out.reverse().toString();
    }
}`,
    },
    cpp: {
      starter: `class Shortener {
public:
    string shorten(string url) { return ""; }

    bool alias(string code, string url) { return false; }

    string resolve(string code) { return ""; }

    int clicks(string code) { return 0; }
};`,
      solution: `struct Link {
    string url;
    int clicks = 0;
};

class Shortener {
    string digits = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    unordered_map<string, Link> links;
    long long counter = 0;

    string base62(long long n) {
        string out = "";
        while (n > 0) {
            out += digits[n % 62];
            n /= 62;
        }
        reverse(out.begin(), out.end());
        return out;
    }

public:
    string shorten(string url) {
        string code = base62(++counter);
        while (!alias(code, url)) code = base62(++counter);
        return code;
    }

    bool alias(string code, string url) {
        if (links.count(code)) return false;
        Link link;
        link.url = url;
        links[code] = link;
        return true;
    }

    string resolve(string code) {
        auto it = links.find(code);
        if (it == links.end()) return "";
        it->second.clicks++;
        return it->second.url;
    }

    int clicks(string code) {
        auto it = links.find(code);
        return it == links.end() ? 0 : it->second.clicks;
    }
};`,
    },
    tests: [
      ['codes, aliases and clicks', [
        ['Shortener', [], N], ['shorten', ['https://a.in'], '1'], ['alias', ['2', 'https://b.in'], true], ['shorten', ['https://c.in'], '3'], ['alias', ['1', 'https://x.in'], false],
        ['resolve', ['1'], 'https://a.in'], ['resolve', ['2'], 'https://b.in'], ['resolve', ['1'], 'https://a.in'], ['resolve', ['zz'], ''], ['clicks', ['1'], 2], ['clicks', ['3'], 0], ['clicks', ['zz'], 0],
      ]],
      ['counts past one digit', [
        ['Shortener', [], N],
        ...Array.from({ length: 63 }, (_, i): Call => ['shorten', ['u'], [...'123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', '10', '11'][i]]),
      ]],
    ],
  },

  'stock-exchange': {
    entry: 'OrderBook',
    brief: `OrderBook()
- place(side, price, quantity): side is "buy" or "sell", price is the limit. Trade with the best waiting orders on the other side: best price first, then the oldest. The price is that of the waiting order. Returns the trades as "quantity@price"; what is left waits in the book
- best(side): the best waiting price on this side, or 0`,
    java: {
      starter: `class OrderBook {
    List<String> place(String side, int price, int quantity) { return new ArrayList<>(); }

    int best(String side) { return 0; }
}`,
      solution: `class Order {
    final int price, number;
    int quantity;
    Order(int price, int quantity, int number) { this.price = price; this.quantity = quantity; this.number = number; }
}

class OrderBook {
    // Buyers: highest price first. Sellers: lowest price first. Then whoever came first.
    private final PriorityQueue<Order> buys = new PriorityQueue<>(
            (a, b) -> a.price != b.price ? Integer.compare(b.price, a.price) : Integer.compare(a.number, b.number));
    private final PriorityQueue<Order> sells = new PriorityQueue<>(
            (a, b) -> a.price != b.price ? Integer.compare(a.price, b.price) : Integer.compare(a.number, b.number));
    private int next = 0;

    List<String> place(String side, int price, int quantity) {
        boolean buy = side.equals("buy");
        PriorityQueue<Order> others = buy ? sells : buys;
        List<String> trades = new ArrayList<>();
        while (quantity > 0 && !others.isEmpty()) {
            Order best = others.peek();
            boolean fits = buy ? best.price <= price : best.price >= price;
            if (!fits) break;
            int traded = Math.min(quantity, best.quantity);
            trades.add(traded + "@" + best.price);
            quantity -= traded;
            best.quantity -= traded;
            if (best.quantity == 0) others.poll();
        }
        if (quantity > 0) (buy ? buys : sells).add(new Order(price, quantity, next++));
        return trades;
    }

    int best(String side) {
        PriorityQueue<Order> own = side.equals("buy") ? buys : sells;
        return own.isEmpty() ? 0 : own.peek().price;
    }
}`,
    },
    cpp: {
      starter: `class OrderBook {
public:
    vector<string> place(string side, int price, int quantity) { return {}; }

    int best(string side) { return 0; }
};`,
      solution: `class OrderBook {
    // price -> quantities, oldest first
    map<int, deque<int>> buys, sells;

public:
    vector<string> place(string side, int price, int quantity) {
        bool buy = side == "buy";
        map<int, deque<int>>& others = buy ? sells : buys;
        vector<string> trades;
        while (quantity > 0 && !others.empty()) {
            // Cheapest seller, or highest buyer.
            auto level = buy ? others.begin() : prev(others.end());
            int offered = level->first;
            if (buy ? offered > price : offered < price) break;
            deque<int>& waiting = level->second;
            int traded = min(quantity, waiting.front());
            trades.push_back(to_string(traded) + "@" + to_string(offered));
            quantity -= traded;
            waiting.front() -= traded;
            if (waiting.front() == 0) waiting.pop_front();
            if (waiting.empty()) others.erase(level);
        }
        if (quantity > 0) (buy ? buys : sells)[price].push_back(quantity);
        return trades;
    }

    int best(string side) {
        if (side == "buy") return buys.empty() ? 0 : buys.rbegin()->first;
        return sells.empty() ? 0 : sells.begin()->first;
    }
};`,
    },
    tests: [
      ['best price first, then the oldest', [
        ['OrderBook', [], N], ['place', ['sell', 101, 5], []], ['place', ['sell', 100, 5], []], ['place', ['sell', 100, 4], []], ['best', ['sell'], 100],
        ['place', ['buy', 101, 12], ['5@100', '4@100', '3@101']], ['best', ['sell'], 101], ['best', ['buy'], 0],
      ]],
      ['what is left waits', [
        ['OrderBook', [], N], ['place', ['buy', 99, 3], []], ['place', ['buy', 98, 3], []], ['place', ['sell', 100, 1], []], ['place', ['sell', 99, 5], ['3@99']], ['best', ['sell'], 99], ['best', ['buy'], 98],
        ['place', ['sell', 90, 1], ['1@98']],
      ]],
    ],
  },

  command: {
    entry: 'Editor',
    brief: `Editor(): starts with empty text
- type(text): adds at the end
- erase(count): removes the last count letters (all of them if there are fewer)
- undo(), redo(): do nothing when there is nothing to undo or redo. A new change empties the redo list
- text()
Make each change an object that can take itself back.`,
    java: {
      starter: `class Editor {
    void type(String text) {}

    void erase(int count) {}

    void undo() {}

    void redo() {}

    String text() { return ""; }
}`,
      solution: `interface Command {
    void run(StringBuilder doc);
    void undo(StringBuilder doc);
}

class TypeCommand implements Command {
    private final String added;
    TypeCommand(String added) { this.added = added; }
    public void run(StringBuilder doc) { doc.append(added); }
    public void undo(StringBuilder doc) { doc.setLength(doc.length() - added.length()); }
}

class EraseCommand implements Command {
    private final int count;
    private String removed = "";                 // needed to bring it back
    EraseCommand(int count) { this.count = count; }
    public void run(StringBuilder doc) {
        int from = Math.max(0, doc.length() - count);
        removed = doc.substring(from);
        doc.setLength(from);
    }
    public void undo(StringBuilder doc) { doc.append(removed); }
}

class Editor {
    private final StringBuilder doc = new StringBuilder();
    private final Deque<Command> done = new ArrayDeque<>(), undone = new ArrayDeque<>();

    private void execute(Command command) {
        command.run(doc);
        done.push(command);
        undone.clear();
    }

    void type(String text) { execute(new TypeCommand(text)); }

    void erase(int count) { execute(new EraseCommand(count)); }

    void undo() {
        if (done.isEmpty()) return;
        Command command = done.pop();
        command.undo(doc);
        undone.push(command);
    }

    void redo() {
        if (undone.isEmpty()) return;
        Command command = undone.pop();
        command.run(doc);
        done.push(command);
    }

    String text() { return doc.toString(); }
}`,
    },
    cpp: {
      starter: `class Editor {
public:
    void type(string text) {}

    void erase(int count) {}

    void undo() {}

    void redo() {}

    string text() { return ""; }
};`,
      solution: `struct Command {
    virtual void run(string& doc) = 0;
    virtual void undo(string& doc) = 0;
    virtual ~Command() {}
};

struct TypeCommand : Command {
    string added;
    TypeCommand(string added) : added(added) {}
    void run(string& doc) override { doc += added; }
    void undo(string& doc) override { doc.resize(doc.size() - added.size()); }
};

struct EraseCommand : Command {
    int count;
    string removed;                              // needed to bring it back
    EraseCommand(int count) : count(count) {}
    void run(string& doc) override {
        int from = max(0, (int)doc.size() - count);
        removed = doc.substr(from);
        doc.resize(from);
    }
    void undo(string& doc) override { doc += removed; }
};

class Editor {
    string doc;
    vector<shared_ptr<Command>> done, undone;

    void execute(shared_ptr<Command> command) {
        command->run(doc);
        done.push_back(command);
        undone.clear();
    }

public:
    void type(string text) { execute(make_shared<TypeCommand>(text)); }

    void erase(int count) { execute(make_shared<EraseCommand>(count)); }

    void undo() {
        if (done.empty()) return;
        shared_ptr<Command> command = done.back();
        done.pop_back();
        command->undo(doc);
        undone.push_back(command);
    }

    void redo() {
        if (undone.empty()) return;
        shared_ptr<Command> command = undone.back();
        undone.pop_back();
        command->run(doc);
        done.push_back(command);
    }

    string text() { return doc; }
};`,
    },
    tests: [
      ['undo and redo', [
        ['Editor', [], N], ['type', ['hello'], N], ['type', [' world'], N], ['erase', [3], N], ['text', [], 'hello wo'], ['undo', [], N], ['text', [], 'hello world'], ['undo', [], N], ['text', [], 'hello'],
        ['redo', [], N], ['redo', [], N], ['text', [], 'hello wo'], ['redo', [], N], ['text', [], 'hello wo'],
      ]],
      ['a new change empties the redo list', [
        ['Editor', [], N], ['undo', [], N], ['type', ['ab'], N], ['erase', [9], N], ['text', [], ''], ['undo', [], N], ['text', [], 'ab'], ['type', ['c'], N], ['redo', [], N], ['text', [], 'abc'],
      ]],
    ],
  },

  meeting: {
    entry: 'Scheduler',
    brief: `Scheduler(seats): seats[i] is the size of room i
- book(people, from, to): the smallest free room that is big enough (for equal sizes the lower number). Returns the room number, or -1. Meetings may touch: 10–11 and 11–12 are fine. -1 as well when from is not before to
- cancel(room, from): true if a meeting started there at that time`,
    java: {
      starter: `class Scheduler {
    Scheduler(int[] seats) {}

    int book(int people, int from, int to) { return -1; }

    boolean cancel(int room, int from) { return false; }
}`,
      solution: `class Room {
    final int seats;
    final TreeMap<Integer, Integer> meetings = new TreeMap<>();   // start -> end
    Room(int seats) { this.seats = seats; }

    // Sorted by start, so only the two neighbours can overlap.
    boolean isFree(int from, int to) {
        Map.Entry<Integer, Integer> before = meetings.lowerEntry(to);
        return before == null || before.getValue() <= from;
    }
}

class Scheduler {
    private final List<Room> rooms = new ArrayList<>();

    Scheduler(int[] seats) {
        for (int s : seats) rooms.add(new Room(s));
    }

    int book(int people, int from, int to) {
        if (from >= to) return -1;
        int best = -1;
        for (int i = 0; i < rooms.size(); i++) {
            Room room = rooms.get(i);
            if (room.seats < people || !room.isFree(from, to)) continue;
            if (best == -1 || room.seats < rooms.get(best).seats) best = i;
        }
        if (best != -1) rooms.get(best).meetings.put(from, to);
        return best;
    }

    boolean cancel(int room, int from) { return rooms.get(room).meetings.remove(from) != null; }
}`,
    },
    cpp: {
      starter: `class Scheduler {
public:
    Scheduler(vector<int> seats) {}

    int book(int people, int from, int to) { return -1; }

    bool cancel(int room, int from) { return false; }
};`,
      solution: `struct Room {
    int seats = 0;
    map<int, int> meetings;              // start -> end

    // Sorted by start, so only the last meeting that starts before "to" can overlap.
    bool isFree(int from, int to) {
        auto it = meetings.lower_bound(to);
        if (it == meetings.begin()) return true;
        --it;
        return it->second <= from;
    }
};

class Scheduler {
    vector<Room> rooms;

public:
    Scheduler(vector<int> seats) {
        for (int s : seats) {
            Room room;
            room.seats = s;
            rooms.push_back(room);
        }
    }

    int book(int people, int from, int to) {
        if (from >= to) return -1;
        int best = -1;
        for (int i = 0; i < (int)rooms.size(); i++) {
            if (rooms[i].seats < people || !rooms[i].isFree(from, to)) continue;
            if (best == -1 || rooms[i].seats < rooms[best].seats) best = i;
        }
        if (best != -1) rooms[best].meetings[from] = to;
        return best;
    }

    bool cancel(int room, int from) { return rooms[room].meetings.erase(from) > 0; }
};`,
    },
    tests: [
      ['the smallest room that fits', [
        ['Scheduler', [[10, 4, 4]], N], ['book', [3, 9, 10], 1], ['book', [3, 9, 10], 2], ['book', [3, 9, 10], 0], ['book', [3, 9, 10], -1], ['book', [11, 12, 13], -1],
      ]],
      ['overlaps, touching meetings and cancelling', [
        ['Scheduler', [[5]], N], ['book', [2, 10, 12], 0], ['book', [2, 11, 13], -1], ['book', [2, 9, 15], -1], ['book', [2, 12, 13], 0], ['book', [2, 9, 10], 0], ['cancel', [0, 11], false], ['cancel', [0, 10], true], ['book', [2, 10, 11], 0], ['book', [2, 11, 11], -1],
      ]],
    ],
  },

  'task-scheduler': {
    entry: 'TaskScheduler',
    brief: `TaskScheduler()
- add(name, at, every): run at this time, then again every "every" units; 0 means only once
- cancel(name)
- runUntil(now): runs everything that is due (time ≤ now) and returns the names in the order they ran: by time, equal times in the order they were added to the queue
Use a heap.`,
    java: {
      starter: `class TaskScheduler {
    void add(String name, int at, int every) {}

    void cancel(String name) {}

    List<String> runUntil(int now) { return new ArrayList<>(); }
}`,
      solution: `class Task {
    final String name;
    final int at, every, number;
    Task(String name, int at, int every, int number) {
        this.name = name; this.at = at; this.every = every; this.number = number;
    }
}

class TaskScheduler {
    private final PriorityQueue<Task> queue = new PriorityQueue<>(
            (a, b) -> a.at != b.at ? Integer.compare(a.at, b.at) : Integer.compare(a.number, b.number));
    private final Set<String> active = new HashSet<>();
    private int next = 0;

    void add(String name, int at, int every) {
        active.add(name);
        queue.add(new Task(name, at, every, next++));
    }

    // Taking it out of a heap is O(n), so only mark it and skip it later.
    void cancel(String name) { active.remove(name); }

    List<String> runUntil(int now) {
        List<String> ran = new ArrayList<>();
        while (!queue.isEmpty() && queue.peek().at <= now) {
            Task task = queue.poll();
            if (!active.contains(task.name)) continue;
            ran.add(task.name);
            if (task.every > 0) queue.add(new Task(task.name, task.at + task.every, task.every, next++));
            else active.remove(task.name);
        }
        return ran;
    }
}`,
    },
    cpp: {
      starter: `class TaskScheduler {
public:
    void add(string name, int at, int every) {}

    void cancel(string name) {}

    vector<string> runUntil(int now) { return {}; }
};`,
      solution: `struct Task {
    int at, number, every;
    string name;
    bool operator>(const Task& other) const {
        return at != other.at ? at > other.at : number > other.number;
    }
};

class TaskScheduler {
    priority_queue<Task, vector<Task>, greater<Task>> waiting;
    unordered_set<string> active;
    int nextNumber = 0;

public:
    void add(string name, int at, int every) {
        active.insert(name);
        waiting.push(Task{at, nextNumber++, every, name});
    }

    // Taking it out of a heap is O(n), so only mark it and skip it later.
    void cancel(string name) { active.erase(name); }

    vector<string> runUntil(int now) {
        vector<string> ran;
        while (!waiting.empty() && waiting.top().at <= now) {
            Task task = waiting.top();
            waiting.pop();
            if (!active.count(task.name)) continue;
            ran.push_back(task.name);
            if (task.every > 0) waiting.push(Task{task.at + task.every, nextNumber++, task.every, task.name});
            else active.erase(task.name);
        }
        return ran;
    }
};`,
    },
    tests: [
      ['runs in order and repeats', [
        ['TaskScheduler', [], N], ['add', ['mail', 5, 0], N], ['add', ['ping', 3, 4], N], ['runUntil', [2], []], ['runUntil', [7], ['ping', 'mail', 'ping']], ['cancel', ['ping'], N], ['runUntil', [100], []],
      ]],
      ['equal times keep their order', [
        ['TaskScheduler', [], N], ['add', ['a', 1, 1], N], ['add', ['b', 1, 0], N], ['add', ['c', 1, 0], N], ['runUntil', [1], ['a', 'b', 'c']], ['add', ['d', 2, 0], N], ['runUntil', [2], ['a', 'd']],
      ]],
    ],
  },
};
