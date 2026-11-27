'use strict';
// Build step for the AgentViz demo (run with Node, not in the browser):
//   node demos/agentviz/build/record.cjs /path/to/agentviz-checkout
// 1. Writes a SYNTHETIC Claude Code session (a main transcript plus three subagent transcripts) into a new
//    temporary folder, a few records at a time, as a session would grow on disk.
// 2. Runs the extension's REAL host code (src/extension.js with src/sessions.js, src/transcript.js and
//    src/detail.js) against that folder, through the repo's own VS Code stand-in (test/resilience-fixture.js
//    realHost), and records every message the host posts to the webview after each pass.
// 3. Asks the host for the details of every recorded call (the same {type:'detail'} message the page sends on a
//    click) and records the answers.
// 4. Wraps the extension's unmodified view files (media/view.js, media/app.js, media/style.css) as script files.
// Every title, path, ID, command and output below is invented. No real transcript is read: both source settings
// point at the temporary folder and the host's home folder is replaced by one that does not exist.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REPO = path.resolve(process.argv[2] || '/home/user/agentviz');
const OUT = path.resolve(__dirname, '..');
const fx = require(path.join(REPO, 'test', 'resilience-fixture.js'));

const MAIN = '7e3a91c2-5b0d-4f6e-9a12-0c4d8e2f1b37';
const EXPLORE = 'a1f0c3d2e4b5a6978';
const CHECKER = 'b2e1d4c3f5a6b7089';
const TESTER = 'c3d2e5f4a6b7c8190';
const CWD = '/work/example-notes';
const MODEL = 'synthetic-model';
const STEP = 15000;            // virtual time between two recorded host passes
const LENGTH = 14.5 * 60000;    // virtual length of the session

const T0 = Math.floor((Date.now() - 40 * 60000) / 1000) * 1000;
const stamp = s => new Date(T0 + s * 1000).toISOString();
let uuidCount = 0;
const uuid = () => `0000${(++uuidCount).toString(16).padStart(4, '0')}-5e5e-4a5a-8b5b-${(uuidCount * 7919).toString(16).padStart(12, '0')}`;

// ---- The synthetic transcripts ----------------------------------------------------------------------------
// Each entry: [seconds from start, record]. Records are written once their time has come.
const streams = { main: [], [EXPLORE]: [], [CHECKER]: [], [TESTER]: [] };
let tokens = 18000;
function usage() { tokens += 900 + (tokens % 700); return { input_tokens: 6, cache_read_input_tokens: tokens, cache_creation_input_tokens: 420, output_tokens: 180 + (tokens % 240) }; }
const own = agent => agent === 'main' ? {} : { agentId: agent };
let callCount = 0;
function prompt(agent, s, text) {
  streams[agent].push([s, { type: 'user', timestamp: stamp(s), uuid: uuid(), sessionId: MAIN, ...own(agent), cwd: CWD, message: { role: 'user', content: text } }]);
}
// One tool call and (optionally) its result `took` seconds later. Returns the call ID.
function call(agent, s, name, input, { say = '', output = 'ok', failed = false, took = 3, result = undefined } = {}) {
  const id = `toolu_${agent === 'main' ? 'm' : agent.slice(0, 3)}${String(++callCount).padStart(3, '0')}example`;
  const content = [];
  if (say) content.push({ type: 'text', text: say });
  content.push({ type: 'tool_use', id, name, input });
  streams[agent].push([s, { type: 'assistant', timestamp: stamp(s), uuid: uuid(), sessionId: MAIN, ...own(agent), cwd: CWD, message: { model: MODEL, role: 'assistant', content, usage: usage() } }]);
  if (took !== null) streams[agent].push([s + took, { type: 'user', timestamp: stamp(s + took), uuid: uuid(), sessionId: MAIN, ...own(agent), cwd: CWD,
    ...(result ? { toolUseResult: result } : {}), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: output, is_error: failed }] } }]);
  return id;
}
function say(agent, s, text, end = false) {
  streams[agent].push([s, { type: 'assistant', timestamp: stamp(s), uuid: uuid(), sessionId: MAIN, ...own(agent), cwd: CWD, message: { model: MODEL, role: 'assistant', content: [{ type: 'text', text }], usage: usage(), ...(end ? { stop_reason: 'end_turn' } : {}) } }]);
}
function notify(s, agent, status, summary) {
  streams.main.push([s, { type: 'user', timestamp: stamp(s), uuid: uuid(), sessionId: MAIN, cwd: CWD, message: { role: 'user', content: `<task-notification><task-id>${agent}</task-id><status>${status}</status><summary>${summary}</summary></task-notification>` } }]);
}
const todos = rows => ({ todos: rows.map(([status, content]) => ({ content, status, activeForm: content })) });
const F = name => `${CWD}/${name}`;
const parserSource = 'export function parseNote(text) {\n  const lines = text.split("\\n");\n  lines.pop();\n  return lines.map(line => line.trim());\n}\n';
const failingTests = '> example-notes@0.1.0 test\n> node --test\n\n✔ parses a title line (2 ms)\n✔ keeps blank lines (1 ms)\n✖ keeps the last line without a trailing newline (3 ms)\n  AssertionError: expected 3 lines, got 2\n\nℹ tests 14  ℹ pass 13  ℹ fail 1';
const passingTests = '> example-notes@0.1.0 test\n> node --test\n\n✔ parses a title line (2 ms)\n✔ keeps blank lines (1 ms)\n✔ keeps the last line without a trailing newline (1 ms)\n\nℹ tests 15  ℹ pass 15  ℹ fail 0';

