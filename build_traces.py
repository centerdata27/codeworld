"""Run the five lessons in Python and Node. Run python3 build_traces.py to rebuild."""

import json
import subprocess
from copy import deepcopy
from pathlib import Path


def lesson(number, n):
    """Each row pairs one step name with the two lines shown to the player."""
    rows = []
    add = lambda name, py, js: rows.append((name, py, js))
    output = "power"

    if number == 1:
        add("start", "power = 2", "let power = 2;")
        add("boost", f"boost = {n}", f"let boost = {n};")
        add("add", "power = power + boost", "power = power + boost;")
    elif number == 2:
        add("start", "power = 2", "let power = 2;")
        add("add", f"power = power + {n}", f"power = power + {n};")
        add("test", "if power >= 5:", "if (power >= 5) {")
        add("spend", "    power = power - 1", "  power = power - 1;")
        add("end", "", "}")
    elif number == 3:
        add("start", "power = 0", "let power = 0;")
        add("test", f"while power < {n}:", f"while (power < {n}) {{")
        add("add", "    power = power + 1", "  power = power + 1;")
        add("end", "", "}")
    elif number == 4:
        add("start", "pack = [1, 2]", "let pack = [1, 2];")
        add("alias", "backup = pack", "let backup = pack;")
        add("edit", f"backup[0] = {n}", f"backup[0] = {n};")
        output = "pack[0]"
    elif number == 5:
        add("define", "def charge(x):", "function charge(x) {")
        add("local", f"    result = x + {n}", f"  let result = x + {n};")
        add("return", "    return result", "  return result;")
        add("end", "", "}")
        add("start", "power = 2", "let power = 2;")
        add("call", "power = charge(power)", "power = charge(power);")
    else:
        raise ValueError(number)

    add("print", f"print({output})", f"console.log({output});")
    return rows


def instrument(rows, js):
    """Keep the display text clean. Only the executed copy gets recording calls."""
    source, run, lines = [], [], {}
    names = []

    def scope(keys):
        # The same dictionary literal works in Python and JavaScript.
        return "{" + ", ".join(f'"{k}": {k}' for k in keys) + "}"

    def record(step, local=()):
        call = f'record("{step}", {scope(names)}, {scope(local)})'
        run.append(indent + call + (";" if js else ""))

    for step, py_line, js_line in rows:
        line = js_line if js else py_line
        indent = line[:len(line) - len(line.lstrip())]
        if line:
            source.append(line)
            lines[step] = len(source)

        if step == "test":
            # Wrapping the condition captures every check, even the last false one.
            word, condition = line.split(" ", 1)
            condition = condition[1:-3] if js else condition[:-1]
            check = f'check({condition}, {scope(names)})'
            run.append(f"{word} ({check}) {{" if js else f"{word} {check}:")
        elif step == "define":
            run.append(line)
            # Executed only when the player reaches the function call.
            pad = "  " if js else "    "
            run.append(pad + 'record("call", {"power": power}, {"x": x})' + (";" if js else ""))
        elif step == "local":
            run.append(line)
            run.append(indent + 'record("local", {"power": power}, {"x": x, "result": result})' + (";" if js else ""))
        elif step == "return":
            # Record the value crossing the function boundary before it is stored.
            run.append(indent + 'return finish(result, {"power": power}, {"x": x, "result": result})' + (";" if js else ""))
        elif step == "end":
            if js:
                run.append(line)
            if "define" in lines:
                record("define")
        else:
            run.append(line)
            if step in ("start", "boost", "alias"):
                names.append(py_line.split()[0])
            if step == "call":
                lines["store"] = lines["call"]
                step = "store"
            record(step)
    return source, lines, "\n".join(run)


def run_python(program):
    steps, printed = [], []

    def record(step, values, local, **extra):
        if "backup" in values:
            assert values["backup"] is values["pack"]
        event = dict(id=step, vars=values, out=printed[-1] if printed else None, **extra)
        if local:
            event["locals"] = local
        # A later edit to the shared list must not change earlier pictures.
        steps.append(deepcopy(event))

    def check(value, values):
        record("test", values, {}, **{"pass": value})
        return value

    def finish(value, values, local):
        record("return", values, local, returned=value)
        return value

    # Run only the built-in lesson text. Capture print the way a console would.
    exec(program, dict(record=record, check=check, finish=finish, print=printed.append))
    assert len(printed) == 1
    return steps


NODE = """
const steps = [];
const printed = [];
console.log = value => printed.push(value);
function record(id, vars, local, extra = {}) {
  if ('backup' in vars && vars.backup !== vars.pack) throw Error('Lost list identity');
  const event = {id, vars, out: printed[0] ?? null, ...extra};
  if (Object.keys(local).length) event.locals = local;
  steps.push(JSON.stringify(event));
}
function check(value, vars) {
  record('test', vars, {}, {pass: value});
  return value;
}
function finish(value, vars, local) {
  record('return', vars, local, {returned: value});
  return value;
}
"""


def run_node(program):
    footer = """
if (printed.length !== 1) throw Error('Expected exactly one output');
process.stdout.write('[' + steps.join(',') + ']');
"""
    result = subprocess.run(["node"], input=NODE + program + footer,
                            text=True, capture_output=True, check=True)
    return json.loads(result.stdout)


def variant(number, n):
    rows = lesson(number, n)
    py, py_lines, python_run = instrument(rows, False)
    js, js_lines, js_run = instrument(rows, True)
    steps = run_python(python_run)
    other = run_node(js_run)
    assert json.dumps(steps, sort_keys=True) == json.dumps(other, sort_keys=True)
    for step in steps:
        step["py"] = py_lines[step["id"]]
        step["js"] = js_lines[step["id"]]

    ids = [step["id"] for step in steps]
    expected = {
        1: ["start", "boost", "add", "print"],
        2: ["start", "add", "test"] + (["spend"] if n == 3 else []) + ["print"],
        3: ["start"] + ["test", "add"] * n + ["test", "print"],
        4: ["start", "alias", "edit", "print"],
        5: ["define", "start", "call", "local", "return", "store", "print"],
    }
    assert ids == expected[number]
    assert all(step["out"] is None for step in steps[:-1])
    assert steps[-1]["out"] == [2+n, 2+n-(n == 3), n, n, 2+n][number-1]
    return dict(n=n, py=py, js=js, steps=steps)


if __name__ == "__main__":
    missions = []
    for number in range(1, 6):
        choices = range(2, 6) if number in (3, 4) else range(1, 4)
        variants = [json.dumps(variant(number, n), separators=(",", ":")) for n in choices]
        missions.append("  [\n    " + ",\n    ".join(variants) + "\n  ]")
    content = "const TRACES = [\n" + ",\n".join(missions) + "\n];\n"
    (Path(__file__).parent / "dist" / "traces.js").write_text(content, encoding="utf-8")
