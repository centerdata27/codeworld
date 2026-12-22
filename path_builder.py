"""Build Byte's five Builder missions with Python 3 and Node.js.

Run python3 path_builder.py. Only the small builder.js file is needed to play.
"""

import json
import subprocess
from copy import deepcopy
from pathlib import Path


class Lesson:
    """Pair source lines with events. The event calls stay out of the display."""

    def __init__(self, title, topic, goal):
        self.data = dict(title=title, topic=topic, goal=goal, py=[], js=[])
        self.runs = {"py": [], "js": []}
        self.locations = {}
        self.notes = {}
        self.names = []

    def line(self, tag, py, js):
        self.data["py"].append(py)
        self.data["js"].append(js)
        self.locations[tag] = dict(py=len(self.data["py"]), js=len(self.data["js"]))

    def execute(self, py, js):
        self.runs["py"].append(py)
        self.runs["js"].append(js)

    def end_block(self):
        self.data["js"].append("}")
        self.runs["js"].append("}")

    def snapshot(self, tag, note, *, inside=False, source=None, extra=""):
        # These names are read from the running program, never from a list of answers.
        fields = ", ".join(f'"{key}": {key}' for key in self.names)
        instruction = f'record("{tag}", {{{fields}}}{extra})'
        self.execute(("    " if inside else "") + instruction,
                     ("  " if inside else "") + instruction + ";")
        if source:
            self.locations[tag] = self.locations[source]
        self.notes[tag] = note

    def assign(self, tag, name, expression, note, *, js_value=None, inside=False):
        new = name not in self.names and "[" not in name
        if new:
            self.names.append(name)
        py = ("    " if inside else "") + f"{name} = {expression}"
        js = ("  " if inside else "") + ("let " if new else "")
        js += f"{name} = {js_value or expression};"
        self.line(tag, py, js)
        self.execute(py, js)
        self.snapshot(tag, note, inside=inside)

    def output(self, expression, note):
        py, js = f"print({expression})", f"console.log({expression});"
        self.line("print", py, js)
        self.execute(py, js)
        self.snapshot("print", note)

    def finish(self, test, choices, correct, hint, why, change):
        py_steps = run_python(self.runs["py"])
        js_steps = run_node(self.runs["js"])
        assert json.dumps(py_steps, sort_keys=True) == json.dumps(js_steps, sort_keys=True)
        for step in py_steps:
            tag = step["id"]
            step.update(self.locations[tag])
            step["note"] = self.notes[tag].format(**step["vars"])
            assert len(step["note"]) < 105 and len(step["vars"]) <= 3
        assert py_steps[-1]["id"] == "print"
        assert all(s["out"] is None for s in py_steps[:-1])
        self.data.update(steps=py_steps, test=test, choices=choices, correct=correct,
                         hint=hint, why=why)

        # Run both clean programs again with and without the quiz's single change.
        for lang in ("py", "js"):
            code = self.data[lang]
            assert len(code) <= 8 and all(0 < len(line) <= 30 for line in code)
            original = "\n".join(code)
            assert original.count(change[0]) == 1
            quiz = original.replace(*change)
            for text, answer in ((original, str(py_steps[-1]["out"])), (quiz, choices[correct])):
                if lang == "py":
                    messages = []
                    exec(text, {"print": messages.append})
                    assert [str(value) for value in messages] == [answer]
                else:
                    assert node(text) == answer + "\n"
        return self.data


def run_python(lines):
    steps, printed = [], []

    def record(tag, values, extra=None):
        step = dict(id=tag, vars=values, out=printed[-1] if printed else None)
        step.update(extra or {})
        # When a map changes later, the earlier snapshot must keep its old values.
        steps.append(deepcopy(step))

    def check(value, values):
        record("test", values, {"pass": value})
        return value

    def finish(value, power, cost):
        record("return", {}, {"locals": {"power": power, "cost": cost}, "returned": value})
        return value

    # Only our fixed lesson programs run here. The game never evaluates user text.
    exec("\n".join(lines), dict(record=record, check=check, finish=finish, print=printed.append))
    assert len(printed) == 1
    return steps


def node(text):
    return subprocess.run(["node"], input=text, text=True, capture_output=True, check=True).stdout


def run_node(lines):
    hooks = """
const steps = [];
const printed = [];
console.log = value => printed.push(value);
function record(id, vars, extra = {}) {
  steps.push(JSON.stringify({id, vars, out: printed[0] ?? null, ...extra}));
}
function check(value, vars) {
  record("test", vars, {pass: value});
  return value;
}
function finish(value, power, cost) {
  record("return", {}, {locals: {power, cost}, returned: value});
  return value;
}
"""
    output = """
if (printed.length !== 1) throw Error("Expected one output");
process.stdout.write("[" + steps.join(",") + "]");
"""
    return json.loads(node(hooks + "\n".join(lines) + output))


def greeting():
    m = Lesson("Say hello", "Strings", "Join two pieces of text to greet Byte.")
    m.assign("start", "bot", '"Byte"', "Quotes mark text. The name bot now holds the word Byte.")
    m.assign("join", "text", '"Hi, " + bot', "With text, + joins the two pieces. The space after the comma stays in the greeting.")
    m.output("text", "The screen shows the greeting. The quotes in the code stay out of the message.")
    return m.finish(
        'Replace "Hi, " with "Go ". What prints?',
        ["GoByte", "Go Byte", "Byte Go"], 1,
        "Look closely at the space before the last quote.",
        'The space belongs to "Go ". Joining it with Byte gives "Go Byte".',
        ('"Hi, "', '"Go "'))