// Turn 1: find the cause, fix it, test it.
prompt('main', 0, 'Example task: the note parser in example-notes drops the last line of a note when the file has no trailing newline. Find the cause, fix it, add a regression test and run the suite.');
call('main', 6, 'TodoWrite', todos([['in_progress', 'Find where notes are parsed'], ['pending', 'Fix the last-line bug'], ['pending', 'Add a regression test'], ['pending', 'Run the test suite'], ['pending', 'Update the changelog']]), { say: 'I will start by finding where notes are parsed.', output: 'Todos have been modified successfully.', took: 1 });
call('main', 14, 'Glob', { pattern: 'src/**/*.js' }, { output: 'src/parser.js\nsrc/notes.js\nsrc/export.js\nsrc/import.js\nsrc/cli.js' });
call('main', 26, 'Grep', { pattern: 'parseNote', path: 'src' }, { output: 'src/parser.js:1: export function parseNote(text) {\nsrc/notes.js:12: const body = parseNote(raw);\nsrc/import.js:31: notes.push(parseNote(entry));' });
call('main', 40, 'Read', { file_path: F('src/parser.js') }, { output: parserSource });
call('main', 55, 'Read', { file_path: F('src/notes.js') }, { output: 'import { parseNote } from "./parser.js";\n\nexport function loadNote(raw) {\n  const body = parseNote(raw);\n  return { title: body[0], lines: body.slice(1) };\n}\n' });
call('main', 70, 'Agent', { description: 'Find other callers of parseNote', prompt: 'Example subtask: list every caller of parseNote and say whether any relies on the last line being dropped.', subagent_type: 'Explore', run_in_background: true },
  { say: 'The parser always pops the last element. Before changing it I will have a subagent check the other callers.', output: 'Async agent launched.', took: 1, result: { status: 'async_launched', isAsync: true, agentId: EXPLORE } });
