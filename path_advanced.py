"""Run python3 path_advanced.py to verify both languages and rebuild advanced.js."""

from copy import deepcopy
import json
from pathlib import Path
import subprocess


# Each line has a step ID, Python, JavaScript and the visible variable names.
# A blank Python line pairs with a closing brace in JavaScript.
SEARCH = [
    ("cells", "cells = [2, 1, 5, 4]", "let cells = [2, 1, 5, 4];", "cells"),
    ("index", "i = 0", "let i = 0;", "cells i"),
    ("bound", "while i < len(cells):", "while (i < cells.length) {", "cells i"),
    ("test", "    if cells[i] >= 4:", "  if (cells[i] >= 4) {", "cells i"),
    ("stop", "        break", "    break;", "cells i"),
    ("close", "", "  }", ""),
    ("next", "    i += 1", "  i += 1;", "cells i"),
    ("close", "", "}", ""),
    ("print", "print(i)", "console.log(i);", "cells i"),
]

SWAP = [
    ("cells", "cells = [2, 5]", "let cells = [2, 5];", "cells"),
    ("save", "saved = cells[0]", "let saved = cells[0];", "cells saved"),
    ("copy", "cells[0] = cells[1]", "cells[0] = cells[1];", "cells saved"),
    ("restore", "cells[1] = saved", "cells[1] = saved;", "cells saved"),
    ("print", "print(cells[1])", "console.log(cells[1]);", "cells saved"),
]

GRID = [
    ("start", "count = 0", "let count = 0;", "count"),
    ("position", "row = col = 0", "let row = 0, col = 0;", "count row col"),
    ("row", "for row in [1, 2]:", "for (row of [1, 2]) {", "count row col"),
    ("col", "    for col in [1, 2, 3]:", "  for (col of [1, 2, 3]) {", "count row col"),
    ("count", "        count += 1", "    count += 1;", "count row col"),
    ("close", "", "  }", ""),
    ("close", "", "}", ""),
    ("print", "print(count)", "console.log(count);", "count row col"),
]

STACK = [
    ("start", "stack = []", "let stack = [];", "stack"),
    ("first", "stack.append(2)", "stack.push(2);", "stack"),
    ("second", "stack.append(5)", "stack.push(5);", "stack"),
    ("pop", "taken = stack.pop()", "let taken = stack.pop();", "stack taken"),
    ("print", "print(taken)", "console.log(taken);", "stack taken"),
]

FACTORIAL = [
    ("define", "def ways(n):", "function ways(n) {", ""),
    ("test", "    if n <= 1:", "  if (n <= 1) {", ""),
    ("base", "        return 1", "    return 1;", ""),
    ("close", "", "  }", ""),
    ("return", "    return n * ways(n - 1)", "  return n * ways(n - 1);", ""),
    ("end", "", "}", ""),
    ("store", "total = ways(3)", "let total = ways(3);", "total"),
    ("print", "print(total)", "console.log(total);", "total"),
]


def search_note(step):
    v = step["vars"]
    i = v.get("i", 0)
    value = v["cells"][i]
    return {
        "cells": "Each number tells Byte how much charge a cell holds.",
        "index": "Slot numbers start at 0. The letter i tracks which slot Byte checks.",
        "bound": f"Is {i} below 4, the number of cells? Yes. Byte can check slot {i}.",
        "test": f"Does slot {i} have at least 4 units? " + (
            f"Yes, it holds {value}." if step.get("pass") else f"No, it holds {value}."),
        "stop": "The first match ends the search. Byte skips the remaining cells.",
        "next": f"Add 1 to i. Byte moves to slot {i}.",
        "print": f"Print the slot number, {i}. The cell in that slot holds {value} units.",
    }[step["id"]]


def swap_note(step):
    return {
        "cells": "Slot 0 holds 2 units. Slot 1 holds 5.",
        "save": "Keep a copy of 2 in saved before changing slot 0.",
        "copy": "Copy 5 into slot 0. Both slots now hold 5, and saved still holds 2.",
        "restore": "Put the saved 2 in slot 1. The cells have switched places.",
        "print": "Print slot 1. It holds the 2 that started in slot 0.",
    }[step["id"]]


