"""Trace Python lessons in an isolated CPython or Pyodide worker.

A trace hook observes a line *before* it runs. Hold that line until the
next line or the return event to show learners the changes it made.
The worker is responsible for isolation and a wall-clock timeout.
"""

from contextlib import redirect_stdout
import math
import sys
import types


class _StopTrace(BaseException):
    pass


class _Console:
    def __init__(self):
        self.text = ""

    def write(self, text):
        space = 2000 - len(self.text)
        self.text += text[:space]
        if len(text) > space:
            raise _StopTrace("Output reached 2,000 characters. Print fewer values and try again.")
        return len(text)

    def flush(self):
        pass


def _short(text, length=90):
    return text if len(text) <= length else text[:length - 1] + "…"


def _plain(value, *, result=False):
    """Take a bounded snapshot without invoking a learner's custom repr."""
    budget = 512 if result else 24
    limit = 128 if result else 10

    def visit(obj, level):
        nonlocal budget
        budget -= 1
        kind = type(obj)
        if obj is None or kind is bool:
            return obj
        if kind is int:
            if abs(obj) <= 9007199254740991:
                return obj
            return str(obj) if obj.bit_length() <= 256 else "<large integer>"
        if kind is float:
            return obj if math.isfinite(obj) else str(obj)
        if kind is str:
            return _short(obj, 2000 if result else 90)
        if level >= (6 if result else 3):
            return "…"
        if kind in (list, tuple, bytearray):
            items = []
            for item in obj:
                if len(items) >= limit or budget <= 0:
                    items.append("…")
                    break
                items.append(visit(item, level + 1))
            return items
        if kind in (dict, set, frozenset):
            parts = []
            for key in obj:
                if len(parts) >= limit or budget <= 1:
                    parts.append("…")
                    break
                part = repr(visit(key, level + 1))
                if kind is dict:
                    part += ": " + repr(visit(obj[key], level + 1))
                parts.append(part)
            return _short("{" + ", ".join(parts) + "}")
        if kind is range:
            return _short(str(obj))
        return "<" + _short(kind.__name__, 50) + ">"

    return visit(value, 0)


def _error_text(exc):
    if isinstance(exc, _StopTrace):
        return str(exc)
    try:
        detail = exc.msg if isinstance(exc, SyntaxError) else str(exc)
    except BaseException:
        detail = ""
    return _short(type(exc).__name__ + (": " + detail if detail else ""), 190)


def trace_code(source, harness=""):
    """Execute source, then optionally evaluate an untraced check expression."""
    console = _Console()
    steps, active, objects = [], {}, {}
    namespace = {"__name__": "__main__"}
    source_lines = source.splitlines()
    error = result = None
    previous = sys.gettrace()

    def snapshot(frame):
        # Show globals first. A local of the same name takes its place.
        names = {}
        pools = [frame.f_globals]
        if frame.f_locals is not frame.f_globals:
            pools.append(frame.f_locals)
        for pool in pools:
            for name, value in pool.items():
                if not isinstance(name, str) or name.startswith("__"):
                    continue
                names.pop(name, None)
                if type(value) not in (types.ModuleType, types.FunctionType,
                                       types.BuiltinFunctionType, type):
                    names[name] = value

        values, refs = {}, {}
        for key in list(names)[-8:]:
            value = names[key]
            name = _short(key, 50)
            values[name] = _plain(value)
            if type(value) in (list, dict, set, bytearray):
                identity = id(value)
                if identity not in objects:
                    # Keep the object alive so its ID cannot be reused during this run.
                    objects[identity] = (len(objects) + 1, value)
                refs[name] = objects[identity][0]
        return values, refs

    def describe(state, values, event, arg):
        if state["issue"] is not None:
            return _error_text(state["issue"])
        pos = state["line"] - 1
        line = source_lines[pos].strip() if 0 <= pos < len(source_lines) else ""
        if event == "return" and state["depth"] and (arg is not None or line.startswith("return")):
            return "Return " + _short(repr(_plain(arg)), 80) + "."
        if len(console.text) > state["printed"]:
            return "Print " + _short(repr(console.text[state["printed"]:].rstrip("\n")), 76) + "."
        before = state["values"]
        changes = [name for name in values if name not in before or
                   type(before[name]) is not type(values[name]) or before[name] != values[name]]
        if changes:
            name = changes[0]
            return _short(name + " is now " + repr(values[name]) + ".", 100)
        if line.startswith("def "):
            return "Define " + _short(line[4:].split("(")[0], 50) + " for later calls."
        if line.startswith(("if ", "elif ", "while ")):
            return "Check the condition to decide what runs next."
        if line.startswith("for "):
            return "Check for another item in the loop."
        if line.startswith("break"):
            return "Leave the loop."
        if line.startswith("continue"):
            return "Skip to the next loop check."
        return "Finish line " + str(state["line"]) + "."

    def observe(frame, event, arg):
        if frame.f_code.co_filename != "<learner>":
            return None
        if event == "call":
            caller = active.get(frame.f_back)
            depth = caller["depth"] + 1 if caller else int(frame.f_code.co_name != "<module>")
            if len(steps) + len(active) >= 300:
                raise _StopTrace("Reached 300 steps. Try a smaller input or check your loop.")
            active[frame] = dict(depth=depth, line=0, values={}, issue=None, printed=len(console.text))
            return observe

        state = active[frame]
        if event == "exception":
            state["issue"] = arg[1]
            inner = arg[2].tb_next if arg[2] is not None else None
            state["propagated"] = bool(inner and inner.tb_frame.f_code.co_filename == "<learner>")
            return observe
        if event not in ("line", "return"):
            return observe

        values, refs = snapshot(frame)
        # The same exception can unwind several frames. Keep its innermost line.
        if state["line"] and not state.get("propagated"):
            if len(steps) >= 300:
                raise _StopTrace("Reached 300 steps. Try a smaller input or check your loop.")
            steps.append(dict(line=state["line"], vars=values, depth=state["depth"],
                              note=describe(state, values, event, arg), output=console.text,
                              scope=_short(frame.f_code.co_name, 50), refs=refs))
        if event == "return":
            active.pop(frame)
        else:
            if len(steps) >= 300:
                raise _StopTrace("Reached 300 steps. Try a smaller input or check your loop.")
            state.update(line=frame.f_lineno, values=values, issue=None,
                         propagated=False, printed=len(console.text))
        return observe

    try:
        program = compile(source, "<learner>", "exec", dont_inherit=True)
        with redirect_stdout(console):
            try:
                sys.settrace(observe)
                exec(program, namespace)
                if harness.strip():
                    check = compile(harness, "<check>", "eval", dont_inherit=True)
                    result = _plain(eval(check, namespace), result=True)
            finally:
                sys.settrace(previous)
    except BaseException as exc:
        line = 0
        if isinstance(exc, SyntaxError) and exc.filename == "<learner>":
            line = exc.lineno or 0
        tb = exc.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == "<learner>":
                line = tb.tb_lineno
            tb = tb.tb_next
        error = {"line": line if 0 < line <= len(source_lines) else 0,
                 "message": _error_text(exc)}
    finally:
        active.clear()
        objects.clear()
    return dict(steps=steps, output=console.text, error=error, result=result)
