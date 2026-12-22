/* Run node test-jumps.cjs from the project root. Only executes the generated lessons. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const src = fs.readFileSync(path.join(__dirname, "dist/jumps.js"), "utf8");
const hopPuzzle = Function(src + "\nreturn hopPuzzle;")();

function runJS(lines) {
  const output = [];
  Function("console", lines.join("\n"))({log: n => output.push(n)});
  assert.equal(output.length, 1);
  return output[0];
}

function tryChoice(p, lang, choice) {
  const lines = p[lang].slice(), i = p.hole[lang] - 1;
  const pos = lines[i].lastIndexOf(p.hole.token);
  assert(pos >= 0);
  lines[i] = lines[i].slice(0, pos) + choice + lines[i].slice(pos + p.hole.token.length);
  return lines;
}

function checkShape(p) {
  assert.equal(p.choices.length, 3);
  assert.equal(new Set(p.choices).size, 3);
  assert(p.choices.every(s => typeof s === "string" && /^\d{1,2}$/.test(s)));
  assert([0, 1, 2].includes(p.answer));
  assert(p.py.length <= 5 && p.js.length <= 6);
  assert(p.py.concat(p.js).every(s => s.length <= 28));
  assert(p.hint.length < 100 && p.why.length < 100);
  assert(p.frames.length <= 9 && p.frames.length > 1);
  for (const f of p.frames) {
    const a = p.py[f.py - 1].trim(), b = p.js[f.js - 1].trim();
    const align = a.startsWith("def ") ? "function " :
                  a.startsWith("print(") ? "console.log(" : a.split(" ")[0];
    assert(b.replace(/^let /, "").startsWith(align), [a, b]);
    assert(f.note.length < 80 && !f.note.includes(";"));
    assert(Object.keys(f.vars).length <= 3);
    assert(Object.values(f.vars).every(x => ["string", "number", "boolean"].includes(typeof x)));
  }
  if (p.hole) {
    assert.equal(p.hole.token, p.choices[p.answer]);
    const target = Number(p.question.match(/print (\d+)\?/)[1]);
    assert.equal(p.frames.at(-1).out, target);
    for (const lang of ["py", "js"]) {
      assert(p[lang][p.hole[lang]-1].includes(p.hole.token));
    }
  } else {
    assert.equal(Number(p.choices[p.answer]), p.frames.at(-1).out);
  }
}

const cases = [];
for (let z = 0; z < 6; z++) {
  for (let j = 0; j < 3; j++) {
    const sources = new Set(), answers = new Set();
    for (let seed = 0; seed < 2048; seed++) {
      const p = hopPuzzle(z, j, seed);
      checkShape(p);
      sources.add(p.js.join("\n"));
      answers.add(p.answer);
    }
    assert(sources.size >= 3 && answers.size === 3);
    for (const seed of [...Array(32).keys(), 121, 1010, 31337, 99999]) {
      const p = hopPuzzle(z, j, seed);
      assert.deepEqual(p, hopPuzzle(z, j, seed));
      checkShape(p);
      const answer = runJS(p.js);
      assert.equal(p.frames.at(-1).out, answer);
      const alternatives = [];
      if (p.hole) {
        p.choices.forEach((choice, i) => {
          const trial = hopPuzzle(z, j, seed, Number(choice));
          const result = runJS(tryChoice(p, "js", choice));
          assert.equal(result === answer, i === p.answer);
          assert.deepEqual(trial.py, tryChoice(p, "py", choice));
          assert.deepEqual(trial.js, tryChoice(p, "js", choice));
          assert.equal(trial.frames.at(-1).out, result);
          cases.push({...trial, alternatives:[], expected:result});
          alternatives.push(tryChoice(p, "py", choice));
        });
      }
      cases.push({...p, alternatives, expected:answer});
    }
  }
}

// CPython reports each line just before executing it. At the next line or
// function return we can compare the values to the corresponding picture.
const python = String.raw`
import json, sys

def run(p, code, record):
    output, trace, pending = [], [], {}
    def capture(frame, number):
        env = {**frame.f_globals, **frame.f_locals}
        state = {k:str(v) if type(v) is list else v for k,v in env.items()
                 if not k.startswith("__") and not callable(v)}
        trace.append((number, state, output[0] if output else None))
    def observe(frame, event, arg):
        if frame.f_code.co_filename != "<puzzle>":
            return None
        if event == "call" and frame.f_code.co_name != "<module>":
            capture(frame, frame.f_back.f_lineno)
        if event in ("return", "line"):
            prev = pending.pop(frame, None)
            if prev:
                done = (code[prev-1].startswith("for ") and event == "line"
                        and not code[frame.f_lineno-1].startswith(" "))
                if not done:
                    capture(frame, prev)
            if event == "line":
                pending[frame] = frame.f_lineno
        return observe
    program = compile("\n".join(code), "<puzzle>", "exec")
    if record: sys.settrace(observe)
    try:
        exec(program, {"print":output.append})
    finally:
        sys.settrace(None)
    if record:
        expected = [(f["py"],f["vars"],f.get("out")) for f in p["frames"]]
        assert trace == expected, (code,trace,expected)
    assert len(output) == 1
    return output[0]

items=json.load(sys.stdin)
for p in items:
    assert run(p,p["py"],True) == p["expected"]
    for i, code in enumerate(p["alternatives"]):
        assert (run(p,code,False) == p["expected"]) == (p["answer"] == i)
print("Matched",len(items),"puzzles in CPython and Node, including all blank choices and traced Python values.")
`;
const check = spawnSync("python3", ["-B", "-c", python], {
  input: JSON.stringify(cases), encoding: "utf8", maxBuffer: 8e6
});
if (check.error) throw check.error;
assert.equal(check.status, 0, check.stderr);
process.stdout.write(check.stdout);