def grid_note(step):
    v = step["vars"]
    row, col = v.get("row"), v.get("col")
    return {
        "start": "Byte starts with zero slots checked.",
        "position": "Keep track of the row and column. Zero means Byte has not started yet.",
        "row": ("Start row 1. The inner loop will visit each column." if row == 1 else
                "Start row 2. The inner loop will go back to column 1."),
        "col": f"Move to column {col} in row {row}. The count stays the same until the next line.",
        "count": f"Check the slot at row {row}, column {col}. Add 1 to get {v['count']}.",
        "print": "Two rows of three slots make six checks in all.",
    }[step["id"]]


def stack_note(step):
    return {
        "start": "Byte starts with an empty stack. The last item will be on top.",
        "first": "Put the 2-unit cell on the stack.",
        "second": "Put the 5-unit cell on top. It will come off first.",
        "pop": "pop() removes 5 from the stack. Store 5 in taken. The stack still holds 2.",
        "print": "Print the cell Byte took off the top, which has 5 units.",
    }[step["id"]]


def factorial_note(step):
    n = step.get("locals", {}).get("n")
    if step["id"] == "return":
        result = step["value"]
        return f"Resume ways({n}). Multiply {n} by the returned {result // n} and send back {result}."
    return {
        "define": "ways counts how many orders are possible for n different cells. This is called factorial.",
        "call": "Call ways(3). Each call gets its own copy of n.",
        "again": f"The previous call waits. Call ways({n}) to arrange the remaining cells.",
        "test": ("Is n at most 1? Yes. Stop making new calls." if step.get("pass") else
                 f"Is {n} at most 1? No. Try a smaller group."),
        "base": "One cell has just one possible order. Send 1 back to the waiting call.",
        "store": "All calls have finished. Store the final answer in total.",
        "print": "Print 6. There are six ways to arrange three different cells.",
    }[step["id"]]


def instrument(rows, language):
    """Create tracing code separately so the shown program stays easy to read."""
    js = language == "js"
    pad = "  " if js else "    "
    suffix = ";" if js else ""
    visible, run, lines = [], [], {}
    for key, py_line, js_line, names in rows:
        line = js_line if js else py_line
        if line:
            visible.append(line)
            lines[key] = len(visible)
        indent = line[:len(line) - len(line.lstrip())]
        code = line.strip()
        values = "{" + ", ".join(f'"{k}": {k}' for k in names.split()) + "}"
        record = f'record("{key}", {values}){suffix}'

        if key == "close":
            if js:
                run.append(line)
        elif key == "define":
            run.extend([line, pad + "enter(n)" + suffix])
        elif key == "end":
            if js:
                run.append(line)
            run.append('record("define", {})' + suffix)
        elif key in ("test", "bound"):
            word, expr = code.split(" ", 1)
            expr = expr[1:-3] if js else expr[:-1]
            check = f'check("{key}", {expr}, {values})'
            run.append(indent + (f"{word} ({check}) {{" if js else f"{word} {check}:"))
        elif key in ("base", "return"):
            expr = code.removeprefix("return ").removesuffix(";")
            run.append(indent + f'return leave("{key}", {expr})' + suffix)
        elif key == "stop":
            run.extend([indent + record, line])
        elif key in ("row", "col"):
            run.extend([line, indent + pad + record])
        else:
            run.extend([line, indent + record])
    if "define" in lines:
        lines["call"] = lines["store"]
        lines["again"] = lines["return"]
    return visible, run, lines


def python_trace(program):
    printed, steps, frames = [], [], []

    def record(key, values, **extra):
        step = {"id": key, "vars": values, "out": printed[0] if printed else None, **extra}
        if frames:
            step.update(frames=frames, locals=frames[-1])
        steps.append(deepcopy(step))

    def check(key, passed, values):
        record(key, values, **{"pass": passed})
        return passed

    def enter(n):
        frames.append({"n": n})
        record("call" if len(frames) == 1 else "again", {})

    def leave(key, value):
        record(key, {}, value=value)
        frames.pop()
        return value

    exec("\n".join(program), dict(record=record, check=check, enter=enter, leave=leave, print=printed.append))
    assert len(printed) == 1 and not frames
    return steps


JS_TRACE = """
const printed = [], steps = [], frames = [];
console.log = x => printed.push(x);
function record(id, vars, extra = {}) {
  const step = {id, vars, out: printed[0] ?? null, ...extra};
  if (frames.length) {
    step.frames = frames;
    step.locals = frames[frames.length - 1];
  }
  steps.push(JSON.stringify(step));
}
function check(id, passed, vars) {
  record(id, vars, {pass: passed});
  return passed;
}
function enter(n) {
  frames.push({n});
  record(frames.length === 1 ? "call" : "again", {});
}
function leave(id, value) {
  record(id, {}, {value});
  frames.pop();
  return value;
}
"""
JS_FINISH = """
if (printed.length !== 1 || frames.length) throw Error('Unfinished program');
process.stdout.write('[' + steps.join(',') + ']');
"""


