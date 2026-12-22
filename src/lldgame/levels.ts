/** `dep` covers both "uses" and "has". */
export type Kind = 'dep' | 'implements' | 'extends';
export type Rule = [from: string, kind: Kind, to: string];

export interface Request {
  text: string;
  /** Relations that let you handle this by only adding code. */
  needs: Rule[];
  /** What you have to rewrite when they are missing. */
  edit: string;
}

export interface LldLevel {
  id: number;
  title: string;
  /** Note title that teaches the idea. */
  note: string;
  brief: string;
  /** Rows of class cards, top to bottom. A name in <<angle brackets>> is an interface. */
  rows: string[][];
  requests: Request[];
  /** Wires that look tempting and hurt later: [from, to, why]. */
  traps: [string, string, string][];
}

export const isInterface = (name: string) => name.startsWith('<<');
export const bare = (name: string) => name.replace(/[<>]/g, '');

export const LLD_LEVELS: LldLevel[] = [
  {
    id: 1,
    title: 'The class that did everything',
    note: 'SRP: Single Responsibility',
    brief: 'Make a bill, print it and save it. Give each job to its own class, with InvoiceService running the steps.',
    rows: [['InvoiceService'], ['InvoicePrinter', 'InvoiceRepository'], ['Invoice']],
    requests: [
      { text: 'Print the bill as a PDF too', needs: [['InvoiceService', 'dep', 'InvoicePrinter'], ['InvoicePrinter', 'dep', 'Invoice']], edit: 'Printing has no home of its own, so you edit the billing code.' },
      { text: 'Move from MySQL to MongoDB', needs: [['InvoiceService', 'dep', 'InvoiceRepository'], ['InvoiceRepository', 'dep', 'Invoice']], edit: 'Saving is mixed into other classes, so you edit them all.' },
      { text: 'The tax rule changes', needs: [['InvoiceService', 'dep', 'Invoice']], edit: 'Nobody owns the bill and its total.' },
    ],
    traps: [
      ['Invoice', 'InvoicePrinter', 'Invoice now changes whenever printing changes.'],
      ['Invoice', 'InvoiceRepository', 'Invoice now changes whenever the database changes.'],
    ],
  },
  {
    id: 2,
    title: 'Diwali sale',
    note: 'OCP: Open Closed',
    brief: 'Checkout applies a festival discount or a member discount. More kinds of discount are coming.',
    rows: [['Checkout'], ['<<DiscountRule>>'], ['FestivalDiscount', 'MemberDiscount']],
    requests: [
      { text: 'Add a student discount', needs: [['Checkout', 'dep', '<<DiscountRule>>']], edit: 'Checkout gets another if/else.' },
      { text: 'Change how the festival discount works', needs: [['FestivalDiscount', 'implements', '<<DiscountRule>>']], edit: 'The festival logic lives inside Checkout.' },
      { text: 'Switch off the member discount', needs: [['MemberDiscount', 'implements', '<<DiscountRule>>']], edit: 'You delete lines from inside Checkout.' },
    ],
    traps: [
      ['Checkout', 'FestivalDiscount', 'Checkout knows a concrete discount, so it must change when discounts change.'],
      ['Checkout', 'MemberDiscount', 'Checkout knows a concrete discount, so it must change when discounts change.'],
    ],
  },
  {
    id: 3,
    title: 'The penguin problem',
    note: 'LSP: Liskov Substitution',
    brief: 'A zoo feeds all birds and runs an air show. Sparrows fly. Penguins do not.',
    rows: [['Zoo'], ['Bird', '<<Flyable>>'], ['Sparrow', 'Penguin']],
    requests: [
      { text: 'Feed every bird', needs: [['Zoo', 'dep', 'Bird'], ['Sparrow', 'extends', 'Bird'], ['Penguin', 'extends', 'Bird']], edit: 'The zoo feeds each kind of bird separately.' },
      { text: 'Fly every flyer in the air show', needs: [['Zoo', 'dep', '<<Flyable>>'], ['Sparrow', 'implements', '<<Flyable>>']], edit: 'The show checks each bird type by hand.' },
    ],
    traps: [
      ['Penguin', '<<Flyable>>', 'The air show asks the penguin to fly and crashes.'],
      ['Bird', '<<Flyable>>', 'Every bird now promises to fly, including penguins.'],
    ],
  },
  {
    id: 4,
    title: 'The printer that cannot fax',
    note: 'ISP: Interface Segregation',
    brief: 'A simple printer only prints. The office machine prints and scans. PrintJob only needs to print.',
    rows: [['PrintJob'], ['<<Printer>>', '<<Scanner>>', '<<AllInOne>>'], ['SimplePrinter', 'OfficeMachine']],
    requests: [
      { text: 'Send a print job to any machine', needs: [['PrintJob', 'dep', '<<Printer>>'], ['SimplePrinter', 'implements', '<<Printer>>'], ['OfficeMachine', 'implements', '<<Printer>>']], edit: 'PrintJob must learn about each machine.' },
      { text: 'Add a scanning app', needs: [['OfficeMachine', 'implements', '<<Scanner>>']], edit: 'There is no small scanning contract to depend on.' },
    ],
    traps: [
      ['SimplePrinter', '<<AllInOne>>', 'SimplePrinter is forced to write scan() and fax() that only throw.'],
      ['SimplePrinter', '<<Scanner>>', 'SimplePrinter cannot scan.'],
      ['OfficeMachine', '<<AllInOne>>', 'A change to fax() now touches a machine with no fax.'],
      ['PrintJob', '<<AllInOne>>', 'PrintJob depends on methods it never calls.'],
      ['PrintJob', 'OfficeMachine', 'PrintJob only works with one machine.'],
    ],
  },
  {
    id: 5,
    title: 'Married to MySQL',
    note: 'DIP: Dependency Inversion',
    brief: 'OrderService saves orders. Today in MySQL, next year maybe somewhere else.',
    rows: [['OrderService'], ['<<OrderStore>>'], ['MySqlStore', 'MongoStore']],
    requests: [
      { text: 'Move to MongoDB', needs: [['OrderService', 'dep', '<<OrderStore>>'], ['MongoStore', 'implements', '<<OrderStore>>']], edit: 'OrderService is rewritten query by query.' },
      { text: 'Test orders without a real database', needs: [['OrderService', 'dep', '<<OrderStore>>'], ['MySqlStore', 'implements', '<<OrderStore>>']], edit: 'Tests need a running MySQL.' },
    ],
    traps: [
      ['OrderService', 'MySqlStore', 'Business code depends on a detail.'],
      ['OrderService', 'MongoStore', 'Business code depends on a detail.'],
    ],
  },
  {
    id: 6,
    title: 'Surge pricing',
    note: 'Strategy',
    brief: 'A ride app charges normal or surge fares, and picks one while running.',
    rows: [['RideFare'], ['<<PricingStrategy>>'], ['NormalPricing', 'SurgePricing']],
    requests: [
      { text: 'Add night pricing', needs: [['RideFare', 'dep', '<<PricingStrategy>>']], edit: 'RideFare grows another branch.' },
      { text: 'Switch to surge when it rains', needs: [['NormalPricing', 'implements', '<<PricingStrategy>>'], ['SurgePricing', 'implements', '<<PricingStrategy>>']], edit: 'The two fares cannot be swapped, so you add flags.' },
    ],
    traps: [
      ['SurgePricing', 'NormalPricing', 'The strategies now depend on each other.'],
      ['RideFare', 'SurgePricing', 'RideFare is tied to one way of pricing.'],
      ['RideFare', 'NormalPricing', 'RideFare is tied to one way of pricing.'],
    ],
  },
  {
    id: 7,
    title: 'Who creates it?',
    note: 'Factory Method',
    brief: 'The app sends email or SMS. Only one class should know which concrete message to create.',
    rows: [['App'], ['NotificationFactory', '<<Notification>>'], ['EmailNotification', 'SmsNotification']],
    requests: [
      { text: 'Add push notifications', needs: [['App', 'dep', 'NotificationFactory'], ['NotificationFactory', 'dep', 'EmailNotification'], ['NotificationFactory', 'dep', 'SmsNotification']], edit: 'Every place that says "new EmailNotification" must change.' },
      { text: 'Send any type the same way', needs: [['App', 'dep', '<<Notification>>'], ['EmailNotification', 'implements', '<<Notification>>'], ['SmsNotification', 'implements', '<<Notification>>']], edit: 'The app has separate sending code for each type.' },
    ],
    traps: [
      ['App', 'EmailNotification', 'The app creates the message itself and skips the factory.'],
      ['App', 'SmsNotification', 'The app creates the message itself and skips the factory.'],
    ],
  },
  {
    id: 8,
    title: 'Order placed!',
    note: 'Observer Pattern',
    brief: 'When an order is placed, send an email and record analytics. More teams want to know.',
    rows: [['Order'], ['<<OrderListener>>'], ['EmailSender', 'Analytics']],
    requests: [
      { text: 'Also send an SMS', needs: [['Order', 'dep', '<<OrderListener>>']], edit: 'Order.place() gets one more call.' },
      { text: 'Turn email off for a test', needs: [['EmailSender', 'implements', '<<OrderListener>>']], edit: 'You comment out code inside Order.' },
      { text: 'Analytics changes its format', needs: [['Analytics', 'implements', '<<OrderListener>>']], edit: 'Order knows the analytics format.' },
    ],
    traps: [
      ['Order', 'EmailSender', 'Order calls EmailSender directly and must know every listener.'],
      ['Order', 'Analytics', 'Order calls Analytics directly and must know every listener.'],
    ],
  },
  {
    id: 9,
    title: 'Coffee with extras',
    note: 'Decorator Pattern',
    brief: 'Espresso with milk, sugar, or both, in any order. An AddOn wraps another drink and is a drink itself.',
    rows: [['Cafe'], ['<<Beverage>>'], ['Espresso', 'AddOn'], ['Milk', 'Sugar']],
    requests: [
      { text: 'Serve any drink', needs: [['Cafe', 'dep', '<<Beverage>>'], ['Espresso', 'implements', '<<Beverage>>']], edit: 'The café handles each drink by name.' },
      { text: 'Double milk with sugar', needs: [['AddOn', 'implements', '<<Beverage>>'], ['AddOn', 'dep', '<<Beverage>>'], ['Milk', 'extends', 'AddOn'], ['Sugar', 'extends', 'AddOn']], edit: 'You write a DoubleMilkSugarEspresso class, then fifty more.' },
    ],
    traps: [
      ['Milk', 'Espresso', 'MilkEspresso works for one drink only; every mix needs a new class.'],
      ['Sugar', 'Espresso', 'SugarEspresso works for one drink only; every mix needs a new class.'],
      ['AddOn', 'Espresso', 'Add-ons can only wrap espresso.'],
    ],
  },
  {
    id: 10,
    title: 'Vending machine moods',
    note: 'State Pattern',
    brief: 'The machine behaves differently when idle, when it has money and while dispensing.',
    rows: [['VendingMachine'], ['<<MachineState>>'], ['Idle', 'HasMoney', 'Dispensing']],
    requests: [
      { text: 'Add a maintenance mode', needs: [['VendingMachine', 'dep', '<<MachineState>>']], edit: 'Every method gets one more case in its switch.' },
      { text: 'Change what each mode does', needs: [['Idle', 'implements', '<<MachineState>>'], ['HasMoney', 'implements', '<<MachineState>>'], ['Dispensing', 'implements', '<<MachineState>>']], edit: 'The behaviour is spread across the switch statements.' },
    ],
    traps: [
      ['VendingMachine', 'Idle', 'The machine is tied to a particular state.'],
      ['VendingMachine', 'HasMoney', 'The machine is tied to a particular state.'],
      ['VendingMachine', 'Dispensing', 'The machine is tied to a particular state.'],
    ],
  },
  {
    id: 11,
    title: 'Boss: Parking lot',
    note: 'Parking Lot',
    brief: 'A lot has spots and hands out tickets. Spots hold vehicles (cars, bikes). The fee is hourly for now.',
    rows: [['ParkingLot'], ['ParkingSpot', 'Ticket', '<<FeeStrategy>>'], ['Vehicle', 'HourlyFee'], ['Car', 'Bike']],
    requests: [
      { text: 'Park a truck', needs: [['ParkingSpot', 'dep', 'Vehicle'], ['Car', 'extends', 'Vehicle'], ['Bike', 'extends', 'Vehicle']], edit: 'ParkingSpot gets a truck field and new checks.' },
      { text: 'Charge a flat weekend fee', needs: [['ParkingLot', 'dep', '<<FeeStrategy>>'], ['HourlyFee', 'implements', '<<FeeStrategy>>']], edit: 'ParkingLot fills up with fee conditions.' },
      { text: 'Show the entry time on exit', needs: [['ParkingLot', 'dep', 'ParkingSpot'], ['ParkingLot', 'dep', 'Ticket']], edit: 'Nothing records who parked, where and when.' },
    ],
    traps: [
      ['ParkingSpot', 'Car', 'A spot that knows Car needs a change for every new vehicle.'],
      ['ParkingSpot', 'Bike', 'A spot that knows Bike needs a change for every new vehicle.'],
      ['ParkingLot', 'HourlyFee', 'The lot is tied to one fee rule.'],
    ],
  },
  {
    id: 12,
    title: 'Boss: Splitwise',
    note: 'Splitwise',
    brief: 'A group of users adds expenses. An expense is split equally or by exact amounts. People get told about it.',
    rows: [['Group'], ['Expense', 'User', '<<Notifier>>'], ['<<SplitStrategy>>', 'EmailNotifier'], ['EqualSplit', 'ExactSplit']],
    requests: [
      { text: 'Split by percentage', needs: [['Expense', 'dep', '<<SplitStrategy>>'], ['EqualSplit', 'implements', '<<SplitStrategy>>'], ['ExactSplit', 'implements', '<<SplitStrategy>>']], edit: 'Expense gets another branch of split maths.' },
      { text: 'Notify on WhatsApp', needs: [['Group', 'dep', '<<Notifier>>'], ['EmailNotifier', 'implements', '<<Notifier>>']], edit: 'Group is rewritten to call WhatsApp too.' },
      { text: 'Show who owes whom', needs: [['Group', 'dep', 'Expense'], ['Group', 'dep', 'User']], edit: 'The group does not keep its members and expenses.' },
    ],
    traps: [
      ['Expense', 'EqualSplit', 'Expense is tied to one kind of split.'],
      ['Expense', 'ExactSplit', 'Expense is tied to one kind of split.'],
      ['Group', 'EmailNotifier', 'Group only works with email.'],
    ],
  },
];