def gate():
    m = Lesson("The power gate", "Boolean logic", "Open a gate only if Byte meets both rules.")
    m.assign("start", "power", "4", "Byte has 4 units of power.")
    m.assign("key", "key", "True", "The key is present. A Boolean tracks a yes or no answer.", js_value="true")
    m.assign("gate", "gate", '"shut"', "The gate starts shut. It opens only if both checks pass.")
    m.line("test", "if power >= 4 and key:", "if (power >= 4 && key) {")
    names = '{"power": power, "key": key, "gate": gate}'
    m.execute(f"if check(power >= 4 and key, {names}):",
              f"if (check(power >= 4 && key, {names})) {{")
    m.notes["test"] = "Both checks pass. Byte has at least 4 power and the key, so the next line runs."
    m.assign("open", "gate", '"open"', "The word open replaces shut in gate.", inside=True)
    m.end_block()
    m.output("gate", "The screen shows the gate’s new state.")
    return m.finish(
        "Byte has the key but only 3 power. What prints?",
        ["open", "3", "shut"], 2,
        "Does 3 meet the minimum power of 4?",
        "Both rules must pass. With 3 power, Byte skips the line that opens the gate.",
        ("power = 4", "power = 3"))


def total():
    m = Lesson("Collect the cells", "For loops", "Add up the charge in Byte’s three cells.")
    m.assign("start", "pack", "[2, 1, 3]", "Each number tells us how much charge one cell holds.")
    m.assign("zero", "power", "0", "Start the running total at zero.")
    m.assign("cell", "cell", "0", "Make a place for the charge of the cell Byte is reading.")
    py, js = "for cell in pack:", "for (cell of pack) {"
    m.line("take", py, js)
    m.execute(py, js)
    m.snapshot("take", "Read the next cell. Its charge is {cell}. The total is still {power}.", inside=True)
    m.assign("add", "power", "power + cell", "Add {cell} to the running total. Byte now has {power} power.", inside=True)
    m.end_block()
    m.snapshot("done", "All three cells have been read. The loop finishes.", source="take")
    m.output("power", "The screen shows 6, the sum of 2, 1 and 3.")
    return m.finish(
        "What total would the pack [2, 1, 4] give Byte?",
        ["7", "4", "3"], 0,
        "Follow the running total from zero, one cell at a time.",
        "The total rises from 0 to 2, then 3, then 7.",
        ("[2, 1, 3]", "[2, 1, 4]"))


def bays():
    m = Lesson("Battery bays", "Key lookup", "Use a label to update one battery bay.")
    m.assign("start", "bay", '{"A": 3, "B": 2}', "The labels A and B are keys. Each key points to the number of cells in its bay.")
    m.assign("choose", "slot", '"B"', "Byte chooses B. The name slot holds that label.")
    m.assign("lookup", "count", 'bay[slot]', "Use the label in slot to look up bay B. It holds 2 cells.")
    m.assign("edit", "bay[slot]", "count - 1", "Byte takes one cell. Bay B now holds 1, while bay A still holds 3.")
    m.output("bay[slot]", "Look up the selected bay again. Its new count is 1.")
    return m.finish(
        'If slot is "A" instead, what prints?',
        ["1", "2", "3"], 1,
        "Look up A first, then remove one cell from that bay.",
        "Bay A starts with 3 cells. Byte takes 1, leaving 2.",
        ('slot = "B"', 'slot = "A"'))


def spend():
    m = Lesson("Plan a jump", "Two inputs", "Find the power left after Byte jumps.")
    py, js = "def spend(power, cost):", "function spend(power, cost) {"
    m.line("define", py, js)
    m.execute(py, js)
    m.snapshot("call", "The first input gives power its value of 5. The second gives cost its value of 2.",
               inside=True, extra=', {"locals": {"power": power, "cost": cost}}')
    m.line("return", "    return power - cost", "  return power - cost;")
    m.execute("    return finish(power - cost, power, cost)", "  return finish(power - cost, power, cost);")
    m.notes["return"] = "Subtract the jump cost from the starting power. The function sends 3 back."
    m.end_block()
    m.snapshot("define", "Define spend with two inputs. Its calculation waits until we call it.")
    m.line("call", "left = spend(5, 2)", "let left = spend(5, 2);")
    m.execute("left = spend(5, 2)", "let left = spend(5, 2);")
    m.names.append("left")
    m.snapshot("store", "Store the returned number in left. The two input names stay inside the function.", source="call")
    m.output("left", "The screen shows how much power Byte has left.")
    return m.finish(
        "What value would spend(8, 3) return?",
        ["11", "3", "5"], 2,
        "The first input is the starting power. The second is the jump cost.",
        "Byte starts with 8 power and spends 3 on the jump. That leaves 5.",
        ("spend(5, 2)", "spend(8, 3)"))


if __name__ == "__main__":
    missions = [greeting(), gate(), total(), bays(), spend()]
    for mission in missions:
        assert len(mission["title"]) <= 20 and len(mission["topic"]) <= 16
        assert len(mission["goal"]) <= 47 and len(mission["choices"]) == 3
    rows = [json.dumps(mission, separators=(",", ":"), ensure_ascii=False) for mission in missions]
    content = "const BUILDER = [\n  " + ",\n  ".join(rows) + "\n];\n"
    (Path(__file__).parent / "dist" / "builder.js").write_text(content, encoding="utf-8")
