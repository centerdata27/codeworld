# Codeworld

Step through Python and JavaScript, see changes to named values and earn a star for each of 20 missions. To play locally, open dist/index.html in a modern browser. All scripts, fonts and game art are local. No package install or account is required for a local copy.

## How the X-ray works

The first 19 missions replay snapshots from Python and Node. A snapshot records the source line in each language and the values after an instruction or at a decision. The game tracks named values, shared containers and selected function calls. It leaves out addresses and engine details. The animation illustrates effects of the program on the robot.

In the final project, players fill in three expressions in a template. The small evaluator in dist/rescue.js accepts whole numbers, selected variable names, addition, subtraction and simple comparisons. It runs ten built-in routes and traces the first failure or the first passing route. It never runs arbitrary input as a script.

Use Missions to choose any topic. The suggested path progresses from variables and loops through building programs, repairing code, recursive calls and algorithm challenges. The stars show what the player has completed on this browser. They do not certify programming proficiency.

## Star Hop

The Arcade opens on a set of six islands. Each has two predictions and a missing-number puzzle. Use 1, 2 or 3 to answer and the left and right arrows to step through the code. Each correct answer moves Byte. After three jumps, hatch a companion. A first mission star and a passing project unlock the other two friends. Select a companion in Crew. You can open any island at any time.

The puzzles in dist/jumps.js generate small programs and matching snapshots from the same numbers. Trying a wrong number generates a replay of that choice. Switching languages preserves the puzzle. Run `node test-jumps.cjs` to compare generated answers with Node and traced Python runs, including wrong edits. The island art is in dist/hop-scene.js, the crew in dist/crew-art.js and the controls in dist/arcade.js. Local progress uses codeworld.arcade.v1. Players without browser storage can still play within the current tab.

## Editing and testing

Use Python 3.10+ and Node 20+ to regenerate and test the examples. Each script writes a static lesson asset in dist. Run these commands from the project root.

```sh
python3 build_traces.py
python3 path_builder.py
python3 path_advanced.py
python3 path_expert.py
node verify.cjs
```

The generators instrument only the built-in lessons and compare Python and JavaScript steps. The verification script runs the original code in each language, checks every step points to a source line and tests the final project. Only use trusted sources with these developer scripts.

The main controls are in dist/game.js. The beginner explanations are in dist/lessons.js. The art is drawn by dist/landscape.js and dist/scene.js. The included font licenses are in dist/fonts.

## Projects

Open the Projects tab for six programming briefs and Free play. Each file starts blank. Run code executes the script as written, and Check tests also calls the named function once per input in a fresh namespace. Click any case to review that run. Replay or step through values, shared-object numbers, output, return values and error lines. Drafts and completion badges are separate for each language and stay in local storage when available.

Serve dist over HTTP for project execution. For file-based use, choose the standalone Offline edition with both runtimes inside. The small guided missions still work directly from dist/index.html.

The project studio loads only the selected runtime on demand. A sandboxed frame launches a disposable worker. Python uses CPython 3.13 via Pyodide with sys.settrace. JavaScript uses Acorn for instrumentation and runs in a QuickJS WebAssembly context. An individual run records up to 300 steps. Snapshots abbreviate long values and omit some variables. This is for short synchronous scripts, not web page APIs, external packages or interactive input.

The browser-ready worker bundles are already in dist/runners. To rebuild, run npm ci and then node build.cjs inside runtime. Run node runtime/verify.cjs from the root to check both workers with reference solutions, invalid code and loop limits. Reference solutions live outside the published static directory. Third-party notices are in dist/runners/notices.txt.

## Make an offline copy

From the project root, run `node make-offline.cjs` with Node 20 or newer. Open the resulting `Codeworld-Offline.html` in a modern browser. This single file includes the fonts, lessons, arcade, projects and both language engines. It works without a network connection.
