// Star Hop. Each puzzle pairs two runnable programs with one shared trace.
function hopPuzzle(zone, jump, seed, trial) {
  const py = [], js = [], frames = [];
  const vars = {};
  let state = (seed + 211 * zone + 31 * jump + 7) >>> 0;

  function pick(low, high) {
    // A repeatable shuffle keeps both languages on the same puzzle.
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const mixed = (state ^ (state >>> 11) ^ (state >>> 21)) >>> 0;
    return low + (mixed % (high - low + 1));
  }

  // Save the line numbers as we write the two versions. Braces only appear in JS.
  function line(python, javascript) {
    if (python) py.push(python);
    js.push(javascript);
    return {py: py.length, js: js.length};
  }

  function show(at, note, out) {
    const frame = {...at, vars: {...vars}, note};
    if (out !== undefined) frame.out = out;
    frames.push(frame);
  }

  function start(name, value, note) {
    const text = `${name} = ${value}`;
    const at = line(text, `let ${text};`);
    vars[name] = value;
    show(at, note);
    return at;
  }

  function printLine(text) {
    return line(`print(${text})`, `console.log(${text});`);
  }

  function output(at, value) {
    show(at, `Byte prints ${value}.`, value);
  }

  function print(text, value) {
    output(printLine(text), value);
  }

  function quiz(numbers, hint, why, blank, question = "What will Byte print?") {
    // A trial only replays the player's edit. Keep the original question and target.
    if (trial !== undefined) return {py, js, frames};
    const choices = numbers.map(String);
    const correct = choices[0];
    for (let i = 2; i > 0; i--) {
      const j = pick(0, i);
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    const puzzle = {py, js, question, choices, answer: choices.indexOf(correct), hint, why, frames};
    if (blank) puzzle.hole = {...blank, token: correct};
    return puzzle;
  }

  function packOfThree() {
    const cells = [pick(1, 3), pick(4, 5), pick(6, 8)];
    if (pick(0, 1)) cells.reverse();
    if (pick(0, 1)) [cells[0], cells[1]] = [cells[1], cells[0]];
    start("pack", "[" + cells.join(", ") + "]", "Store three charges in one pack. Slots start at 0.");
    return cells;
  }

  // A call first shows the input inside the function, then its return value.
  function define(name, expression) {
    const head = line(`def ${name}(x):`, `function ${name}(x) {`);
    const body = line(`    return ${expression}`, `  return ${expression};`);
    line("", "}");
    show(head, `Save the steps for ${name}. They run when Byte calls it.`);
    return function call(at, input, value) {
      vars.x = input;
      show(at, `Call ${name} with ${input}. Inside the function, x is ${input}.`);
      show(body, `${expression.replace("x", input)} gives ${value}. Send it back to the caller.`);
      delete vars.x;
    };
  }

  switch (zone * 3 + jump) {
    // 0. Follow a value from assignment to output.
    case 0: {
      const n = pick(1, 8);
      start("bolts", n, `Store ${n} in the name bolts.`);
      print("bolts", n);
      return quiz([n, n + 1, n - 1],
        "Read the number to the right of the equals sign.",
        `Byte stores ${n} in bolts. Printing it leaves the number unchanged.`);
    }
    case 1: {
      const a = pick(4, 7), b = pick(1, 3);
      start("bolts", a, `Byte starts with ${a} bolts.`);
      start("bonus", b, `The bonus adds ${b} more when collected.`);
      const at = line("bolts = bolts + bonus", "bolts = bolts + bonus;");
      vars.bolts = a + b;
      show(at, `Add ${a} and ${b}, then store ${a + b} in bolts.`);
      print("bolts", a + b);
      return quiz([a + b, a, b],
        "Find the value of each name on the right, then add them.",
        `Byte collects the bonus. ${a} + ${b} gives ${a + b} bolts.`);
    }
    case 2: {
      const a = pick(6, 9), b = trial ?? pick(2, 4);
      start("bolts", a, `Byte starts with ${a} bolts.`);
      const at = line(`bolts = bolts - ${b}`, `bolts = bolts - ${b};`);
      vars.bolts -= b;
      show(at, `Spend ${b} bolts. That leaves ${a - b}.`);
      print("bolts", a - b);
      return quiz([b, b - 1, b + 1],
        "Subtract the target from the starting number of bolts.",
        `Byte spends ${b} bolts because ${a} − ${b} leaves ${a - b}.`,
        at, `How many bolts should Byte spend to print ${a - b}?`);
    }

    // 1. Check a condition and follow the right path.
    case 3: {
      const power = pick(3, 7);
      start("power", power, `Start with ${power} units of power.`);
      const check = line("if power >= 5:", "if (power >= 5) {");
      const boost = line("    power += 2", "  power += 2;");
      line("", "}");
      if (power >= 5) {
        show(check, `${power} is at least 5. Take the boost.`);
        vars.power += 2;
        show(boost, `Add 2 units. Power reaches ${vars.power}.`);
      } else {
        show(check, `${power} is below 5. Skip the boost.`);
      }
      print("power", vars.power);
      return quiz([vars.power, power >= 5 ? power : power + 2, power + 1],
        "The sign >= means greater than or equal to. Exactly 5 counts.",
        power >= 5 ? `${power} passes the check. Add 2 to get ${vars.power}.` :
          `${power} is below 5, so Byte skips the addition. Power stays at ${power}.`);
    }
    case 4: {
      const light = pick(3, 9);
      start("light", light, `The light sensor reads ${light}.`);
      const check = line("if light < 6:", "if (light < 6) {");
      const dim = line("    print(2)", "  console.log(2);");
      line("else:", "} else {");
      const bright = line("    print(1)", "  console.log(1);");
      line("", "}");
      const dark = light < 6;
      show(check, dark ? "Light is below 6. Run the first print." : "Light is 6 or more. Take the else path.");
      output(dark ? dim : bright, dark ? 2 : 1);
      return quiz([dark ? 2 : 1, dark ? 1 : 2, light],
        "Only one print runs. Use the else path if the check fails.",
        dark ? `${light} is below 6, so Byte prints 2 and skips the other path.` :
          `${light} is not below 6. Byte takes the else path and prints 1.`);
    }
    case 5: {
      const pins = pick(2, 7);
      start("pins", pins, `Byte has ${pins} pins.`);
      const check = trial ?? pins;
      const at = line(`if pins == ${check}:`, `if (pins === ${check}) {`);
      show(at, check === pins ? "The two numbers match. Byte can collect a new pin." :
        `${pins} and ${check} are different. Skip the extra pin.`);
      const add = line("    pins += 1", "  pins += 1;");
      line("", "}");
      if (pins === check) {
        vars.pins += 1;
        show(add, `Add 1 to reach ${pins + 1} pins.`);
      }
      print("pins", vars.pins);
      return quiz([pins, pins - 1, pins + 1],
        "The check compares two numbers. The extra pin comes only after a match.",
        `The check compares ${pins} with ${pins}. They match, so Byte adds 1 and prints ${pins + 1}.`,
        at, `Which number makes Byte print ${pins + 1}?`);
    }

    // 2. Follow each repeat, including the final failed while check.
    case 6:
    case 7: {
      const first = pick(2, 4), stride = jump === 0 ? 1 : 2;
      const target = first + stride * pick(2, 3) - (stride - 1);
      start("fuel", first, `Byte starts with ${first} units of fuel.`);
      const check = line(`while fuel < ${target}:`, `while (fuel < ${target}) {`);
      const add = line(`    fuel += ${stride}`, `  fuel += ${stride};`);
      line("", "}");
      while (vars.fuel < target) {
        show(check, `${vars.fuel} is below ${target}. Run the loop body.`);
        vars.fuel += stride;
        show(add, `Add ${stride}. Fuel is now ${vars.fuel}.`);
      }
      show(check, `${vars.fuel} is no longer below ${target}. Stop the loop.`);
      print("fuel", vars.fuel);
      return quiz([vars.fuel, vars.fuel - 1, vars.fuel + 1],
        stride === 1 ? "Check the fuel before each addition. Equal is not below." :
          "Count up by twos. It is possible to pass the target.",
        stride === 1 ? `The loop stops at ${target} because the check is now false.` :
          `The last boost goes from ${target - 1} to ${target + 1}. The next check stops the loop.`);
    }
    case 8: {
      const gain = trial ?? pick(2, 5);
      start("bolts", 0, "Start with no bolts.");
      const loop = line("for i in [1, 2, 3]:", "for (var i of [1, 2, 3]) {");
      const add = line(`    bolts += ${gain}`, `  bolts += ${gain};`);
      line("", "}");
      for (const i of [1, 2, 3]) {
        vars.i = i;
        show(loop, `Start round ${i} of 3.`);
        vars.bolts += gain;
        show(add, `Gain ${gain} bolts. The total is now ${vars.bolts}.`);
      }
      print("bolts", vars.bolts);
      return quiz([gain, gain - 1, gain + 1],
        "There are three equal gains. Split the target into three equal parts.",
        `Byte gains ${gain} three times. ${gain} + ${gain} + ${gain} gives ${3 * gain}.`,
        add, `How many bolts per round will make Byte print ${3 * gain}?`);
    }

    // 3. Read an index, change an item, then spot a shared list.
    case 9: {
      const pack = packOfThree();
      print("pack[1]", pack[1]);
      return quiz([pack[1], pack[0], pack[2]],
        "The first slot is numbered 0. Count from there.",
        `Slot 1 is the second item. It holds ${pack[1]}.`);
    }
    case 10: {
      const [a, b, c] = packOfThree();
      const add = line("pack[0] += pack[2]", "pack[0] += pack[2];");
      vars.pack = `[${a + c}, ${b}, ${c}]`;
      show(add, `Add slot 2 to slot 0. Store ${a + c} in slot 0 only.`);
      print("pack[0]", a + c);
      return quiz([a + c, a, c],
        "Look at the first and last items. The += sign adds to the first one.",
        `Slot 0 starts at ${a}. Adding ${c} from slot 2 gives ${a + c}.`);
    }
    case 11: {
      const pack = packOfThree(), index = pick(0, 2), writeIndex = trial ?? index;
      const alias = line("spare = pack", "let spare = pack;");
      vars.spare = vars.pack;
      show(alias, "Both names now point to one pack.");
      const write = line(`spare[${writeIndex}] = 9`, `spare[${writeIndex}] = 9;`);
      pack[writeIndex] = 9;
      vars.pack = vars.spare = "[" + pack.join(", ") + "]";
      show(write, `Change slot ${writeIndex} through spare. The same change appears in pack.`);
      print(`pack[${index}]`, pack[index]);
      return quiz([index, (index + 1) % 3, (index + 2) % 3],
        "Both names share the same list. Check which slot the last line reads.",
        `Changing spare[${index}] changes pack[${index}] too. Both now show 9.`,
        write, "Which slot should Byte change to print 9?");
    }

    // 4. Follow values into and out of functions.
    case 12: {
      const input = pick(4, 8), gain = pick(1, 3);
      const call = define("boost", `x + ${gain}`);
      const at = printLine(`boost(${input})`);
      call(at, input, input + gain);
      output(at, input + gain);
      return quiz([input + gain, input, gain],
        "Put the number inside boost into x. Then follow the return line.",
        `Inside boost, x is ${input}. Returning ${input} + ${gain} gives ${input + gain}.`);
    }
    case 13: {
      const n = pick(2, 6);
      const call = define("twice", "x * 2");
      const store = line(`fuel = twice(${n})`, `let fuel = twice(${n});`);
      call(store, n, n * 2);
      vars.fuel = n * 2;
      show(store, `Save the first result, ${vars.fuel}, in fuel.`);
      const at = printLine("twice(fuel)");
      call(at, vars.fuel, n * 4);
      output(at, n * 4);
      return quiz([n * 4, n * 2, n],
        "Byte calls twice two times. The first answer becomes the next input.",
        `The first call doubles ${n} to ${n * 2}. The second doubles ${n * 2} to ${n * 4}.`);
    }
    case 14: {
      const n = pick(5, 8), cost = pick(1, 4);
      const call = define("spend", `x - ${cost}`);
      const input = trial ?? n;
      const at = printLine(`spend(${input})`);
      call(at, input, input - cost);
      output(at, input - cost);
      return quiz([n, n - 1, n + 1],
        "Work backward from the target by adding back the cost.",
        `The input is ${n}. The function takes away ${cost} and sends back ${n - cost}.`,
        at, `Which input makes Byte print ${n - cost}?`);
    }

    // 5. Mix ideas from earlier jumps.
    case 15: {
      const [a, b, c] = packOfThree();
      const check = line("if pack[1] > pack[0]:", "if (pack[1] > pack[0]) {");
      const copy = line("    pack[0] = pack[1]", "  pack[0] = pack[1];");
      line("", "}");
      if (b > a) {
        show(check, `${b} is bigger than ${a}. Copy slot 1 into slot 0.`);
        vars.pack = `[${b}, ${b}, ${c}]`;
        show(copy, `Slot 0 now holds ${b}. Slot 1 keeps its value.`);
      } else {
        show(check, `${b} is less than ${a}. Skip the copy.`);
      }
      print("pack[0]", Math.max(a, b));
      return quiz([Math.max(a, b), Math.min(a, b), c],
        "Compare only the first two slots. The last line reads slot 0.",
        b > a ? `${b} beats ${a}, so Byte copies ${b} to slot 0.` :
          `Slot 0 already holds the larger charge, ${a}, so Byte leaves it alone.`);
    }
    case 16: {
      const pack = packOfThree();
      start("total", 0, "Start with an empty total.");
      const loop = line("for x in pack:", "for (var x of pack) {");
      const add = line("    total += x", "  total += x;");
      line("", "}");
      for (const x of pack) {
        vars.x = x;
        show(loop, `Take the next charge, ${x}, from the pack.`);
        vars.total += x;
        show(add, `Add ${x}. The running total is ${vars.total}.`);
      }
      print("total", vars.total);
      return quiz([vars.total, pack[0] + pack[1], vars.total + 1],
        "The total starts at zero only once. Each charge adds to it.",
        `Byte adds all three charges. ${pack.join(" + ")} gives ${vars.total}.`);
    }
    case 17: {
      const call = define("twice", "x * 2");
      const pack = packOfThree(), index = trial ?? pick(0, 2);
      const at = printLine(`twice(pack[${index}])`);
      const x = pack[index];
      call(at, x, x * 2);
      output(at, x * 2);
      return quiz([index, (index + 1) % 3, (index + 2) % 3],
        "Halve the target to find the charge you need. Count slots from 0.",
        `Slot ${index} holds ${x}. The function doubles ${x} and returns ${x * 2}.`,
        at, `Which slot makes Byte print ${x * 2}?`);
    }
  }
}
