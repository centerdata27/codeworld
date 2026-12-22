"""Run Codeworld's expert programs in Python and Node. Emit verified snapshots to expert.js."""
from copy import deepcopy
import json
from pathlib import Path
import subprocess


def puzzle(key, task, hint, wrong_python, wrong_js):
    return dict(key=key, task=task, hint=hint, wrongPy=wrong_python, wrongJs=wrong_js)


def mission(title, topic, goal, rows, test, choices, correct, hint, why, puzzles, expected):
    # In each row, the first two strings after the step ID are the actual source.
    # Blank Python rows align with JavaScript's closing braces.
    py, js = [], []
    line_numbers, notes = {}, {}
    python_run, node_run = [], []
    names = []
    for key, python_line, js_line, note, *declare in rows:
        if python_line:
            py.append(python_line)
        js.append(js_line)
        line_numbers[key] = dict(py=len(py), js=len(js))
        notes[key] = note
        names.extend(declare)
        # Explicitly select visible variable names so the snapshots contain only lesson data.
        values = '{' + ', '.join(f'"{k}": {k}' for k in names) + '}'
        for line, script, is_js in [(python_line, python_run, False), (js_line, node_run, True)]:
            if key == 'end_neighbors':
                # The end of the for block is the last, unsuccessful iterator check.
                if is_js:
                    script.extend([line, f'  record("neighbor", {values}, 0);'])
                else:
                    script.append(f'    record("neighbor", {values}, 0)')
                continue
            if not line:
                continue
            text = line.lstrip()
            indent = line[:len(line) - len(text)]
            pad = '  ' if is_js else '    '
            suffix = ';' if is_js else ''
            if text.startswith(('if ', 'while ')):
                # Evaluate the original test exactly once, including the final false check.
                word, condition = text.split(' ', 1)
                condition = condition[1:-3] if is_js else condition[:-1]
                call = f'check("{key}", {values}, {condition})'
                wrapped = f'{word} ({call}) {{' if is_js else f'{word} {call}:'
                script.append(indent + wrapped)
            elif key == 'neighbor':
                script.append(line)
                script.append(indent + pad + f'record("{key}", {values}, 1)' + suffix)
            else:
                script.append(line)
                if note:
                    script.append(indent + f'record("{key}", {values})' + suffix)

    steps = []
    printed = []

    def record(key, values, result=None):
        snapshot = dict(id=key, vars=deepcopy(values), out=printed[-1] if printed else None)
        if result is not None:
            snapshot['pass'] = bool(result)
        steps.append(snapshot)

    def check(key, values, condition):
        record(key, values, condition)
        return condition

    exec('\n'.join(python_run), dict(print=printed.append, record=record, check=check))
    node_header = """
const steps = [];
let output = null;
console.log = value => {output = value;};
function record(id, vars, result) {
  const step = {id, vars, out: output};
  if (result !== undefined) step.pass = Boolean(result);
  steps.push(JSON.stringify(step));
}
function check(id, vars, condition) {
  record(id, vars, condition);
  return condition;
}
"""
    node_footer = "process.stdout.write('[' + steps.join(',') + ']');"
    node_text = node_header + '\n'.join(node_run) + '\n' + node_footer
    observed = subprocess.check_output(['node'], input=node_text, text=True, timeout=4)
    assert json.loads(observed) == steps, title
    assert printed == [expected]
    # Verify that the uninstrumented code shown in the UI runs unchanged too.
    plain_python = []
    exec('\n'.join(py), dict(print=plain_python.append))
    plain_js = subprocess.check_output(['node'], input='\n'.join(js), text=True, timeout=4)
    assert plain_python == [expected] and plain_js == str(expected) + '\n'

    for step in steps:
        key = step['id']
        step.update(line_numbers[key])
        note = notes[key]
        step['note'] = note(step['vars'], step.get('pass')) if callable(note) else note
        assert len(step['note']) <= 110 and len(step['vars']) <= 5
    for item in puzzles:
        item.update(line_numbers[item.pop('key')])
        for code, lang, wrong in [(py, 'py', 'wrongPy'), (js, 'js', 'wrongJs')]:
            answer = code[item[lang] - 1]
            assert len(set(item[wrong] + [answer])) == 3
    assert len(title) <= 20 and len(topic) <= 20 and len(goal) <= 50
    assert len(py) <= 12 and len(js) <= 15
    assert choices[correct] and len(choices) == 3 and len(puzzles) == 2
    return dict(title=title, topic=topic, goal=goal, py=py, js=js, steps=steps,
                test=test, choices=choices, correct=correct, hint=hint, why=why, puzzle=puzzles)