def node(program):
    return subprocess.run(["node"], input=program, capture_output=True,
                          text=True, check=True, timeout=5).stdout


def mission(rows, explain, expected, title, topic, goal, test, choices, correct, hint, why):
    py, py_run, py_lines = instrument(rows, "py")
    js, js_run, js_lines = instrument(rows, "js")
    steps = python_trace(py_run)
    js_steps = json.loads(node(JS_TRACE + "\n".join(js_run) + JS_FINISH))
    assert json.dumps(steps, sort_keys=True) == json.dumps(js_steps, sort_keys=True)
    # Also run the exact text the learner sees, with no tracing calls.
    printed = []
    exec("\n".join(py), {"print": printed.append})
    assert printed == [expected] == [int(node("\n".join(js)))]
    assert steps[-1]["out"] == expected and all(s["out"] is None for s in steps[:-1])
    assert len(title) <= 20 and len(topic) <= 16 and len(goal) <= 47
    assert len(choices) == len(set(choices)) == 3 and 0 <= correct < 3
    assert max(len(py), len(js)) <= 10 and max(map(len, py + js)) <= 30
    for step in steps:
        step["py"] = py_lines[step["id"]]
        step["js"] = js_lines[step["id"]]
        step["note"] = explain(step)
        step.pop("value", None)
        if rows is FACTORIAL:
            step.setdefault("frames", [])
        assert len(step["note"]) < 105 and len(step["vars"]) <= 3
        assert all(len(v) <= 4 for v in step["vars"].values() if isinstance(v, list))
    return dict(title=title, topic=topic, goal=goal, py=py, js=js, steps=steps, test=test,
                choices=list(map(str, choices)), correct=correct, hint=hint, why=why)


def build():
    return [
        mission(SEARCH, search_note, 2,
                "Find a charged cell", "Linear search", "Find the first slot with at least 4 units.",
                "If cells were [1, 4, 5, 3], what would Byte print?", [4, 1, 2], 1,
                "Slots start at 0. A charge of exactly 4 is enough.",
                "Slot 0 holds 1. Slot 1 holds 4, so the search stops and prints 1."),
        mission(SWAP, swap_note, 2,
                "Switch two cells", "Swapping values", "Move the stronger cell to the first slot.",
                "If cells started as [3, 8], what would Byte print after the swap?", [3, 8, 5], 0,
                "Which number did saved keep before slot 0 changed?",
                "saved keeps 3. Byte puts that 3 in slot 1, the slot the code prints."),
        mission(GRID, grid_note, 6,
                "Check every slot", "Nested loops", "Count the slots in two rows of three.",
                "With 3 rows and 4 columns, how many slots would Byte check?", [7, 4, 12], 2,
                "The column loop starts over for each row.",
                "Each row adds 4 checks. Three rows give 4 + 4 + 4, or 12."),
        mission(STACK, stack_note, 5,
                "Unpack the stack", "Stacks", "Take the last cell off Byte’s stack.",
                "Byte stacks cells 3, 1, then 4. What does the second pop() return?", [3, 1, 4], 1,
                "Remove the last number first. Which one is now on top?",
                "The first pop() removes 4. The second removes 1, leaving 3 on the stack."),
        mission(FACTORIAL, factorial_note, 6,
                "Arrange the cells", "Recursion", "Count ways to line up 3 different cells.",
                "If Byte has four different cells, what does ways(4) return?", [24, 10, 12], 0,
                "There are 4 choices for the first cell. How many orders are there for the other 3?",
                "Each first choice leaves 6 ways to arrange the other cells. Multiply 4 by 6 to get 24."),
    ]


if __name__ == "__main__":
    missions = build()
    for m in missions:
        print(m["title"], len(m["steps"]), "steps, output", m["steps"][-1]["out"])
    data = ",\n".join("  " + json.dumps(m, ensure_ascii=False, separators=(",", ":")) for m in missions)
    (Path(__file__).parent / "dist" / "advanced.js").write_text("const ADVANCED = [\n" + data + "\n];\n", encoding="utf-8")