call('main', 88, 'Read', { file_path: F('test/parser.test.js') }, { output: 'import test from "node:test";\nimport assert from "node:assert";\nimport { parseNote } from "../src/parser.js";\n\ntest("parses a title line", () => {\n  assert.deepEqual(parseNote("Title\\n"), ["Title"]);\n});\n' });
call('main', 104, 'WebFetch', { url: 'https://example.org/docs/line-endings', prompt: 'How should a trailing newline be treated?' }, { output: 'Example page: a final line without a newline is still a line. A trailing newline does not add an empty line.', took: 4 });
call('main', 122, 'TodoWrite', todos([['completed', 'Find where notes are parsed'], ['in_progress', 'Fix the last-line bug'], ['pending', 'Add a regression test'], ['pending', 'Run the test suite'], ['pending', 'Update the changelog']]), { output: 'Todos have been modified successfully.', took: 1 });
call('main', 136, 'Edit', { file_path: F('src/parser.js'), old_string: '  lines.pop();\n', new_string: '  if (lines.at(-1) === "") lines.pop();\n' }, { say: 'Cause found: `lines.pop()` removes the last line even when it holds text. Only drop it when it is empty.', output: 'The file src/parser.js has been updated.' });
call('main', 160, 'Edit', { file_path: F('test/parser.test.js'), old_string: '});\n', new_string: '});\n\ntest("keeps the last line without a trailing newline", () => {\n  assert.deepEqual(parseNote("Title\\nfirst\\nlast"), ["Title", "first", "last"]);\n});\n' }, { output: 'The file test/parser.test.js has been updated.' });
call('main', 184, 'Bash', { command: 'npm test', description: 'Run the test suite' }, { output: failingTests, failed: true, took: 9 });
call('main', 205, 'Read', { file_path: F('src/parser.js') }, { say: 'One test still fails. Looking at the parser again.', output: 'export function parseNote(text) {\n  const lines = text.split("\\n");\n  if (lines.at(-1) === "") lines.pop();\n  return lines.map(line => line.trim());\n}\n' });
call('main', 222, 'Edit', { file_path: F('src/parser.js'), old_string: 'text.split("\\n")', new_string: 'String(text).split("\\n")' }, { say: 'The failing case passes a Buffer from the importer; coerce it to text first.', output: 'The file src/parser.js has been updated.' });
call('main', 246, 'Bash', { command: 'npm test', description: 'Run the test suite' }, { output: passingTests, took: 8 });
call('main', 268, 'TodoWrite', todos([['completed', 'Find where notes are parsed'], ['completed', 'Fix the last-line bug'], ['completed', 'Add a regression test'], ['in_progress', 'Run the test suite'], ['pending', 'Update the changelog']]), { output: 'Todos have been modified successfully.', took: 1 });
call('main', 282, 'Agent', { description: 'Run the full suite on every fixture', prompt: 'Example subtask: run the whole test suite against every fixture note and report failures.', subagent_type: 'test-runner', run_in_background: true },
  { say: 'Handing the full fixture run to a test-runner subagent while I update the changelog.', output: 'Async agent launched.', took: 1, result: { status: 'async_launched', isAsync: true, agentId: TESTER } });
call('main', 300, 'Read', { file_path: F('CHANGELOG.md') }, { output: '# Changelog\n\n## 0.1.0\n- First example release.\n' });
call('main', 318, 'Edit', { file_path: F('CHANGELOG.md'), old_string: '# Changelog\n', new_string: '# Changelog\n\n## Unreleased\n- Keep the last line of a note that has no trailing newline.\n' }, { output: 'The file CHANGELOG.md has been updated.' });
notify(352, EXPLORE, 'completed', 'Two callers, neither relies on the dropped line.');
call('main', 366, 'Bash', { command: 'npm run build', description: 'Build the package' }, { output: '> example-notes@0.1.0 build\n> node build.js\n\nwrote dist/example-notes.js (14.2 kB)', took: 6 });
call('main', 392, 'Read', { file_path: F('src/import.js') }, { say: 'The explorer found two callers; checking the importer it flagged.', output: 'import { parseNote } from "./parser.js";\n\nexport function importAll(entries) {\n  const notes = [];\n  for (const entry of entries) notes.push(parseNote(entry));\n  return notes;\n}\n' });
call('main', 414, 'Edit', { file_path: F('src/import.js'), old_string: 'parseNote(entry)', new_string: 'parseNote(entry.toString("utf8"))' }, { output: 'The file src/import.js has been updated.' });
notify(470, TESTER, 'completed', 'All 15 tests pass on 9 fixture notes.');
call('main', 482, 'TodoWrite', todos([['completed', 'Find where notes are parsed'], ['completed', 'Fix the last-line bug'], ['completed', 'Add a regression test'], ['completed', 'Run the test suite'], ['in_progress', 'Update the changelog']]), { output: 'Todos have been modified successfully.', took: 1 });
say('main', 500, 'Fixed: the parser dropped the last line unconditionally. It now drops only an empty final line, a regression test covers it, and the full suite passes.', true);