def expert_path():
    search = mission(
        'Battery hunt', 'Binary search', 'Find the first cell with at least 8 units.',
        [
            ('start', 'cells = [2, 4, 8, 9, 12]', 'let cells = [2, 4, 8, 9, 12];',
             'Byte’s batteries are sorted by charge. Their positions run from 0 to 4.', 'cells'),
            ('low', 'lo = 0', 'let lo = 0;', 'Start at position 0. Every cell is still a candidate.', 'lo'),
            ('high', 'hi = len(cells)', 'let hi = cells.length;',
             'Set the upper limit to 5, one position past the last cell.', 'hi'),
            ('middle', 'mid = 0', 'let mid = 0;', 'Reserve a place for the middle position.', 'mid'),
            ('loop', 'while lo < hi:', 'while (lo < hi) {',
             lambda v, ok: f'Search positions {v["lo"]} through {v["hi"]-1}.' if ok else
             f'The limits meet at position {v["lo"]}. That is the first cell with enough charge.'),
            ('halve', '    mid = (lo + hi) // 2', '  mid = Math.floor((lo+hi)/2);',
             lambda v, ok: f'Round the average down to {v["mid"]}. The cell there holds {v["cells"][v["mid"]]} units.'),
            ('test', '    if cells[mid] < 8:', '  if (cells[mid] < 8) {',
             lambda v, ok: 'Too little charge. Every earlier cell also falls short.' if ok else
             'This cell qualifies. An earlier one might qualify too.'),
            ('right', '        lo = mid + 1', '    lo = mid + 1;',
             lambda v, ok: f'Skip the middle cell and all earlier ones. The new lower limit is {v["lo"]}.'),
            ('else', '    else:', '  } else {', None),
            ('left', '        hi = mid', '    hi = mid;',
             'Keep this position as a possible answer while checking earlier cells.'),
            ('end_if', '', '  }', None), ('end_loop', '', '}', None),
            ('print', 'print(cells[lo])', 'console.log(cells[lo]);',
             'The cell at position 2 holds 8 units. Print its charge.'),
        ],
        'If the 8-unit cell held 7 units instead, what would Byte print?',
        ['7', '9', '12'], 1, 'Read the sorted charges from left to right.',
        'The new charges are 2, 4, 7, 9 and 12. The first one that reaches 8 is 9.',
        [
            puzzle('test', 'When can Byte discard the middle cell and everything before it?',
                   'A cell with exactly 8 units still qualifies.',
                   ['    if cells[mid] <= 8:', '    if cells[mid] > 8:'],
                   ['  if (cells[mid] <= 8) {', '  if (cells[mid] > 8) {']),
            puzzle('left', 'Keep a qualifying middle position as the upper limit.',
                   'The middle cell could be the first one that works.',
                   ['        hi = mid - 1', '        hi = lo'],
                   ['    hi = mid - 1;', '    hi = lo;']),
        ], 8)

    window = mission(
        'Double charge', 'Sliding window', 'Find the strongest pair of neighboring cells.',
        [
            ('start', 'p = [4, 2, 5, 1, 3]', 'let p = [4, 2, 5, 1, 3];',
             'Byte can use two cells at a time. The cells must be next to each other.', 'p'),
            ('pair', 's = p[0] + p[1]', 'let s = p[0] + p[1];',
             'The first pair holds 4 + 2 = 6 units. Store its sum in s.', 's'),
            ('best', 'best = s', 'let best = s;', 'The only pair tested so far is the best one.', 'best'),
            ('index', 'i = 2', 'let i = 2;', 'Position 2 is the next cell to enter the pair.', 'i'),
            ('loop', 'while i < len(p):', 'while (i < p.length) {',
             lambda v, ok: f'Position {v["i"]} exists. Slide the pair right by one cell.' if ok else
             'Every neighboring pair has been tested.'),
            ('slide', '    s = s - p[i-2] + p[i]', '  s = s - p[i-2] + p[i];',
             lambda v, ok: f'Drop {v["p"][v["i"]-2]} and add {v["p"][v["i"]]}. The new pair holds {v["s"]} units.'),
            ('test', '    if s > best:', '  if (s > best) {',
             lambda v, ok: f'{v["s"]} beats the record of {v["best"]}.' if ok else
             f'{v["s"]} does not beat {v["best"]}. Skip the update.'),
            ('update', '        best = s', '    best = s;', 'Remember the new record of 7 units.'),
            ('end_if', '', '  }', None),
            ('next', '    i += 1', '  i += 1;', 'Move to the next incoming cell.'),
            ('end_loop', '', '}', None),
            ('print', 'print(best)', 'console.log(best);', 'The cells with 2 and 5 units make the strongest pair.'),
        ],
        'What would Byte print if the last cell held 8 units instead of 3?',
        ['7', '13', '9'], 2, 'The 8-unit cell can only pair with the 1-unit cell next to it.',
        'The last pair now holds 1 + 8 = 9, beating the previous best of 7.',
        [
            puzzle('slide', 'Slide the pair one cell right without adding a third cell.',
                   'Remove the value two places behind the incoming cell.',
                   ['    s = s - p[i-1] + p[i]', '    s = s + p[i]'],
                   ['  s = s - p[i-1] + p[i];', '  s = s + p[i];']),
            puzzle('test', 'When should Byte replace the strongest pair total?',
                   'Keep the larger sum.',
                   ['    if s < best:', '    if s == best:'],
                   ['  if (s < best) {', '  if (s === best) {']),
        ], 7)

    climb = mission(
        'Sky steps', 'Dynamic programming', 'Count routes up 4 steps using hops of 1 or 2.',
        [
            ('start', 'dp = [1, 1, 0, 0, 0]', 'let dp = [1, 1, 0, 0, 0];',
             'dp stores route counts. One way to stay at step 0 and one way to reach step 1.', 'dp'),
            ('index', 'i = 2', 'let i = 2;', 'Step 2 is the first step whose route count is unknown.', 'i'),
            ('loop', 'while i <= 4:', 'while (i <= 4) {',
             lambda v, ok: f'Count every route that ends on step {v["i"]}.' if ok else
             'Step 4 is complete. There is no need to count step 5.'),
            ('count', '    dp[i] = dp[i-1] + dp[i-2]', '  dp[i] = dp[i-1] + dp[i-2];',
             lambda v, ok: f'Last hop of 1 or 2? Add both route counts. {v["dp"][v["i"]-1]} + {v["dp"][v["i"]-2]} = {v["dp"][v["i"]]}.'),
            ('next', '    i += 1', '  i += 1;', 'Keep the counts already found and move up one step.'),
            ('end_loop', '', '}', None),
            ('print', 'print(dp[4])', 'console.log(dp[4]);', 'Byte can climb four steps in five different ways.'),
        ],
        'If the staircase extended to step 5, how many routes would reach it?',
        ['8', '5', '10'], 0, 'The last hop to step 5 must start on step 3 or 4.',
        'There are 3 routes to step 3 and 5 routes to step 4. Together they give 8 routes.',
        [
            puzzle('start', 'Give the first two positions their known route counts.',
                   'Doing nothing is one valid way to stay on step 0.',
                   ['dp = [0, 1, 0, 0, 0]', 'dp = [1, 2, 0, 0, 0]'],
                   ['let dp = [0, 1, 0, 0, 0];', 'let dp = [1, 2, 0, 0, 0];']),
            puzzle('count', 'Combine the counts from both possible last hops.',
                   'Each route comes from exactly one of the previous two steps.',
                   ['    dp[i] = dp[i-1] * dp[i-2]', '    dp[i] = dp[i-1] + 2'],
                   ['  dp[i] = dp[i-1] * dp[i-2];', '  dp[i] = dp[i-1] + 2;']),
        ], 5)

    relay = mission(
        'Signal relay', 'Breadth-first search', 'Find the fewest hops from relay 0 to relay 3.',
        [
            ('start', 'g = [[1,2], [3], [3], []]', 'let g = [[1,2],[3],[3],[]];',
             'Each list shows where a relay can send a signal. Relay 0 connects to 1 and 2.', 'g'),
            ('distance', 'd = [0, -1, -1, -1]', 'let d = [0, -1, -1, -1];',
             'Relay 0 needs zero hops. A distance of −1 means Byte has not reached that relay yet.', 'd'),
            ('queue', 'q = [0]', 'let q = [0];', 'Start the queue with relay 0. The first to enter is the first to leave.', 'q'),
            ('pair', 'u, v = -1, -1', 'let u = -1, v = -1;',
             'Use u for the current relay and v for a neighbor. Neither has been chosen yet.', 'u', 'v'),
            ('loop', 'while len(q) > 0:', 'while (q.length > 0) {',
             lambda v, ok: f'Relay {v["q"][0]} is waiting at the front of the queue.' if ok else
             'The queue is empty. All reachable relays have been checked.'),
            ('visit', '    u = q.pop(0)', '  u = q.shift();',
             lambda v, ok: f'Remove relay {v["u"]} from the front. Check its outgoing links.'),
            ('neighbor', '    for v in g[u]:', '  for (v of g[u]) {',
             lambda v, ok: f'Follow the link from relay {v["u"]} to relay {v["v"]}.' if ok else
             f'No more outgoing links to check for relay {v["u"]}.'),
            ('test', '        if d[v] == -1:', '    if (d[v] === -1) {',
             lambda v, ok: f'Relay {v["v"]} is new. Record its distance.' if ok else
             f'Relay {v["v"]} is already marked. Skip it so Byte only visits each relay once.'),
            ('mark', '            d[v] = d[u] + 1', '      d[v] = d[u] + 1;',
             lambda v, ok: f'One more hop reaches relay {v["v"]}. Store {v["d"][v["u"]]} + 1 = {v["d"][v["v"]]}.'),
            ('enqueue', '            q.append(v)', '      q.push(v);',
             lambda v, ok: f'Send relay {v["v"]} to the back of the queue. Earlier arrivals go first.'),
            ('end_if', '', '    }', None),
            ('end_neighbors', '', '  }', None),
            ('end_loop', '', '}', None),
            ('print', 'print(d[3])', 'console.log(d[3]);',
             'The shortest route takes 2 hops. Byte can go through relay 1 or relay 2.'),
        ],
        'Why does Byte skip relay 3 when relay 2 finds it again?',
        ['Relay 2 has no links', 'Relay 3 already has a distance', 'The queue is full'], 1,
        'Look at d[3] when Byte follows the second link to relay 3.',
        'The queue visits relays in order of distance. The first visit already found the fewest hops.',
        [
            puzzle('visit', 'Remove the relay that has waited the longest.',
                   'Read and remove the first item in the queue.',
                   ['    u = q.pop()', '    u = q[0]'],
                   ['  u = q.pop();', '  u = q[0];']),
            puzzle('test', 'Only record a distance for a relay that is still unseen.',
                   'An unseen relay starts with a distance of −1.',
                   ['        if d[v] == 0:', '        if d[v] > -1:'],
                   ['    if (d[v] === 0) {', '    if (d[v] > -1) {']),
        ], 2)
    return [search, window, climb, relay]


if __name__ == '__main__':
    path = expert_path()
    content = 'const EXPERT = ' + json.dumps(path, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (Path(__file__).parent / 'dist' / 'expert.js').write_text(content, encoding='utf-8')
