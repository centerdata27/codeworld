const PROJECTS = [
  {
    id: "tickets",
    title: "Ticket booth",
    level: "Beginner",
    brief: "An adult ticket costs $8 and a child ticket costs $5. Return the total price in dollars for the given numbers of adults and children.",
    goal: "Help a community cinema price a group booking.",
    name: "ticket_total",
    params: ["adults", "children"],
    cases: [
      {args: [2, 3], expected: 31},
      {args: [0, 0], expected: 0},
      {args: [1, 0], expected: 8},
      {args: [0, 1], expected: 5},
      {args: [1, 1], expected: 13},
      {args: [0, 6], expected: 30},
      {args: [12, 0], expected: 96},
      {args: [3, 2], expected: 34}
    ],
    hints: [
      "Work out the adult and child ticket costs separately.",
      "Multiply each group size by the price of one ticket for that group.",
      "Add the two amounts. Return a number without a dollar sign."
    ],
    why: "Multiplying by the group size also handles an empty group. Zero tickets add zero dollars."
  },
  {
    id: "delivery",
    title: "Delivery fees",
    level: "Beginner",
    brief: "Orders of $50 or more ship free. For smaller orders, charge $3 up to and including 5 km or $7 beyond 5 km. Return the delivery fee in dollars.",
    goal: "Quote the delivery fee for a neighborhood shop.",
    name: "delivery_fee",
    params: ["order_total", "km"],
    cases: [
      {args: [25, 3], expected: 3},
      {args: [50, 6], expected: 0},
      {args: [49, 5], expected: 3},
      {args: [49, 6], expected: 7},
      {args: [50, 5], expected: 0},
      {args: [100, 20], expected: 0},
      {args: [1, 0], expected: 3},
      {args: [24, 10], expected: 7}
    ],
    hints: [
      "Which rule makes the distance irrelevant?",
      "Check the order total first. An order of exactly $50 qualifies.",
      "For a smaller order, decide which price applies at exactly 5 km."
    ],
    why: "Checking free delivery first makes sure even a long trip costs nothing when the order qualifies."
  },
  {
    id: "water",
    title: "Water refill",
    level: "Intermediate",
    brief: "Each value in levels is a tank’s water in liters. Return the total liters needed to bring every tank up to target. Never move water between tanks.",
    goal: "Find how much water a delivery truck should bring to a school.",
    name: "refill_liters",
    params: ["levels", "target"],
    cases: [
      {args: [[4, 8, 2], 6], expected: 6},
      {args: [[], 10], expected: 0},
      {args: [[0], 7], expected: 7},
      {args: [[5, 5, 5], 5], expected: 0},
      {args: [[8, 12], 6], expected: 0},
      {args: [[0, 0, 0], 3], expected: 9},
      {args: [[0, 4, 9], 0], expected: 0},
      {args: [[0, 100], 10], expected: 10}
    ],
    hints: [
      "Start with a total of zero and visit every tank.",
      "A tank at or above the target needs no delivery.",
      "For a tank below the target, add only the difference to your running total."
    ],
    why: "Each tank contributes its own shortage. Extra water in one tank cannot cancel a shortage in another."
  },
  {
    id: "badges",
    title: "Name badges",
    level: "Intermediate",
    brief: "Return the first letter of each word in name, joined with no spaces. Keep the original case. Names contain only English letters and spaces.",
    goal: "Turn a full name into initials for a volunteer badge.",
    name: "initials",
    params: ["name"],
    cases: [
      {args: ["Ada Lovelace"], expected: "AL"},
      {args: [""], expected: ""},
      {args: ["   "], expected: ""},
      {args: ["Z"], expected: "Z"},
      {args: ["amara"], expected: "a"},
      {args: ["  Ali  Ben   Said "], expected: "ABS"},
      {args: ["jo de Silva"], expected: "jdS"},
      {args: ["a B c D"], expected: "aBcD"}
    ],
    hints: [
      "Only the first letter after a gap belongs on the badge.",
      "Scan the name one character at a time. Remember whether you are waiting for a new word.",
      "Start in the waiting state. A space puts you back there. Once you save a letter, stop waiting."
    ],
    why: "Tracking word starts handles repeated spaces and single-letter names with the same rule."
  },
  {
    id: "orders",
    title: "Warehouse queue",
    level: "Advanced",
    brief: "Check each order from first to last. Ship it and reduce stock if it fits, or skip it. Return the zero-based positions of shipped orders in sequence.",
    goal: "Pick the orders a warehouse can ship today without splitting any order.",
    name: "fill_orders",
    params: ["stock", "orders"],
    cases: [
      {args: [6, [4, 5, 2]], expected: [0, 2]},
      {args: [10, []], expected: []},
      {args: [0, [1, 2]], expected: []},
      {args: [3, [3]], expected: [0]},
      {args: [5, [7, 8, 1]], expected: [2]},
      {args: [9, [2, 2, 2, 2, 2]], expected: [0, 1, 2, 3]},
      {args: [5, [4, 2, 2, 1]], expected: [0, 3]},
      {args: [6, [2, 1, 3]], expected: [0, 1, 2]}
    ],
    hints: [
      "Keep an empty list for the positions of orders that ship. The first position is 0.",
      "Look up each order by its position and compare its size with the remaining stock.",
      "Only a filled order changes the stock and adds a position to your list. Keep going after a skip."
    ],
    why: "The next order sees only the stock left by earlier shipments. Skipping a large order can leave room for a smaller one."
  },
  {
    id: "passes",
    title: "Travel passes",
    level: "Expert",
    brief: "Return the lowest cost to cover all daily fares. Pay for one day at its fare or exactly two consecutive days at pass_price. Cover each day once.",
    goal: "Choose single fares and two-day passes to minimize a commuter’s travel bill.",
    name: "min_cost",
    params: ["fares", "pass_price"],
    cases: [
      {args: [[4, 4, 2], 6], expected: 8},
      {args: [[], 6], expected: 0},
      {args: [[9], 3], expected: 9},
      {args: [[4, 3], 7], expected: 7},
      {args: [[1, 6, 9], 5], expected: 6},
      {args: [[9, 1, 6], 5], expected: 11},
      {args: [[2, 3, 1, 1], 8], expected: 7},
      {args: [[6, 6, 6, 6], 7], expected: 14},
      {args: [[3, 9, 8, 2, 7], 8], expected: 19}
    ],
    hints: [
      "Buying a pass as soon as it saves money can block an even better pair tomorrow.",
      "Keep the cheapest cost for each trip length so far. Zero days cost zero. One day costs its fare.",
      "Compare paying the last fare after covering all earlier days with buying a pass after covering all but the last two."
    ],
    why: "Every valid trip ends with one single fare or one two-day pass. Comparing the cheapest way to reach each ending gives the best total."
  }
]