// Turn 2: a follow-up prompt about Windows line endings.
prompt('main', 590, 'Example follow-up: do the same for Windows line endings (\\r\\n), please.');
call('main', 598, 'TodoWrite', todos([['completed', 'Find where notes are parsed'], ['completed', 'Fix the last-line bug'], ['completed', 'Add a regression test'], ['completed', 'Run the test suite'], ['completed', 'Update the changelog'], ['in_progress', 'Handle Windows line endings'], ['pending', 'Test Windows line endings']]), { output: 'Todos have been modified successfully.', took: 1 });
call('main', 612, 'Grep', { pattern: '\\\\r', path: 'src' }, { output: 'No matches found' });
call('main', 628, 'Read', { file_path: F('src/parser.js') }, { output: 'export function parseNote(text) {\n  const lines = String(text).split("\\n");\n  if (lines.at(-1) === "") lines.pop();\n  return lines.map(line => line.trim());\n}\n' });
call('main', 646, 'Edit', { file_path: F('src/parser.js'), old_string: 'split("\\n")', new_string: 'split(/\\r?\\n/)' }, { say: 'Split on an optional carriage return as well.', output: 'The file src/parser.js has been updated.' });
call('main', 668, 'Edit', { file_path: F('test/parser.test.js'), old_string: '});\n', new_string: '});\n\ntest("handles Windows line endings", () => {\n  assert.deepEqual(parseNote("Title\\r\\nlast"), ["Title", "last"]);\n});\n' }, { output: 'The file test/parser.test.js has been updated.' });
call('main', 690, 'Bash', { command: 'npm test', description: 'Run the test suite' }, { output: passingTests.replace('15', '16').replace('pass 15', 'pass 16'), took: 8 });
call('main', 712, 'Bash', { command: 'git diff --stat', description: 'Summarise the change' }, { output: ' CHANGELOG.md         |  3 +++\n src/import.js        |  2 +-\n src/parser.js        |  4 ++--\n test/parser.test.js  |  8 ++++++++\n 4 files changed, 14 insertions(+), 3 deletions(-)' });
call('main', 730, 'Edit', { file_path: F('CHANGELOG.md'), old_string: 'newline.\n', new_string: 'newline.\n- Accept Windows line endings.\n' }, { output: 'The file CHANGELOG.md has been updated.' });
call('main', 748, 'TodoWrite', todos([['completed', 'Find where notes are parsed'], ['completed', 'Fix the last-line bug'], ['completed', 'Add a regression test'], ['completed', 'Run the test suite'], ['completed', 'Update the changelog'], ['completed', 'Handle Windows line endings'], ['in_progress', 'Test Windows line endings']]), { output: 'Todos have been modified successfully.', took: 1 });
call('main', 770, 'Bash', { command: 'npm test -- --test-name-pattern=Windows', description: 'Run the new test only' }, { output: '✔ handles Windows line endings (1 ms)\nℹ tests 1  ℹ pass 1  ℹ fail 0', took: 4 });
call('main', 792, 'Bash', { command: 'npm run build', description: 'Build the package' }, { output: '> example-notes@0.1.0 build\n> node build.js\n\nwrote dist/example-notes.js (14.3 kB)', took: 6 });
call('main', 812, 'TodoWrite', todos([['completed', 'Find where notes are parsed'], ['completed', 'Fix the last-line bug'], ['completed', 'Add a regression test'], ['completed', 'Run the test suite'], ['completed', 'Update the changelog'], ['completed', 'Handle Windows line endings'], ['completed', 'Test Windows line endings']]), { output: 'Todos have been modified successfully.', took: 1 });
say('main', 830, 'Done: Windows line endings are handled, covered by a test, and the build passes.', true);

// Subagent: Explore (background), which starts a Checker of its own that fails.
prompt(EXPLORE, 72, 'Example subtask: list every caller of parseNote and say whether any relies on the last line being dropped.');
call(EXPLORE, 80, 'Grep', { pattern: 'parseNote\\(', path: '.' }, { output: 'src/notes.js:12\nsrc/import.js:31\ntest/parser.test.js:6' });
call(EXPLORE, 104, 'Read', { file_path: F('src/import.js') }, { output: 'export function importAll(entries) { /* example */ }' });
call(EXPLORE, 130, 'Read', { file_path: F('src/export.js') }, { output: 'export function exportNote(note) { /* example */ }' });
call(EXPLORE, 150, 'Agent', { description: 'Check the importer fixture', prompt: 'Example subtask: run the importer test on the fixture notes.', subagent_type: 'Checker' },
  { output: 'Agent failed: the importer test could not load fixtures/broken.note', failed: true, took: 75, result: { status: 'failed', agentId: CHECKER } });
call(EXPLORE, 250, 'Read', { file_path: F('fixtures/broken.note') }, { output: '(binary example fixture)' });
call(EXPLORE, 290, 'Glob', { pattern: 'fixtures/*.note' }, { output: 'fixtures/a.note\nfixtures/b.note\nfixtures/broken.note' });
say(EXPLORE, 340, 'Two callers. Neither relies on the dropped line; the importer passes a Buffer, so coerce to text.', true);
// Subagent of the subagent: Checker.
prompt(CHECKER, 154, 'Example subtask: run the importer test on the fixture notes.');
call(CHECKER, 162, 'Bash', { command: 'npm test -- test/import.test.js', description: 'Run the importer test' }, { output: '✖ imports fixtures (4 ms)\n  Error: ENOENT fixtures/broken.note', failed: true, took: 6 });
call(CHECKER, 190, 'Read', { file_path: F('test/import.test.js') }, { output: 'test("imports fixtures", ...)' });
call(CHECKER, 212, 'Bash', { command: 'npm test -- test/import.test.js', description: 'Run the importer test again' }, { output: '✖ imports fixtures (3 ms)\n  Error: ENOENT fixtures/broken.note', failed: true, took: 6 });
// Subagent: Test runner (background).
prompt(TESTER, 284, 'Example subtask: run the whole test suite against every fixture note and report failures.');
call(TESTER, 294, 'Glob', { pattern: 'fixtures/*.note' }, { output: 'fixtures/a.note\nfixtures/b.note\nfixtures/broken.note' });
call(TESTER, 316, 'Read', { file_path: F('test/notes.test.js') }, { output: 'test("loads notes", ...)' });
call(TESTER, 340, 'Bash', { command: 'npm test', description: 'Run the suite' }, { output: failingTests.replace('last line', 'broken fixture'), failed: true, took: 9 });
call(TESTER, 372, 'Edit', { file_path: F('test/notes.test.js'), old_string: 'fixtures/broken.note', new_string: 'fixtures/b.note' }, { output: 'The file test/notes.test.js has been updated.' });
call(TESTER, 400, 'Bash', { command: 'npm test', description: 'Run the suite again' }, { output: passingTests, took: 9 });
call(TESTER, 430, 'Bash', { command: 'npm run build', description: 'Build the package' }, { output: 'wrote dist/example-notes.js (14.2 kB)', took: 6 });
say(TESTER, 462, 'All 15 tests pass on 9 fixture notes.', true);

// ---- Writing the folder as the session grows ------------------------------------------------------------
const run = fs.mkdtempSync(path.join(os.tmpdir(), 'agentviz-demo-'));
const source = path.join(run, 'source');
const project = path.join(source, 'projects', 'example-notes');
fs.mkdirSync(path.join(source, 'sessions'), { recursive: true }); // an empty Codex folder, so the host reports no missing source
const files = {
  main: path.join(project, `${MAIN}.jsonl`),
  [EXPLORE]: path.join(project, MAIN, 'subagents', `agent-${EXPLORE}.jsonl`),
  [CHECKER]: path.join(project, MAIN, 'subagents', `agent-${CHECKER}.jsonl`),
  [TESTER]: path.join(project, MAIN, 'subagents', `agent-${TESTER}.jsonl`)
};
const metas = {
  [EXPLORE]: { agentType: 'Explore', toolUseId: streams.main.find(([, r]) => r.message?.content?.[1]?.input?.subagent_type === 'Explore')[1].message.content[1].id, finished: false },
  [CHECKER]: { agentType: 'Checker', toolUseId: streams[EXPLORE].find(([, r]) => r.message?.content?.[0]?.input?.subagent_type === 'Checker')[1].message.content[0].id, parentAgentId: EXPLORE, finished: false },
  [TESTER]: { agentType: 'test-runner', toolUseId: streams.main.find(([, r]) => r.message?.content?.[1]?.input?.subagent_type === 'test-runner')[1].message.content[1].id, finished: false }
};
for (const list of Object.values(streams)) list.sort((a, b) => a[0] - b[0]);
const written = Object.fromEntries(Object.keys(streams).map(key => [key, 0]));
function writeUntil(seconds) {
  for (const [key, list] of Object.entries(streams)) {
    let text = '';
    while (written[key] < list.length && list[written[key]][0] <= seconds) text += JSON.stringify(list[written[key]++][1]) + '\n';
    if (!text) continue;
    fs.mkdirSync(path.dirname(files[key]), { recursive: true });
    const first = !fs.existsSync(files[key]);
    if (first && key === 'main') text = JSON.stringify({ type: 'custom-title', customTitle: 'Fix the note parser (example)', sessionId: MAIN }) + '\n' + text;
    fs.appendFileSync(files[key], text);
    if (key !== 'main' && first) fs.writeFileSync(files[key].replace(/\.jsonl$/, '.meta.json'), JSON.stringify(metas[key]));
    const when = Math.min(T0 + seconds * 1000, Date.now()) / 1000;
    fs.utimesSync(files[key], when, when);
  }
}

async function main() {
  const host = fx.realHost({ claudeRoot: source, codexRoot: source });
  const states = () => host.messages.filter(message => message.type === 'state');
  writeUntil(STEP / 1000);
  host.open();
  host.send({ type: 'ready', query: { seq: 1, workspaceKey: '', name: '', id: '' } });
  await host.settle(200);
  const opened = await host.openSession({ provider: 'claude', sessionId: MAIN });
  if (!opened.ok) throw new Error('openSession: ' + JSON.stringify(opened));
  const pass = async () => { host.advance(11000); await host.pass(); await host.settle(60); return states().at(-1); };
  for (let n = 0; n < 4; n++) await pass();
  const frames = [];
  for (let at = STEP; at <= LENGTH; at += STEP) {
    writeUntil(at / 1000);
    let last = await pass();
    // A pass while the reader is still loading a newly found subagent: run one more, as the next second would.
    if (last.snapshot?.family?.lanes?.some(lane => lane.loading)) last = await pass();
    if (!last.snapshot || last.snapshot.loading) throw new Error('no snapshot at ' + at);
    frames.push({ at: T0 + at, message: last });
  }
  if (host.errors.length) throw new Error('host errors: ' + host.errors.join(' | '));
  const finalState = frames.at(-1).message;
  // Details on click: the answer for every event of every lane, asked exactly as the page asks.
  let requestId = 0;
  async function details(snapshot) {
    const answers = {};
    const lanes = [{ key: 'main', events: snapshot.events }, ...(snapshot.family?.lanes || []).filter(lane => lane.depth > 0)];
    for (const lane of lanes) for (const event of lane.events) {
      const id = ++requestId;
      host.send({ type: 'detail', requestId: id, lane: lane.key, id: event.id });
      let answer;
      for (let turn = 0; turn < 400 && !answer; turn++) { await new Promise(resolve => setTimeout(resolve, 5)); answer = host.messages.find(message => message.type === 'detail' && message.requestId === id); }
      if (!answer) throw new Error(`no detail for ${lane.key} ${event.id}`);
      answers[`${lane.key}|${event.id}`] = answer.detail;
    }
    return answers;
  }
  const mainDetails = await details(finalState.snapshot);
  // The other sessions in the list (the three subagent transcripts, which can be followed on their own).
  const others = {};
  for (const entry of finalState.sessions) {
    if (entry.id === finalState.selectedId) continue;
    host.send({ type: 'select', id: entry.id });
    let state;
    for (let n = 0; n < 8; n++) { state = await pass(); if (state.selectedId === entry.id && state.snapshot && !state.snapshot.loading && !state.snapshot.family?.lanes?.some(lane => lane.loading)) break; }
    others[entry.id] = { message: state, details: await details(state.snapshot) };
  }
  host.panel().dispose();

  const data = { recordedFrom: 'src/extension.js + src/sessions.js + src/transcript.js + src/detail.js (real host code, synthetic transcripts)',
    start: T0, step: STEP, frames, details: mainDetails, others };
  const text = JSON.stringify(data);
  // Nothing of the temporary folder may cross into the page.
  if (text.includes(run) || text.includes(os.tmpdir()) || /\.jsonl|\.meta\.json/.test(text)) throw new Error('a local path reached the recording');
  fs.writeFileSync(path.join(OUT, 'data.js'), `/* AgentViz demo: messages recorded from the real AgentViz host code reading a synthetic session (see build/record.cjs). Example data only. */\nwindow.RD_DATA_agentviz = ${text};\n`);

  // The extension's view files, unmodified, wrapped so the demo can run them against a shadow root.
  const read = name => fs.readFileSync(path.join(REPO, 'media', name), 'utf8');
  fs.writeFileSync(path.join(OUT, 'vendor-view.js'), `/* media/view.js from the AgentViz repository, unmodified, inside a wrapper that gives it its own global object. */\nwindow.RD_AGENTVIZ_VIEW = function (globalThis) {\n${read('view.js')}\n};\n`);
  fs.writeFileSync(path.join(OUT, 'vendor-app.js'), `/* media/app.js from the AgentViz repository, unmodified, inside a wrapper that hands it a document and window bound to the demo's shadow root and the recorded message channel. */\nwindow.RD_AGENTVIZ_APP = function (document, window, acquireVsCodeApi, AgentViz, CSS, navigator) {\n${read('app.js')}\n};\n`);
  // The page body exactly as src/webview.js builds it, without its script tags (demo.js runs the two scripts itself).
  const { webviewHtml } = require(path.join(REPO, 'src', 'webview.js'));
  const html = webviewHtml({ css: 'style.css', view: 'view.js', app: 'app.js', cspSource: 'demo:' });
  const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script'));
  fs.writeFileSync(path.join(OUT, 'vendor-page.js'), `/* media/style.css (unmodified, as a string) and the body markup that src/webview.js builds (scripts left out), from the AgentViz repository. demo.js adapts a few selectors at load time (listed there). */\nwindow.RD_AGENTVIZ_CSS = ${JSON.stringify(read('style.css'))};\nwindow.RD_AGENTVIZ_MARKUP = ${JSON.stringify(body)};\n`);
  fx.remove(run);
  console.log(`frames ${frames.length}, details ${Object.keys(mainDetails).length}, others ${Object.keys(others).length}, data ${(text.length / 1024).toFixed(0)} KB`);
}
main().catch(error => { console.error(error); fx.remove(run); process.exitCode = 1; });
