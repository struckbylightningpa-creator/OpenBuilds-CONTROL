// harness-v3.1.1.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)
// + T-Z: v3.0 — defect fixes 1-3 (index-v23 / websocket-v21), the
//      Projects engine exercised headless with the vendored sql.js,
//      section 6.1 rendering auto-suspend (viewer-v7), section 6.2
//      mini DRO statics, and the v3.0.0 stamp checks.
// + S: macro run-confirmation assertions (macros-v2 / keyboard-v3 / v2.0.6).
// + R: 3D rendering toggle assertions (viewer-v6 / app-index-v27 / v2.0.5).
// + S: macro confirm-before-run gate (macros-v2.js / keyboard-v3.js)
//      exercised with stubbed browser globals, plus v2.0.6 stamp checks.
// + Stopping Point / Writer Watchdog / Archive-Once (v2.0.2) harness.
// + Q: frontend dialog-scroll fix assertions (app-index-v25.html).
// + R: frontend 3D rendering toggle (viewer-v6.js) exercised with stubbed
//      browser globals, plus v2.0.5 stamp checks.
// Extracts the marked Restart Redesign block from src/index-v19.js and
// exercises it against a temp directory:
//   A. durable write + backup rotation
//   B. corrupt (zeroed) primary -> boot restore from backup
//   C. missing primary with backups -> boot restore
//   D. deliberate delete (with backups) -> NOT resurrected
//   E. pickup stop-pointer math, incl. the operator override
//   F. recovery-candidate decision logic (active / shelved / none)
//   G. publish glue (status.comms.resumeRecovery / resumeRecovered)
//   H. job log + total elapsed
//   I. content fingerprint (SHA-256)
//   J. self-duplicated content detection / trim
//   K. run-guard decision + record lifecycle
//   L. loaded-file line count (load-time display data)
//   M. stopping point at a line (mm / inch / G91 cases)
//   N. reverse lookup: find line from position (raster sample)
//   O. archive-once record protection
//   P. writer watchdog: stalled in-flight latch reset + flush
// Run: node harness-v2.2.js   (exit 0 = all pass)
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const SRC = path.join(__dirname, 'src', 'index-v32.js');
const srcText = fs.readFileSync(SRC, 'utf8');
const BEGIN = '// --- Restart Redesign (index-v18, Dec 9 2026) BEGIN';
const END = '// --- Restart Redesign (index-v18, Dec 9 2026) END';
const b = srcText.indexOf(BEGIN);
const e = srcText.indexOf(END);
if (b < 0 || e < 0 || e <= b) {
  console.error('FAIL: Restart Redesign markers not found in ' + SRC);
  process.exit(1);
}
const block = srcText.substring(b, e + END.length);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sbl-resume-harness-'));
const stateFile = path.join(tmp, 'job-resume-state.json');
const banksFile = path.join(tmp, 'job-resume-banks.json');
const queueFile = path.join(tmp, 'job-resume-queue.txt');
function bankQueueFile(key) {
  return path.join(tmp, 'job-resume-queue-' + crypto.createHash('md5').update(key).digest('hex').substring(0, 12) + '.txt');
}

// Coalescing chunk: the async state writer (flush + pending/in-flight
// vars) lives outside the Restart Redesign markers; extract it so the
// watchdog test exercises the real writer.
const CB = '// --- Resume state write coalescing (index-v12, Dec 8 2026)';
const cb = srcText.indexOf(CB);
const ce = srcText.indexOf('function resumeCaptureStart');
if (cb < 0 || ce < 0 || ce <= cb) {
  console.error('FAIL: coalescing chunk not found in ' + SRC);
  process.exit(1);
}
const coalesce = srcText.substring(cb, ce);
// v2.0.2 block: stopping point, reverse lookup, watchdog, archive-once.
const NB = '// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) BEGIN';
const NE = '// --- Stopping Point + Writer Watchdog (index-v20, Dec 11 2026) END';
const nb = srcText.indexOf(NB);
const ne = srcText.indexOf(NE);
if (nb < 0 || ne < 0 || ne <= nb) {
  console.error('FAIL: v2.0.2 block markers not found in ' + SRC);
  process.exit(1);
}
const newBlock = srcText.substring(nb, ne + NE.length);

const logs = [];
const status = { comms: {} };
const factory = new Function(
  'fs', 'path', 'debug_log', 'status', 'resumeStateFile', 'resumeBanksFile', 'resumeQueueFile', 'resumeBankQueueFile', 'resumeJobLogFile', 'resumeWriteFileAtomic', 'resumeStateDir', 'resumeEngine',
  block + '\n' + coalesce + '\n' + newBlock + '\nreturn {' +
  ' resumeWriteFileDurable: resumeWriteFileDurable,' +
  ' resumeJobLog: resumeJobLog,' +
  ' resumeRotateBackups: resumeRotateBackups,' +
  ' resumeRemoveWithBackups: resumeRemoveWithBackups,' +
  ' resumeBootRecoverFiles: resumeBootRecoverFiles,' +
  ' resumeRecoveryCandidate: resumeRecoveryCandidate,' +
  ' resumeRecoveryCandidates: resumeRecoveryCandidates,' +
  ' resumeComputeStopPointer: resumeComputeStopPointer,' +
  ' resumePublishRecovery: resumePublishRecovery,' +
  ' resumeElapsedTotalMs: resumeElapsedTotalMs,' +
  ' resumeFileLooksValid: resumeFileLooksValid,' +
  ' resumePointAtLine: resumePointAtLine,' +
  ' resumeFindLines: resumeFindLines,' +
  ' resumeWriterWatchdog: resumeWriterWatchdog,' +
  ' resumeWriterStalled: resumeWriterStalled,' +
  ' resumeArchiveStateOnce: resumeArchiveStateOnce,' +
  ' getRecoveredNote: function() { return resumeRecoveredNote; },' +
  ' getWriteInFlight: function() { return resumeStateWriteInFlight; },' +
  ' setStuckWriter: function(startedAt) { resumeStateWriteInFlight = true; resumeStateWriteStartedAt = startedAt; },' +
  ' clearWriter: function() { resumeStateWriteInFlight = false; resumeStateWriteStartedAt = 0; },' +
  ' setPendingState: function(d) { resumeStateWritePending = d; }' +
  ' };'
);
const jobLogFile = path.join(tmp, 'job-log.json');
function atomicStub(file, data) {
  const t = file + '.stmp';
  fs.writeFileSync(t, data);
  fs.renameSync(t, file);
}
const R = factory(fs, path, function(m) { logs.push(String(m)); }, status, stateFile, banksFile, queueFile, bankQueueFile, jobLogFile, atomicStub, tmp, require(path.join(__dirname, 'resume-engine-v2.js')));
// ------------------------------------------------------------------
// Duplicate-Job Guard block (index-v19) + line counter (main-v9)
const GSRC = path.join(__dirname, 'src', 'index-v20.js');
const gText = fs.readFileSync(GSRC, 'utf8');
const GB = '// --- Duplicate-Job Guard (index-v19, Dec 9 2026) BEGIN';
const GE = '// --- Duplicate-Job Guard (index-v19, Dec 9 2026) END';
const gb = gText.indexOf(GB);
const ge = gText.indexOf(GE);
if (gb < 0 || ge < 0 || ge <= gb) {
  console.error('FAIL: Duplicate-Job Guard markers not found in ' + GSRC);
  process.exit(1);
}
const gFactory = new Function('crypto',
  gText.substring(gb, ge + GE.length) + '\nreturn {' +
  ' jobContentHash: jobContentHash,' +
  ' jobContentFingerprint: jobContentFingerprint,' +
  ' jobContentSelfDuplicate: jobContentSelfDuplicate,' +
  ' jobRunGuardDecision: jobRunGuardDecision,' +
  ' jobGuardNoteStart: jobGuardNoteStart,' +
  ' jobGuardNoteEnd: jobGuardNoteEnd,' +
  ' jobGuardCurrent: jobGuardCurrent' +
  ' };');
const G = gFactory(crypto);

const MSRC = path.join(__dirname, 'src', 'main-v10.js');
const mText = fs.readFileSync(MSRC, 'utf8');
const MB = '// --- Loaded-file line count (main-v9, Dec 9 2026) BEGIN';
const ME = '// --- Loaded-file line count (main-v9, Dec 9 2026) END';
const mb = mText.indexOf(MB);
const me = mText.indexOf(ME);
if (mb < 0 || me < 0 || me <= mb) {
  console.error('FAIL: line-count markers not found in ' + MSRC);
  process.exit(1);
}
const mFactory = new Function(mText.substring(mb, me + ME.length) + '\nreturn { countGcodeLines: countGcodeLines };');
const M = mFactory();


let pass = 0;
let fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok  ' + label); }
  else { fail++; console.log('FAIL  ' + label); }
}
function section(name) { console.log('\n[' + name + ']'); }
function payload(n) { return JSON.stringify({ fileName: 'job' + n, executedPointer: n * 100, total: 1000 }); }

// ---------------------------------------------------------------- A
section('A. durable write + backup rotation');
R.resumeWriteFileDurable(stateFile, payload(1), true);
R.resumeWriteFileDurable(stateFile, payload(2), true);
R.resumeWriteFileDurable(stateFile, payload(3), true);
R.resumeWriteFileDurable(stateFile, payload(4), true);
ok(fs.readFileSync(stateFile, 'utf8') === payload(4), 'primary holds the 4th write');
ok(fs.readFileSync(stateFile + '.rbak1', 'utf8') === payload(3), '.rbak1 holds the 3rd write');
ok(fs.readFileSync(stateFile + '.rbak2', 'utf8') === payload(2), '.rbak2 holds the 2nd write');
ok(fs.readFileSync(stateFile + '.rbak3', 'utf8') === payload(1), '.rbak3 holds the 1st write');
ok(!fs.existsSync(stateFile + '.stmp'), 'no temp file left behind');

// ---------------------------------------------------------------- B
section('B. zeroed primary -> boot restore');
// Simulate the Dec 9 green-screen failure: primary zeroed in place.
fs.writeFileSync(stateFile, Buffer.alloc(230));
ok(!R.resumeFileLooksValid(stateFile, true), 'zeroed primary reads as invalid');
const recoveredB = R.resumeBootRecoverFiles();
ok(recoveredB.indexOf('job-resume-state.json') >= 0, 'boot recovery reports the state file');
ok(fs.readFileSync(stateFile, 'utf8') === payload(3), 'primary restored from .rbak1 (3rd write)');
ok(logs.some(function(l) { return l.indexOf('[Resume] Recovered job-resume-state.json from backup') >= 0; }), 'restore is logged with the [Resume] Recovered line');
ok((R.getRecoveredNote() || '').indexOf('job-resume-state.json') >= 0, 'recovery note is set for the frontend');

// ---------------------------------------------------------------- C
section('C. missing primary with backups -> boot restore');
fs.unlinkSync(stateFile);
const recoveredC = R.resumeBootRecoverFiles();
ok(recoveredC.indexOf('job-resume-state.json') >= 0, 'missing primary with backups is restored');
ok(fs.readFileSync(stateFile, 'utf8') === payload(3), 'restored content is the newest valid backup');

// ---------------------------------------------------------------- D
section('D. deliberate delete is not resurrected');
R.resumeRemoveWithBackups(stateFile);
ok(!fs.existsSync(stateFile) && !fs.existsSync(stateFile + '.rbak1'), 'primary and backups deleted');
const recoveredD = R.resumeBootRecoverFiles();
ok(recoveredD.indexOf('job-resume-state.json') < 0, 'boot recovery leaves a deliberate delete alone');
ok(!fs.existsSync(stateFile), 'state file stays gone');

// corrupt primary must not poison the backup chain on the next write
R.resumeWriteFileDurable(stateFile, payload(7), true);
fs.writeFileSync(stateFile, Buffer.alloc(64)); // zero it again
R.resumeWriteFileDurable(stateFile, payload(8), true);
ok(R.resumeFileLooksValid(stateFile + '.rbak1', true) === false || fs.readFileSync(stateFile + '.rbak1', 'utf8') === payload(7), 'zeroed content never enters the backup chain');

// ---------------------------------------------------------------- E
section('E. stop-pointer math / override');
ok(R.resumeComputeStopPointer(500, 1000, null, false) === 500, 'no request -> recorded stop');
ok(R.resumeComputeStopPointer(500, 1000, 300, false) === 300, 'typed below stop -> typed line');
ok(R.resumeComputeStopPointer(500, 1000, 800, false) === 500, 'typed above stop, no override -> clamped to stop');
ok(R.resumeComputeStopPointer(500, 1000, 800, true) === 800, 'typed above stop WITH override -> typed line honored');
ok(R.resumeComputeStopPointer(500, 1000, 5000, true) === 1000, 'override still bounded by lines on disk');
ok(R.resumeComputeStopPointer(500, 1000, -5, false) === 0, 'negative request floored at 0');

// ---------------------------------------------------------------- F
section('F. recovery-candidate decision');
const qAll = function() { return true; };
const qNone = function() { return false; };
const activeState = { fileName: '3D Roughing 1.gcode', fileKey: '3D Roughing 1.gcode|1471147', fileSize: 1471147, executedPointer: 54534, total: 81088, finished: false };
let cand = R.resumeRecoveryCandidate(activeState, { banks: {} }, qAll);
ok(cand && cand.source === 'active' && cand.executed === 54534 && cand.pct === 67, 'unfinished active bank is the candidate (pct 67)');
cand = R.resumeRecoveryCandidate({ fileName: 'x', executedPointer: 100, total: 100, finished: true }, { banks: {} }, qAll);
ok(cand === null, 'finished job -> no candidate');
cand = R.resumeRecoveryCandidate(activeState, { banks: {} }, qNone);
ok(cand === null, 'active bank without its queue file -> no candidate');
const store = { banks: {
  'Old.gcode|10': { fileName: 'Old.gcode', fileKey: 'Old.gcode|10', fileSize: 10, executedPointer: 40, total: 100, updatedAt: 1000 },
  'New.gcode|20': { fileName: 'New.gcode', fileKey: 'New.gcode|20', fileSize: 20, executedPointer: 90, total: 200, updatedAt: 2000 },
  'Done.gcode|30': { fileName: 'Done.gcode', fileKey: 'Done.gcode|30', fileSize: 30, executedPointer: 300, total: 300, updatedAt: 3000 }
} };
cand = R.resumeRecoveryCandidate(null, store, qAll);
ok(cand && cand.source === 'shelved' && cand.fileName === 'New.gcode' && cand.pct === 45, 'newest unfinished shelved bank wins');
cand = R.resumeRecoveryCandidate(null, store, function(kind, key) { return key !== 'New.gcode|20'; });
ok(cand && cand.fileName === 'Old.gcode', 'shelved bank with missing queue is skipped');
cand = R.resumeRecoveryCandidate(activeState, store, qAll);
ok(cand && cand.source === 'active', 'active bank beats the shelf');

// ---------------------------------------------------------------- F2
section('F2. recovery-dropdown list (Dennis: pick the job)');
let list = R.resumeRecoveryCandidates(activeState, store, qAll);
ok(list.length === 3 && list[0].source === 'active' && list[1].fileName === 'New.gcode' && list[2].fileName === 'Old.gcode', 'list = active first, shelved newest-first, finished excluded');
list = R.resumeRecoveryCandidates(null, store, function(kind, key) { return key !== 'New.gcode|20'; });
ok(list.length === 1 && list[0].fileName === 'Old.gcode', 'list skips shelved banks whose queue is gone');
list = R.resumeRecoveryCandidates(null, { banks: {} }, qAll);
ok(list.length === 0, 'empty store -> empty list');

// ---------------------------------------------------------------- G
section('G. publish glue');
fs.writeFileSync(stateFile, JSON.stringify(activeState));
fs.writeFileSync(queueFile, 'G1 X0\nG1 Y0\n');
const published = R.resumePublishRecovery();
ok(published && published.source === 'active', 'publish returns the active candidate');
ok(status.comms.resumeRecovery && status.comms.resumeRecovery.fileName === '3D Roughing 1.gcode', 'candidate is in status.comms.resumeRecovery');
ok(typeof status.comms.resumeRecovered === 'string', 'recovery note is in status.comms.resumeRecovered');
ok(Array.isArray(status.comms.resumeRecoveryList) && status.comms.resumeRecoveryList.length === 1 && status.comms.resumeRecoveryList[0].source === 'active', 'dropdown list is in status.comms.resumeRecoveryList');

// ---------------------------------------------------------------- H
section('H. job log + total elapsed (Dennis: all jobs logged)');
ok(R.resumeElapsedTotalMs({ elapsedBaseMs: 60000, startedAt: 1000 }, 61000) === 120000, 'elapsed = base + live segment');
ok(R.resumeElapsedTotalMs({ startedAt: 5000 }, 4000) === 0, 'clock skew -> no negative elapsed');
R.resumeJobLog('started', { fileName: 'A.gcode', fileKey: 'A.gcode|1', fileSize: 1, total: 100 });
R.resumeJobLog('stopped', { fileName: 'A.gcode', fileKey: 'A.gcode|1', fileSize: 1, total: 100, executed: 40, elapsedMs: 120000 });
R.resumeJobLog('finished', { fileName: 'A.gcode', fileKey: 'A.gcode|1', fileSize: 1, total: 100, executed: 100, elapsedMs: 300000 });
const entries = JSON.parse(fs.readFileSync(jobLogFile, 'utf8'));
ok(entries.length === 3 && entries[0].event === 'started' && entries[1].event === 'stopped' && entries[2].event === 'finished', 'log keeps started/stopped/finished in order');
ok(entries[1].pct === 40 && entries[2].elapsedMs === 300000 && entries[2].saved === false, 'pct, elapsed, saved flag recorded');
for (let n = 0; n < 305; n++) { R.resumeJobLog('started', { fileName: 'F' + n, total: 10 }); }
ok(JSON.parse(fs.readFileSync(jobLogFile, 'utf8')).length === 300, 'log capped at 300 entries');

// ---------------------------------------------------------------- I
section('I. content fingerprint (Duplicate-Job Guard)');
const fpA = G.jobContentFingerprint('G21\nG1 X1\n');
const fpA2 = G.jobContentFingerprint('G21\nG1 X1\n');
const fpB = G.jobContentFingerprint('G21\nG1 X2\n');
ok(fpA.hash === fpA2.hash && fpA.hash.length === 64, 'identical content -> identical SHA-256 fingerprint');
ok(fpA.hash !== fpB.hash, 'different content -> different fingerprint');
ok(fpA.bytes === 10, 'byte length of ASCII content');
ok(G.jobContentFingerprint('é').bytes === 2, 'byte length counts UTF-8 bytes, not characters');

// ---------------------------------------------------------------- J
section('J. self-duplicated content (doubled file)');
const bigLines = [];
for (let n = 0; n < 2000; n++) { bigLines.push('G1 X' + n + ' Y' + (n * 3)); }
const blockText = bigLines.join('\n') + '\n';
let dd = G.jobContentSelfDuplicate(blockText + blockText);
ok(dd.doubled === true && dd.data === blockText, 'large doubled file (exact concatenation) -> trimmed to one copy');
dd = G.jobContentSelfDuplicate(blockText + '\n' + blockText);
ok(dd.doubled === true && dd.data === blockText, 'large doubled file (newline-joined) -> trimmed to one copy');
dd = G.jobContentSelfDuplicate(blockText);
ok(dd.doubled === false && dd.data === blockText, 'single copy of the same content -> untouched');
dd = G.jobContentSelfDuplicate('G1 X1\nG1 X2\nG1 X3\n');
ok(dd.doubled === false && dd.data === 'G1 X1\nG1 X2\nG1 X3\n', 'normal small content -> untouched');
dd = G.jobContentSelfDuplicate('G1 X1\nG1 X1\n');
ok(dd.doubled === false, 'small content is never trimmed (size threshold protects small repeating jobs)');
dd = G.jobContentSelfDuplicate('');
ok(dd.doubled === false, 'empty content -> untouched');

// ---------------------------------------------------------------- K
section('K. run-guard decision + record lifecycle');
const fpJob = G.jobContentFingerprint(blockText);
const fpOther = G.jobContentFingerprint('G1 X9\n');
ok(G.jobRunGuardDecision({ jobActive: false, activeHash: null, incomingHash: fpJob.hash }) === 'allow', 'no active job -> allow');
G.jobGuardNoteStart(fpJob, 'Big.gcode');
ok(G.jobGuardCurrent() && G.jobGuardCurrent().fileName === 'Big.gcode' && G.jobGuardCurrent().hash === fpJob.hash, 'job start is recorded');
ok(G.jobRunGuardDecision({ jobActive: true, activeHash: G.jobGuardCurrent().hash, incomingHash: fpJob.hash }) === 'block-duplicate', 'same file submitted while running -> block-duplicate');
ok(G.jobRunGuardDecision({ jobActive: true, activeHash: G.jobGuardCurrent().hash, incomingHash: fpOther.hash }) === 'block-busy', 'different file submitted while running -> block-busy');
ok(G.jobRunGuardDecision({ jobActive: false, activeHash: G.jobGuardCurrent().hash, incomingHash: fpJob.hash }) === 'allow', 'same file AFTER stop/finish (queue dumped) -> allowed as a fresh job');
G.jobGuardNoteEnd();
ok(G.jobGuardCurrent() === null, 'completion clears the record');
ok(G.jobRunGuardDecision({ jobActive: false, activeHash: null, incomingHash: fpJob.hash }) === 'allow', 'after completion -> allow');

// ---------------------------------------------------------------- L
section('L. loaded-file line count (load-time display)');
ok(M.countGcodeLines('') === 0, 'empty -> 0');
ok(M.countGcodeLines('G1 X1') === 1, 'single unterminated line -> 1');
ok(M.countGcodeLines('G1 X1\nG1 X2\n') === 2, 'two terminated lines -> 2');
ok(M.countGcodeLines('G1 X1\nG1 X2') === 2, 'final unterminated line still counts');
ok(M.countGcodeLines('G1 X1\r\nG1 X2\r\n') === 2, 'CRLF -> 2');
ok(M.countGcodeLines(blockText) === 2000, 'generated 2000-line file -> 2000');

// ---------------------------------------------------------------- M
section('M. stopping point at a line (v2.0.2)');
const mmLines = ['G21', 'G90', 'G0 X10 Y20 Z5', 'G1 X30 Y20', 'G1 Y40 Z2'];
let pt = R.resumePointAtLine(mmLines, 3);
ok(pt.line === 3 && pt.x === 10 && pt.y === 20 && pt.z === 5 && pt.safeZ === 5 && pt.units === 21, 'mm: line 3 -> X10 Y20 Z5, safeZ 5');
pt = R.resumePointAtLine(mmLines, 5);
ok(pt.x === 30 && pt.y === 40 && pt.z === 2 && pt.safeZ === 5, 'mm: line 5 -> X30 Y40 Z2, safeZ still 5');
pt = R.resumePointAtLine(mmLines, 0);
ok(pt.line === 0 && pt.x === 0 && pt.y === 0 && pt.z === 0 && pt.safeZ === null, 'line 0 -> origin, no safe Z seen');
pt = R.resumePointAtLine(mmLines, 99);
ok(pt.line === 5 && pt.x === 30 && pt.y === 40, 'line past end clamps to total');
const inLines = ['G20', 'G90', 'G0 X1 Y2 Z0.5', 'G1 X2'];
pt = R.resumePointAtLine(inLines, 3);
ok(pt.x === 1 && pt.y === 2 && pt.z === 0.5 && pt.units === 20, 'inch: line 3 -> X1 Y2 Z0.5, units 20');
pt = R.resumePointAtLine(inLines, 4);
ok(pt.x === 2 && pt.y === 2 && pt.z === 0.5, 'inch: line 4 -> X2 Y2 Z0.5');
const relLines = ['G21', 'G90', 'G0 X10 Y10', 'G91', 'G1 X5 Y-3', 'G90', 'G1 X20'];
pt = R.resumePointAtLine(relLines, 5);
ok(pt.x === 15 && pt.y === 7 && pt.z === 0, 'G91 segment: line 5 -> X15 Y7 (relative move applied)');
pt = R.resumePointAtLine(relLines, 7);
ok(pt.x === 20 && pt.y === 7, 'back to G90: line 7 -> X20 Y7');

// ---------------------------------------------------------------- N
section('N. reverse lookup: find line from position (v2.0.2)');
const raster = ['G21', 'G90', 'G0 Z5', 'G0 X0 Y0', 'G1 Z-1 F100', 'G1 X100', 'G0 Z5', 'G0 Y10', 'G1 Z-1', 'G1 X0', 'G0 Z5', 'G0 Y20', 'G1 Z-1', 'G1 X100', 'G0 Z5'];
let found = R.resumeFindLines(raster, { x: 0, y: 10, z: -1 });
ok(found.total === 15 && found.candidates.length >= 1, 'row-2 end position yields candidates');
ok(found.candidates[0].line === 10, 'top candidate is line 10 (end of raster row 2, before the retract) — got line ' + (found.candidates.length ? found.candidates[0].line : 'none'));
ok(found.candidates[0].x === 0 && found.candidates[0].y === 10 && found.candidates[0].z === -1, 'candidate carries the matched position');
found = R.resumeFindLines(raster, { x: 100, y: 0, z: -1 });
ok(found.candidates.length >= 1 && found.candidates[0].line === 6, 'row-1 end (X100 Y0) -> top candidate line 6');
found = R.resumeFindLines(raster, { x: 0.2, y: 10.1, z: -1 });
ok(found.candidates.length >= 1 && found.candidates[0].line === 10, 'within-tolerance position (0.2, 10.1) still finds line 10');
found = R.resumeFindLines(raster, { x: 55, y: 55, z: 0 });
ok(found.candidates.length === 0, 'position nowhere in the file -> no candidates');
const inRaster = ['G20', 'G90', 'G0 X0 Y0 Z0.2', 'G1 Z-0.04', 'G1 X4'];
found = R.resumeFindLines(inRaster, { x: 101.6, y: 0, z: -1.016 });
ok(found.candidates.length >= 1 && found.candidates[0].line === 5, 'inch file: mm DRO position (101.6, 0) converts and finds line 5');

// ---------------------------------------------------------------- O
section('O. archive-once record protection (v2.0.2)');
fs.writeFileSync(banksFile, '{"version":1,"banks":{}}');
const archDir = R.resumeArchiveStateOnce();
ok(typeof archDir === 'string' && fs.existsSync(archDir), 'archive folder created: ' + archDir);
ok(fs.existsSync(path.join(archDir, 'job-resume-state.json')) && fs.existsSync(path.join(archDir, 'job-resume-banks.json')) && fs.existsSync(path.join(archDir, 'job-log.json')), 'state, banks and log all copied into the archive');
ok(fs.readFileSync(path.join(archDir, 'job-resume-banks.json'), 'utf8') === '{"version":1,"banks":{}}', 'archived copy matches the source bytes');
ok(R.resumeArchiveStateOnce() === null, 'second call in the same launch is a no-op');
ok(fs.readdirSync(path.join(tmp, 'archive')).length === 1, 'exactly one archive folder exists');

// ---------------------------------------------------------------- P
section('P. writer watchdog: stalled latch reset + flush (v2.0.2)');
R.setPendingState(payload(9));
R.setStuckWriter(Date.now() - 20000);
ok(R.resumeWriterStalled(Date.now()) === true, 'latch in flight >10 s reads as stalled');
ok(R.resumeWriterWatchdog(Date.now()) === true, 'watchdog fires on the stalled latch');
ok(logs.some(function(l) { return l.indexOf('state writer stalled') >= 0; }), 'stall is logged');
// ---------------------------------------------------------------- Q
section('Q. frontend dialog scroll fix (app-index-v25.html)');
const html25 = fs.readFileSync(path.join(__dirname, 'app-index-v25.html'), 'utf8');
const html24 = fs.readFileSync(path.join(__dirname, 'app-index-v24.html'), 'utf8');
ok(/\.dialog\s*\{[^}]*max-height:\s*calc\(100vh - 24px\)/.test(html25), 'dialogs are bounded to the viewport (max-height: calc(100vh - 24px))');
ok(/\.dialog\s*\{[^}]*overflow-y:\s*auto/.test(html25), 'dialogs scroll vertically (wheel + scrollbar) when taller than the viewport');
ok(/#resumeFindResults\s*\{[^}]*max-height:\s*180px/.test(html25), 'reverse-lookup candidate list is height-capped');
ok(/#resumeFindResults\s*\{[^}]*overflow-y:\s*auto/.test(html25), 'reverse-lookup candidate list scrolls in place');
ok(html25.indexOf('id="resumeJobBtn"') >= 0 && html25.indexOf('wizards/resume/resume.js') >= 0, 'resume entry points and wizard script include are unchanged');
const stripped25 = html25.replace(/\n    <!-- SBL dialog scroll fix[\s\S]*?<\/style>\n/, '');
ok(stripped25 === html24, 'app-index-v25 differs from v24 ONLY by the scroll-fix style block');


// ---------------------------------------------------------------- R
section('R. 3D rendering toggle (viewer-v6 / app-index-v27, v2.0.5)');
const viewer6 = fs.readFileSync(path.join(__dirname, 'src', 'viewer-v6.js'), 'utf8');
const html27 = fs.readFileSync(path.join(__dirname, 'app-index-v27.html'), 'utf8');
const pkg25 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v2.5.json'), 'utf8'));
const main12 = fs.readFileSync(path.join(__dirname, 'src', 'main-v12.js'), 'utf8');
const index22 = fs.readFileSync(path.join(__dirname, 'src', 'index-v22.js'), 'utf8');

ok(index22.split('Quit SBL Control').length - 1 === 2, 'tray quit item renamed to "Quit SBL Control" (tray menu + dock menu)');
ok(index22.indexOf('Quit OpenBuilds CONTROL') < 0, 'no "Quit OpenBuilds CONTROL" remains in index-v22');
ok(index22.indexOf('title: "SBL Control Started"') >= 0 && index22.indexOf('content: "SBL Control has started successfully"') >= 0, 'tray balloon aligned to SBL Control');

ok(pkg25.version === '2.0.5', 'package-v2.5.json reports version 2.0.5');
ok(html27.indexOf('Struck By Lightning v2.0.5') >= 0 && html27.indexOf('build v2.0.5') >= 0, 'app-index-v27 header/title stamped v2.0.5');
ok(main12.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.5";') >= 0, 'main-v12 window-title label stamped v2.0.5');
ok(html27.indexOf('id="sblRenderingToggle"') >= 0, 'Viewer pane carries the rendering toggle control');
ok(html27.indexOf('onchange="setViewerRendering(this.checked);"') >= 0, 'toggle is wired to setViewerRendering');
ok(html27.indexOf('>3D Rendering</label>') >= 0, 'toggle is labelled "3D Rendering"');
ok(html27.indexOf('id="sblRenderingOffMsg"') >= 0, 'Viewer pane carries the rendering-off placeholder');
ok(html27.indexOf('id="sblRenderingToggle"') > html27.indexOf('id="tab-three"'), 'toggle lives inside the Viewer (tab-three) pane');

const TB = '// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) BEGIN ---';
const TE = '// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) END ---';
const tbIdx = viewer6.indexOf(TB), teIdx = viewer6.indexOf(TE);
ok(tbIdx >= 0 && teIdx > tbIdx, 'toggle block markers present in viewer-v6');
const toggleBlock = viewer6.substring(tbIdx, teIdx + TE.length);

const animIdx = viewer6.indexOf('function animate() {');
const gateIdx = viewer6.indexOf('if (!viewerRenderingEnabled)', animIdx);
const renderIdx = viewer6.indexOf('renderer.render(scene, camera)', animIdx);
ok(animIdx >= 0 && gateIdx > animIdx && renderIdx > gateIdx, 'animate() checks the toggle before any renderer.render() call');
ok(viewer6.indexOf('if (viewerTabActive)') >= 0, 'v4/v5 tab gating retained alongside the toggle');
ok(viewer6.indexOf("localStorage.getItem('sbl3dRendering')") >= 0, 'toggle preference is read from localStorage');

function makeToggleWorld(storedPref) {
  const store = {};
  if (storedPref !== undefined) { store.sbl3dRendering = storedPref; }
  const localStorageStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); }
  };
  function makeEl() { return { checked: false, style: {} }; }
  const els = {
    sblRenderingToggle: makeEl(),
    renderArea: makeEl(),
    overlayimg: makeEl(),
    sblRenderingOffMsg: makeEl()
  };
  const documentStub = { getElementById: function(id) { return els[id] || null; } };
  const calls = { fix: 0, animate: 0, log: 0 };
  const dollarStub = function(fn) { if (typeof fn === 'function') { fn(); } };
  const toggleFactory = new Function('localStorage', 'document', '$', 'printLog', 'fixRenderSize', 'animate', 'renderer', 'pauseAnimation',
    toggleBlock + '\nreturn { setViewerRendering: setViewerRendering, viewerRenderingInitFromStorage: viewerRenderingInitFromStorage, isEnabled: function() { return viewerRenderingEnabled; }, isLoopAlive: function() { return viewerAnimLoopAlive; } };');
  const api = toggleFactory(localStorageStub, documentStub, dollarStub,
    function() { calls.log++; },
    function() { calls.fix++; },
    function() { calls.animate++; },
    {}, false);
  return { api: api, els: els, store: store, calls: calls };
}

const w = makeToggleWorld(undefined);
ok(w.api.isEnabled() === true, 'default (no stored pref): rendering ON');
ok(w.els.sblRenderingToggle.checked === true, 'default: toggle shows ON');
ok(w.els.renderArea.style.display === '' && w.els.sblRenderingOffMsg.style.display === 'none', 'default: canvas visible, placeholder hidden');
w.api.setViewerRendering(false);
ok(w.api.isEnabled() === false && w.store.sbl3dRendering === 'off', 'OFF persists to localStorage');
ok(w.els.sblRenderingToggle.checked === false && w.els.renderArea.style.display === 'none' && w.els.sblRenderingOffMsg.style.display === '', 'OFF hides the canvas and shows the placeholder');
w.api.setViewerRendering(true);
ok(w.api.isEnabled() === true && w.store.sbl3dRendering === 'on', 'ON persists to localStorage');
ok(w.els.renderArea.style.display === '' && w.els.sblRenderingOffMsg.style.display === 'none', 'ON restores the canvas and hides the placeholder');
ok(w.calls.fix >= 1 && w.calls.animate >= 1, 'ON re-fits the renderer and restarts the render loop');

const w2 = makeToggleWorld('off');
ok(w2.api.isEnabled() === false, 'stored pref OFF: rendering starts OFF after relaunch');
ok(w2.els.renderArea.style.display === 'none' && w2.els.sblRenderingOffMsg.style.display === '', 'stored pref OFF: canvas starts hidden, placeholder shown');


// ---------------------------------------------------------------- S
section('S. Macro run confirmation (macros-v2 / keyboard-v3, v2.0.6)');
const macros2 = fs.readFileSync(path.join(__dirname, 'src', 'macros-v2.js'), 'utf8');
const keyboard2 = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v3.js'), 'utf8');
const pkg26 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v2.6.json'), 'utf8'));
const main13 = fs.readFileSync(path.join(__dirname, 'src', 'main-v13.js'), 'utf8');
const html28 = fs.readFileSync(path.join(__dirname, 'app-index-v28.html'), 'utf8');

ok(pkg26.version === '2.0.6', 'package-v2.6.json reports version 2.0.6');
ok(main13.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.6";') >= 0, 'main-v13 window-title label stamped v2.0.6');
ok(html28.indexOf('Struck By Lightning v2.0.6') >= 0 && html28.indexOf('build v2.0.6') >= 0, 'app-index-v28 header/title stamped v2.0.6');
ok(html28.indexOf('Struck By Lightning v2.0.5') < 0 && html28.indexOf('build v2.0.5') < 0, 'no stale v2.0.5 user-visible labels in app-index-v28');

ok(macros2.split('onclick="runMacro(buttonsarray[').length - 1 === 2, 'both macro button types route through runMacro');
ok(macros2.indexOf('onclick="sendGcode(') < 0, 'no macro button sends G-code directly anymore');
ok(macros2.indexOf('onclick="runJsMacro(') < 0, 'no macro button calls the old ungated runJsMacro path');
ok(macros2.indexOf('WHY THIS EXISTS') >= 0 && macros2.indexOf('kinda dangerous') >= 0, 'macros-v2 carries the WHY annotation (Dennis, Dec 11 2026)');
ok(macros2.indexOf('id="sblMacroConfirmToggle"') >= 0 && macros2.indexOf('onchange="setMacroConfirm(this.checked);"') >= 0, 'Macros tab carries the confirm setting switch wired to setMacroConfirm');
ok(macros2.indexOf('>Confirm before running a macro</label>') >= 0, 'setting switch is labelled "Confirm before running a macro"');
ok(keyboard2.indexOf('runMacro(macro);') >= 0, 'keyboard shortcuts route through runMacro');
ok(keyboard2.indexOf('sendGcode(macro.gcode)') < 0 && keyboard2.indexOf('executeJS(macro.javascript)') < 0, 'keyboard.js no longer executes macros directly');

const MCB = '// --- SBL Macro Run Confirmation (macros-v2, v2.0.6, Dec 11 2026) BEGIN ---';
const MCE = '// --- SBL Macro Run Confirmation (macros-v2, v2.0.6, Dec 11 2026) END ---';
const mbIdx = macros2.indexOf(MCB), meIdx = macros2.indexOf(MCE);
ok(mbIdx >= 0 && meIdx > mbIdx, 'macro-confirm block markers present in macros-v2');
const macroBlock = macros2.substring(mbIdx, meIdx + MCE.length);

function makeMacroWorld(storedPref) {
  const store = {};
  if (storedPref !== undefined) { store.sblMacroConfirm = storedPref; }
  const localStorageStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); }
  };
  const toggleEl = { checked: false };
  const documentStub = { getElementById: function(id) { return id === 'sblMacroConfirmToggle' ? toggleEl : null; } };
  const calls = { sent: [], js: [], dialogs: [], toasts: 0, logs: 0 };
  const MetroStub = {
    dialog: { create: function(cfg) { calls.dialogs.push(cfg); } },
    toast: { create: function() { calls.toasts++; } }
  };
  const dollarStub = function(fn) { if (typeof fn === 'function') { fn(); } };
  const factory = new Function('localStorage', 'document', 'Metro', '$', 'printLog', 'sendGcode', 'executeJS',
    macroBlock + '\nreturn { runMacro: runMacro, setMacroConfirm: setMacroConfirm, isEnabled: function() { return macroConfirmEnabled; } };');
  const api = factory(localStorageStub, documentStub, MetroStub, dollarStub,
    function() { calls.logs++; },
    function(g) { calls.sent.push(g); },
    function(j) { calls.js.push(j); });
  return { api: api, calls: calls, store: store, toggleEl: toggleEl };
}
function dialogRun(cfg) { cfg.actions[1].onclick(); }
function dialogCancel(cfg) { cfg.actions[0].onclick(); }

const gMacro = { title: 'Park Position', codetype: 'gcode', gcode: 'G0 Z10\nG0 X0 Y0' };
const jMacro = { title: 'Probe Z', codetype: 'javascript', javascript: 'sendGcode("G38.2 Z-10");' };
const aMacro = { title: 'Boot Helper', codetype: 'javascript', javascript: 'var x = 1;', jsrunonstartup: true };

const mw = makeMacroWorld(undefined);
ok(mw.api.isEnabled() === true, 'macro confirm defaults ON (no stored pref)');
ok(mw.toggleEl.checked === true, 'default: Macros-tab switch shows ON');

mw.api.runMacro(gMacro);
ok(mw.calls.dialogs.length === 1 && mw.calls.sent.length === 0, 'gcode macro: confirmation dialog shown first, nothing sent');
ok(mw.calls.dialogs[0].content.indexOf("Run macro '") >= 0 && mw.calls.dialogs[0].content.indexOf('Park Position') >= 0, 'dialog asks "Run macro \'Park Position\'?"');
ok(mw.calls.dialogs[0].actions[0].caption === 'Cancel' && mw.calls.dialogs[0].actions[1].caption === 'Run', 'dialog offers Cancel / Run');
dialogCancel(mw.calls.dialogs[0]);
ok(mw.calls.sent.length === 0, 'Cancel: nothing is sent to the machine');
mw.api.runMacro(gMacro);
dialogRun(mw.calls.dialogs[1]);
ok(mw.calls.sent.length === 1 && mw.calls.sent[0] === gMacro.gcode, 'Run: the macro G-code is sent');

const mw2 = makeMacroWorld(undefined);
mw2.api.runMacro(jMacro);
ok(mw2.calls.dialogs.length === 1 && mw2.calls.js.length === 0, 'javascript macro: confirmation dialog shown first, nothing executed');
dialogCancel(mw2.calls.dialogs[0]);
ok(mw2.calls.js.length === 0, 'Cancel: javascript macro does not execute');
mw2.api.runMacro(jMacro);
dialogRun(mw2.calls.dialogs[1]);
ok(mw2.calls.js.length === 1 && mw2.calls.js[0] === jMacro.javascript, 'Run: the macro JavaScript executes');
mw2.api.runMacro(aMacro);
ok(mw2.calls.dialogs.length === 2 && mw2.calls.js.length === 1 && mw2.calls.toasts === 1, 'autorun macro: refused with toast, no dialog, no execution (behavior unchanged)');

const mw3 = makeMacroWorld(undefined);
mw3.api.setMacroConfirm(false);
ok(mw3.api.isEnabled() === false && mw3.store.sblMacroConfirm === 'off', 'turning the setting OFF persists to localStorage');
ok(mw3.toggleEl.checked === false, 'setting OFF: Macros-tab switch shows OFF');
mw3.api.runMacro(gMacro);
ok(mw3.calls.dialogs.length === 0 && mw3.calls.sent.length === 1, 'setting OFF: gcode macro runs immediately, no dialog');
mw3.api.runMacro(jMacro);
ok(mw3.calls.dialogs.length === 0 && mw3.calls.js.length === 1, 'setting OFF: javascript macro runs immediately, no dialog');
mw3.api.setMacroConfirm(true);
ok(mw3.api.isEnabled() === true && mw3.store.sblMacroConfirm === 'on', 'turning the setting back ON persists');

const mw4 = makeMacroWorld('off');
ok(mw4.api.isEnabled() === false && mw4.toggleEl.checked === false, 'stored pref OFF: gate starts OFF after relaunch');
mw4.api.runMacro(gMacro);
ok(mw4.calls.dialogs.length === 0 && mw4.calls.sent.length === 1, 'stored pref OFF: macros run immediately after relaunch');


// ---------------------------------------------------------------- T
section('T. Defect 1: alarm stop classification (index-v23 / websocket-v21)');
const idx23 = fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'), 'utf8');
const ws20 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v21.js'), 'utf8');
const main14 = fs.readFileSync(path.join(__dirname, 'src', 'main-v14.js'), 'utf8');
const viewer7 = fs.readFileSync(path.join(__dirname, 'src', 'viewer-v7.js'), 'utf8');
const html29 = fs.readFileSync(path.join(__dirname, 'app-index-v32.html'), 'utf8');
const DB = '// --- Line-Number Domains + Job-End Decision (index-v23, v3.0, Dec 11 2026) BEGIN ---';
const DE = '// --- Line-Number Domains + Job-End Decision (index-v23, v3.0, Dec 11 2026) END ---';
const dbIdx = idx23.indexOf(DB), deIdx = idx23.indexOf(DE);
ok(dbIdx >= 0 && deIdx > dbIdx, 'job-end decision block markers present in index-v23');
const domainBlock = idx23.substring(dbIdx, deIdx + DE.length);
const domainFn = new Function(domainBlock + '\nreturn { resumeJobEndDecision: resumeJobEndDecision, resumeOriginalLineFor: resumeOriginalLineFor };');
const DD = domainFn();
ok(DD.resumeJobEndDecision(false, 387003) === 'finished', 'no alarm + queue drained = finished');
ok(DD.resumeJobEndDecision(true, 387003) === 'interrupted', 'alarm + queue drained = INTERRUPTED (the Dec 11 defect)');
ok(DD.resumeJobEndDecision(true, 1) === 'failed-empty', 'alarm + near-empty queue = failed-empty (stock empty-queue path)');
ok(DD.resumeJobEndDecision(false, 0) === 'failed-empty', 'empty queue = failed-empty');
ok(idx23.indexOf('resumeAlarmStopPending = true;') >= 0, 'the ALARM parse sets the alarm-stop flag while a job is banked');
const intBranch = idx23.substring(idx23.indexOf("if (endDecision === 'interrupted') {"), idx23.indexOf("} else if (endDecision === 'finished') {"));
ok(intBranch.indexOf("resumeJobLog('interrupted'") >= 0, 'interrupted end: the job log records interrupted, not finished');
ok(intBranch.indexOf('resumeWriteState(true)') >= 0 && intBranch.indexOf('resumeCaptureClear') < 0, 'interrupted end: the bank is KEPT (written, never cleared)');
ok(intBranch.indexOf('interrupted: true') >= 0, 'interrupted end: jobComplete tells the frontend it was interrupted');
const finBranch = idx23.substring(idx23.indexOf("} else if (endDecision === 'finished') {"), idx23.indexOf('status.comms.connectionStatus = 2; // finished'));
ok(finBranch.indexOf("projectsNoteStepOutcome('finished'") >= 0 && finBranch.indexOf('projectsNoteStepOutcome') < finBranch.indexOf('resumeCaptureClear'), 'finished end: the project step outcome is recorded BEFORE the queue snapshot is cleared');
const jcIdx = ws20.indexOf('socket.on("jobComplete"');
const jcHead = ws20.substring(jcIdx, jcIdx + 6000);
ok(jcHead.indexOf('data.interrupted') >= 0 && jcHead.indexOf('data.interrupted') < jcHead.indexOf('storeJob('), 'frontend: an interrupted jobComplete short-circuits before any completion treatment');
ok(jcHead.indexOf('JOB INTERRUPTED') >= 0, 'frontend: an interrupted job is announced as interrupted, never [JOB COMPLETE]');

// ---------------------------------------------------------------- U
section('U. Defect 3: line-number domains (index-v23 / websocket-v21)');
ok(DD.resumeOriginalLineFor(71481, 102574) === 174055, 'queue line + origin offset = the original-file line (the Dec 11 numbers)');
ok(DD.resumeOriginalLineFor(10, null) === null && DD.resumeOriginalLineFor('x', 5) === null, 'original-line math refuses non-numbers');
ok(idx23.indexOf("lineDomain: 'file'") >= 0, 'fresh captures are file-domain');
ok((idx23.split("lineDomain: 'queue'").length - 1) === 2, 'guided + manual resumes re-capture as queue-domain');
ok(idx23.indexOf('status.comms.resumeLineDomain = state.lineDomain;') >= 0, 'the domain is published in the broadcast status');
ok(idx23.indexOf('originLineOffset: plan.restartIndex - plan.preamble.length') >= 0, 'the origin offset comes from the restart plan');
ok(ws20.indexOf("comms.resumeLineDomain === 'queue'") >= 0 && ws20.indexOf('Find line from current position') >= 0, 'guided dialog: queue-domain banks steer to Find-line-from-position');
ok(ws20.indexOf('resumeRecoveryDomainNote') >= 0, 'recovery prompt labels the domain too');

// ---------------------------------------------------------------- V
section('V. Projects engine (projects-engine-v1 + sql.js, v3.0)');
const engineMod = require(path.join(__dirname, 'src', 'projects-engine-v1.js'));
ok(typeof engineMod.createEngine === 'function', 'engine module loads');
const blankRule = engineMod.computeRequiredBlank({ l: 20, w: 15, t: 0.75 });
ok(blankRule.l === 21 && blankRule.w === 16 && blankRule.tMin === 0.75, 'blank rule: finished +1in each way, minimum thickness = finished thickness');
const blankOver = engineMod.computeRequiredBlank({ l: 20, w: 15, t: 0.75 }, { l: 24, w: 18, tMin: 1 });
ok(blankOver.l === 24 && blankOver.w === 18 && blankOver.tMin === 1, 'blank rule: a per-project override wins');
ok(engineMod.formatProjectId(7) === 'PRJ-0007' && engineMod.parseProjectIdNum('PRJ-0042') === 42, 'project IDs format/parse (PRJ-0001...)');
ok(engineMod.isFlattenStepName('Surfacing pass') === true && engineMod.isFlattenStepName('Roughing') === false, 'flatten steps are detected by name');
ok(engineMod.sanitizeFolderName('A/B:C') === 'A B C', 'folder names are sanitized');

async function runEngineTests() {
  const etmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sbl-projects-harness-'));
  const estate = path.join(etmp, 'state');
  const eroot = path.join(etmp, 'root');
  fs.mkdirSync(estate);
  fs.mkdirSync(eroot);
  const stepA = path.join(etmp, 'rough.gcode');
  fs.writeFileSync(stepA, 'G1 X1\nM30\n');
  const stepB = path.join(etmp, 'finish.gcode');
  fs.writeFileSync(stepB, 'G1 X2\nM30\n');
  const eng = engineMod.createEngine();
  await eng.init({ stateDir: estate, log: function() {} });
  ok(eng.getConfig().dbReady === true, 'engine init: database ready');
  ok(eng.getConfig().projectsRoot === null, 'engine init: no root until Dennis picks one');
  eng.setRoot(eroot);
  ok(eng.getConfig().projectsRoot === eroot, 'setRoot records the Projects folder');
  const c1 = eng.createProject({ name: 'Crest', description: 'plaque', kind: 'Plaque', species: 'Red Oak', finished: { l: 20, w: 15, t: 0.75 }, blankOverride: null, zZeroReference: 'material-top', starred: true, steps: [{ name: 'Roughing', path: stepA, toolNote: '1/4 EM' }, { name: 'Finish', path: stepB, toolNote: '' }], photoPath: null });
  ok(c1.manifest.id === 'PRJ-0001', 'first project is PRJ-0001');
  ok(c1.manifest.requiredBlank.l === 21 && c1.manifest.requiredBlank.w === 16 && c1.manifest.requiredBlank.tMin === 0.75, 'manifest carries the ruled blank');
  ok(c1.manifest.steps[0].file === '01 - Roughing.gcode' && c1.manifest.steps[1].file === '02 - Finish.gcode', 'steps copied in order with NN - Name names');
  ok(fs.existsSync(path.join(c1.folder, 'project.json')), 'manifest written into the project folder');
  const c2 = eng.createProject({ name: 'Tray', description: '', kind: 'Tray', species: 'Maple', finished: { l: 12, w: 8, t: 0.5 }, blankOverride: { l: 14, w: 10, tMin: 0.6 }, zZeroReference: 'wasteboard', starred: false, steps: [{ name: 'Pocket', path: stepA, toolNote: '' }], photoPath: null });
  ok(c2.manifest.id === 'PRJ-0002', 'second project is PRJ-0002');
  ok(c2.manifest.requiredBlank.l === 14 && c2.manifest.requiredBlank.tMin === 0.6, 'per-project blank override is stored');
  const list = eng.listProjects({});
  ok(list.length === 2 && list[0].id === 'PRJ-0001', 'list: starred project first');
  ok(eng.listProjects({ query: 'tray' }).length === 1, 'list: text search filters');
  ok(eng.listProjects({ kind: 'plaque' }).length === 1, 'list: kind filter (case-insensitive)');
  ok(eng.listProjects({ species: 'oak' }).length === 1, 'list: species filter');
  ok(eng.openProject('PRJ-0001').mismatches.length === 0, 'open: untouched steps verify clean');
  fs.appendFileSync(path.join(c1.folder, '02 - Finish.gcode'), 'G1 X9\n');
  const tampered = eng.openProject('PRJ-0001');
  ok(tampered.mismatches.length === 1 && tampered.mismatches[0].order === 2, 'open: a changed step file is flagged (design Q4)');
  let threw = false;
  try { eng.loadStep('PRJ-0001', 2); } catch (e) { threw = true; }
  ok(threw, 'run: a changed step refuses to load until Dennis decides');
  eng.declineChangedStep('PRJ-0001', 2);
  threw = false;
  try { eng.loadStep('PRJ-0001', 2); } catch (e) { threw = /blocked/i.test(e.message); }
  ok(threw, 'decline: the step stays blocked from running');
  const acc = eng.acceptChangedStep('PRJ-0001', 2);
  ok(acc.oldIdentity.fileName === '02 - Finish.gcode' && acc.oldIdentity.fileSize !== eng.openProject('PRJ-0001').project.steps[1].fileSize, 'accept: returns the OLD identity so its resume bank can be cleared');
  ok(eng.openProject('PRJ-0001').mismatches.length === 0, 'accept: the manifest adopts the changed file');
  ok(eng.loadStep('PRJ-0001', 2).content.indexOf('G1 X9') >= 0, 'accept: the step loads again');
  threw = false;
  try { eng.setZZero('PRJ-0001', 'somewhere'); } catch (e) { threw = true; }
  ok(threw, 'z-zero: an invalid reference is refused');
  eng.setZZero('PRJ-0001', 'wasteboard');
  ok(eng.openProject('PRJ-0001').project.zZeroReference === 'wasteboard', 'z-zero: a corrected reference is recorded');
  const run1 = eng.startRun('PRJ-0001', { blankThickness: 0.5, speciesUsed: 'Walnut', flattened: false });
  ok(run1.belowMin === true, 'carve-again: a blank below the minimum warns (never blocks)');
  ok(run1.needsWizard === true && run1.firstOrder === 1, 'carve-again: unflattened blank + no flatten step -> surfacing wizard');
  eng.armWizardCapture('PRJ-0001');
  const wiz = eng.noteWizardJobFinished('G1 Z5\nM30\n');
  ok(wiz && wiz.fileName === '01 - Flatten.gcode', 'wizard: the surfacing pass is saved as step 01');
  const afterWiz = eng.openProject('PRJ-0001').project;
  ok(afterWiz.steps.length === 3 && afterWiz.steps[0].name === 'Flatten' && afterWiz.steps[1].file === '02 - Roughing.gcode' && afterWiz.steps[2].file === '03 - Finish.gcode', 'wizard: existing steps renumber behind the new flatten step');
  eng.noteStepStarted('PRJ-0001', 2);
  let outc = eng.noteStepOutcome({ fileName: '02 - Roughing.gcode', fileSize: afterWiz.steps[1].fileSize, outcome: 'finished', elapsedMs: 600000 });
  ok(outc && outc.order === 2 && outc.runCompleted === false, 'outcome: a finished step is recorded against the run');
  eng.noteStepStarted('PRJ-0001', 3);
  outc = eng.noteStepOutcome({ fileName: '03 - Finish.gcode', fileSize: afterWiz.steps[2].fileSize, outcome: 'finished', elapsedMs: 300000 });
  ok(outc && outc.runCompleted === true, 'outcome: the run completes when every step is done');
  const doneProj = eng.openProject('PRJ-0001').project;
  ok(doneProj.runs.length === 1 && doneProj.runs[0].completed === true && doneProj.runs[0].totalSeconds === 900, 'run record: total time is the sum of the step times');
  ok(doneProj.runs[0].speciesUsed === 'Walnut' && doneProj.species === 'Red Oak', 'species: as-proven stays on the record; the substitution lives in the run history only (design Q8)');
  ok(doneProj.runs[0].blankThickness === 0.5, 'run record: the actual blank thickness Dennis entered is kept');
  const run2 = eng.startRun('PRJ-0002', { blankThickness: 0.75, speciesUsed: '', flattened: true });
  ok(run2.belowMin === false && run2.needsWizard === false, 'carve-again: flattened blank with adequate thickness needs no wizard and no warning');
  eng.noteStepStarted('PRJ-0002', 1);
  outc = eng.noteStepOutcome({ fileName: '01 - Pocket.gcode', fileSize: null, outcome: 'stopped', elapsedMs: 60000 });
  ok(outc && outc.runCompleted === false, 'outcome: a stopped step does not complete the run');
  ok(eng.openProject('PRJ-0002').project.steps[0].status === 'stopped', 'outcome: the step is marked stopped');
  fs.rmSync(c2.folder, { recursive: true, force: true });
  ok(eng.rebuild() === 1, 'rebuild: the database re-indexes from the manifests on disk');
  const c3 = eng.createProject({ name: 'Sign', description: '', kind: 'Sign', species: 'Pine', finished: { l: 10, w: 5, t: 0.5 }, blankOverride: null, zZeroReference: 'material-top', starred: false, steps: [{ name: 'Cut', path: stepA, toolNote: '' }], photoPath: null });
  ok(c3.manifest.id === 'PRJ-0003', 'IDs are never reused, even after a project is deleted');
  const dbFile = path.join(estate, 'carve-database.sqlite');
  ok(fs.readFileSync(dbFile).slice(0, 15).toString('latin1') === 'SQLite format 3', 'the carve database is a genuine SQLite file');
  fs.unlinkSync(dbFile);
  const eng2 = engineMod.createEngine();
  await eng2.init({ stateDir: estate, log: function() {} });
  ok(eng2.listProjects({}).length === 2, 'a lost database is rebuilt from the project folders (manifests are the truth)');
  fs.rmSync(etmp, { recursive: true, force: true });
}

// ---------------------------------------------------------------- W
section('W. Section 6.1: rendering auto-suspend (viewer-v7)');
const TB7 = '// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) BEGIN ---';
const TE7 = '// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) END ---';
const AB = '// --- SBL 3D Rendering Auto-Suspend (viewer-v7, v3.0, Dec 11 2026) BEGIN ---';
const AE = '// --- SBL 3D Rendering Auto-Suspend (viewer-v7, v3.0, Dec 11 2026) END ---';
ok(viewer7.indexOf(TB7) >= 0 && viewer7.indexOf(AB) > viewer7.indexOf(TB7), 'viewer-v7 carries the manual toggle + the auto-suspend block');
const viewerBlocks = viewer7.substring(viewer7.indexOf(TB7), viewer7.indexOf(TE7) + TE7.length) + '\n' + viewer7.substring(viewer7.indexOf(AB), viewer7.indexOf(AE) + AE.length);
function makeViewerWorld() {
  const els = {};
  const documentStub = { getElementById: function(id) { if (!els[id]) { els[id] = { style: {}, checked: false }; } return els[id]; } };
  const store = {};
  const localStorageStub = { getItem: function(k) { return k in store ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); } };
  const calls = { animate: 0, logs: 0 };
  const factory = new Function('document', 'localStorage', '$', 'printLog', 'fixRenderSize', 'renderer', 'pauseAnimation', 'animate',
    viewerBlocks + '\nreturn { started: sblViewerJobStarted, ended: sblViewerJobEnded, effective: viewerRenderingEffective, setManual: setViewerRendering, isSuspended: function() { return viewerAutoSuspended; } };');
  const api = factory(documentStub, localStorageStub, function() {}, function() { calls.logs++; }, function() {}, {}, false, function() { calls.animate++; });
  return { api: api, calls: calls, els: els };
}
const vw = makeViewerWorld();
ok(vw.api.effective() === true, 'idle: rendering effective (manual ON, not suspended)');
vw.api.started();
ok(vw.api.isSuspended() === true && vw.api.effective() === false, 'job start: rendering auto-suspends');
ok(vw.els['sblRenderingPausedMsg'].style.display === '', 'job start: the paused message shows');
vw.api.started();
ok(vw.api.isSuspended() === true, 'job start is idempotent');
vw.api.ended();
ok(vw.api.isSuspended() === false && vw.api.effective() === true, 'job end: rendering restores');
ok(vw.calls.animate === 1, 'job end: the render loop restarts exactly once');
ok(vw.els['sblRenderingPausedMsg'].style.display === 'none', 'job end: the paused message hides');
vw.api.ended();
ok(vw.calls.animate === 1, 'job end is a no-op when not suspended (the status mirror may call it freely)');
const vw2 = makeViewerWorld();
vw2.api.setManual(false);
vw2.api.started();
vw2.api.ended();
ok(vw2.calls.animate === 0 && vw2.api.effective() === false, 'manual OFF wins: a job cycle never restarts rendering');
const vw3 = makeViewerWorld();
vw3.api.started();
vw3.api.setManual(true);
ok(vw3.calls.animate === 0 && vw3.api.effective() === false, 'manual ON mid-job does not defeat the suspend');
ok(viewer7.indexOf('if (!viewerRenderingEffective())') >= 0, 'animate() gates on the effective state');
ok(ws20.indexOf('sblViewerJobEnded()') >= 0 && main14.indexOf('sblViewerJobStarted()') >= 0, 'start/end hooks are wired (main runJobFile + websocket jobComplete)');

// ---------------------------------------------------------------- X
section('X. Section 6.2: mini DRO (minidro-v4.html / index-v32 / app-index-v32)');
const minidro = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');
ok(minidro.indexOf("socket.on('status'") >= 0 && minidro.indexOf('machine.position') >= 0, 'mini DRO: position comes from the status stream (work position)');
ok(minidro.indexOf("socket.emit('feedOverride', v)") >= 0, 'mini DRO: the feed slider emits the standard feedOverride event');
ok(minidro.indexOf('min="10" max="200" step="5"') >= 0, 'mini DRO: slider range 10-200 step 5');
ok(minidro.indexOf("emit('pause', true)") >= 0 && minidro.indexOf("emit('resume', true)") >= 0 && minidro.indexOf("emit('stop'") < 0, 'mini DRO: Pause + Resume controls present (Dennis reversed the Dec 11 no-buttons ruling, Dec 12 2026); still NO stop control');
ok(idx23.indexOf("socket.on('toggleMiniDro'") >= 0 && idx23.indexOf('/minidro.html') >= 0, 'server: mini DRO window + toggle event exist');
ok(idx23.indexOf('alwaysOnTop: true') >= 0 && idx23.indexOf('minidro-bounds.json') >= 0, 'server: window is always-on-top with persisted bounds');
ok(html29.indexOf('onclick="toggleMiniDro()"') >= 0 && html29.indexOf('onclick="openProjectsDialog()"') >= 0, 'ribbon: Projects + Mini DRO buttons present');
ok(html29.indexOf('js/projects.js') >= 0, 'app page loads projects.js');
ok(html29.indexOf('id="sblRenderingPausedMsg"') >= 0, 'app page carries the rendering-paused message');

// ---------------------------------------------------------------- Y
section('Y. v3.4.1 stamps — no stale labels');
const pkg31 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v3.5.5.json'), 'utf8'));
const main15 = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');
const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');
ok(pkg31.version === '3.5.5', 'package-v3.5.5.json reports version 3.5.5');
ok(main15.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.5";') >= 0, 'main-v47 window label stamped v3.5.5 (SBL Mission Control -- item H)');
ok(html30.indexOf('SBL Mission Control v3.5.5') >= 0 && html30.indexOf('build v3.5.5') >= 0, 'app-index-v63 header/title stamped v3.5.5 (SBL Mission Control -- item H)');
ok(html30.indexOf('Struck By Lightning v3.2.1') < 0 && html30.indexOf('build v3.2.1') < 0 && main15.indexOf('Struck By Lightning v3.2.1') < 0, 'no stale v3.2.1 user-visible labels (the v2.0.3 lesson)');
ok(idx23.indexOf("require('./projects-engine.js')") >= 0 && idx23.indexOf("socket.on('projectsLoadStep'") >= 0, 'server wires the projects engine + socket contract');
const projectsUi = fs.readFileSync(path.join(__dirname, 'src', 'projects-v1.js'), 'utf8');
ok(projectsUi.indexOf('function openProjectsDialog()') >= 0, 'projects.js provides the ribbon entry point');

// ---------------------------------------------------------------- Z
section('Z. Defect 2: queue loader retry/fallback + fd-leak fix (index-v23)');
const LB = '// --- Resume Queue Loader (index-v23, v3.0, Dec 11 2026) BEGIN -------';
const LE = '// --- Resume Queue Loader (index-v23, v3.0, Dec 11 2026) END ---------';
ok(idx23.indexOf(LB) >= 0 && idx23.indexOf(LE) > idx23.indexOf(LB), 'queue loader block markers present');
const loaderBlock = idx23.substring(idx23.indexOf(LB), idx23.indexOf(LE) + LE.length);
function makeLoaderWorld(readImpl) {
  const fakeFs = {
    statSync: function() { return { mtimeMs: 4242, size: 11 }; },
    readFileSync: readImpl
  };
  const factory = new Function('fs', 'resumeQueueFile', 'resumePointCacheKey', 'resumePointCacheLines', 'debug_log',
    loaderBlock + '\nreturn { load: resumeLoadQueueLinesCached, friendly: resumeFriendlyReadError, setCache: function(lines) { resumePointCacheLines = lines; } };');
  return factory(fakeFs, '/tmp/queue.txt', null, null, function() {});
}
let readCalls = 0;
const lw1 = makeLoaderWorld(function() { readCalls++; return 'a\nb\nc'; });
ok(lw1.load().length === 3 && readCalls === 1, 'loader: a single read serves the walk-through');
ok(lw1.load().length === 3 && readCalls === 1, 'loader: the second call is served from the cache (no re-read)');
readCalls = 0;
const lw2 = makeLoaderWorld(function() { readCalls++; if (readCalls === 1) { const e = new Error('EMFILE: too many open files'); e.code = 'EMFILE'; throw e; } return 'x\ny'; });
ok(lw2.load().length === 2 && readCalls === 2, 'loader: an EMFILE read is retried once and succeeds');
const lw3 = makeLoaderWorld(function() { const e = new Error('EMFILE: too many open files, open queue'); e.code = 'EMFILE'; throw e; });
lw3.setCache(['cached1', 'cached2']);
let lw3Lines = null;
try { lw3Lines = lw3.load(); } catch (e3) {}
ok(lw3Lines && lw3Lines[0] === 'cached1', 'loader: persistent EMFILE falls back to the cached copy');
const lw4 = makeLoaderWorld(function() { const e = new Error('EMFILE: too many open files, open queue'); e.code = 'EMFILE'; throw e; });
let lw4Err = '';
try { lw4.load(); } catch (e4) { lw4Err = e4.message; }
ok(lw4Err.indexOf('too many files are open') >= 0 && lw4Err.indexOf('EMFILE') < 0, 'loader: with no cache, the operator gets a human message, never raw EMFILE');
ok(lw4.friendly(new Error('ENOENT: no such file')).indexOf('no saved job file') >= 0, 'friendly errors: a missing queue file is explained plainly');
ok(idx23.indexOf('resumeFriendlyReadError(pointErr)') >= 0 && idx23.indexOf('resumeFriendlyReadError(findErr)') >= 0, 'walk-through handlers map errors through the friendly phrasing');
const rfv = idx23.substring(idx23.indexOf('function resumeFileLooksValid'), idx23.indexOf('function resumeFileLooksValid') + 1500);
ok(rfv.indexOf('try {') >= 0 && rfv.indexOf('finally') > rfv.indexOf('fs.readSync'), 'resumeFileLooksValid: the descriptor close sits in a finally (the EMFILE leak)');


// ---------------------------------------------------------------- AA
section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v32 / minidro-v4 / jog-v4 / app-index-v57)');
const JB = '// --- SBL Job Progress (index-v24, v3.1, Dec 12 2026) BEGIN ----------';
const JE = '// --- SBL Job Progress (index-v24, v3.1, Dec 12 2026) END ------------';
ok(idx23.indexOf(JB) >= 0 && idx23.indexOf(JE) > idx23.indexOf(JB), 'job progress block markers present in index-v24');
const jobBlock = idx23.substring(idx23.indexOf(JB), idx23.indexOf(JE) + JE.length);
const jobFn = new Function(jobBlock + '\nreturn { compute: sblJobProgressCompute };');
const JP = jobFn().compute;
let jp = JP(0, 0, false, 100000);
ok(jp.active === false && jp.percent === 0 && jp.etaMs === null, 'progress: no queue = inactive (dashes on the panel)');
jp = JP(500, 1000, false, 100000);
ok(jp.active === false, 'progress: no job clock = inactive even with a queue present');
jp = JP(0, 1000, 100000, 160000);
ok(jp.active === true && jp.percent === 0 && jp.etaMs === null && jp.elapsedMs === 60000, 'progress: started, nothing executed yet = 0% and no estimate');
jp = JP(250, 1000, 100000, 160000);
ok(jp.active === true && jp.percent === 25 && jp.elapsedMs === 60000 && jp.etaMs === 180000, 'progress: 25% at 60s elapsed = 180s left (pace math)');
jp = JP(1000, 1000, 100000, 460000);
ok(jp.percent === 100 && jp.etaMs === 0, 'progress: fully executed = 100%, nothing left');
jp = JP(1500, 1000, 100000, 460000);
ok(jp.executed === 1000 && jp.percent === 100, 'progress: an over-run pointer is clamped to the total');
ok(idx23.indexOf('sblRefreshJobProgress();') >= 0 && idx23.indexOf('status.job = sblJobProgressCompute') >= 0, 'server: the update loop refreshes status.job from the executed pointer + queue total + job clock');
ok(idx23.indexOf('displayUnits: "mm"') >= 0 && idx23.indexOf("socket.on('setDisplayUnits'") >= 0 && idx23.indexOf("units === 'in' || units === 'mm'") >= 0, 'server: displayUnits broadcast field + validated setDisplayUnits handler');
ok(idx23.indexOf("jogWindow.on('minimize'") >= 0 && idx23.indexOf('showMiniDroWindow();') >= 0, 'server: minimizing the main window pops the Mini DRO up');
const jog3 = fs.readFileSync(path.join(__dirname, 'src', 'jog-v4.js'), 'utf8');
ok(jog3.indexOf("socket.emit('setDisplayUnits', unit)") >= 0, 'jog-v4: the frontend reports its units choice to the server');
ok((jog3.match(/sblReportDisplayUnits\(\);/g) || []).length >= 3, 'jog-v4: mmMode + inMode + the connect re-sync all report the units');
const minidro2 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');
ok(minidro2.indexOf('comms.displayUnits') >= 0 && minidro2.indexOf('data.machine.units') < 0, 'mini DRO v4: units come from comms.displayUnits -- the nonexistent machine.units read (the mm defect) is gone');
ok(minidro2.indexOf('id="jobLine"') >= 0 && minidro2.indexOf('jobPct') >= 0 && minidro2.indexOf('jobEta') >= 0, 'mini DRO v4: the job progress line exists under the axes');
ok(minidro2.indexOf("'--%'") >= 0 && minidro2.indexOf("'-- left'") >= 0, 'mini DRO v4: the idle state shows dashes, never stale numbers');
ok(minidro2.indexOf('fmtEta') >= 0 && minidro2.indexOf("'~' + h") >= 0, 'mini DRO v4: time left renders as a "~" pace estimate');
ok(minidro2.indexOf("emit('pause', true)") >= 0 && minidro2.indexOf("emit('resume', true)") >= 0 && minidro2.indexOf("emit('stop'") < 0, 'mini DRO v4: Pause + Resume present; still NO stop control');
ok(html30.indexOf('Mini Digital<br>Readout') >= 0 && html30.indexOf('Mini<br>DRO') < 0, 'ribbon: the button reads "Mini Digital Readout" in full, no DRO abbreviation');


// ---------------------------------------------------------------- AB
section('AB. v3.1.1: mini DRO height fix (index-v32 / minidro-v4)');
const BB = '// --- SBL Mini DRO Bounds (index-v28, v3.1.1, Dec 12 2026) BEGIN ---';
const BE = '// --- SBL Mini DRO Bounds (index-v28, v3.1.1, Dec 12 2026) END -----';
ok(idx23.indexOf(BB) >= 0 && idx23.indexOf(BE) > idx23.indexOf(BB), 'mini DRO bounds block markers present in index-v32');
const mdBoundsBlock = idx23.substring(idx23.indexOf(BB), idx23.indexOf(BE) + BE.length);
const mdBoundsFn = new Function(mdBoundsBlock + '\nreturn { migrate: sblMiniDroMigrateBounds, DEFH: SBL_MINIDRO_DEFAULT_HEIGHT, MINH: SBL_MINIDRO_MIN_HEIGHT };');
const MBM = mdBoundsFn();
ok(MBM.DEFH === 428, 'mini DRO: the default height is 428 (372 in the first v3.1.1 build; +56 for the Pause/Resume row)');
ok(MBM.MINH === 400, 'mini DRO: the minimum height is 400 (344 in the first v3.1.1 build)');
let mdb = MBM.migrate(null);
ok(mdb.width === 288 && mdb.height === 428 && mdb.x === undefined && mdb.y === undefined, 'mini DRO: no saved bounds = the 288x428 default, no position');
mdb = MBM.migrate({ width: 300, height: 288, x: 10, y: 20 });
ok(mdb.height === 428 && mdb.width === 300 && mdb.x === 10 && mdb.y === 20, 'mini DRO: a saved v3.0-era height (288) is raised to 428 -- width/x/y preserved exactly');
mdb = MBM.migrate({ width: 300, height: 399, x: 1, y: 2 });
ok(mdb.height === 428 && mdb.width === 300 && mdb.x === 1 && mdb.y === 2, 'mini DRO: a saved height just under the minimum (399) is raised to 428');
mdb = MBM.migrate({ width: 320, height: 400, x: 5, y: 6 });
ok(mdb.height === 400 && mdb.width === 320 && mdb.x === 5 && mdb.y === 6, 'mini DRO: a saved height at the minimum (400) is left untouched');
mdb = MBM.migrate({ width: 320, height: 500, x: 5, y: 6 });
ok(mdb.height === 500 && mdb.width === 320, 'mini DRO: a taller saved height (500) is left untouched');
ok(idx23.indexOf('minHeight: SBL_MINIDRO_MIN_HEIGHT') >= 0 && idx23.indexOf('sblMiniDroMigrateBounds(savedBounds)') >= 0, 'mini DRO: showMiniDroWindow wires the 400 floor + the bounds migration');
const minidro3 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');
ok(minidro3.indexOf('overflow: hidden') >= 0, 'mini DRO v4: the page hides overflow -- no scroll bar can appear');


// ---------------------------------------------------------------- AC
section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v32)');
const minidro4 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');
ok(minidro4.indexOf('id="pauseBtn"') >= 0 && minidro4.indexOf('id="resumeBtn"') >= 0, 'mini DRO v4: Pause and Resume buttons exist');
ok(minidro4.indexOf("socket.emit('pause', true)") >= 0, "mini DRO v4: Pause emits ('pause', true) -- the main window Pause Job button's exact emit");
ok(minidro4.indexOf("socket.emit('resume', true)") >= 0, "mini DRO v4: Resume emits ('resume', true) -- the main window Resume Job button's exact emit");
ok(html30.indexOf("socket.emit('pause', true)") >= 0 && html30.indexOf("socket.emit('resume', true)") >= 0, 'main window: app-index-v57 carries the same two emits -- one shared pause/resume path');
ok(idx23.indexOf("socket.on('pause'") >= 0 && idx23.indexOf("socket.on('resume'") >= 0, "server: the 'pause' / 'resume' socket handlers both windows share exist in index-v32");
ok(minidro4.indexOf("emit('stop'") < 0 && minidro4.indexOf("emit('resumeLastJob'") < 0 && minidro4.indexOf('resumeInterruptedJob') < 0, 'mini DRO v4: NO stop emit and NO stopped-job resume-engine hooks -- pause/resume of a running job only');
const mdOptsAt = idx23.indexOf("title: 'SBL Mini DRO'");
ok(mdOptsAt >= 0 && idx23.substring(mdOptsAt - 200, mdOptsAt).indexOf('autoHideMenuBar: true') >= 0, 'server: the mini DRO window options carry autoHideMenuBar');
ok(idx23.indexOf('miniDroWindow.setMenu(null)') >= 0 && idx23.indexOf('miniDroWindow.setMenuBarVisibility(false)') >= 0, 'server: the mini DRO menu is removed outright (setMenu(null) + bar hidden) -- no File/Edit/View/Window/Help');
ok((idx23.match(/autoHideMenuBar: true/g) || []).length === 3, 'server: autoHideMenuBar count is 3 -- the two pre-existing windows plus the mini DRO (main windows untouched)');
// Button state rules, exercised against the real page script with a
// stubbed DOM + socket.
const mdBody = minidro4.split('<script>')[1].split('</script>')[0];
function mkMdEl() {
  return {
    textContent: '', className: '', value: '100', disabled: false, _h: {},
    addEventListener: function(ev, fn) { this._h[ev] = fn; }
  };
}
const mdEls = {};
const mdHandlers = {};
const mdEmitted = [];
const mdSocket = {
  on: function(ev, fn) { mdHandlers[ev] = fn; },
  emit: function(ev, arg) { mdEmitted.push([ev, arg]); }
};
const mdDocument = { getElementById: function(id) { if (!mdEls[id]) { mdEls[id] = mkMdEl(); } return mdEls[id]; } };
const mdWindow = { addEventListener: function() {} };
const mdLocalStorage = { getItem: function() { return 'mm'; } };
new Function('document', 'window', 'io', 'localStorage', mdBody)(mdDocument, mdWindow, function() { return mdSocket; }, mdLocalStorage);
function mdStatus(paused, connStatus, jobActive) {
  mdHandlers['status']({
    machine: { position: { work: { x: 1, y: 2, z: 3 } }, overrides: { feedOverride: 100 } },
    comms: { displayUnits: 'mm', paused: paused, connectionStatus: connStatus },
    job: jobActive ? { active: true, total: 100, percent: 10, etaMs: 60000 } : { active: false, total: 0, percent: 0, etaMs: null }
  });
}
mdStatus(false, 3, true);
ok(mdEls.pauseBtn.disabled === false && mdEls.pauseBtn.textContent === 'Pause' && mdEls.resumeBtn.disabled === true, 'mini DRO state: running + not paused = Pause live, Resume disabled');
mdStatus(true, 4, true);
ok(mdEls.pauseBtn.disabled === true && mdEls.pauseBtn.textContent === 'PAUSED' && mdEls.pauseBtn.className === 'paused' && mdEls.resumeBtn.disabled === false, 'mini DRO state: paused = Pause shows PAUSED (marked, disabled), Resume live');
mdStatus(false, 2, false);
ok(mdEls.pauseBtn.disabled === true && mdEls.resumeBtn.disabled === true, 'mini DRO state: no job running = neither button live');
mdEls.pauseBtn._h.click();
mdEls.resumeBtn._h.click();
ok(mdEmitted.length === 2 && mdEmitted[0][0] === 'pause' && mdEmitted[0][1] === true && mdEmitted[1][0] === 'resume' && mdEmitted[1][1] === true, "mini DRO clicks: Pause emits ('pause', true), Resume emits ('resume', true) -- the main window's exact events");


// ---------------------------------------------------------------- AD
section('AD. v3.1.1: Buy Me a Coffee button (app-index-v38 / index-v32)');
const bmcAt = html30.indexOf("socket.emit('buymeacoffee', true)");
ok(bmcAt >= 0, 'coffee: the dialog coffee button emits buymeacoffee (v3.1.9: the ribbon button opens the support dialog first)');
const bmcBlock = bmcAt >= 0 ? html30.substring(html30.lastIndexOf('<button', bmcAt), html30.indexOf('</button>', bmcAt)) : '';
ok(bmcBlock.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() === 'Buy Me a Coffee', 'coffee: the button label is exactly "Buy Me a Coffee"');
ok(bmcBlock.indexOf('button primary') >= 0 && bmcBlock.indexOf('js-dialog-close') >= 0, 'coffee: the dialog coffee button is prominent (primary) and closes the dialog as it emits (v3.1.9)');
ok(idx23.indexOf('socket.on("buymeacoffee"') >= 0, 'coffee: the server handler exists in index-v32');
ok(idx23.indexOf("shell.openExternal('https://buymeacoffee.com/struckbylightningpa')") >= 0, 'coffee: the handler opens the exact Buy Me a Coffee URL via shell.openExternal');

// ---------------------------------------------------------------- AE
section('AE. v3.1.1: Feedback button (app-index-v38 / index-v32)');
const fbAt = html30.indexOf("socket.emit('sblfeedback', true)");
ok(fbAt >= 0, 'feedback: a main-bar button emits sblfeedback');
const fbBlock = fbAt >= 0 ? html30.substring(html30.lastIndexOf('<button', fbAt), html30.indexOf('</button>', fbAt)) : '';
ok(fbBlock.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() === 'Feedback', 'feedback: the button label is exactly "Feedback"');
ok(fbAt > html30.indexOf("Metro.dialog.open('#sblCoffeeDialog')") && html30.indexOf("Metro.dialog.open('#sblCoffeeDialog')") >= 0, 'feedback: the button sits right after the Buy Me a Coffee ribbon button');
ok(idx23.indexOf('socket.on("sblfeedback"') >= 0, 'feedback: the server handler exists in index-v32');
ok(idx23.indexOf("shell.openExternal('https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new')") >= 0, 'feedback: the handler opens the verified fork issues/new URL via shell.openExternal');

// ---------------------------------------------------------------- AF
section('AF. v3.1.1: SBL window + tray icons (index-v32)');
ok(idx23.indexOf("const iconPath = path.join(__dirname, 'app/img/sbl-logo.jpg');") >= 0, 'icon: the base identity icon (tray / balloon / taskbar overlay) is the SBL logo asset');
ok(idx23.indexOf("icon: path.join(__dirname, 'app/img/sbl-logo.jpg'),") >= 0, 'icon: the Mini DRO window carries the SBL logo icon');
const jogSeg = idx23.substring(idx23.indexOf('function createJogWindow'), idx23.indexOf('function createJogWindow') + 1800);
ok(jogSeg.indexOf('"/app/img/sbl-logo.jpg"') >= 0, 'icon: the main (jog) window icon is the SBL logo asset');
ok(jogSeg.indexOf('"/app/favicon.png"') < 0, 'icon: the main window no longer loads the never-existent app/favicon.png');

// ---------------------------------------------------------------- AG
section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v32 / app-index-v57)');
ok(idx23.indexOf('electron-updater') < 0, 'updater: no electron-updater reference in the shipped server');
ok(idx23.indexOf('autoUpdater') < 0, 'updater: no autoUpdater symbol in the shipped server');
ok(idx23.indexOf('quitAndInstall') < 0 && idx23.indexOf('checkForUpdates') < 0, 'updater: no quitAndInstall / checkForUpdates calls remain');
ok(idx23.indexOf('"applyUpdate"') < 0 && idx23.indexOf('"downloadUpdate"') < 0, 'updater: the update socket hooks are gone from the server');
ok(idx23.indexOf('updateready') < 0 && idx23.indexOf('updateprogress') < 0 && idx23.indexOf('updateIsDownloading') < 0, 'updater: no update broadcast events or download state remain');
ok(html30.indexOf('downloadUpdate') < 0 && html30.indexOf('applyUpdate') < 0, 'updater: the Update Ready dialog and its apply emit are gone from the main window');

// ---------------------------------------------------------------- AH
section('AH. v3.1.1: OpenBuilds outbound links removed (shipped set)');
const obUrl = /(https?:)?\/\/[^\s"'<>]*(openbuilds\.com|openbuildspartstore\.com|getfabber\.com)/;
ok(!obUrl.test(idx23), 'links: no OpenBuilds / partstore / fabber URL in the shipped server');
ok(!obUrl.test(html30), 'links: no OpenBuilds / partstore / fabber URL in the main window');
ok(!obUrl.test(main15), 'links: no OpenBuilds / partstore / fabber URL in main.js');
ok(!obUrl.test(minidro4), 'links: no OpenBuilds / partstore / fabber URL in the Mini DRO page');
const goneEvents = ['opencam', 'openbuilds', 'opendocs', 'openforum', 'lightburn', 'vectric', 'fabber', 'openbuildspartstore'];
ok(goneEvents.every(function(ev) { return html30.indexOf("emit('" + ev + "'") < 0; }), 'links: no frontend entry point emits a removed link event');
ok(goneEvents.every(function(ev) { return idx23.indexOf('socket.on("' + ev + '"') < 0; }), 'links: no server handler remains for a removed link event');
ok(idx23.indexOf('socket.on("carveco"') >= 0, 'links: the carveco handler (not an OpenBuilds link) survives untouched');


// ---------------------------------------------------------------- AI
section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v38 / index-v32)');
const visitAt = html30.indexOf("socket.emit('visitsbldesigns', true)");
ok(visitAt >= 0, 'visit: a main-bar button emits visitsbldesigns');
const visitBlock = visitAt >= 0 ? html30.substring(html30.lastIndexOf('<button', visitAt), html30.indexOf('</button>', visitAt)) : '';
ok(visitBlock.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() === 'SBL Designs', 'visit: the button label is exactly "SBL Designs"');
ok(visitBlock.indexOf('ribbon-button') >= 0, 'visit: the button carries the ribbon-button style of its neighbours');
ok(visitBlock.indexOf('img/sbl-logo.jpg') >= 0, 'visit: the button keeps its SBL logo face');
ok(visitAt >= 0 && html30.substring(visitAt, visitAt + 700).indexOf('<span class="title">Visit</span>') >= 0, 'visit: the button sits in its original "Visit" ribbon group');
ok(html30.indexOf("emit('openbuilds'") < 0, 'visit: the restored button does NOT emit the removed openbuilds event');
ok(idx23.indexOf('socket.on("visitsbldesigns"') >= 0, 'visit: the server handler exists in index-v32');
ok(idx23.indexOf("shell.openExternal('https://sbldesigns.art')") >= 0, 'visit: the handler opens exactly https://sbldesigns.art via shell.openExternal');


// ---------------------------------------------------------------- AJ
section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v41 / index-v32 / sbl-thunder.wav)');
const thunderPath = path.join(__dirname, 'src', 'sbl-thunder.wav');
ok(fs.existsSync(thunderPath), 'thunder: the sbl-thunder.wav asset exists in src/');
const thunderBuf = fs.existsSync(thunderPath) ? fs.readFileSync(thunderPath) : Buffer.alloc(0);
ok(thunderBuf.length > 40000 && thunderBuf.length < 1000000, 'thunder: the asset is lean (' + thunderBuf.length + ' bytes, under 1 MB)');
ok(thunderBuf.length >= 44 && thunderBuf.slice(0, 4).toString('latin1') === 'RIFF' && thunderBuf.slice(8, 12).toString('latin1') === 'WAVE', 'thunder: the asset is a genuine WAV (RIFF/WAVE header)');
const thunderRate = thunderBuf.length >= 44 ? thunderBuf.readUInt32LE(24) : 0;
const thunderByteRate = thunderBuf.length >= 44 ? thunderBuf.readUInt32LE(28) : 0;
const thunderData = thunderBuf.length >= 44 ? thunderBuf.readUInt32LE(40) : 0;
const thunderDur = thunderByteRate > 0 ? thunderData / thunderByteRate : 0;
ok(thunderRate === 44100 && thunderDur >= 5.75 && thunderDur <= 6.25, 'thunder: 44.1 kHz, full crack-and-crackle duration (' + thunderDur.toFixed(2) + ' s)');
let thunderPeak = 0;
for (let ti = 44; ti + 1 < thunderBuf.length; ti += 2) { const tv = Math.abs(thunderBuf.readInt16LE(ti)); if (tv > thunderPeak) { thunderPeak = tv; } }
ok(thunderPeak >= 20000 && thunderPeak <= 26000, 'thunder: mastered with HEADROOM (peak ' + thunderPeak + ' of 32767, about -3 dB -- punchy, no tearing)');
ok(main15.indexOf("new Audio('/img/sbl-thunder.wav')") >= 0, 'thunder: main-v41 loads the asset for the splash');
ok(main15.indexOf('playSplashThunder();') >= 0, 'thunder: playback fires in the splash intro path');
ok(main15.indexOf('splashThunder.play()') >= 0, 'thunder: the play call exists');
ok(main15.indexOf('splashThunderPlayed = true;') >= 0 && main15.indexOf('if (splashThunderPlayed || !splashThunder)') >= 0, 'thunder: a played-flag enforces ONE-SHOT playback (no replay on later windows)');
ok(main15.indexOf('splashThunder.loop') < 0, 'thunder: no loop is set on the splash audio');
ok(main15.indexOf('thunderPromise.catch(function() {});') >= 0, 'thunder: a rejected play() promise is swallowed (failure guard)');
ok(main15.indexOf('splashThunder = null;') >= 0, 'thunder: a failed Audio construction degrades to null (failure guard)');
ok(main15.indexOf('splashThunder.pause()') >= 0, 'thunder: dismissing the splash stops the thunder tail');
ok(main15.indexOf('splashThunder.volume = 1.0;') >= 0, 'thunder: playback volume is full (hit it hard)');
ok(idx23.indexOf("autoplayPolicy: 'no-user-gesture-required'") >= 0, 'thunder: the jog window autoplayPolicy unlocks the splash sound (index-v32)');


// ---------------------------------------------------------------- AK
section('AK. v3.1.3: Slab Flattening wizard (surfacing-v37)');
const surf19 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
function countIn(text, needle) { return text.split(needle).length - 1; }
ok(surf19.indexOf('surfStage2Pick(\\"slab\\")') >= 0, 'slab: Stage 2 offers the Slab Flattening route (v3.1.13 -- the profile selector is gone; the kind pick writes the profile)');
ok(surf19.indexOf('id="surfaceSlabSide"') >= 0 && surf19.indexOf('id="surfaceSlabFinish"') >= 0, 'slab: Side + Finish Height fields exist in the wizard form');
ok(surf19.indexOf('// SBL-SLAB-PURE-BEGIN') >= 0 && surf19.indexOf('// SBL-SLAB-PURE-END') > surf19.indexOf('// SBL-SLAB-PURE-BEGIN'), 'slab: the pure pass-math block markers are present');
ok(surf19.indexOf('function surfSlabLevels(') >= 0 && surf19.indexOf('function surfSlabHighLow(') >= 0 && surf19.indexOf('function surfSlabRegion(') >= 0, 'slab: the pass-math helpers exist (levels / high-low / region)');
ok(surf19.indexOf('function surfSlabOpen()') >= 0 && surf19.indexOf('function surfSlabCapture()') >= 0, 'slab: the capture dialogue + capture function exist');
ok(surf19.indexOf('surfSlabPushPoint({ x: w.x, y: w.y, z: w.z })') >= 0, 'slab: capture stores the live work X/Y/Z as one point (v3.1.14: through the shared push every entry path uses)');
ok(surf19.indexOf('st.machine.position.work') >= 0, 'slab: capture reads the machine position from the live status (the DRO values)');
ok(countIn(surf19, 'G10 P0 L20 Z0') >= 2, 'slab: zeroing off the wasteboard uses the program zero mechanism (Cup Setup + slab capture)');
ok(surf19.indexOf('function surfSlabJogPad()') >= 0 && countIn(surf19, 'surfJogBtn("slab"') >= 6 && countIn(surf19, 'surfJogBtn("cup"') >= 6, 'slab: the wizard carries its OWN X/Y/Z jog pads (all six directions inside both dialogues, press-driven since v3.1.7)');
ok(countIn(surf19, 'sendGcode("$J=G91 G21 " + axis') >= 2, 'slab: in-wizard jogging uses the same sendGcode $J machinery as the main window (Cup Setup pad + slab pad)');
ok(surf19.indexOf('function surfJobRunning()') >= 0 && countIn(surf19, 'surfJobRunning()') >= 5, 'slab: the job-state lockout exists and guards jogging, zeroing and capturing');
ok(surf19.indexOf('rs.indexOf("Run") == 0') >= 0 && surf19.indexOf('rs.indexOf("Hold") == 0') >= 0 && surf19.indexOf('rs.indexOf("Door") == 0') >= 0, 'slab: the lockout reads the broadcast run state (Run / Hold / Door)');
ok(surf19.indexOf('data.surfaceCupMode == "slab"') >= 0 && surf19.indexOf('createSlabFlattenGcode(data)') >= 0, 'slab: job generation dispatches the slab profile to its own generator');
ok(countIn(surf19, 'editor.session.setValue(gcode)') >= 2 && countIn(surf19, 'parseGcodeInWebWorker(gcode)') >= 2, 'slab: the generated flattening loads through the normal job pipeline (editor + worker), like every wizard job');
ok(surf19.indexOf('function surfSlabSvgCup()') >= 0 && surf19.indexOf('function surfSlabSvgPoints()') >= 0 && surf19.indexOf('function surfSlabSvgFlip()') >= 0, 'slab: the un-cupping pictures exist (cup cross-section / six-point map / flip diagram)');
ok(surf19.indexOf('Flatten one side first, then flip the slab') >= 0 && surf19.indexOf('Side 1, flip, Side 2') >= 0, 'slab: the two-sided workflow is stated in the wizard (flatten, flip, flatten against the true face)');
ok(countIn(surf19, 'What is your finish height?') >= 2, 'slab: the flip step prompts for the finish height (plan preview + Side 2 screen)');
ok(surf19.indexOf("is above the flipped slab's lowest point") >= 0, 'slab: a finish height above the flipped slab lowest point is refused');
ok(surf19.indexOf('function surfSlabPlanHtml()') >= 0 && surf19.indexOf('every pass is trimmed to the wood') >= 0 && surf19.indexOf('id="surfaceSlabSummary"') >= 0, 'slab: the wizard shows the noted highest/lowest and the computed pass plan before running');
ok(countIn(surf19, 'max-height:74vh; overflow-y:auto') === 5, 'slab: the scrolling wrappers remain on the form, Stage 2 and the prompts (v3.1.14: the capture + Cup Setup bodies do NOT scroll -- their dialogues grow to fit)');
ok(surf19.indexOf('padding-right:6px;"><div id="surfSlabBody">') >= 0 && surf19.indexOf('padding-right:6px;"><div id="surfMeasureBody">') >= 0, 'slab: the capture + Cup Setup dialogue bodies sit inside the scroll wrappers');
ok(surf19.indexOf('caption: "Cancel"') >= 0 && surf19.indexOf('caption: "Proceed"') >= 0 && surf19.indexOf('caption: "Done"') >= 0 && surf19.indexOf('caption: "Measure the slab"') < 0, 'slab: Stage 1 carries Cancel / Proceed only (v3.1.13 -- Measure moved into Stage 2); the dialogues keep Done');
ok(countIn(surf19, 'display:flex') >= 3 && surf19.indexOf("width: 'fit-content'") >= 0, 'slab: the capture dialogue sizes to its content (fit-content, v3.1.14) and stays columnar (flex columns: picture/plan beside jog/controls)');
const slabPure = surf19.substring(surf19.indexOf('// SBL-SLAB-PURE-BEGIN'), surf19.indexOf('// SBL-SLAB-PURE-END'));
const slabFns = new Function(slabPure + '\nreturn { levels: surfSlabLevels, highlow: surfSlabHighLow, region: surfSlabRegion, plan: surfSlabPlan };')();
function levelsEq(got, want) { return JSON.stringify(got) === JSON.stringify(want); }
ok(levelsEq(slabFns.levels(25, 21, 2), [23, 21]), 'slab math: highest 25, lowest 21, 2 per pass -> 2 passes [23, 21], final exactly on the lowest (Dennis formula: ceil(4/2))');
ok(levelsEq(slabFns.levels(25, 20, 2), [23, 21, 20]), 'slab math: a partial final step lands exactly on the lowest point [23, 21, 20]');
ok(levelsEq(slabFns.levels(22, 22, 2), []), 'slab math: level readings -> nothing to cut');
ok(levelsEq(slabFns.levels(10, -3, 2), [8, 6, 4, 2, 0]), 'slab math: a lowest reading below zero clamps the floor at wasteboard zero - never below Z0');
const s2 = slabFns.levels(30, 19.05, 2);
ok(s2.length === 6 && Math.abs(s2[s2.length - 1] - 19.05) < 1e-9 && s2.every(function(z) { return z >= 19.05 - 1e-9 && z < 30; }), 'slab math (Side 2): passes run from the flipped slab heights down to the finish height, never below it');
const sweepCases = [[26.4, 21.05, 1.5], [19.2, 18.9, 0.4], [50, 0.2, 3]];
let sweepOk = true;
for (const sc of sweepCases) {
  const lv = slabFns.levels(sc[0], sc[1], sc[2]);
  if (!lv.length) { sweepOk = false; break; }
  for (let i = 0; i < lv.length; i++) {
    const above = i === 0 ? sc[0] : lv[i - 1];
    if (!(lv[i] < sc[0] && lv[i] >= Math.max(sc[1], 0) - 1e-9 && (above - lv[i]) <= sc[2] + 1e-9)) { sweepOk = false; }
  }
  if (Math.abs(lv[lv.length - 1] - Math.max(sc[1], 0)) > 1e-9) { sweepOk = false; }
}
ok(sweepOk, 'slab math: bounded sweep - no level above the highest, none below the floor, steps never exceed depth-per-pass, final exactly on the floor');
const hlTest = slabFns.highlow([{ z: 3 }, { z: 9 }, { z: 5 }]);
ok(hlTest && hlTest.high === 9 && hlTest.low === 3 && slabFns.highlow([]) === null, 'slab math: the wizard notes the highest and lowest of the captured heights');
const rgTest = slabFns.region([{ x: 10, y: 10, z: 5 }, { x: 110, y: 10, z: 5 }, { x: 10, y: 60, z: 5 }, { x: 110, y: 60, z: 5 }, { x: 60, y: 10, z: 5 }, { x: 60, y: 60, z: 5 }], 20);
ok(rgTest.x0 === 20 && rgTest.x1 === 100 && rgTest.y0 === 20 && rgTest.y1 === 50, 'slab math: the raster region spans the captured points, inset by the bit radius');
const planTest = slabFns.plan([{ x: 0, y: 0, z: 25 }, { x: 10, y: 0, z: 21 }], 2, null);
ok(planTest && planTest.floor === 21 && levelsEq(planTest.levels, [23, 21]), 'slab math: the plan preview uses the same bounded levels the generator runs');


// ---------------------------------------------------------------- AL
section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v37)');
ok(surf19.indexOf('function surfSlabCorners(') >= 0 && surf19.indexOf('function surfSlabQuad(') >= 0 && surf19.indexOf('function surfSlabSurfaceModel(') >= 0 && surf19.indexOf('function surfSlabLineSegments(') >= 0, 'slab v3.1.4: the surface helpers exist (corner classification / corner quad / surface model / line trimming)');
ok(surf19.indexOf('surfSlabQuad(truePts, dia)') >= 0 && surf19.indexOf('surfSlabLineSegments(surfModel') >= 0 && surf19.indexOf('surfSlabClipSpan(quadInfo.verts') >= 0, 'slab v3.1.4: generation clips each line to the corner quad and trims it to the modelled surface');
ok(surf19.indexOf('(SBL v3.1.4)') >= 0 && surf19.indexOf('surface-trimmed:') >= 0, 'slab v3.1.4: the job header + per-pass comments carry the v3.1.4 stamp and the trimming note');
ok(surf19.indexOf('var fv = quadInfo.verts;') >= 0, 'slab v3.1.4: the framing pass traces the corner territory (the inset quad), not a rectangle');
const slabPure20 = surf19.substring(surf19.indexOf('// SBL-SLAB-PURE-BEGIN'), surf19.indexOf('// SBL-SLAB-PURE-END'));
const slabFns20 = new Function(slabPure20 + '\nreturn { corners: surfSlabCorners, quad: surfSlabQuad, model: surfSlabSurfaceModel, sz: surfSlabSurfaceZ, clip: surfSlabClipSpan, segs: surfSlabLineSegments, levels: surfSlabLevels };')();
function approxEq(a, b, tol) { return Math.abs(a - b) <= tol; }
// The cupped slab of Dennis's worked example - corners high (25),
// end middles low (20) - in a scrambled capture order, to prove
// the classification does not depend on capture order.
const cupA = [{ x: 400, y: 300, z: 25 }, { x: 0, y: 150, z: 20 }, { x: 0, y: 0, z: 25 }, { x: 400, y: 0, z: 25 }, { x: 0, y: 300, z: 25 }, { x: 400, y: 150, z: 20 }];
const clsA = slabFns20.corners(cupA);
ok(!!clsA && clsA.corners.length === 4 && clsA.middles.length === 2 && clsA.middles.every(function(p) { return p.z === 20; }) && clsA.corners.every(function(p) { return p.z === 25; }), 'slab v3.1.4 math: the six captures classify into the four corners + the two end middles, in any capture order');
const quadA = slabFns20.quad(cupA, 20);
ok(quadA.fromCorners === true && quadA.verts.map(function(v) { return v.x + ',' + v.y; }).sort().join(' ') === '10,10 10,290 390,10 390,290', 'slab v3.1.4 math: the territory is the corner quad inset by the bit radius (10mm on a 20mm bit)');
const modA = slabFns20.model(cupA);
ok(!!modA && modA.low === 20 && modA.high === 25 && approxEq(slabFns20.sz(modA, 0, 0), 25, 1e-9) && approxEq(slabFns20.sz(modA, 0, 150), 20, 1e-9) && approxEq(slabFns20.sz(modA, 200, 150), 20, 1e-9) && approxEq(slabFns20.sz(modA, 200, 10), 24.6667, 0.01), 'slab v3.1.4 math: the modelled surface passes through the captures (corner 25, end middle 20, slab centre 20, near-corner 24.67)');
ok(slabFns20.segs(modA, 23, 10, 390, 150, true, 20).length === 0, 'slab v3.1.4 math (cupped): a shallow pass over the hollow cuts NOTHING - no sweeping over the low middle');
const segCornerRow = slabFns20.segs(modA, 23, 10, 390, 10, true, 20);
ok(segCornerRow.length === 1 && segCornerRow[0][0] === 10 && segCornerRow[0][1] === 390, 'slab v3.1.4 math (cupped): the same shallow pass along the high corner row cuts its full stretch');
ok(slabFns20.segs(modA, 23, 10, 390, 75, true, 20).length === 0 && slabFns20.segs(modA, 22, 10, 390, 75, true, 20).length === 1, 'slab v3.1.4 math (cupped): a mid-slope line joins in only when the pass drops to where its wood stands');
const segFinal = slabFns20.segs(modA, 20, 10, 390, 150, true, 20);
ok(segFinal.length === 1 && segFinal[0][0] === 10 && segFinal[0][1] === 390, 'slab v3.1.4 math (cupped): the final pass - exactly on the lowest point - covers the whole line, so the face comes out flat');
// Asymmetric ends (one end's middle much lower): trimming must
// also shorten a single line, not just skip whole lines.
const cupB = [{ x: 0, y: 0, z: 26 }, { x: 0, y: 300, z: 26 }, { x: 400, y: 0, z: 26 }, { x: 400, y: 300, z: 26 }, { x: 0, y: 150, z: 19 }, { x: 400, y: 150, z: 24 }];
const modB = slabFns20.model(cupB);
const segB = slabFns20.segs(modB, 22, 10, 390, 150, true, 20);
ok(segB.length === 1 && segB[0][0] >= 230 && segB[0][0] <= 245 && segB[0][1] === 390, 'slab v3.1.4 math (uneven cup): the centre line at a mid pass is trimmed to the deep end only - the bit starts where the wood is (crossing 240, padded to 235)');
ok(slabFns20.segs(modB, 25.5, 10, 390, 150, true, 20).length === 0, 'slab v3.1.4 math (uneven cup): above both end middles, the centre line cuts nothing');
// Tapered slab: 330 wide at one end, 381 at the other - the
// region is the quadrilateral, so pass width follows the slab.
const taperC = [{ x: 0, y: 0, z: 25 }, { x: 0, y: 330, z: 25 }, { x: 500, y: 0, z: 25 }, { x: 500, y: 381, z: 25 }, { x: 0, y: 165, z: 21 }, { x: 500, y: 190.5, z: 21 }];
const quadC = slabFns20.quad(taperC, 20);
ok(quadC.fromCorners === true, 'slab v3.1.4 math (taper): the territory comes from the four corners, not a bounding box');
const spanC100 = slabFns20.clip(quadC.verts, 100, true);
ok(!!spanC100 && approxEq(spanC100[0], 10, 1e-6) && approxEq(spanC100[1], 490, 1e-6), 'slab v3.1.4 math (taper): low on the slab, a pass runs the full inset width');
const spanC340 = slabFns20.clip(quadC.verts, 340, true);
ok(!!spanC340 && spanC340[0] > 150 && spanC340[0] < 250 && approxEq(spanC340[1], 490, 1e-6), 'slab v3.1.4 math (taper): at the narrow end height the pass starts deep inside (x~197) - a bounding box would cut air from x=10');
ok(slabFns20.clip(quadC.verts, 375, true) === null, 'slab v3.1.4 math (taper): a line beyond the quad territory is skipped entirely');
// Fallbacks: unclassifiable captures keep the v3.1.3 behaviour.
const fiveD = [{ x: 10, y: 10, z: 5 }, { x: 110, y: 10, z: 5 }, { x: 10, y: 60, z: 5 }, { x: 110, y: 60, z: 5 }, { x: 60, y: 10, z: 5 }];
const quadD = slabFns20.quad(fiveD, 20);
ok(slabFns20.corners(fiveD) === null && slabFns20.model(fiveD) === null && quadD.fromCorners === false && quadD.minX === 20 && quadD.maxX === 100 && quadD.minY === 20 && quadD.maxY === 50, 'slab v3.1.4 math (fallback): unclassifiable captures fall back to the v3.1.3 bounding-box region and full-span lines');
// A dead-level slab still behaves: nothing to cut, and any pass
// at its own height covers fully.
const levelE = [{ x: 0, y: 0, z: 22 }, { x: 0, y: 300, z: 22 }, { x: 400, y: 0, z: 22 }, { x: 400, y: 300, z: 22 }, { x: 0, y: 150, z: 22 }, { x: 400, y: 150, z: 22 }];
const modE = slabFns20.model(levelE);
const segE = slabFns20.segs(modE, 22, 10, 390, 150, true, 20);
ok(segE.length === 1 && segE[0][0] === 10 && segE[0][1] === 390 && slabFns20.levels(22, 22, 2).length === 0, 'slab v3.1.4 math (level slab): no passes are calculated, and a pass at the slab height would cover fully');
// Side 2: passes run to the finish height and land exactly.
const side2F = [{ x: 0, y: 0, z: 30 }, { x: 0, y: 300, z: 30 }, { x: 400, y: 0, z: 30 }, { x: 400, y: 300, z: 30 }, { x: 0, y: 150, z: 24 }, { x: 400, y: 150, z: 24 }];
const modF = slabFns20.model(side2F);
const segFfinal = slabFns20.segs(modF, 19.05, 10, 390, 150, true, 20);
ok(slabFns20.segs(modF, 28, 10, 390, 150, true, 20).length === 0 && segFfinal.length === 1 && segFfinal[0][0] === 10 && segFfinal[0][1] === 390, 'slab v3.1.4 math (Side 2): the first pass skips the hollow, the final pass at the finish height covers fully and lands exactly on it');


// ---------------------------------------------------------------- AM
section('AM. v3.1.6: Dennis\'s pick -- the classic tearing crackle -- and the splash lasts as long as the thunder (main-v41 / sbl-thunder.wav)');
const crypto315 = require('crypto');
const thunderSha315 = crypto315.createHash('sha256').update(thunderBuf).digest('hex');
ok(thunderSha315 === '03ea5ea76a9dc09fe32f76a907536a03dc05802c1f0690b29b861318974ff19c' && thunderSha315 !== 'e8dbd75964854a80646b38d845ea460b825da70f7d1a55cdc1a19024a3b61fcf', 'thunder v3.1.6: the shipped WAV IS Dennis\'s pick -- the craigsmith classic clap (Freesound #486275, CC0) -- and NOT the v3.1.5 stephan recording he called lame');
ok(main15.indexOf('SBL_THUNDER_INTRO_MS') >= 0 && main15.indexOf('splashThunder.duration') >= 0 && main15.indexOf('loadedmetadata') >= 0, 'splash v3.1.5: the intro length comes from the thunder itself (the Audio duration, read on loadedmetadata), not a fixed hold');
ok(main15.indexOf('splashThunderTimer = setTimeout(dismissSplash, holdMs);') >= 0 && main15.indexOf('armThunderDismiss') >= 0, 'splash v3.1.5: a thunder timer drives the splash dismissal');
const introMatch315 = main15.match(/var SBL_THUNDER_INTRO_MS = (\d+);/);
ok(!!introMatch315 && Math.abs(parseInt(introMatch315[1], 10) - thunderDur * 1000) <= 250, 'splash v3.1.6 PAIRING: the intro constant (' + (introMatch315 ? introMatch315[1] : '?') + ' ms) equals the shipped thunder length (' + (thunderDur * 1000).toFixed(0) + ' ms) within 250 ms -- the intro lasts as long as the thunder');
// The crackle body: Dennis's pick is a vintage clap -- an
// abrupt crack at ~270 ms tearing into SECONDS of sustained
// crackle. The failure of the 1-second snare-drum synth was a
// sound that was over before it started; this file must still
// be working at 4 s. Measured on the shipped samples.
function rmsBetween316(fromSamp, toSamp) {
  let sq = 0, n = 0;
  for (let ti = 44 + fromSamp * 2; ti + 1 < thunderBuf.length && (ti - 44) / 2 < toSamp; ti += 2) { const tv = thunderBuf.readInt16LE(ti); sq += tv * tv; n++; }
  return n ? Math.sqrt(sq / n) : 0;
}
const bodyRms316 = rmsBetween316(44100, 176400);
ok(bodyRms316 >= 4000, 'thunder v3.1.6: the crackle body (1-4 s) is SUSTAINED (RMS ' + bodyRms316.toFixed(0) + ' of 32767 -- seconds of tearing crackle, not a 1 s snap)');
const lateRms316 = rmsBetween316(176400, 238140);
ok(lateRms316 >= 2500, 'thunder v3.1.6: still crackling past 4 s (RMS ' + lateRms316.toFixed(0) + ' in 4.0-5.4 s, before the tail fade)');
let crackIdx316 = -1;
for (let ti = 44; ti + 1 < thunderBuf.length; ti += 2) { if (Math.abs(thunderBuf.readInt16LE(ti)) >= 0.5 * thunderPeak) { crackIdx316 = (ti - 44) / 2; break; } }
const crackMs316 = crackIdx316 >= 0 ? crackIdx316 / 44.1 : -1;
ok(crackMs316 >= 150 && crackMs316 <= 400, 'thunder v3.1.6: the crack lands up front, after a breath of quiet (' + crackMs316.toFixed(0) + ' ms -- the vintage clap leading edge, exactly as Dennis auditioned it)');


// ---------------------------------------------------------------- AN
section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v41 / app-index-v57)');
let crackIdx315 = -1;
for (let ti = 44; ti + 1 < thunderBuf.length; ti += 2) { if (Math.abs(thunderBuf.readInt16LE(ti)) >= 0.5 * thunderPeak) { crackIdx315 = (ti - 44) / 2; break; } }
const crackMs315 = crackIdx315 >= 0 ? crackIdx315 / 44.1 : -1;
const crackMatch315 = main15.match(/var SBL_THUNDER_CRACK_MS = (\d+);/);
ok(!!crackMatch315 && crackMs315 > 0 && Math.abs(parseInt(crackMatch315[1], 10) - crackMs315) <= 100, 'sync PAIRING: the flash offset in the code (' + (crackMatch315 ? crackMatch315[1] : '?') + ' ms) equals the measured crack onset in the shipped thunder (' + crackMs315.toFixed(0) + ' ms -- first sample at half the strike peak) within 100 ms');
ok(main15.indexOf('setTimeout(fireBoltFlash, SBL_THUNDER_CRACK_MS)') >= 0 && main15.indexOf('function fireBoltFlash()') >= 0, 'sync: the flash is scheduled from the crack offset when the thunder starts');
ok(html30.indexOf('id="sblboltflash"') >= 0, 'sync: the splash markup carries the lightning flash overlay');
ok(main15.indexOf("document.getElementById('sblboltflash')") >= 0 && main15.indexOf('clearTimeout(splashBoltTimer)') >= 0, 'sync: the flash drives the overlay, and dismissing the splash cancels a pending flash');

// ---------------------------------------------------------------- AO
section('AO. v3.1.6 REGRESSION: the wizard reads the SAME connection state as the main window (surfacing-v37)');
// The bug Dennis hit live (Dec 12 2026, 19:08 EST): connected on
// COM3, main-window jogging fine, but every wizard jog said "not
// connected" -- surfMeasureConnected demanded connectionStatus
// == 3, which is PLAYING; a connected, idle machine reports 2.
// These checks exercise the REAL gate functions extracted from
// surfacing-v40.js against simulated broadcast states.
ok(surf19.indexOf('st.comms.connectionStatus > 0') >= 0, 'wizard fix: the connection gate follows the main window rule (connected = connectionStatus > 0; ui.js setJogPanel disables jog only at 0)');
ok(surf19.indexOf('connectionStatus == 3') < 0, 'wizard fix: the == 3 (PLAYING) demand is GONE from the wizard source');
function surfFnSrc(name) {
  const start = surf19.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0, i = surf19.indexOf('{', start);
  for (; i < surf19.length; i++) {
    if (surf19[i] === '{') { depth++; }
    else if (surf19[i] === '}') { depth--; if (depth === 0) { return surf19.substring(start, i + 1); } }
  }
  return '';
}
const aoNames = ['surfStatus', 'surfMeasureConnected', 'surfJobRunning', 'surfMeasureMsg', 'surfSlabMsg', 'surfFmt', 'surfJogStepVal', 'surfJog', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureMove', 'surfSlabJogStepVal', 'surfSlabJog', 'surfSlabSetZero', 'surfSlabCapture', 'surfSlabHighLow', 'surfSlabUnitWord', 'surfSlabFmt', 'surfSlabSummaryUpdate', 'surfSlabSavePoints', 'surfStartupLocked', 'surfSlabSaveZero', 'surfSlabPushPoint'];
const aoSrc = aoNames.map(surfFnSrc).join('\n');
ok(aoNames.every(function(n) { return aoSrc.indexOf('function ' + n + '(') >= 0; }), 'wizard regression: all gate functions extracted from the real wizard source');
function mkSurfSim() {
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = 0;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabConfirmStep = false;',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var jogRateX = 4000; var jogRateZ = 2000;',
    'var surfSlabZeroStored = null; var surfSlabZeroFromStore = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'function surfSlabRender() {}',
    'function surfMeasureRender() {}'
  ].join('\n');
  const extMsgs = {};
  const docStub = { getElementById: function(id) { return (id === 'surfSlabMsg' || id === 'surfMeasureMsg') ? {} : null; } };
  const jqStub = function(sel) { return { html: function(t) { if (typeof t !== "undefined") { extMsgs[sel] = t; } }, val: function() { return ""; } }; };
  const factory = new Function('document', '$', '__msgsBox', 'localStorage', prelude + '\n' + aoSrc + '\nreturn { connected: surfMeasureConnected, jobRunning: surfJobRunning, jog: surfJog, slabJog: surfSlabJog, measureZero: surfMeasureSetZero, measureMove: surfMeasureMove, slabZero: surfSlabSetZero, slabCapture: surfSlabCapture, sent: __sent, msgs: __msgsBox, slabPoints: function() { return surfSlabPoints; }, slabZeroed: function() { return surfSlabZeroed; }, setMeasurePoints: function(p) { surfMeasurePoints = p; surfMeasureStep = 0; } };');
  return factory(docStub, jqStub, extMsgs, { getItem: function(k) { return null; }, setItem: function(k, v) {} });
}
function aoSetStatus(conn, run) {
  global.laststatus = { comms: { connectionStatus: conn, runStatus: run }, machine: { position: { work: { x: 10, y: 20, z: 5 } } } };
}
// Scenario 1: connected and idle -- Dennis at the machine.
aoSetStatus(2, 'Idle');
let sim = mkSurfSim();
sim.setMeasurePoints([{ field: '#x', label: 'P1', x: 10, y: 20 }]);
ok(sim.connected() === true, 'wizard regression (connected, idle): the gate reads CONNECTED at connectionStatus 2 -- the state Dennis was in');
sim.slabJog('X', 1);
ok(sim.sent.length === 1 && sim.sent[0].indexOf('$J=G91 G21 X') === 0, 'wizard regression (connected, idle): the SLAB jog pad sends its $J jog -- the exact press that failed live');
sim.jog('Y', -1);
ok(sim.sent.length === 2 && sim.sent[1].indexOf('$J=G91 G21 Y') === 0, 'wizard regression (connected, idle): the Cup Setup jog pad sends too (same helper, same fix)');
sim.slabZero();
ok(sim.sent.some(function(g) { return g.indexOf('G10 P0 L20 Z0') >= 0; }) && sim.slabZeroed() === true, 'wizard regression (connected, idle): slab Set Z zero sends G10 P0 L20 Z0 off the wasteboard');
const sentBeforeZero = sim.sent.length;
sim.measureZero();
ok(sim.sent.length > sentBeforeZero && sim.sent.some(function(g) { return g.indexOf('G10 P0 L20 Z0') >= 0; }), 'wizard regression (connected, idle): Cup Setup Set Zero sends G10 too');
sim.slabCapture();
ok(sim.slabPoints().length === 1 && sim.slabPoints()[0].z === 5, 'wizard regression (connected, idle): Capture reads the live position from the broadcast (z = 5)');
const sentBeforeMove = sim.sent.length;
sim.measureMove();
ok(sim.sent.length > sentBeforeMove, 'wizard regression (connected, idle): Cup Setup Move sends its G0 move');
// Scenario 2: genuinely disconnected -- the message, and only then.
aoSetStatus(0, '');
sim = mkSurfSim();
ok(sim.connected() === false, 'wizard regression (disconnected): the gate reads NOT connected at connectionStatus 0');
sim.slabJog('X', 1);
ok(sim.sent.length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('Not connected') >= 0, 'wizard regression (disconnected): slab jog is blocked and says "Not connected" -- only in this state');
sim.jog('X', 1);
ok(sim.sent.length === 0 && (sim.msgs['#surfMeasureMsg'] || '').indexOf('Not connected') >= 0, 'wizard regression (disconnected): Cup Setup jog is blocked with the same message');
sim.slabZero();
sim.slabCapture();
ok(sim.sent.length === 0 && sim.slabPoints().length === 0 && sim.slabZeroed() === false, 'wizard regression (disconnected): zero and capture are blocked too -- nothing is sent, nothing is recorded');
// Scenario 3: connected but a job is PLAYING (connectionStatus 3) --
// the lockout fires with its OWN message, never "not connected".
aoSetStatus(3, 'Run');
sim = mkSurfSim();
ok(sim.connected() === true && sim.jobRunning() === true, 'wizard regression (job playing): connected AND job-running are both true -- separate questions, separate answers');
sim.slabJog('X', 1);
ok(sim.sent.length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('job is running') >= 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('Not connected') < 0, 'wizard regression (job playing): jog is locked out with the JOB message -- the "not connected" message does not fire');
sim.slabCapture();
ok(sim.slabPoints().length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('job is running') >= 0, 'wizard regression (job playing): capture is locked out with the job message too');
// Scenario 4: connected, job on HOLD -- still the job message.
aoSetStatus(2, 'Hold:0');
sim = mkSurfSim();
sim.slabJog('Z', -1);
ok(sim.sent.length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('job is running') >= 0, 'wizard regression (job on hold): jog is locked out with the job message');
delete global.laststatus;

// ---------------------------------------------------------------- AP
section('AP. v3.1.7: CONTINUOUS travel on the wizard jog pads -- the main window mechanism, mirrored (surfacing-v37)');
// Dennis, live at the machine on v3.1.6 (Dec 12 2026, 19:28
// EST): the wizard pad worked, but stepping 0.1 / 0.01 / 0.001
// across a slab to the capture points is no way to travel --
// "I need continuous feed on travel instead of .1 .01 .001."
// v3.1.7 mirrors jog.js: the same allowContinuousJog mode,
// the same $J 1000 mm start (soft-limit clamped), the same
// cancelJog() stop. These checks exercise the REAL wizard
// functions extracted from surfacing-v40.js.
ok(surf19.indexOf('function surfJogTravelStart(') >= 0 && surf19.indexOf('function surfJogTravelStop(') >= 0 && surf19.indexOf('function surfJogPress(') >= 0 && surf19.indexOf('function surfJogRelease(') >= 0, 'continuous: the wizard has press-and-hold travel (press / start / stop / release)');
ok(surf19.indexOf("localStorage.setItem('continuousJog'") >= 0 && surf19.indexOf("getElementById('jogTypeContinuous')") >= 0, 'continuous: the wizard toggle writes the main window OWN setting (the allowContinuousJog global, the localStorage continuousJog key, the #jogTypeContinuous checkbox) -- one mode for the whole program');
ok(surf19.indexOf('onmousedown=') >= 0 && surf19.indexOf('onmouseleave=') >= 0 && surf19.indexOf('ontouchstart=') >= 0 && surf19.indexOf('ontouchend=') >= 0, 'continuous: pad buttons are press-driven (mousedown / touchstart to go, mouseup / mouseleave / touchend to stop)');
ok(surf19.indexOf("onclick='surfJog(") < 0 && surf19.indexOf("onclick='surfSlabJog(") < 0, 'continuous: the old click-only direction wiring is gone from both pads');
const apNames = ['surfJogFamilyMsg', 'surfJogFeedFor', 'surfJogContinuousOn', 'surfJogSetContinuous', 'surfJogTravelStart', 'surfJogTravelStop', 'surfJogPress', 'surfJogRelease', 'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfSlabJogPad', 'surfStartupLocked'];
const apSrc = apNames.map(surfFnSrc).join('\n');
ok(apNames.every(function(n) { return apSrc.indexOf('function ' + n + '(') >= 0; }), 'continuous: all travel functions extracted from the real wizard source');
function mkTravelSim() {
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = 0;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabConfirmStep = false;',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var allowContinuousJog = false;',
    'var continuousJogRunning = false;',
    'var waitingForStatus = false;',
    'var grblParams = {};',
    'var surfJogContRunning = false;',
    'var surfJogHoldTimer = null;',
    'var surfJogMaxHoldMs = 30000;',
    'var surfJogContFam = "slab";',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'var __cancelCalls = 0;',
    'var cancelJog = function() { __cancelCalls++; continuousJogRunning = false; };',
    'function surfSlabRender() {}',
    'function surfMeasureRender() {}'
  ].join('\n');
  const extMsgs = {};
  const mainToggle = { checked: false };
  const docStub = { getElementById: function(id) { if (id === 'jogTypeContinuous') { return mainToggle; } return (id === 'surfSlabMsg' || id === 'surfMeasureMsg') ? {} : null; }, activeElement: null };
  const jqStub = function(sel) { return { html: function(t) { if (typeof t !== "undefined") { extMsgs[sel] = t; } }, val: function() { return ""; } }; };
  const store = {};
  const lsStub = { getItem: function(k) { return (k in store) ? store[k] : null; }, setItem: function(k, v) { store[k] = "" + v; } };
  const factory = new Function('document', '$', '__msgsBox', 'localStorage', prelude + '\n' + aoSrc + '\n' + apSrc + '\nreturn { press: surfJogPress, release: surfJogRelease, setContinuous: surfJogSetContinuous, contOn: surfJogContinuousOn, sent: __sent, msgs: __msgsBox, cancels: function() { return __cancelCalls; }, contRunning: function() { return surfJogContRunning; }, sharedRunning: function() { return continuousJogRunning; }, mode: function() { return allowContinuousJog; }, mainToggleChecked: function() { return document.getElementById("jogTypeContinuous").checked; }, storedMode: function() { return localStorage.getItem("continuousJog"); }, setGrbl: function(p) { grblParams = p; }, slabPad: surfSlabJogPad, cupPad: surfJogPad };');
  return factory(docStub, jqStub, extMsgs, lsStub);
}
function apSetStatus(conn, run, work, offset) {
  global.laststatus = { comms: { connectionStatus: conn, runStatus: run }, machine: { position: { work: work || { x: 10, y: 20, z: 5 }, offset: offset || { x: 0, y: 0, z: 0 } } } };
}
// Step mode (continuous OFF): a press is the step jog it has
// always been, and a release cancels nothing.
apSetStatus(2, 'Idle');
let tsim = mkTravelSim();
ok(tsim.contOn() === false, 'continuous (default): the wizard opens in step mode, the main window default');
ok(tsim.slabPad().indexOf('surfSlabJogSetStep') >= 0, 'step mode: the pad shows its step sizes');
tsim.press('slab', 'X', 1, null);
ok(tsim.sent.length === 1 && tsim.sent[0].indexOf('$J=G91 G21 X5.000') === 0, 'step mode: a press sends ONE step jog (the 5 mm slab step) -- a click still steps');
tsim.release(null);
ok(tsim.cancels() === 0 && tsim.contRunning() === false, 'step mode: release issues no jog cancel (nothing continuous to cancel)');
// Flip the wizard toggle: the main window own setting moves.
tsim.setContinuous('slab', true);
ok(tsim.mode() === true && tsim.storedMode() === 'true' && tsim.mainToggleChecked() === true, 'continuous: the wizard toggle sets the SHARED mode (global + localStorage + the main window checkbox, in sync)');
ok(tsim.slabPad().indexOf('surfSlabJogSetStep') < 0 && tsim.slabPad().indexOf('Continuous is ON') >= 0, 'continuous: with the mode on, the pad hides the step sizes -- exactly like the main window hides its distance buttons');
// Press-and-hold: the main window continuous start.
tsim.press('slab', 'X', 1, null);
ok(tsim.sent.length === 2 && tsim.sent[1] === '$J=G91 G21 X1000 F4000\n', 'continuous: press-and-hold sends the main window continuous jog ($J, 1000 mm, jogRateX) -- the identical command');
ok(tsim.contRunning() === true && tsim.sharedRunning() === true, 'continuous: the shared continuousJogRunning flag is set, so the main window document mouseup is a second cancel path');
tsim.press('slab', 'X', 1, null);
ok(tsim.sent.length === 2, 'continuous: a second press while travelling starts nothing (already running)');
// Release: the main window own cancel.
tsim.release(null);
ok(tsim.cancels() === 1 && tsim.contRunning() === false && tsim.sharedRunning() === false, 'continuous: release fires cancelJog() -- the main window jog stop -- and clears the flags');
tsim.release(null);
ok(tsim.cancels() === 1, 'continuous: a stray second release (mouseleave after mouseup) does NOT cancel twice');
// Per-axis feeds, and the Cup Setup pad family travels too.
tsim.press('cup', 'Y', -1, null);
ok(tsim.sent[tsim.sent.length - 1] === '$J=G91 G21 Y-1000 F3000\n', 'continuous: the Cup Setup pad travels too, at the axis own feed (jogRateY for Y)');
tsim.release(null);
tsim.press('slab', 'Z', -1, null);
ok(tsim.sent[tsim.sent.length - 1] === '$J=G91 G21 Z-1000 F2000\n', 'continuous: Z travels at jogRateZ');
tsim.release(null);
// Soft limits: the main window clamp, formula for formula.
tsim.setGrbl({ $20: 1, $130: 300, $131: 200, $132: 80 });
apSetStatus(2, 'Idle', { x: -100, y: -50, z: -10 }, { x: 0, y: 0, z: 0 });
let sentN = tsim.sent.length;
tsim.press('slab', 'X', -1, null);
ok(tsim.sent.length === sentN + 1 && tsim.sent[sentN] === '$J=G91 G21 X-199.000 F4000\n', 'continuous (soft limits): a negative travel is clamped to the remaining travel less 1 mm -- the main window formula (300 + -100 - 1 = 199)');
tsim.release(null);
tsim.press('slab', 'X', 1, null);
ok(tsim.sent[tsim.sent.length - 1] === '$J=G91 G21 X99.000 F4000\n', 'continuous (soft limits): a positive travel is clamped the same way (0 - -100 - 1 = 99)');
tsim.release(null);
apSetStatus(2, 'Idle', { x: -299.5, y: -50, z: -10 }, { x: 0, y: 0, z: 0 });
sentN = tsim.sent.length;
tsim.press('slab', 'X', -1, null);
ok(tsim.sent.length === sentN && (tsim.msgs['#surfSlabMsg'] || '').indexOf('soft limit') >= 0, 'continuous (soft limits): a travel that would hit the limit sends nothing and says so');
tsim.setGrbl({});
// The v3.1.6 gates still guard continuous travel, same words.
apSetStatus(0, '');
let tsim2 = mkTravelSim();
tsim2.setContinuous('slab', true);
tsim2.press('slab', 'X', 1, null);
ok(tsim2.sent.length === 0 && (tsim2.msgs['#surfSlabMsg'] || '').indexOf('Not connected') >= 0, 'continuous (disconnected): travel is blocked with the Not connected message -- the v3.1.6 gate, unchanged');
apSetStatus(3, 'Run');
tsim2.press('cup', 'X', 1, null);
ok(tsim2.sent.length === 0 && (tsim2.msgs['#surfMeasureMsg'] || '').indexOf('job is running') >= 0, 'continuous (job running): travel is locked out with the job message on the Cup pad too');
tsim2.release(null);
ok(tsim2.cancels() === 0, 'continuous (blocked press): a release after a blocked press cancels nothing');
delete global.laststatus;

// ---------------------------------------------------------------- AQ
section('AQ. v3.1.8: measurements survive a mishap -- persist / resume / edit / type (surfacing-v37)');
ok(surf19.indexOf('localStorage.setItem(SURF_SLAB_POINTS_KEY') >= 0, 'persistence: captured points are written to their own localStorage store');
ok(surf19.indexOf('function surfSlabLoadPoints(') >= 0 && countIn(surf19, 'surfSlabLoadPoints()') >= 3, 'persistence: points load back -- in the wizard restore and when the capture dialogue opens');
ok(countIn(surf19, 'surfSlabSavePoints();') >= 4, 'persistence: every mutation saves -- capture + typed entry save through the shared push (v3.1.14), undo, clear and edit save directly');
ok(surf19.indexOf("id='surfSlabPt") >= 0 && surf19.indexOf("onchange='surfSlabEditPoint(") >= 0, 'editable: every captured point renders as X / Y / height input fields');
ok(surf19.indexOf('function surfSlabAddTyped(') >= 0 && surf19.indexOf('Or type point ') >= 0 && surf19.indexOf('by hand</button>') >= 0, 'manual entry: the next point can be typed in whole -- no jogging, no capturing');
ok(countIn(surf19, 'Clear all captured points') >= 3, 'reset: a deliberate, obviously labelled Clear-all sits on the zero, capture and review screens');
ok(surf19.indexOf('function surfCupSaveHeights(') >= 0 && surf19.indexOf('surfCupSaveHeights(); // SBL v3.1.8') >= 0, 'cup setup: a recorded height persists into the wizard saved state at once');

const aqNames = ['surfStatus', 'surfMeasureConnected', 'surfJobRunning', 'surfMeasureMsg', 'surfSlabMsg', 'surfFmt',
  'surfSlabHighLow', 'surfSlabLevels', 'surfSlabPlan', 'surfSlabRegion', 'surfSlabCorners', 'surfSlabOrderQuad',
  'surfSlabInsetQuad', 'surfSlabQuad', 'surfSlabProfileZ', 'surfSlabSurfaceModel', 'surfSlabSurfaceZ',
  'surfSlabSavePoints', 'surfSlabLoadPoints', 'surfSlabToDisp', 'surfSlabToMm', 'surfSlabFieldNum',
  'surfSlabEditPoint', 'surfSlabAddTyped', 'surfSlabManualBlock', 'surfSlabSavedBlock',
  'surfSlabFmt', 'surfSlabUnitWord', 'surfSlabFormDepthMm', 'surfSlabFormFinishMm', 'surfSlabPlanHtml',
  'surfSlabSummaryUpdate', 'surfSlabPlanUpdate', 'surfSlabRows', 'surfSlabSvgCup', 'surfSlabSvgPoints',
  'surfSlabSvgFlip', 'surfSlabJogStepVal', 'surfJogContinuousOn', 'surfJogModeRow', 'surfJogBtn',
  'surfSlabJogPad', 'surfSlabRender', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear',
  'surfSlabSaveZero', 'surfSlabLoadZero', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroNote', 'surfSlabZeroWhen', 'surfSlabPushPoint', 'surfDialogRecenter', 'surfSlabSvgQuad', 'surfSlabToDisp', 'surfSlabTruePoints', 'surfSlabFormDiaMm', 'surfSlabTargetsMm', 'surfSlabTargetDisp', 'surfSlabDatumFrame', 'surfSlabPointInQuad', 'surfSlabMaxT', 'surfSlabTargetRect', 'surfSlabStoredOriginMm', 'surfSlabUpdateStoredOrigin', 'surfSlabTargetTyped', 'surfSlabTargetAccept', 'surfLibFill', 'surfLibAsk', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLayoutPoint', 'surfSlabCornerTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore', 'surfSlabBoxSet', 'surfSlabBoxValue', 'surfSlabBoxPanelHtml', 'surfSlabPointNames'];
const aqSrc = aqNames.map(function(n) { return surfFnSrc(n); }).join('\n');
function aqSetStatus(work) {
  global.laststatus = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: work, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
}
function mkSlabSim(store) {
  const inputs = {}; const htmlMap = {};
  const fieldVals = { '#surfaceSlabSide': '1', '#surfaceDepth': '2', '#surfaceSlabFinish': '0', '#surfaceCupMode': 'slab' };
  const docStub = { getElementById: function(id) {
    if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; }
    if (id === 'surfSlabMsg' || id === 'surfMeasureMsg' || id === 'surfaceSlabSummary' || id === 'surfSlabPlan') { return {}; }
    return null;
  }, activeElement: null };
  function jq(sel) {
    return {
      html: function(t) { if (typeof t !== 'undefined') { htmlMap[sel] = t; } return htmlMap[sel]; },
      val: function(v) { if (typeof v !== 'undefined') { fieldVals[sel] = v; } return fieldVals[sel]; }
    };
  }
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const prelude = [
    'var surfSlabPoints = [];',
    'var surfSlabZeroed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfCurrentUnits = "mm";',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var surfSlabZeroStored = null;',
    'var surfSlabZeroAsked = false;',
    'var surfSlabZeroFromStore = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfSlabJogStepIn = 0.1;',
    'var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var sendGcode = function(g) {};',
    ''
  ].join('\n');
  const factory = new Function('document', '$', 'localStorage',
    prelude + aqSrc +
    '\nreturn { points: function() { return surfSlabPoints; },' +
    ' load: surfSlabLoadPoints, capture: surfSlabCapture, undo: surfSlabUndo, clearPts: surfSlabClear,' +
    ' edit: surfSlabEditPoint, addTyped: surfSlabAddTyped, render: surfSlabRender,' +
    ' plan: surfSlabPlan, highlow: surfSlabHighLow, quad: surfSlabQuad,' +
    ' setZeroed: function(v) { surfSlabZeroed = v; },' +
    ' setUnits: function(u) { surfCurrentUnits = u; } };');
  const api = factory(docStub, jq, lsStub);
  return { api: api, inputs: inputs, htmlMap: htmlMap,
    setField: function(id, v) { inputs[id] = v; },
    body: function() { return htmlMap['#surfSlabBody'] || ''; },
    msg: function() { return htmlMap['#surfSlabMsg'] || ''; } };
}

// Captures persist the moment they land.
const aqStore = {};
const aq1 = mkSlabSim(aqStore);
aqSetStatus({ x: 10, y: 20, z: 25 }); aq1.api.capture();
aqSetStatus({ x: 200, y: 20, z: 20 }); aq1.api.capture();
aqSetStatus({ x: 400, y: 20, z: 25 }); aq1.api.capture();
ok(aq1.api.points().length === 3, 'persist: three captures are in the point set');
let aqSaved = JSON.parse(aqStore['surfSlabPoints'] || 'null');
ok(!!aqSaved && aqSaved.length === 3 && aqSaved[1].z === 20 && aqSaved[0].x === 10, 'persist: the store holds all three points with their X/Y/Z the moment they are captured');
aq1.api.undo();
ok(JSON.parse(aqStore['surfSlabPoints']).length === 2, 'persist: undo rewrites the store at once');
aqSetStatus({ x: 400, y: 20, z: 25 }); aq1.api.capture();
ok(JSON.parse(aqStore['surfSlabPoints']).length === 3, 'persist: the re-capture is saved too');

// A restart (fresh sim, same store) resumes at the first missing point.
const aq2 = mkSlabSim(aqStore);
ok(aq2.api.load() === true && aq2.api.points().length === 3, 'resume: after a restart the saved points load back');
ok(aq2.api.points()[0].x === 10 && aq2.api.points()[0].z === 25 && aq2.api.points()[2].x === 400, 'resume: the loaded points carry their captured X/Y/Z');
aq2.api.setZeroed(true); aq2.api.render();
ok(aq2.body().indexOf('Point <b>4 of 6</b>') >= 0, 'resume: the flow lands on point 4 of 6 -- the first missing point, never a from-scratch re-measure');
ok(aq2.body().indexOf("id='surfSlabPt0Z'") >= 0 && aq2.body().indexOf("id='surfSlabPt2X'") >= 0, 'resume: the saved points render as editable fields in the dialogue');
ok(aq2.body().indexOf("id='surfSlabNewZ'") >= 0, 'resume: the manual-entry fields for the next point are right there');
const aq2z = mkSlabSim(aqStore);
aq2z.api.load(); aq2z.api.setZeroed(false); aq2z.api.render();
ok(aq2z.body().indexOf('of 6 are already in') >= 0 && aq2z.body().indexOf('carry on at Point 4') >= 0, 'resume: even the zero screen shows the saved points and where the flow picks up');

// Hand-editing a point drives the same state -- and the plan.
aq2.setField('surfSlabPt1X', '200'); aq2.setField('surfSlabPt1Y', '20'); aq2.setField('surfSlabPt1Z', '30');
aq2.api.edit(1);
ok(aq2.api.points()[1].z === 30, 'edit: the typed height replaces the captured one');
ok(JSON.parse(aqStore['surfSlabPoints'])[1].z === 30, 'edit: the edit is persisted at once');
ok(aq2.api.highlow(aq2.api.points()).high === 30, 'edit: the plan high/low is reworked from the typed value');
aq2.setField('surfSlabPt1Z', '');
aq2.api.edit(1);
ok(aq2.api.points()[1].z === 30 && aq2.msg().indexOf('NOT changed') >= 0, 'edit: a blank field changes nothing and says so');

// A COMPLETE manual-entry run: all six points typed, no jogging, no capturing.
const aqStore2 = {};
const aq3 = mkSlabSim(aqStore2);
const aqTyped = [[0, 0, 25], [200, 0, 20], [400, 0, 25], [0, 300, 25], [200, 300, 20], [400, 300, 25]];
for (let ti = 0; ti < aqTyped.length; ti++) {
  aq3.setField('surfSlabNewX', String(aqTyped[ti][0]));
  aq3.setField('surfSlabNewY', String(aqTyped[ti][1]));
  aq3.setField('surfSlabNewZ', String(aqTyped[ti][2]));
  aq3.api.addTyped();
}
ok(aq3.api.points().length === 6, 'manual entry: six typed points fill the set with no capture at all');
ok(JSON.parse(aqStore2['surfSlabPoints']).length === 6, 'manual entry: typed points persist like captured ones');
const aqPlanTyped = aq3.api.plan(aq3.api.points(), 2, null);
ok(!!aqPlanTyped && JSON.stringify(aqPlanTyped.levels) === '[23,21,20]' && aqPlanTyped.floor === 20, 'manual entry: the plan computes from the typed set -- levels [23, 21, 20], floor 20');
ok(aq3.api.quad(aq3.api.points(), 20).fromCorners === true, 'manual entry: the typed corners classify as a real slab quad -- the surface model engages');
aq3.setField('surfSlabNewX', '1'); aq3.setField('surfSlabNewY', '1'); aq3.setField('surfSlabNewZ', '1');
aq3.api.addTyped();
ok(aq3.api.points().length === 6, 'manual entry: a seventh point is refused -- the set is six');

// The same six points CAPTURED produce the identical plan -- typed and
// captured are indistinguishable to the math.
const aqStore3 = {};
const aq4 = mkSlabSim(aqStore3);
for (let ci = 0; ci < aqTyped.length; ci++) {
  aqSetStatus({ x: aqTyped[ci][0], y: aqTyped[ci][1], z: aqTyped[ci][2] });
  aq4.api.capture();
}
const aqPlanCaptured = aq4.api.plan(aq4.api.points(), 2, null);
ok(JSON.stringify(aqPlanCaptured) === JSON.stringify(aqPlanTyped), 'identity: a captured set and the same set typed by hand compute the IDENTICAL plan');
ok(JSON.stringify(aq4.api.quad(aq4.api.points(), 20).verts) === JSON.stringify(aq3.api.quad(aq3.api.points(), 20).verts), 'identity: the surface quad is identical too');

// Inches: typed values convert to canonical mm (Dennis's own left-end
// height from the Dec 12 session: 2.197 in).
const aqStore4 = {};
const aq5 = mkSlabSim(aqStore4);
aq5.api.setUnits('in');
aq5.setField('surfSlabNewX', '10'); aq5.setField('surfSlabNewY', '5'); aq5.setField('surfSlabNewZ', '2.197');
aq5.api.addTyped();
ok(Math.abs(aq5.api.points()[0].z - 55.8038) < 0.001 && Math.abs(aq5.api.points()[0].x - 254) < 0.001, 'manual entry (inches): 2.197 in lands as 55.8038 mm -- the wizard unit conversion applies to typing exactly as to capturing');

// Reset clears -- and the clear itself persists.
aq3.api.clearPts();
ok(aq3.api.points().length === 0 && aqStore2['surfSlabPoints'] === '[]', 'reset: Clear all empties the set AND the store');
const aq6 = mkSlabSim(aqStore2);
ok(aq6.api.load() === false && aq6.api.points().length === 0, 'reset: a reopen after clearing starts genuinely empty');
delete global.laststatus;

// ---------------------------------------------------------------- AR
section('AR. v3.1.8: RUNAWAY protection on the wizard jog pads (surfacing-v37)');
ok(surf19.indexOf('STOP - stop the carriage now') >= 0, 'runaway: both pads carry a prominent STOP button (it rides the shared mode row)');
ok(surf19.indexOf('var surfJogMaxHoldMs = 30000;') >= 0, 'runaway: the continuous-hold cap is 30 seconds');
ok(surf19.indexOf('function surfJogStopNow(') >= 0, 'runaway: the STOP handler exists');
ok(surf19.indexOf('window.addEventListener("blur"') >= 0, 'runaway: a window blur cancels a running travel');
ok(countIn(surf19, 'onclick: function() { surfJogTravelStop(); }') >= 2, 'runaway: closing either measure dialogue (Done) cancels a running travel (v3.1.13: Stage 2 Close carries the same guard -- the count is 3 now)');
ok(countIn(surf19, "onmouseleave='surfJogRelease()'") >= 3, 'runaway: the pointer leaving the pad cancels, on top of leaving the button');

const arNames = ['surfJogFamilyMsg', 'surfJogFeedFor', 'surfJogContinuousOn', 'surfJogSetContinuous',
  'surfJogTravelStart', 'surfJogTravelStop', 'surfJogPress', 'surfJogRelease', 'surfJogStopNow',
  'surfJogSafetyInit', 'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfSlabJogPad',
  'surfJog', 'surfSlabJog', 'surfJogStepVal', 'surfSlabJogStepVal', 'surfStartupLocked'];
const arSrc = arNames.map(function(n) { return surfFnSrc(n); }).join('\n');
function mkRunSim() {
  const msgs = {};
  const winStub = { handlers: {}, addEventListener: function(ev, fn) { this.handlers[ev] = fn; } };
  const docStub = { getElementById: function(id) { return (id === 'surfSlabMsg' || id === 'surfMeasureMsg') ? {} : null; }, activeElement: null };
  function jq(sel) {
    return {
      html: function(t) { if (typeof t !== 'undefined') { msgs[sel] = t; } return msgs[sel]; },
      prop: function() {}, val: function() { return undefined; }
    };
  }
  const lsStub = { store: {}, getItem: function(k) { return k in this.store ? this.store[k] : null; }, setItem: function(k, v) { this.store[k] = String(v); }, removeItem: function(k) { delete this.store[k]; } };
  const prelude = [
    'var surfMeasurePoints = [];',
    'var surfMeasureStep = 0;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01;',
    'var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1;',
    'var surfSlabJogStepMm = 5;',
    'var surfJogContRunning = false;',
    'var surfJogHoldTimer = null;',
    'var surfJogMaxHoldMs = 30000;',
    'var surfJogContFam = "slab";',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var surfSlabRender = function() {};',
    'var surfMeasureRender = function() {};',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'var __cancelCalls = 0;',
    'var cancelJog = function() { __cancelCalls++; };',
    ''
  ].join('\n');
  const factory = new Function('document', '$', '__msgsBox', 'localStorage', 'window',
    prelude + aoSrc + '\n' + arSrc +
    '\nsurfJogSafetyInit();' +
    '\nreturn { press: surfJogPress, release: surfJogRelease, stopNow: surfJogStopNow,' +
    ' setContinuous: surfJogSetContinuous,' +
    ' running: function() { return surfJogContRunning; },' +
    ' cancels: function() { return __cancelCalls; },' +
    ' sent: __sent, msgs: __msgsBox, win: window };');
  return factory(docStub, jq, msgs, lsStub, winStub);
}

// Deterministic timers: the sim captures the cap callback instead of waiting.
const realSetTimeout = global.setTimeout; const realClearTimeout = global.clearTimeout;
const fakeTimers = [];
global.setTimeout = function(cb, ms) { const t = { cb: cb, ms: ms, cleared: false }; fakeTimers.push(t); return t; };
global.clearTimeout = function(t) { if (t) { t.cleared = true; } };
apSetStatus(2, 'Idle', { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
const rsim = mkRunSim();
rsim.setContinuous('slab', true);
rsim.press('slab', 'Y', 1, null);
ok(rsim.sent.length === 1 && rsim.sent[0] === '$J=G91 G21 Y1000 F3000\n' && rsim.running(), 'runaway: a held direction starts the usual continuous travel');
ok(fakeTimers.length === 1 && fakeTimers[0].ms === 30000, 'runaway: starting a travel arms the 30 s hold cap');
fakeTimers[0].cb();
ok(rsim.cancels() === 1 && !rsim.running(), 'runaway (timeout): past the cap the jog-cancel fires on its own');
ok((rsim.msgs['#surfSlabMsg'] || '').indexOf('runaway limit') >= 0, 'runaway (timeout): the pad says why it stopped');
rsim.press('slab', 'Y', 1, null);
rsim.release(null);
ok(rsim.cancels() === 2 && fakeTimers[1].cleared, 'runaway: a normal release still cancels exactly once -- and disarms the cap');
rsim.press('slab', 'Y', 1, null);
rsim.stopNow(null);
ok(rsim.cancels() === 3 && !rsim.running() && fakeTimers[2].cleared, 'runaway (STOP): the STOP button fires the jog-cancel immediately and disarms the cap');
rsim.stopNow(null);
ok(rsim.cancels() === 4, 'runaway (STOP): STOP fires even with nothing running -- unconditional');
rsim.press('slab', 'Y', 1, null);
ok(typeof rsim.win.handlers.blur === 'function', 'runaway: the blur guard is registered');
rsim.win.handlers.blur();
ok(rsim.cancels() === 5 && !rsim.running(), 'runaway (blur): the window losing focus cancels the travel');
rsim.release(null);
ok(rsim.cancels() === 5, 'runaway: a stray release after the blur cancel does not cancel twice');
global.setTimeout = realSetTimeout; global.clearTimeout = realClearTimeout;
delete global.laststatus;


// ---------------------------------------------------------------- AS
section('AS. v3.1.9: STARTUP ALARM LOCK -- locked + blinking on every connect; Unlock & Home homes the machine (websocket-v23 / app-index-v57 / jog-v4)');
// Dennis's orders (voice call, Dec 12 2026, 20:12-20:17 EST):
// "Every startup of the program make sure that alarm is
// blinking so that it has to be unlocked" -- because "sometimes
// when I start the program, the alarm is not blinking" (GRBL's
// boot state is inconsistent), and "when I unlock the alarm
// button the machine automatically homes". These checks run
// the REAL lock functions extracted from websocket-v21.js
// against simulated status broadcasts.
const ws21 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v23.js'), 'utf8');
ok(ws21.indexOf('function sblLockOnStatus(') >= 0 && ws21.indexOf('function sblStartupLockActive(') >= 0 && ws21.indexOf('function sblLockUnlock(') >= 0, 'lock: the state machine, the gate probe and the unlock action exist in websocket-v23');
ok(ws21.indexOf('sblLockOnStatus(status);') >= 0, 'lock: every status broadcast runs the lock hook (after the stock bar setters)');
ok(ws21.indexOf("sendGcode('$X')") >= 0, 'lock: unlock sends $X -- the same $X the ribbon Unlock button sends');
const sblBlockAt = ws21.indexOf('var sblLock = {');
const sblBlock = sblBlockAt >= 0 ? ws21.substring(sblBlockAt, ws21.indexOf('function sendGcode', sblBlockAt)) : '';
ok(sblBlock.length > 0 && sblBlock.indexOf("emit('clearAlarm'") < 0 && sblBlock.indexOf('0x18') < 0, 'lock: the lock code NEVER sends the ctrl-x soft reset (clearAlarm 2) -- $X and $H only, no reset of any kind');
ok(html30.indexOf('id="sblLockBar"') >= 0 && html30.indexOf('@keyframes sblLockBlinkAnim') >= 0 && html30.indexOf('onclick="sblLockUnlock()"') >= 0 && html30.indexOf('Unlock &amp; Home') >= 0, 'lock: the blinking banner with its Unlock & Home button is in the main window');
const jog4 = fs.readFileSync(path.join(__dirname, 'src', 'jog-v4.js'), 'utf8');
ok((jog4.match(/sblStartupLockActive\(\)/g) || []).length >= 10, 'lock: jog-v4 guards all eight axis handlers plus jog() and jogXY()');
const jogHomeAt = jog4.indexOf('function home()');
const jogHomeSrc = jogHomeAt >= 0 ? jog4.substring(jogHomeAt, jog4.indexOf('\n}', jogHomeAt)) : '';
ok(jogHomeSrc.length > 0 && jogHomeSrc.indexOf('sblStartupLockActive') < 0, 'lock: home() itself stays unguarded -- the automatic homing calls it (the Home BUTTON is disabled by the banner while locked)');
function wsFnSrc(name) {
  const start = ws21.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0, i = ws21.indexOf('{', start);
  for (; i < ws21.length; i++) {
    if (ws21[i] === '{') { depth++; }
    else if (ws21[i] === '}') { depth--; if (depth === 0) { return ws21.substring(start, i + 1); } }
  }
  return '';
}
const asNames = ['sblLockMachineState', 'sblStartupLockActive', 'sblLockEngage', 'sblLockUnlock', 'sblLockStartHoming', 'sblLockRelease', 'sblLockFail', 'sblLockOnStatus', 'sblLockRender'];
const asStateSrc = ws21.substring(sblBlockAt, ws21.indexOf('};', sblBlockAt) + 2);
const asSrc = asStateSrc + '\n' + ['var SBL_LOCK_UNLOCK_TIMEOUT_MS = 4000;', 'var SBL_LOCK_HOMING_TIMEOUT_MS = 180000;', 'var SBL_LOCK_NOHOME_GRACE_MS = 6000;'].join('\n') + '\n' + asNames.map(wsFnSrc).join('\n');
ok(asStateSrc.indexOf('var sblLock = {') >= 0 && asNames.every(function(n) { return asSrc.indexOf('function ' + n + '(') >= 0; }), 'lock: state + all lock functions extracted from the real websocket-v23 source');
function mkLockSim() {
  const sent = [];
  const homes = { n: 0 };
  const els = {};
  const docStub = { getElementById: function(id) { if (!els[id]) { els[id] = { style: {}, textContent: '', disabled: false, className: '' }; } return els[id]; } };
  const attrs = {};
  const jqStub = function(sel) {
    return {
      attr: function(k, v) { if (typeof v !== 'undefined') { (attrs[sel] = attrs[sel] || {})[k] = v; } },
      addClass: function() {}, removeClass: function() {}
    };
  };
  let fakeNow = 1000000;
  const dateStub = { now: function() { return fakeNow; } };
  const factory = new Function('document', '$', 'sendGcode', 'home', 'Date',
    asSrc + '\nreturn { onStatus: sblLockOnStatus, unlock: sblLockUnlock, active: sblStartupLockActive, lock: function() { return sblLock; } };');
  const api = factory(docStub, jqStub, function(g) { sent.push(g); }, function() { homes.n++; }, dateStub);
  return { api: api, sent: sent, homes: homes, els: els, attrs: attrs, advance: function(ms) { fakeNow += ms; } };
}
function lockTick(L, prevCs, cs, run) {
  // Mirrors the real handler order: the hook runs BEFORE
  // laststatus is overwritten, so laststatus = previous tick.
  global.laststatus = (prevCs === null) ? undefined : { comms: { connectionStatus: prevCs, runStatus: '' } };
  L.api.onStatus({ comms: { connectionStatus: cs, runStatus: run } });
}
// Scenario 1: connect with the controller in Alarm.
let L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
ok(L.api.lock().engaged === true && L.api.active() === true, 'lock (connect in Alarm): the program lock engages');
ok(L.els.sblLockBar.style.display === 'block' && L.els.sblLockBar.className.indexOf('sbl-lock-blink') >= 0, 'lock (connect in Alarm): the banner shows and BLINKS');
ok(L.attrs['.jogbtn'] && L.attrs['.jogbtn'].disabled === true && L.attrs['#runBtn'] && L.attrs['#runBtn'].disabled === true, 'lock (connect in Alarm): jog and run controls are forced off');
ok((L.els.sblLockTitle.textContent || '').indexOf('ALARM') >= 0, 'lock (connect in Alarm): the banner reads ALARM');
// Scenario 2: connect with the controller IDLE -- the case
// Dennis reported ("sometimes the alarm is not blinking").
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
ok(L.api.lock().engaged === true && L.api.active() === true && L.els.sblLockBar.style.display === 'block' && L.els.sblLockBar.className.indexOf('sbl-lock-blink') >= 0, 'lock (connect IDLE): locked + blinking + gated exactly like connect-in-alarm -- the program applies the lock, not GRBL');
ok((L.els.sblLockTitle.textContent || '').indexOf('LOCKED at startup') >= 0, 'lock (connect IDLE): the banner honestly reads LOCKED, not Alarmed');
// Scenario 3: the full sequence from Alarm -- $X, then $H on
// its own, gated throughout, free only after Home -> Idle.
L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
L.api.unlock();
ok(L.sent.length === 1 && L.sent[0] === '$X', 'unlock: one click sends $X first -- and nothing else yet');
lockTick(L, 5, 5, 'Alarm');
ok(L.homes.n === 0 && L.api.active() === true, 'unlock: while the controller is still in Alarm there is no homing and no freedom');
lockTick(L, 5, 2, 'Idle');
ok(L.homes.n === 1 && L.api.lock().phase === 'homing', 'unlock: the moment the alarm clears, $H goes out AUTOMATICALLY (home() called exactly once)');
ok(L.api.active() === true && (L.els.sblLockTitle.textContent || '').indexOf('HOMING') >= 0, 'homing: motion stays gated and the banner honestly reads HOMING');
lockTick(L, 2, 2, 'Home');
ok(L.api.active() === true && L.api.lock().engaged === true, 'homing: still gated mid-cycle (Home seen, not yet back at Idle)');
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false && L.api.active() === false && L.els.sblLockBar.style.display === 'none', 'homing complete: Home seen then Idle -> the lock releases and the blinking stops');
// Scenario 4: the full sequence from an Idle connect.
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
L.api.unlock();
ok(L.sent.length === 1 && L.sent[0] === '$X', 'unlock (idle connect): $X still goes out first -- harmless when already unlocked');
lockTick(L, 2, 2, 'Idle');
ok(L.homes.n === 1 && L.api.lock().phase === 'homing', 'unlock (idle connect): homing follows automatically');
lockTick(L, 2, 2, 'Home');
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false && L.api.active() === false, 'unlock (idle connect): homed -> free');
// Scenario 5: failed unlock -- the controller stays in Alarm.
L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
L.api.unlock();
L.advance(5000);
lockTick(L, 5, 5, 'Alarm');
ok(L.api.lock().engaged === true && L.api.lock().phase === 'locked' && L.homes.n === 0, 'failed unlock: still locked, and homing NEVER started');
ok((L.api.lock().reason || '').indexOf('STILL in Alarm') >= 0 && L.els.sblLockBar.style.display === 'block', 'failed unlock: the reason shows on the still-blinking banner');
// Scenario 6: homing fails -- Alarm again mid-cycle.
L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
L.api.unlock();
lockTick(L, 5, 2, 'Idle');
ok(L.api.lock().phase === 'homing', 'homing failure (setup): homing under way');
lockTick(L, 2, 5, 'Alarm');
ok(L.api.lock().engaged === true && L.api.lock().phase === 'locked' && (L.api.lock().reason || '').indexOf('Homing FAILED') >= 0 && L.api.active() === true, 'homing failure: the lock and the blinking return, gated, with the reason');
// Scenario 7: homing disabled ($22=0) -- no Home state ever.
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
L.api.unlock();
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().phase === 'homing' && L.api.active() === true, 'no-home grace: right after $H the lock does NOT release on the first Idle tick (no cycle seen yet)');
L.advance(7000);
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false, 'no-home grace: with homing disabled no Home state ever comes -- after the grace the lock releases instead of trapping the operator');
// Scenario 8: disconnected -- no lock, no banner.
L = mkLockSim();
lockTick(L, null, 0, '');
ok(L.api.lock().engaged === false && L.els.sblLockBar.style.display === 'none', 'lock: no connect, no lock -- the banner stays hidden while disconnected');
// Scenario 9: a reconnect re-locks -- every startup, every connect.
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
L.api.unlock();
lockTick(L, 2, 2, 'Idle');
lockTick(L, 2, 2, 'Home');
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false, 'reconnect (setup): freed after the first homing');
lockTick(L, 2, 0, '');
lockTick(L, 0, 2, 'Idle');
ok(L.api.lock().engaged === true && L.api.active() === true, 'reconnect: a fresh connect re-engages the lock');
delete global.laststatus;

// ---------------------------------------------------------------- AT
section('AT. v3.1.9: the Slab Flattening wizard opens in INCHES every time + honors the startup lock (surfacing-v37)');
ok(surf19.indexOf("$('#surfaceUnits').val(\"in\");\n  surfUnitsChanged();") >= 0, 'inches: populateSurfaceToolForm forces inches on EVERY open');
ok(surf19.indexOf('data.surfaceUnits == "in"') < 0, 'inches: the last-used unit is no longer restored on open');
ok(countIn(surf19, 'surfStartupLocked()') >= 5, 'wizard lock: the gate helper plus all four motion entry points (Cup jog, continuous travel, Cup auto-move, slab jog) check the startup lock');
// The open sequence itself, run against the real unit code:
// set the select to inches (exactly what populate does), then
// surfUnitsChanged() converts the displayed values.
const surfLenAt = surf19.indexOf('var surfLengthFields');
const surfLenSrc = surf19.substring(surfLenAt, surf19.indexOf('];', surfLenAt) + 2);
const atUnitSrc = ['surfFmt', 'surfSetUnitLabels', 'surfUnitsChanged'].map(surfFnSrc).join('\n');
function mkUnitSim() {
  const fields = { '#surfaceUnits': 'mm', '#surfaceDiameter': '22', '#surfaceX': '100', '#surfaceY': '50', '#surfaceDepth': '3', '#surfaceFinalDepth': '1', '#surfaceFeedrate': '800', '#surfaceCupMode': 'slab', '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '', '#surfaceCupFinished': '', '#surfaceSlabFinish': '' };
  const jq = function(sel) {
    return {
      val: function(v) { if (typeof v === 'undefined') { return fields[sel]; } fields[sel] = v; },
      text: function() {}
    };
  };
  const factory = new Function('$', 'var surfCurrentUnits = "mm";\n' + surfLenSrc + '\n' + atUnitSrc + '\nfunction surfSlabSummaryUpdate() {}\nreturn { changed: surfUnitsChanged, units: function() { return surfCurrentUnits; } };');
  return { api: factory(jq), fields: fields };
}
let U = mkUnitSim();
U.fields['#surfaceUnits'] = 'in';
U.api.changed();
ok(U.api.units() === 'in', 'inches: after the open sequence the wizard is working in inches');
ok(Math.abs(parseFloat(U.fields['#surfaceX']) - 100 / 25.4) < 0.001, 'inches: displayed values convert mm -> in on open (100 mm shows as 3.937)');
U.fields['#surfaceUnits'] = 'mm';
U.api.changed();
ok(U.api.units() === 'mm' && Math.abs(parseFloat(U.fields['#surfaceX']) - 100) < 0.01, 'inches: switching to mm inside the wizard still works (values convert back)');
// The wizard pads under the startup lock, with the real gate
// + jog functions (the AO sim pattern): locked refuses with
// the message; unlocked jogs as before. (Typed inch values
// converting into the plan math are proven in section AQ.)
const atNames = ['surfStatus', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfMeasureMsg', 'surfSlabMsg', 'surfFmt', 'surfJogStepVal', 'surfJog', 'surfSlabJogStepVal', 'surfSlabJog'];
const atSrc = atNames.map(surfFnSrc).join('\n');
ok(atNames.every(function(n) { return atSrc.indexOf('function ' + n + '(') >= 0; }), 'wizard lock: gate + jog functions extracted from the real wizard source');
const wizLockFlag = { v: true };
global.sblStartupLockActive = function() { return wizLockFlag.v; };
function mkWizSim() {
  const prelude = [
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabConfirmStep = false;',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var jogRateX = 4000; var jogRateZ = 2000;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };'
  ].join('\n');
  const extMsgs = {};
  const docStub = { getElementById: function(id) { return (id === 'surfSlabMsg' || id === 'surfMeasureMsg') ? {} : null; } };
  const jqStub = function(sel) { return { html: function(t) { if (typeof t !== 'undefined') { extMsgs[sel] = t; } }, val: function() { return ''; } }; };
  const factory = new Function('document', '$', '__msgsBox', prelude + '\n' + atSrc + '\nreturn { jog: surfJog, slabJog: surfSlabJog, sent: __sent, msgs: __msgsBox };');
  return factory(docStub, jqStub, extMsgs);
}
global.laststatus = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 10, y: 20, z: 5 } } } };
let W = mkWizSim();
W.slabJog('X', 1);
ok(W.sent.length === 0 && (W.msgs['#surfSlabMsg'] || '').indexOf('locked') >= 0, 'wizard lock: slab jog refuses while the startup lock is active, and says why');
W.jog('Y', 1);
ok(W.sent.length === 0 && (W.msgs['#surfMeasureMsg'] || '').indexOf('locked') >= 0, 'wizard lock: Cup Setup jog refuses too');
wizLockFlag.v = false;
let W2 = mkWizSim();
W2.slabJog('X', 1);
ok(W2.sent.length === 1 && W2.sent[0].indexOf('$J=G91 G21 X') === 0, 'wizard lock: once unlocked, the same press jogs exactly as before');
delete global.sblStartupLockActive;
delete global.laststatus;

// ---------------------------------------------------------------- AU
section('AU. v3.1.9: Buy Me a Coffee opens a snazzed support dialog first (app-index-v57)');
// Dennis's design (voice call, Dec 12 2026, 20:23 EST): the
// ribbon button used to go straight to the website; now it
// opens this dialog with his message on it, and "snazz it up
// a little bit" -- the build's lightning character.
const coffeeDlgAt = html30.indexOf('id="sblCoffeeDialog"');
ok(coffeeDlgAt >= 0 && html30.indexOf('class="dialog dark" id="sblCoffeeDialog"') >= 0, 'coffee dialog: the support dialog exists, in the app dark-dialog style');
const coffeeOpenAt = html30.indexOf("Metro.dialog.open('#sblCoffeeDialog')");
ok(coffeeOpenAt >= 0 && coffeeOpenAt < coffeeDlgAt, 'coffee dialog: the ribbon button opens the dialog -- it does NOT go straight to the website');
ok(countIn(html30, "Metro.dialog.open('#sblCoffeeDialog')") === 1, 'coffee dialog: exactly one opener exists (the ribbon click) -- it shows ONLY when clicked, no nag mechanics');
const coffeeRibbonBlock = coffeeOpenAt >= 0 ? html30.substring(html30.lastIndexOf('<button', coffeeOpenAt), html30.indexOf('</button>', coffeeOpenAt)) : '';
ok(coffeeRibbonBlock.indexOf('buymeacoffee') < 0 && coffeeRibbonBlock.indexOf('Buy Me a') >= 0, 'coffee dialog: the ribbon button itself carries no direct website emit anymore');
const coffeeDlgEnd = html30.indexOf('<!-- end Buy Me a Coffee dialog -->', coffeeDlgAt);
const coffeeDlg = (coffeeDlgAt >= 0 && coffeeDlgEnd > coffeeDlgAt) ? html30.substring(coffeeDlgAt, coffeeDlgEnd) : '';
ok(coffeeDlg.indexOf("Hey — if you're enjoying this program and you like the features, maybe consider buying me a coffee.") >= 0, 'coffee dialog: Dennis\'s message is on the page, in his own words');
ok(coffeeDlg.indexOf("socket.emit('buymeacoffee', true)") >= 0, 'coffee dialog: its coffee button carries the buymeacoffee emit (the server opens the exact URL -- section AD)');
ok((coffeeDlg.match(/js-dialog-close/g) || []).length >= 2 && coffeeDlg.indexOf('No thanks') >= 0, 'coffee dialog: No thanks dismisses it, and the coffee button closes it too');
ok(coffeeDlg.indexOf('fa-bolt') >= 0 && coffeeDlg.indexOf('fa-coffee') >= 0 && coffeeDlg.indexOf('Enjoying SBL Mission Control?') >= 0, 'coffee dialog: snazzed -- lightning bolt + coffee cup + a warm headline');


// ---------------------------------------------------------------- AV
section('AV. v3.1.10: GRAIN DIRECTION label + STORED-ZERO REUSE -- ask about the bit (surfacing-v37)');
// Dennis, live at the machine on v3.1.9 (Dec 12 2026):
// 20:33 EST -- the "Surface Direction" label should read
// "Grain Direction" (label only; the #surfaceDirection
// setting, its saved-state key and the pass math are
// untouched). 20:35 EST -- if Z was already zeroed off the
// wasteboard and the zero is stored, opening the wizard
// asks "Has the bit been changed?"; if it hasn't, revert
// to the stored zero. These checks run the REAL wizard
// functions (the AQ extraction set plus the open / zero
// flow) against a shared localStorage store.
ok(surf19.indexOf('>Grain Direction</label>') >= 0, 'grain: the wizard field is labelled Grain Direction');
ok(surf19.indexOf('Surface Direction') < 0, 'grain: no user-visible Surface Direction wording remains anywhere in the wizard source');
ok(surf19.indexOf('id="surfaceDirection"') >= 0 && surf19.indexOf('data.surfaceDirection') >= 0 && surf19.indexOf('surfaceDirection:') >= 0, 'grain: label only -- the #surfaceDirection select, the saved-state key and the pass-math identifiers are untouched');
ok(surf19.indexOf('var SURF_SLAB_ZERO_KEY = "surfSlabZero";') >= 0 && surf19.indexOf('function surfSlabSaveZero(') >= 0 && surf19.indexOf('function surfSlabLoadZero(') >= 0, 'stored zero: the record store and its save/load exist');
ok(surf19.indexOf('Has the bit been changed?') >= 0, 'stored zero: the wizard asks the question in Dennis\'s words');
ok(surf19.indexOf('surfSlabLoadZero(); // SBL v3.1.10') >= 0, 'stored zero: the record loads when the capture dialogue opens');
const avSetZeroSrc = surfFnSrc('surfSlabSetZero');
ok(avSetZeroSrc.indexOf('surfSlabSaveZero();') >= 0, 'stored zero: setting Z in the zero flow records the stored zero');
const avClearSrc = surfFnSrc('surfSlabClear');
ok(avClearSrc.indexOf('surfSlabZero') < 0, 'stored zero: Clear-all-points does NOT touch the zero record (decided: points belong to a slab, the zero belongs to the bit)');

const avNames = aqNames.concat(['surfSlabOpen', 'surfSlabSetZero']);
const avSrc = avNames.map(function(n) { return surfFnSrc(n); }).join('\n');
ok(avNames.every(function(n) { return avSrc.indexOf('function ' + n + '(') >= 0; }), 'stored zero: all flow functions extracted from the real wizard source');
function mkZeroSim(store) {
  const inputs = {}; const htmlMap = {};
  const fieldVals = { '#surfaceSlabSide': '1', '#surfaceDepth': '2', '#surfaceSlabFinish': '0', '#surfaceCupMode': 'slab' };
  const docStub = { getElementById: function(id) {
    if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; }
    if (id === 'surfSlabMsg' || id === 'surfMeasureMsg' || id === 'surfaceSlabSummary' || id === 'surfSlabPlan') { return {}; }
    return null;
  }, activeElement: null };
  function jq(sel) {
    return {
      html: function(t) { if (typeof t !== 'undefined') { htmlMap[sel] = t; } return htmlMap[sel]; },
      val: function(v) { if (typeof v !== 'undefined') { fieldVals[sel] = v; } return fieldVals[sel]; }
    };
  }
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function() {} } };
  const prelude = [
    'var surfSlabPoints = [];',
    'var surfSlabZeroed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabZeroStored = null;',
    'var surfSlabZeroAsked = false;',
    'var surfSlabZeroFromStore = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfSlabJogStepIn = 0.1;',
    'var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'function surfJogTravelStop() {}',
    ''
  ].join('\n');
  const factory = new Function('document', '$', 'localStorage', 'Metro',
    prelude + avSrc +
    '\nreturn { open: surfSlabOpen, setZero: surfSlabSetZero, useStored: surfSlabZeroUseStored, bitChanged: surfSlabZeroBitChanged,' +
    ' capture: surfSlabCapture, clearPts: surfSlabClear, plan: surfSlabPlan,' +
    ' points: function() { return surfSlabPoints; }, sent: __sent,' +
    ' zeroed: function() { return surfSlabZeroed; }, fromStore: function() { return surfSlabZeroFromStore; },' +
    ' stored: function() { return surfSlabZeroStored; } };');
  const api = factory(docStub, jq, lsStub, metroStub);
  return { api: api, inputs: inputs, htmlMap: htmlMap,
    setField: function(id, v) { inputs[id] = v; },
    body: function() { return htmlMap['#surfSlabBody'] || ''; },
    msg: function() { return htmlMap['#surfSlabMsg'] || ''; } };
}
function avSetStatus(work) {
  global.laststatus = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: work, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
}
const avTyped = [[0, 0, 25], [200, 0, 20], [400, 0, 25], [0, 300, 25], [200, 300, 20], [400, 300, 25]];
function avCaptureSix(S) {
  for (let i = 0; i < avTyped.length; i++) {
    avSetStatus({ x: avTyped[i][0], y: avTyped[i][1], z: avTyped[i][2] });
    S.api.capture();
  }
}

// Scenario 1: NO stored zero -- the zero flow runs as it
// always has, and no question is asked.
const avStore1 = {};
const av1 = mkZeroSim(avStore1);
av1.api.open();
ok(av1.api.zeroed() === false && av1.body().indexOf('Set Z zero here') >= 0 && av1.body().indexOf('Has the bit been changed?') < 0, 'stored zero (none on record): open goes straight to the zero step -- no question, the flow as today');
// Scenario 2: setting the zero writes the record.
avSetStatus({ x: 0, y: 0, z: 0 });
av1.api.setZero();
const avRec1 = JSON.parse(avStore1['surfSlabZero'] || 'null');
ok(av1.api.sent.some(function(g) { return g.indexOf('G10 P0 L20 Z0') >= 0; }) && av1.api.zeroed() === true, 'stored zero (set): Set Z zero sends G10 P0 L20 Z0 and the flow proceeds');
ok(!!avRec1 && isFinite(avRec1.setAt) && avRec1.setAt > 0, 'stored zero (set): the record is written, with when the zero was set');
// Scenario 3: reopen with a stored zero -- the question
// comes FIRST, before any zero step is shown.
const av2 = mkZeroSim(avStore1);
av2.api.open();
ok(av2.api.zeroed() === false && av2.body().indexOf('Has the bit been changed?') >= 0 && av2.body().indexOf('Set Z zero here') < 0, 'stored zero (on record): open asks "Has the bit been changed?" FIRST -- the zero step is not shown yet');
// Scenario 4: NO -- bit unchanged. The zero step is
// skipped entirely, nothing is sent to the machine, the
// stored zero is announced on screen, capturing proceeds.
const avSentBefore = av2.api.sent.length;
av2.api.useStored();
ok(av2.api.zeroed() === true && av2.api.fromStore() === true, 'stored zero (bit unchanged): the flow proceeds on the stored zero');
ok(av2.api.sent.length === avSentBefore, 'stored zero (bit unchanged): NOTHING is sent to the machine -- no G10, no re-zero; the zero lives in the controller');
ok(av2.body().indexOf('using the stored wasteboard zero') >= 0, 'stored zero (bit unchanged): the capture screen SAYS the stored zero is in use');
avCaptureSix(av2);
const avPlanStored = av2.api.plan(av2.api.points(), 2, null);
ok(!!avPlanStored && JSON.stringify(avPlanStored.levels) === '[23,21,20]' && avPlanStored.floor === 20, 'stored zero (bit unchanged): the six captures plan normally -- levels [23, 21, 20], floor 20');
// Scenario 5: the SAME six points behind a FRESH zero --
// the plan must be identical (the zero path never enters
// the plan math; v3.1.10 proves it).
const avStore5 = {};
const av5 = mkZeroSim(avStore5);
av5.api.open();
avSetStatus({ x: 0, y: 0, z: 0 });
av5.api.setZero();
avCaptureSix(av5);
const avPlanFresh = av5.api.plan(av5.api.points(), 2, null);
ok(JSON.stringify(avPlanFresh) === JSON.stringify(avPlanStored), 'stored zero (identity): the plan from the stored zero is IDENTICAL to the plan from a fresh re-zero, same points');
// Scenario 6: YES -- bit changed. The zero flow is
// required before capture, and setting the new zero
// refreshes the record.
const avStore6 = { surfSlabZero: JSON.stringify({ setAt: 12345 }) };
const av6 = mkZeroSim(avStore6);
av6.api.open();
ok(av6.body().indexOf('Has the bit been changed?') >= 0, 'stored zero (bit changed, setup): the question shows for the seeded record');
av6.api.bitChanged();
ok(av6.api.zeroed() === false && av6.body().indexOf('Set Z zero here') >= 0 && av6.body().indexOf('Capture height') < 0, 'stored zero (bit changed): the fresh zero flow runs -- capture is not reachable until Z is set');
avSetStatus({ x: 0, y: 0, z: 0 });
av6.api.setZero();
const avRec6 = JSON.parse(avStore6['surfSlabZero'] || 'null');
ok(av6.api.zeroed() === true && !!avRec6 && avRec6.setAt > 12345, 'stored zero (bit changed): the new zero refreshes the stored record');
// Scenario 7: Clear all captured points leaves the zero
// record standing (the decided behaviour).
const avStore7 = { surfSlabPoints: JSON.stringify(avTyped.map(function(p) { return { x: p[0], y: p[1], z: p[2] }; })), surfSlabZero: JSON.stringify({ setAt: 999 }) };
const av7 = mkZeroSim(avStore7);
av7.api.open();
av7.api.useStored();
av7.api.clearPts();
ok(av7.api.points().length === 0 && avStore7['surfSlabPoints'] === '[]', 'stored zero (clear): the points clear as always');
ok(!!JSON.parse(avStore7['surfSlabZero'] || 'null'), 'stored zero (clear): the ZERO RECORD SURVIVES Clear-all-points -- deliberately (points = a slab, the zero = the bit)');
// Scenario 8: a corrupt record is no record -- no
// question, the zero flow runs, nothing crashes.
const avStore8 = { surfSlabZero: 'not json' };
const av8 = mkZeroSim(avStore8);
av8.api.open();
ok(av8.api.zeroed() === false && av8.body().indexOf('Has the bit been changed?') < 0 && av8.body().indexOf('Set Z zero here') >= 0, 'stored zero (corrupt record): treated as no record -- zero flow as today, no question');
delete global.laststatus;


// ---------------------------------------------------------------- AW
section('AW. v3.1.11: SAVE-AS-YOU-GO -- the whole surfacing wizard form persists the moment a field changes (surfacing-v37)');
// Dennis (Dec 12 2026, 20:46 EST): "Is there a way to
// store the input from the surfacing wizard? Because
// I'm tired of constantly changing my bit diameter and
// depth of cut and this and that." Root cause: the
// 'lastSurfacingTool' store was only written when a job
// was generated, so edits made without generating were
// lost on close. These checks run the REAL populate /
// save / generate functions against a shared store.
ok(surf19.indexOf('function surfFormSaveNow()') >= 0 && surf19.indexOf('function surfFormBindSave()') >= 0, 'save-as-you-go: the collect + bind functions exist');
ok(surf19.indexOf('surfFormBindSave();') >= 0, 'save-as-you-go: populateSurfaceToolForm binds the form before it returns');
ok(countIn(surf19, 'localStorage.setItem("lastSurfacingTool"') === 5, 'save-as-you-go: FIVE write sites for the form store -- the generate/record paths as before, plus surfFormSaveNow, plus the v3.1.16 slab-points mirror in surfSlabSavePoints');
ok(surf19.indexOf('surfFormSaveNow(); // SBL v3.1.11') >= 0, 'save-as-you-go: the slab dialogue finish-height sync persists with the rest of the form');

function awFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0, i = text.indexOf('{', start);
  for (; i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    else if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
const surf25src = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v25.js'), 'utf8');
const awNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfCupSaveHeights', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfCupModeChanged', 'surfFmt', 'surfSlabLoadPoints', 'surfStage2Reset'];
const awSrc = awNames.map(function(n) { return surfFnSrc(n); }).join('\n');
ok(awNames.every(function(n) { return awSrc.indexOf('function ' + n + '(') >= 0; }), 'save-as-you-go: all form functions extracted from the real v26 source');
const awSrc25 = awFnSrc(surf25src, 'createSurfaceGcode');
ok(awSrc25.indexOf('function createSurfaceGcode(') >= 0, 'save-as-you-go: the v3.1.10 generator extracted for the byte-identity check');

function mkFormSim(store, genSrc) {
  const fields = {};
  const handlers = {};
  let gcodeOut = null;
  function jq(sel) {
    return {
      val: function(v) { if (typeof v !== 'undefined') { fields[sel] = v; } return fields[sel]; },
      empty: function() { return this; },
      prop: function() { return this; },
      toggle: function() { return this; },
      text: function() { return this; },
      filter: function() { return { prop: function() {} }; },
      on: function(evts, fn) {
        const parts = sel.split(', ');
        for (let i = 0; i < parts.length; i++) {
          const s = parts[i].trim();
          (handlers[s] = handlers[s] || []).push(fn);
        }
        return this;
      }
    };
  }
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function() {} } };
  const editorStub = { session: { setValue: function(g) { gcodeOut = g; } } };
  const prelude = [
    'var surfacingWizardTemplate = "";',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfSlabPoints = [];',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'function surfSlabSummaryUpdate() {}',
    'function printLog() {}',
    'function parseGcodeInWebWorker() {}',
    'function createSlabFlattenGcode() {}',
    ''
  ].join('\n');
  const factory = new Function('document', '$', 'localStorage', 'Metro', 'editor',
    prelude + genSrc +
    '\nreturn { populate: (typeof populateSurfaceToolForm !== "undefined") ? populateSurfaceToolForm : null,' +
    ' generate: createSurfaceGcode,' +
    ' unitsChanged: (typeof surfUnitsChanged !== "undefined") ? surfUnitsChanged : null,' +
    ' setUnits: function(u) { surfCurrentUnits = u; },' +
    ' units: function() { return surfCurrentUnits; } };');
  const api = factory({}, jq, lsStub, metroStub, editorStub);
  return {
    api: api,
    field: function(sel) { return fields[sel]; },
    setField: function(sel, v) { fields[sel] = v; },
    clearFields: function() { for (const k in fields) { delete fields[k]; } },
    fire: function(sel) { const hs = handlers[sel] || []; for (let i = 0; i < hs.length; i++) { hs[i](); } },
    bound: function(sel) { return (handlers[sel] || []).length > 0; },
    gcode: function() { return gcodeOut; },
    stored: function() { return store['lastSurfacingTool'] ? JSON.parse(store['lastSurfacingTool']) : null; }
  };
}
function awApprox(a, b) { return isFinite(parseFloat(a)) && Math.abs(parseFloat(a) - b) < 1e-9; }

// Scenario (a): open the wizard (nothing is written by
// opening), change the bit diameter and the depth of
// cut, generate NOTHING -- the store already holds the
// new values, in canonical millimeters.
const awStore = {};
const aw1 = mkFormSim(awStore, awSrc);
aw1.api.populate();
ok(aw1.api.units() === 'in' && !aw1.stored(), 'save-as-you-go (open): the wizard opens in inches and opening writes NOTHING to the store');
ok(aw1.bound('#surfaceDiameter') && aw1.bound('#surfaceDepth') && aw1.bound('#surfaceSlabFinish') && aw1.bound('#surfaceDirection'), 'save-as-you-go (open): the form fields are bound for change + input');
aw1.setField('#surfaceDiameter', '1.25');
aw1.fire('#surfaceDiameter');
aw1.setField('#surfaceDepth', '0.1');
aw1.fire('#surfaceDepth');
const awD1 = aw1.stored();
ok(!!awD1 && awApprox(awD1.surfaceDiameter, 31.75), 'save-as-you-go (a): bit diameter changed WITHOUT generating is in the store at once -- 1.25 in stored as 31.75 mm');
ok(!!awD1 && awApprox(awD1.surfaceDepth, 2.54), 'save-as-you-go (a): depth of cut changed WITHOUT generating is in the store at once -- 0.1 in stored as 2.54 mm');
ok(aw1.gcode() === null, 'save-as-you-go (a): no job was generated in this scenario -- the save is the field change itself');
// Scenario (b): close (fields wiped, as a fresh dialog
// would render) and reopen in the SAME program run --
// the changed values are what is waiting.
aw1.clearFields();
aw1.api.populate();
ok(String(aw1.field('#surfaceDiameter')) === '1.25' && String(aw1.field('#surfaceDepth')) === '0.1', 'save-as-you-go (b): reopening restores the changed bit diameter + depth of cut (shown in inches, as the wizard opens)');
// Scenario (c): a simulated program RESTART -- a brand
// new instance whose only inheritance is the store.
const aw2 = mkFormSim(awStore, awSrc);
aw2.api.populate();
ok(String(aw2.field('#surfaceDiameter')) === '1.25' && String(aw2.field('#surfaceDepth')) === '0.1', 'save-as-you-go (c): the values survive a program restart -- a fresh instance restores them from the store alone');
// Scenario (d): typed inches round-trip with NO double
// conversion in either direction.
aw2.setField('#surfaceDiameter', '1.5');
aw2.fire('#surfaceDiameter');
aw2.setField('#surfaceDepth', '0.125');
aw2.fire('#surfaceDepth');
const awD2 = aw2.stored();
ok(!!awD2 && awApprox(awD2.surfaceDiameter, 38.1) && awApprox(awD2.surfaceDepth, 3.175), 'save-as-you-go (d): typed inches are stored ONCE-converted -- 1.5 in = 38.1 mm, 0.125 in = 3.175 mm');
const aw3 = mkFormSim(awStore, awSrc);
aw3.api.populate();
ok(String(aw3.field('#surfaceDiameter')) === '1.5' && String(aw3.field('#surfaceDepth')) === '0.125', 'save-as-you-go (d): the reopened wizard shows 1.5 / 0.125 again -- not 38.1 (unconverted) and not 0.059 (double-converted)');
// Scenario (d2): switch the open wizard to mm (the real
// surfUnitsChanged converts the display), then edit --
// the canonical value in the store does not move.
aw3.setField('#surfaceUnits', 'mm');
aw3.api.unitsChanged();
aw3.fire('#surfaceDiameter');
const awD3 = aw3.stored();
ok(aw3.api.units() === 'mm' && !!awD3 && awApprox(awD3.surfaceDiameter, 38.1), 'save-as-you-go (d): after switching to mm and editing, the store still holds the same 38.1 mm -- the unit switch never double-converts');
// Scenario (e): generation is untouched -- the REAL
// v3.1.11 generator and the REAL v3.1.10 generator,
// fed identical form state, produce byte-identical
// G-code and a byte-identical generate-time store.
function awFillGen(sim) {
  const vals = { '#surfaceDiameter': '22', '#surfaceStepover': '40', '#surfaceFeedrate': '800', '#surfaceX': '200', '#surfaceY': '300', '#surfaceDepth': '3', '#surfaceFinalDepth': '3', '#surfaceRPM': '1000', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled', '#surfaceDirection': 'X', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1', '#surfaceCupE1S1': '0', '#surfaceCupE1M': '0', '#surfaceCupE1S2': '0', '#surfaceCupE2S1': '0', '#surfaceCupE2M': '0', '#surfaceCupE2S2': '0', '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', "input[name='surfaceType']:checked": 'both' };
  for (const k in vals) { sim.setField(k, vals[k]); }
  sim.api.setUnits('mm');
}
const awStoreNew = {};
const awGenNew = mkFormSim(awStoreNew, awSrc);
awFillGen(awGenNew);
awGenNew.api.generate();
const awStoreOld = {};
const awGenOld = mkFormSim(awStoreOld, awSrc25);
awFillGen(awGenOld);
awGenOld.api.generate();
ok(!!awGenNew.gcode() && awGenNew.gcode().indexOf('Surfacing / Flattening Operation') >= 0, 'save-as-you-go (e): the v3.1.11 generator produces the surfacing job');
ok(awGenNew.gcode() === awGenOld.gcode(), 'save-as-you-go (e): generated G-code is BYTE-IDENTICAL to v3.1.10 for identical inputs');
ok(awStoreNew['lastSurfacingTool'] === awStoreOld['lastSurfacingTool'], 'save-as-you-go (e): the generate-time store write is byte-identical to v3.1.10');


// ---------------------------------------------------------------- AX
section('AX. v3.1.12: THE ALREADY-ZEROED DOOR -- "I already zeroed off the wasteboard" on both zero steps (surfacing-v37)');
// Dennis, live on v3.1.10 in the Cup Setup measure
// dialogue (Dec 12 2026, 20:49 EST): "If I've already
// zeroed off of the wasteboard there's no option here" --
// "This is where I want [it] to say, hey, did you already
// zero off of the wasteboard so I can close this window?"
// The v3.1.10 bit question only arms when a record exists,
// and a zero set outside the wizard (main window, earlier
// session -- it lives in the controller EEPROM) creates
// none. Both zero steps now carry the door: his word that
// the wasteboard zero is already on the controller. The
// affirm sends NOTHING, writes the stored-zero record,
// and steps straight to capturing. These checks run the
// REAL measure + slab functions against shared stores.
ok(surf19.indexOf('function surfMeasureZeroAlready()') >= 0 && surf19.indexOf('function surfSlabZeroAlready()') >= 0, 'door: both affirm functions exist');
ok(countIn(surf19, "onclick='surfMeasureZeroAlready()'") === 1 && countIn(surf19, "onclick='surfSlabZeroAlready()'") === 1, 'door: the button rides BOTH zero steps -- Cup Setup measure and Slab Flattening');
ok(surf19.indexOf("surfMeasureZeroAlready()'>I already zeroed off the wasteboard</button>") >= 0 && surf19.indexOf("surfSlabZeroAlready()'>I already zeroed off the wasteboard</button>") >= 0 && countIn(surf19, '>I already zeroed off the wasteboard</button>') === 4, 'door: the button is labelled in Dennis\'s words on both dialogue steps (v3.1.13: Stage 2 carries the same door twice more -- 4 in total)');
const axMeasureAffirmSrc = surfFnSrc('surfMeasureZeroAlready');
ok(axMeasureAffirmSrc.indexOf('surfSlabSaveZero();') >= 0 && axMeasureAffirmSrc.indexOf('sendGcode') < 0 && axMeasureAffirmSrc.indexOf('surfMeasureMove') < 0, 'door (measure): the affirm writes the record and cannot send anything -- no zeroing call, no move call in its source');
const axSlabAffirmSrc = surfFnSrc('surfSlabZeroAlready');
ok(axSlabAffirmSrc.indexOf('surfSlabSaveZero();') >= 0 && axSlabAffirmSrc.indexOf('surfSlabZeroAffirmed = true') >= 0 && axSlabAffirmSrc.indexOf('sendGcode') < 0, 'door (slab): the affirm writes the record, marks the session affirmed, and cannot send anything');
ok(surfFnSrc('surfMeasureZeroDone').indexOf('surfMeasureMove();') >= 0 && surfFnSrc('surfMeasureSetZero').indexOf('G10 P0 L20 Z0') >= 0, 'door: the FRESH measure zero path is untouched -- it still zeroes (G10) and still auto-moves to Point 1');

const axNames = ['surfStatus', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfMeasureMsg', 'surfSlabMsg', 'surfFmt', 'surfJogStepVal', 'surfJog', 'surfJogContinuousOn', 'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfCupSaveHeights', 'surfMeasureBuildPoints', 'surfMeasureOpen', 'surfMeasureRender', 'surfMeasureRows', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureMove', 'surfMeasureRecord', 'surfMeasureZeroAlready', 'surfSlabSaveZero', 'surfDialogRecenter'];
const axSrc = axNames.map(function(n) { return surfFnSrc(n); }).join('\n');
ok(axNames.every(function(n) { return axSrc.indexOf('function ' + n + '(') >= 0; }), 'door: all measure-flow functions extracted from the real v27 source');
function mkMeasureSim(store) {
  const htmlMap = {};
  const fieldVals = { '#surfaceDiameter': '20', '#surfaceX': '400', '#surfaceY': '300', '#surfaceDirection': 'X', '#surfaceCupMode': 'U',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '' };
  const docStub = { getElementById: function(id) { return (id === 'surfMeasureMsg' || id === 'surfSlabMsg') ? {} : null; }, activeElement: null };
  function jq(sel) {
    return {
      html: function(t) { if (typeof t !== 'undefined') { htmlMap[sel] = t; } return htmlMap[sel]; },
      val: function(v) { if (typeof v !== 'undefined') { fieldVals[sel] = v; } return fieldVals[sel]; }
    };
  }
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function() {} } };
  const prelude = [
    'var surfMeasurePoints = [];',
    'var surfMeasureStep = 0;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01;',
    'var surfJogStepMm = 0.25;',
    'var surfSlabPoints = [];',
    'var surfSlabZeroStored = null;',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'function printLog() {}',
    'function surfJogTravelStop() {}',
    ''
  ].join('\n');
  const factory = new Function('document', '$', 'localStorage', 'Metro',
    prelude + axSrc +
    '\nreturn { open: surfMeasureOpen, setZero: surfMeasureSetZero, zeroAlready: surfMeasureZeroAlready, record: surfMeasureRecord,' +
    ' step: function() { return surfMeasureStep; }, sent: __sent };');
  const api = factory(docStub, jq, lsStub, metroStub);
  return { api: api, htmlMap: htmlMap,
    field: function(sel) { return fieldVals[sel]; },
    body: function() { return htmlMap['#surfMeasureBody'] || ''; },
    msg: function() { return htmlMap['#surfMeasureMsg'] || ''; } };
}
function axSetStatus(work) {
  global.laststatus = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: work, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
}
const axHeights = [25, 20, 25, 25, 20, 25];
const axFields = ['#surfaceCupE1S1', '#surfaceCupE1M', '#surfaceCupE1S2', '#surfaceCupE2S1', '#surfaceCupE2M', '#surfaceCupE2S2'];
function axRecordSix(S) {
  for (let i = 0; i < axHeights.length; i++) {
    axSetStatus({ x: 0, y: 0, z: axHeights[i] });
    S.api.record();
  }
  return axFields.map(function(f) { return String(S.field(f)); }).join('|');
}

// Scenario 1: the Cup Setup measure dialogue -- the exact
// screen Dennis was looking at. The door is on the zero
// step, next to Set Z zero here.
const axStore1 = {};
const ax1 = mkMeasureSim(axStore1);
axSetStatus({ x: 0, y: 0, z: 0 });
ax1.api.open();
ok(ax1.api.step() === -1 && ax1.body().indexOf('Set Z zero here') >= 0 && ax1.body().indexOf('I already zeroed off the wasteboard') >= 0, 'door (measure, open): the zero step offers BOTH Set Z zero here and the already-zeroed door');
// Scenario 2: the affirm -- ZERO G-code of any kind, the
// record written, straight onto the capture step.
ax1.api.zeroAlready();
ok(ax1.api.sent.length === 0, 'door (measure, affirm): ZERO G-code sent -- no G10 zeroing, no move, nothing');
const axRec1 = JSON.parse(axStore1['surfSlabZero'] || 'null');
ok(!!axRec1 && isFinite(axRec1.setAt) && axRec1.setAt > 0, 'door (measure, affirm): the stored-zero record is written, with when');
ok(ax1.api.step() === 0 && ax1.body().indexOf('Point <b>1 of 6</b>') >= 0, 'door (measure, affirm): the flow lands straight on the capture step -- Point 1 of 6');
ok(ax1.msg().indexOf('already zeroed off the wasteboard') >= 0, 'door (measure, affirm): the screen says the zero stands on his word');
// Scenario 3: measure all six heights on the affirmed
// zero -- the recorded heights are the plan inputs.
const axFieldsAffirm = axRecordSix(ax1);
ok(ax1.api.step() === 6 && axFieldsAffirm.split('|').every(function(v) { return v !== '' && v !== 'undefined'; }), 'door (measure, affirm): all six heights record on the affirmed zero');
// Scenario 4: the SAME six readouts behind a FRESH zero
// -- identical recorded heights, identical saved state.
// The zero path never enters the numbers.
const axStore2 = {};
const ax2 = mkMeasureSim(axStore2);
axSetStatus({ x: 0, y: 0, z: 0 });
ax2.api.open();
ax2.api.setZero();
ok(ax2.api.sent.some(function(g) { return g.indexOf('G10 P0 L20 Z0') >= 0; }), 'door (measure, fresh): Set Z zero still sends G10 P0 L20 Z0 -- the fresh path is intact');
const axFieldsFresh = axRecordSix(ax2);
ok(axFieldsFresh === axFieldsAffirm, 'door (identity): the six heights recorded on the affirmed zero are IDENTICAL to the same readouts behind a fresh zero');
ok(axStore2['lastSurfacingTool'] === axStore1['lastSurfacingTool'], 'door (identity): the persisted cup heights are byte-identical between the affirmed-zero and fresh-zero runs');

// Scenario 5: the Slab Flattening dialogue's own door --
// and the record it writes arming the v3.1.10 bit question
// on the next open. (mkZeroSim2 is AV's sim plus the new
// affirm function and its flag.)
const axZeroNames = aqNames.concat(['surfSlabOpen', 'surfSlabSetZero', 'surfSlabZeroAlready']);
const axZeroSrc = axZeroNames.map(function(n) { return surfFnSrc(n); }).join('\n');
ok(axZeroNames.every(function(n) { return axZeroSrc.indexOf('function ' + n + '(') >= 0; }), 'door (slab): all flow functions extracted from the real v27 source');
function mkZeroSim2(store) {
  const inputs = {}; const htmlMap = {};
  const fieldVals = { '#surfaceSlabSide': '1', '#surfaceDepth': '2', '#surfaceSlabFinish': '0', '#surfaceCupMode': 'slab' };
  const docStub = { getElementById: function(id) {
    if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; }
    if (id === 'surfSlabMsg' || id === 'surfMeasureMsg' || id === 'surfaceSlabSummary' || id === 'surfSlabPlan') { return {}; }
    return null;
  }, activeElement: null };
  function jq(sel) {
    return {
      html: function(t) { if (typeof t !== 'undefined') { htmlMap[sel] = t; } return htmlMap[sel]; },
      val: function(v) { if (typeof v !== 'undefined') { fieldVals[sel] = v; } return fieldVals[sel]; }
    };
  }
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function() {} } };
  const prelude = [
    'var surfSlabPoints = [];',
    'var surfSlabZeroed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabZeroStored = null;',
    'var surfSlabZeroAsked = false;',
    'var surfSlabZeroFromStore = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfSlabZeroAffirmed = false;',
    'var surfCurrentUnits = "mm";',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfSlabJogStepIn = 0.1;',
    'var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'function surfJogTravelStop() {}',
    ''
  ].join('\n');
  const factory = new Function('document', '$', 'localStorage', 'Metro',
    prelude + axZeroSrc +
    '\nreturn { open: surfSlabOpen, setZero: surfSlabSetZero, zeroAlready: surfSlabZeroAlready, useStored: surfSlabZeroUseStored,' +
    ' capture: surfSlabCapture, plan: surfSlabPlan,' +
    ' points: function() { return surfSlabPoints; }, sent: __sent,' +
    ' zeroed: function() { return surfSlabZeroed; }, affirmed: function() { return surfSlabZeroAffirmed; } };');
  const api = factory(docStub, jq, lsStub, metroStub);
  return { api: api, inputs: inputs, htmlMap: htmlMap,
    body: function() { return htmlMap['#surfSlabBody'] || ''; } };
}
const axStore3 = {};
const ax3 = mkZeroSim2(axStore3);
ax3.api.open();
ok(ax3.api.zeroed() === false && ax3.body().indexOf('Set Z zero here') >= 0 && ax3.body().indexOf('I already zeroed off the wasteboard') >= 0 && ax3.body().indexOf('Has the bit been changed?') < 0, 'door (slab, open): no record yet -- the zero step shows, and the door is on it');
ax3.api.zeroAlready();
ok(ax3.api.sent.length === 0, 'door (slab, affirm): ZERO G-code sent -- nothing at all');
const axRec3 = JSON.parse(axStore3['surfSlabZero'] || 'null');
ok(ax3.api.zeroed() === true && ax3.api.affirmed() === true && !!axRec3 && axRec3.setAt > 0, 'door (slab, affirm): the flow proceeds, the session is marked affirmed, and the record is written');
ok(ax3.body().indexOf('Capture height') >= 0 && ax3.body().indexOf('you said Z was already zeroed off the wasteboard') >= 0, 'door (slab, affirm): the capture screen shows, and its note says what he actually said');
avCaptureSix(ax3);
const axPlanAffirm = ax3.api.plan(ax3.api.points(), 2, null);
ok(!!axPlanAffirm && JSON.stringify(axPlanAffirm.levels) === '[23,21,20]' && axPlanAffirm.floor === 20, 'door (identity): the plan on the affirmed zero is IDENTICAL to AV\'s fresh-zero plan -- levels [23, 21, 20], floor 20');
// Scenario 6: reopen -- the record the affirm wrote arms
// the v3.1.10 bit question, exactly as a record written
// by setting the zero does.
const ax4 = mkZeroSim2(axStore3);
ax4.api.open();
ok(ax4.body().indexOf('Has the bit been changed?') >= 0 && ax4.body().indexOf('Set Z zero here') < 0, 'door (next open): the affirm-written record is honored -- the wizard asks "Has the bit been changed?" FIRST');
delete global.laststatus;


// ---------------------------------------------------------------- AY
section('AY. v3.1.12: THE X QUITS -- closing the main window closes the program (index-v32 / app-index-v57)');
// Dennis (Dec 12 2026, 20:50 EST): "If I click the X
// button on the main control, I do not want it to minimize
// to the taskbar or the system panel with an icon. I
// actually want the program to close." Stock CONTROL hid
// the window to the tray two ways -- the titlebar X's
// minimisetotray emit, and the Electron close handler.
// Both now run the ordinary quit. Static checks on the
// real main-process source (the established style for
// main-process files).
function ayBlock(text, marker, len) {
  const i = text.indexOf(marker);
  return i < 0 ? '' : text.substring(i, i + len);
}
const ayTray = ayBlock(idx23, 'socket.on("minimisetotray"', 1000);
ok(ayTray.indexOf('electronApp.quit()') >= 0 && ayTray.indexOf('jogWindow.hide()') < 0, 'X quits: the titlebar X (minimisetotray) runs the quit -- it no longer hides the window');
const ayClose = ayBlock(idx23, "jogWindow.on('close'", 1100);
ok(ayClose.indexOf('event.preventDefault()') >= 0 && ayClose.indexOf('electronApp.quit()') >= 0 && ayClose.indexOf('jogWindow.hide()') < 0, 'X quits: the window close handler holds the close and runs the quit -- no hide-to-tray interception remains');
ok(countIn(idx23, 'jogWindow.hide()') === 0, 'X quits: NO hide of the main window survives anywhere in the main process');
const ayBeforeQuit = ayBlock(idx23, "electronApp.on('before-quit'", 200);
ok(ayBeforeQuit.indexOf('forceQuit = true') >= 0, 'X quits: the quit path is wired -- before-quit still sets forceQuit, so the close the quit causes is allowed through');
ok(idx23.indexOf('function createTrayIcon()') >= 0 && idx23.indexOf('Open User Interface (GUI)') >= 0 && idx23.indexOf('Quit SBL Control (Disables all integration until started again)') >= 0, 'X quits: the tray itself is intact while the app runs -- icon, Open GUI and Quit menu unchanged');
const ayMin = ayBlock(idx23, 'socket.on("minimize"', 200);
ok(ayMin.indexOf('jogWindow.minimize()') >= 0, 'X quits: the Minimize button is untouched -- it still minimizes (and pops the Mini DRO, v3.1)');
ok(html30.indexOf('title="Close"') >= 0 && html30.indexOf('Close to Tray') < 0 && html30.indexOf("socket.emit('minimisetotray')") >= 0, 'X quits: the titlebar button is titled "Close" now -- "Close to Tray" is gone, the emit wiring unchanged');


// ---------------------------------------------------------------- AZ
section('AZ. v3.1.13: THE TWO-STAGE WIZARD -- Stage 1 is his ten fields and nothing else; Proceed stores and advances; Stage 2 opens with the zero check, then asks what kind of slab (surfacing-v37)');
const surf20 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
const surf19z = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v31.js'), 'utf8');
function azFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
const azTpl = surf20.substring(surf20.indexOf('var surfacingWizardTemplate = `') + 'var surfacingWizardTemplate = `'.length, surf20.indexOf('`;', surf20.indexOf('var surfacingWizardTemplate = `')));
// -- Stage 1 renders exactly the ten fields, nothing else
['>Units<', 'Surfacing Bit Diameter', '>Stepover<', 'Feedrate', 'Spindle RPM', 'Width (', 'Length (', 'Grain Direction', 'Cut Depth per Pass', 'Final Cut Depth'].forEach(function(lbl) {
  ok(azTpl.indexOf(lbl) >= 0, 'stage1: the field is on the initial screen: ' + lbl);
});
ok(azTpl.indexOf('>Slab Profile<') < 0 && azTpl.indexOf('<select id="surfaceCupMode"') < 0, 'stage1: NO Slab Profile selector -- no profile concept on the initial screen in any state');
ok(azTpl.indexOf('Zero Z off the WASTEBOARD') < 0, 'stage1: the red zero-off-the-wasteboard note is gone from the initial screen');
ok(azTpl.indexOf('Cup: End 1') < 0 && azTpl.indexOf('Cup: Which Side') < 0 && azTpl.indexOf('Slab: Which Side') < 0 && azTpl.indexOf('Slab: Finish Height') < 0, 'stage1: no cup height fields, no side selectors, no slab finish field');
ok((azTpl.split('type="hidden"').length - 1) === 17, 'stage1: the seventeen values ride as hidden holders (mode, cup side, six cup heights, cup finish, slab side, slab finish, coolant, framing -- plus v3.2.2: the two dimension-to targets and the stored dimensioned 0,0) -- controls removed, data kept');
['surfaceCupMode', 'surfaceCupSide', 'surfaceCupFinished', 'surfaceSlabSide', 'surfaceSlabFinish', 'surfaceCoolant', 'surfaceFraming'].forEach(function(id) {
  ok(azTpl.indexOf('type="hidden" id="' + id + '"') >= 0, 'stage1: hidden holder present: #' + id);
});
const azProceedSrc = azFnSrc(surf20, 'surfWizardProceed');
ok(azProceedSrc.indexOf('surfFormSaveNow()') >= 0 && azProceedSrc.indexOf('surfStage2Open()') >= 0 && azProceedSrc.indexOf('createSurfaceGcode') < 0, 'proceed: commits the full form (the v3.1.11 write) and advances to Stage 2 -- it does NOT generate');
// -- the behavioural sim: real v28 functions, stubbed world
const azNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'createSlabFlattenGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfFmt', 'surfSlabSummaryUpdate', 'surfSlabLoadPoints', 'surfSlabSavePoints', 'surfSlabLoadZero', 'surfSlabSaveZero', 'surfSlabZeroWhen', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroAlready', 'surfCupSaveHeights', 'surfCupModeChanged',
  'surfStage2Reset', 'surfWizardProceed', 'surfStage2Open', 'surfStage2Msg', 'surfStage2Render', 'surfStage2KindHtml', 'surfStage2BitSame', 'surfStage2BitChanged', 'surfStage2ZeroFlow', 'surfStage2ZeroAlready', 'surfStage2SetZero', 'surfStage2CupSide', 'surfStage2CupFinishTyped', 'surfStage2SlabSide', 'surfStage2Pick', 'surfStage2Build', 'surfSlabSyncCupFromPoints', 'surfStage2Close', 'surfStage1Close', 'surfDialogRecenter',
  'surfMeasureOpen', 'surfMeasureRender', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureZeroAlready', 'surfMeasureMove', 'surfMeasureRecord', 'surfMeasureRows', 'surfMeasureBuildPoints', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfStatus',
  'surfJogPad', 'surfJogModeRow', 'surfJogBtn', 'surfJog', 'surfJogSetStep', 'surfJogStepVal', 'surfJogContinuousOn', 'surfJogModeVal', 'surfJogRunAllowed', 'surfJogStartTravel', 'surfJogTravelTick', 'surfJogTravelStop',
  'surfSlabOpen', 'surfSlabRender', 'surfSlabSetZero', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear', 'surfSlabEditPoint', 'surfSlabFinishTyped', 'surfSlabRows', 'surfSlabSavedBlock', 'surfSlabManualBlock', 'surfSlabPlanHtml', 'surfSlabZeroNote', 'surfSlabFormDepthMm', 'surfSlabSvgSide', 'surfSlabSvgTop', 'surfSlabSvgFlip', 'surfSlabSvgPoints', 'surfSlabSvgCup', 'surfSlabSvgQuad', 'surfSlabPushPoint', 'surfSlabLayoutPoint', 'surfSlabCornerTarget', 'surfSlabEditCorner', 'surfSlabAddCircleZ', 'surfSlabConfirmCorners', 'surfSlabConfirmBack',
  'surfSlabJogPad', 'surfSlabJog', 'surfSlabJogBtn', 'surfSlabJogModeRow', 'surfSlabJogSetStep', 'surfSlabJogStepVal', 'surfSlabJogContinuousOn', 'surfSlabJogModeVal', 'surfSlabJogRunAllowed', 'surfSlabJogStartTravel', 'surfSlabJogTravelTick',
  'surfSlabHighLow', 'surfSlabQuad', 'surfSlabSurfaceModel', 'surfSlabLineSegments', 'surfSlabClipSpan', 'surfSlabLevels', 'surfSlabCorners', 'surfSlabInsetQuad', 'surfSlabOrderQuad', 'surfSlabPlan', 'surfSlabProfileZ', 'surfSlabRegion', 'surfSlabSurfaceZ', 'surfSlabToDisp', 'surfSlabTruePoints', 'surfSlabFormDiaMm', 'surfSlabTargetsMm', 'surfSlabTargetDisp', 'surfSlabDatumFrame', 'surfSlabPointInQuad', 'surfSlabMaxT', 'surfSlabTargetRect', 'surfSlabStoredOriginMm', 'surfSlabUpdateStoredOrigin', 'surfSlabTargetTyped', 'surfSlabTargetAccept', 'surfSlabGuideStart', 'surfSlabGuideSet', 'surfSlabGuideBack', 'surfSlabGuideStop', 'surfSlabGuideTarget', 'surfSlabGuideSvgEdges', 'surfSlabGuidePanelHtml', 'surfLibFill', 'surfLibAsk', 
  'buildEnd', 'inside', 'profileOf', 'surfAt', 'pt', 'putNum', 'putStr', 'cupLineMinDepth', 'cupParabola', 'surfJogPress', 'surfJogRelease', 'surfJogSetContinuous', 'surfJogStopNow', 'surfMeasureBack', 'surfMeasureMsg', 'surfSlabAddTyped', 'surfSlabFieldNum', 'surfSlabFmt', 'surfSlabFormFinishMm', 'surfSlabMsg', 'surfSlabPlanUpdate', 'surfSlabToMm', 'surfSlabUnitWord', 'surfSlabSyncCupFromPoints', 'surfSlabSetProfile', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore', 'surfSlabBoxSet', 'surfSlabBoxValue', 'surfSlabBoxPanelHtml', 'surfSlabPointNames'];
function mkStageSim(srcText, store, full) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfStage2CupFinish': ''
  };
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) { if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; } fields[sel] = String(v); return this; },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function() { return {}; }, activeElement: null };
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabConfirmStep = false;',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const body = azNames.map(function(n) { return azFnSrc(srcText, n); }).join('\n');
  const apiTail = full
    ? 'return { populate: populateSurfaceToolForm, proceed: surfWizardProceed, zeroAlready: surfStage2ZeroAlready, zeroFlow: surfStage2ZeroFlow, setZero: surfStage2SetZero, bitSame: surfStage2BitSame, bitChanged: surfStage2BitChanged, pick: surfStage2Pick, build: surfStage2Build, cupSide: surfStage2CupSide, cupFinishTyped: surfStage2CupFinishTyped, slabSide: surfStage2SlabSide, gen: createSurfaceGcode, screen: function() { return surfStage2Screen; }, zero: function() { return surfStage2Zero; }, measureStep: function() { return surfMeasureStep; }, setPoints: function(p) { surfSlabPoints = p; } };'
    : 'return { gen: createSurfaceGcode, setPoints: function(p) { surfSlabPoints = p; } };';
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\n' + apiTail);
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} }, '');
  return { api: api, fields: fields, htmls: htmls, dialogs: dialogs, sent: sent, gcode: function() { return edVal; },
    body2: function() { return htmls['#surfStage2Body'] || ''; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; },
    measureBody: function() { return htmls['#surfMeasureBody'] || ''; } };
}
function azFlatFields(S) {
  S.fields['#surfaceUnits'] = 'in'; S.fields['#surfaceDiameter'] = '0.5'; S.fields['#surfaceStepover'] = '40';
  S.fields['#surfaceFeedrate'] = '100'; S.fields['#surfaceRPM'] = '14000'; S.fields['#surfaceX'] = '20'; S.fields['#surfaceY'] = '15';
  S.fields['#surfaceDirection'] = 'y'; S.fields['#surfaceDepth'] = '0.0625'; S.fields['#surfaceFinalDepth'] = '0.125';
  S.fields['#surfaceCupMode'] = 'flat'; S.fields['#surfaceCupSide'] = '1'; S.fields['#surfaceSlabSide'] = '1'; S.fields['#surfaceSlabFinish'] = '0';
}
// -- the headline flow: populate -> Proceed -> zero gate -> kind -> flat build
const azStore = {};
const az = mkStageSim(surf20, azStore, true);
az.api.populate();
ok(az.dialogs.length === 1 && az.dialogs[0].actions.length === 2 && az.dialogs[0].actions[1].caption === 'Proceed', 'stage1: the wizard opens with Cancel / Proceed only');
azFlatFields(az);
az.api.proceed();
const azSaved = JSON.parse(azStore['lastSurfacingTool'] || 'null');
ok(!!azSaved && Math.abs(azSaved.surfaceDiameter - 12.7) < 1e-9 && Math.abs(azSaved.surfaceX - 508) < 1e-9, 'proceed: everything is stored at Proceed (canonical mm: 0.5 in bit, 20 in wide)');
ok(az.gcode() === null, 'proceed: NO job is generated at Proceed -- generation lives on Stage 2');
ok(az.dialogs.length === 2 && az.dialogs[1].title.indexOf('The Slab') >= 0, 'proceed: Stage 2 opens');
ok(az.api.screen() === 'zero' && az.body2().indexOf('Did you zero?') >= 0 && az.body2().indexOf('I already zeroed off the wasteboard') >= 0, 'stage2: with no stored zero on file, it opens with Dennis\'s question -- "Did you zero?" -- and the already-zeroed door');
az.api.zeroAlready();
ok(az.sent.length === 0, 'stage2 (affirm): ZERO G-code sent -- his word stands in for the zero, exactly the v3.1.12 door');
const azRec = JSON.parse(azStore['surfSlabZero'] || 'null');
ok(!!azRec && isFinite(azRec.setAt) && azRec.setAt > 0, 'stage2 (affirm): the stored-zero record is written (the bit question arms next time)');
ok(az.api.screen() === 'kind' && az.body2().indexOf('What kind of slab are we working with?') >= 0, 'stage2 (affirm): the flow advances to the slab check');
az.api.pick('flat');
ok(typeof az.gcode() === 'string' && az.gcode().indexOf('Surfacing / Flattening Operation') >= 0, 'stage2 (flat pick): the flat job builds');
// -- generation identity vs the real v3.1.12 generator
// (dedicated no-populate sims on both sides, so both
// interpret the same field values the same way)
const azFlatNew = mkStageSim(surf20, {}, false);
azFlatFields(azFlatNew);
azFlatNew.api.gen();
const azOld = mkStageSim(surf19z, {}, false);
azFlatFields(azOld);
azOld.api.gen();
ok(azOld.gcode() === azFlatNew.gcode() && typeof azFlatNew.gcode() === 'string' && azFlatNew.gcode().indexOf('Surfacing / Flattening Operation') >= 0, 'identity: flat G-code from the two-stage flow is BYTE-IDENTICAL to v3.1.15 for identical inputs');
function azCupFields(S) {
  S.fields['#surfaceUnits'] = 'mm'; S.fields['#surfaceDiameter'] = '12.7'; S.fields['#surfaceStepover'] = '40';
  S.fields['#surfaceFeedrate'] = '2500'; S.fields['#surfaceRPM'] = '18000'; S.fields['#surfaceX'] = '610'; S.fields['#surfaceY'] = '305';
  S.fields['#surfaceDirection'] = 'y'; S.fields['#surfaceDepth'] = '2'; S.fields['#surfaceFinalDepth'] = '4';
  S.fields['#surfaceCupMode'] = 'U'; S.fields['#surfaceCupSide'] = '1';
  S.fields['#surfaceCupE1S1'] = '12'; S.fields['#surfaceCupE1M'] = '10'; S.fields['#surfaceCupE1S2'] = '12';
  S.fields['#surfaceCupE2S1'] = '11'; S.fields['#surfaceCupE2M'] = '9'; S.fields['#surfaceCupE2S2'] = '11';
}
const azCupNew = mkStageSim(surf20, {}, false); azCupFields(azCupNew); azCupNew.api.gen();
const azCupOld = mkStageSim(surf19z, {}, false); azCupFields(azCupOld); azCupOld.api.gen();
ok(azCupNew.gcode() === azCupOld.gcode() && typeof azCupNew.gcode() === 'string' && azCupNew.gcode().length > 100, 'identity: the cup plan is byte-identical to v3.1.15 for identical inputs');
const azPts = [{ x: 0, y: 0, z: 23 }, { x: 305, y: 0, z: 21 }, { x: 610, y: 0, z: 22 }, { x: 0, y: 305, z: 20 }, { x: 305, y: 305, z: 19 }, { x: 610, y: 305, z: 21 }];
function azSlabFields(S) {
  azCupFields(S);
  S.fields['#surfaceCupMode'] = 'slab'; S.fields['#surfaceY'] = '305'; S.fields['#surfaceFinalDepth'] = '5';
  S.api.setPoints(azPts.map(function(p) { return { x: p.x, y: p.y, z: p.z }; }));
}
const azSlabNew = mkStageSim(surf20, {}, false); azSlabFields(azSlabNew); azSlabNew.api.gen();
const azSlabOld = mkStageSim(surf19z, {}, false); azSlabFields(azSlabOld); azSlabOld.api.setPoints(azPts.map(function(p) { return { x: p.x === 0 ? 6.35 : (p.x === 610 ? 603.65 : p.x), y: p.y === 0 ? 6.35 : (p.y === 305 ? 298.65 : p.y), z: p.z }; })); azSlabOld.api.gen();
ok(azSlabNew.gcode() === azSlabOld.gcode() && azSlabNew.gcode().indexOf('Slab Flattening (SBL') >= 0, 'identity (v3.2.2): the slab plan for the readings is byte-identical to the v3.1.15 plan for the COMPENSATED points -- the delta is exactly the half-cutter compensation');
// -- the gate variants
const azB = mkStageSim(surf20, azStore, true); // azStore now carries the record from the affirm
azB.api.populate(); azB.api.proceed();
ok(azB.api.screen() === 'bit' && azB.body2().indexOf('Has the bit been changed?') >= 0, 'stage2: with a stored zero on file, the v3.1.10 bit question is the front door');
azB.api.bitSame();
ok(azB.sent.length === 0 && azB.api.screen() === 'kind' && azB.body2().indexOf('using the stored wasteboard zero') >= 0, 'stage2 (bit same): the stored zero stands -- zero G-code, straight to the slab check');
const azC = mkStageSim(surf20, azStore, true);
azC.api.populate(); azC.api.proceed(); azC.api.bitChanged();
ok(azC.api.screen() === 'zeroflow' && azC.body2().indexOf('Set Z zero here') >= 0, 'stage2 (bit changed): the zero flow runs right there -- no kind pick until the zero is settled');
azC.api.setZero();
ok(azC.sent.join('').indexOf('G10 P0 L20 Z0') >= 0 && azC.api.screen() === 'kind', 'stage2 (zero flow): Set Z zero here sends the zero and advances to the slab check');
const azDStore = {};
const azD = mkStageSim(surf20, azDStore, true);
azD.api.populate(); azD.api.proceed(); azD.api.zeroFlow();
ok(azD.api.screen() === 'zeroflow', 'stage2 (not yet): "Not yet - zero it now" runs the zero flow at the gate');
azD.api.setZero();
ok(azD.sent.join('').indexOf('G10 P0 L20 Z0') >= 0 && !!JSON.parse(azDStore['surfSlabZero'] || 'null') && azD.api.screen() === 'kind', 'stage2 (zero flow): the zero is set, the record written, the slab check follows');
// -- routing: the picks reach the dialogues, past their own zero steps
azD.api.pick('U');
ok(azD.dialogs.some(function(d) { return d.title.indexOf('Cup Setup') >= 0; }) && azD.api.measureStep() === 0 && azD.measureBody().indexOf('Left Top') >= 0, 'routing (cupped): Cup Setup opens at Point 1 (Left Top) -- the gate already settled the zero, it is not asked twice');
const azE = mkStageSim(surf20, azStore, true);
azE.api.populate(); azE.api.proceed(); azE.api.bitSame(); azE.api.pick('slab');
ok(azE.dialogs.some(function(d) { return d.title.indexOf('Slab Flattening') >= 0; }) && azE.slabBody().indexOf('Capture height') >= 0 && azE.slabBody().indexOf('Has the bit been changed?') < 0, 'routing (slab): the capture dialogue opens on the capture screen -- no second bit question');
// -- Stage 2 entries are saved too
azE.api.slabSide('2');
ok(JSON.parse(azStore['lastSurfacingTool']).surfaceSlabSide === '2', 'stage2 saves: the slab side pick lands in the saved state');
azE.api.cupSide('2');
ok(JSON.parse(azStore['lastSurfacingTool']).surfaceCupSide === '2' && azE.body2().indexOf('surfStage2CupFinish') >= 0, 'stage2 saves: the cup side pick saves, and Side 2 brings the finished-height field with it');
azE.fields['#surfStage2CupFinish'] = '0.75';
azE.api.cupFinishTyped();
ok(Math.abs(JSON.parse(azStore['lastSurfacingTool']).surfaceCupFinished - 19.05) < 1e-9, 'stage2 saves: the Side 2 finished height saves in canonical mm (0.75 in = 19.05 mm)');


// ---------------------------------------------------------------- BA
section('BA. v3.1.14: THE DEAD-n FIX (Stage 1 stays open under Stage 2), width-expands, kind screen (v3.1.16: ONE measuring path), capture fit + circle-side Z, corners confirm (surfacing-v37)');
const surf21 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
const surf20c = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v31.js'), 'utf8');
const html31 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');
function baFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- statics: the frame itself
const baStage1Src = surf21.substring(surf21.indexOf('function populateSurfaceToolForm()'), surf21.indexOf('function populateSurfaceToolForm()') + 1500);
const baProceedIdx = baStage1Src.indexOf('caption: "Proceed"');
const baProceedChunk = baStage1Src.substring(baProceedIdx, baProceedIdx + 700);
ok(baProceedIdx >= 0 && baProceedChunk.indexOf('cls: "success"') >= 0 && baProceedChunk.indexOf('cls: "js-dialog-close') < 0, 'dead-n fix: Proceed carries NO js-dialog-close -- Metro would destroy the form Stage 2 still reads (removeOnClose is the Metro default)');
const baCancelIdx = baStage1Src.indexOf('caption: "Cancel"');
ok(baCancelIdx >= 0 && baStage1Src.substring(baCancelIdx, baCancelIdx + 200).indexOf('js-dialog-close') >= 0, 'dead-n fix: Cancel still closes Stage 1 (closing the whole wizard may destroy the form -- nothing outlives it)');
ok(baFnSrc(surf21, 'surfStage2Build').indexOf('surfStage1Close()') >= 0 && surf21.indexOf('function surfStage1Close(') >= 0, 'dead-n fix: a build closes Stage 1 explicitly, so the loaded job is what Dennis sees');
ok(countIn(surf21, "width: 'fit-content'") === 4 && countIn(surf21, 'sbl-dialog-fit') === 4, 'width: the four interactive wizard dialogues (Stage 1, Stage 2, Cup Setup, capture) size to their content and carry the fit class');
ok(countIn(surf21, 'overflow-x:hidden') === 7, 'width: every wizard content wrapper clips horizontal overflow (7 wrappers: form, Stage 2, measure, capture, three prompts)');
ok(surf21.indexOf('style="overflow-x:hidden; padding-right:6px;"><div id="surfMeasureBody">') >= 0 && surf21.indexOf('style="overflow-x:hidden; padding-right:6px;"><div id="surfSlabBody">') >= 0, 'capture fit: the measure + capture bodies carry NO max-height and NO overflow-y -- their dialogues grow to fit, nothing sits below a fold');
ok(html31.indexOf('.dialog.sbl-dialog-fit') >= 0 && html31.indexOf('max-width: 98vw') >= 0, 'width: app-index caps the fit dialogues at 98vw (the sane small-screen bound)');
ok(surf21.indexOf('function surfDialogRecenter(') >= 0 && countIn(surf21, 'surfDialogRecenter("surfStage2Body")') >= 1 && countIn(surf21, 'surfDialogRecenter("surfMeasureBody")') === 3 && countIn(surf21, 'surfDialogRecenter("surfSlabBody")') === 6, 'width: the recenter helper exists and every Stage 2 / measure / slab render calls it (fit-content widths move as screens change)');
const baKindSrc = baFnSrc(surf21, 'surfStage2KindHtml');
ok(baKindSrc.indexOf('<b>Cupped</b>') < 0 && (baKindSrc.match(/Which side/g) || []).length === 1 && baKindSrc.indexOf('surfStage2CupSide') < 0 && baKindSrc.indexOf('finish to thickness') < 0 && baKindSrc.indexOf('finish to height') >= 0 && baKindSrc.indexOf('<b>Slab Flattening</b>') >= 0 && baKindSrc.indexOf('<b>Slab Flattening</b>') < baKindSrc.indexOf('<b>Flat</b>'), 'kind screen (source, v3.1.16 items 4-5): NO Cupped section, ONE side dropdown in the surviving finish-to-height wording, Slab Flattening then Flat LAST');
ok(surf21.indexOf('function surfSlabPushPoint(') >= 0 && surf21.indexOf('function surfSlabLayoutPoint(') >= 0 && surf21.indexOf('function surfSlabAddCircleZ(') >= 0 && surf21.indexOf("id='surfSlabCircleZ'") >= 0, 'circle Z: the shared push, the layout grid and the circle-side Z box all exist');
ok(surf21.indexOf('function surfSlabSvgQuad(') >= 0 && surf21.indexOf('<polygon') >= 0 && surf21.indexOf('Check the corners') >= 0 && surf21.indexOf('function surfSlabConfirmCorners(') >= 0 && surf21.indexOf('function surfSlabConfirmBack(') >= 0, 'corners confirm: the quadrilateral picture, the step and both ways through it exist');
// -- the lifecycle sim: AZ's world, except the $ stub models what Metro
// actually does to a closed dialogue -- with the form "removed", reads of
// the wizard's form fields come back undefined, exactly as a destroyed
// DOM answers. (The v3.1.13 harness stub kept the values in a map that
// survived removal -- that blind spot is why the dead-n bug shipped.)
const baNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'createSlabFlattenGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfFmt', 'surfSlabSummaryUpdate', 'surfSlabLoadPoints', 'surfSlabSavePoints', 'surfSlabLoadZero', 'surfSlabSaveZero', 'surfSlabZeroWhen', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroAlready', 'surfCupSaveHeights', 'surfCupModeChanged',
  'surfStage2Reset', 'surfWizardProceed', 'surfStage2Open', 'surfStage2Msg', 'surfStage2Render', 'surfStage2KindHtml', 'surfStage2BitSame', 'surfStage2BitChanged', 'surfStage2ZeroFlow', 'surfStage2ZeroAlready', 'surfStage2SetZero', 'surfStage2CupSide', 'surfStage2CupFinishTyped', 'surfStage2SlabSide', 'surfStage2Pick', 'surfStage2Build', 'surfSlabSyncCupFromPoints', 'surfStage2Close', 'surfStage1Close', 'surfDialogRecenter',
  'surfMeasureOpen', 'surfMeasureRender', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureZeroAlready', 'surfMeasureMove', 'surfMeasureRecord', 'surfMeasureRows', 'surfMeasureBuildPoints', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfStatus',
  'surfJogPad', 'surfJogModeRow', 'surfJogBtn', 'surfJog', 'surfJogSetStep', 'surfJogStepVal', 'surfJogContinuousOn', 'surfJogModeVal', 'surfJogRunAllowed', 'surfJogStartTravel', 'surfJogTravelTick', 'surfJogTravelStop',
  'surfSlabOpen', 'surfSlabRender', 'surfSlabSetZero', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear', 'surfSlabEditPoint', 'surfSlabFinishTyped', 'surfSlabRows', 'surfSlabSavedBlock', 'surfSlabManualBlock', 'surfSlabPlanHtml', 'surfSlabZeroNote', 'surfSlabFormDepthMm', 'surfSlabSvgSide', 'surfSlabSvgTop', 'surfSlabSvgFlip', 'surfSlabSvgPoints', 'surfSlabSvgCup', 'surfSlabSvgQuad', 'surfSlabPushPoint', 'surfSlabLayoutPoint', 'surfSlabCornerTarget', 'surfSlabEditCorner', 'surfSlabAddCircleZ', 'surfSlabConfirmCorners', 'surfSlabConfirmBack',
  'surfSlabJogPad', 'surfSlabJog', 'surfSlabJogBtn', 'surfSlabJogModeRow', 'surfSlabJogSetStep', 'surfSlabJogStepVal', 'surfSlabJogContinuousOn', 'surfSlabJogModeRow', 'surfSlabJogModeVal', 'surfSlabJogRunAllowed', 'surfSlabJogStartTravel', 'surfSlabJogTravelTick',
  'surfSlabHighLow', 'surfSlabQuad', 'surfSlabSurfaceModel', 'surfSlabLineSegments', 'surfSlabClipSpan', 'surfSlabLevels', 'surfSlabCorners', 'surfSlabInsetQuad', 'surfSlabOrderQuad', 'surfSlabPlan', 'surfSlabProfileZ', 'surfSlabRegion', 'surfSlabSurfaceZ', 'surfSlabToDisp', 'surfSlabTruePoints', 'surfSlabFormDiaMm', 'surfSlabTargetsMm', 'surfSlabTargetDisp', 'surfSlabDatumFrame', 'surfSlabPointInQuad', 'surfSlabMaxT', 'surfSlabTargetRect', 'surfSlabStoredOriginMm', 'surfSlabUpdateStoredOrigin', 'surfSlabTargetTyped', 'surfSlabTargetAccept', 'surfSlabGuideStart', 'surfSlabGuideSet', 'surfSlabGuideBack', 'surfSlabGuideStop', 'surfSlabGuideTarget', 'surfSlabGuideSvgEdges', 'surfSlabGuidePanelHtml', 'surfLibFill', 'surfLibAsk', 
  'buildEnd', 'inside', 'profileOf', 'surfAt', 'pt', 'putNum', 'putStr', 'cupLineMinDepth', 'cupParabola', 'surfJogPress', 'surfJogRelease', 'surfJogSetContinuous', 'surfJogStopNow', 'surfMeasureBack', 'surfMeasureMsg', 'surfSlabAddTyped', 'surfSlabFieldNum', 'surfSlabFmt', 'surfSlabFormFinishMm', 'surfSlabMsg', 'surfSlabPlanUpdate', 'surfSlabToMm', 'surfSlabUnitWord', 'surfSlabSyncCupFromPoints', 'surfSlabSetProfile', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore', 'surfSlabBoxSet', 'surfSlabBoxValue', 'surfSlabBoxPanelHtml', 'surfSlabPointNames'];
const BA_FORM_SELS = ['#surfaceUnits', '#surfaceDiameter', '#surfaceStepover', '#surfaceFeedrate', '#surfaceRPM', '#surfaceX', '#surfaceY', '#surfaceDirection', '#surfaceDepth', '#surfaceFinalDepth', '#surfaceCupMode', '#surfaceCupSide', '#surfaceCupE1S1', '#surfaceCupE1M', '#surfaceCupE1S2', '#surfaceCupE2S1', '#surfaceCupE2M', '#surfaceCupE2S2', '#surfaceCupFinished', '#surfaceSlabSide', '#surfaceSlabFinish', '#surfaceCoolant', '#surfaceFraming'];
function mkLifeSim(srcText, store, full) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let formAlive = true;
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) {
        if (typeof v === 'undefined') {
          if (!formAlive && BA_FORM_SELS.indexOf(sel) >= 0) { return undefined; }
          return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : '';
        }
        fields[sel] = String(v); return this;
      },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const body = baNames.map(function(n) { return baFnSrc(srcText, n); }).join('\n');
  const apiTail = full
    ? 'return { populate: populateSurfaceToolForm, proceed: surfWizardProceed, zeroAlready: surfStage2ZeroAlready, zeroFlow: surfStage2ZeroFlow, setZero: surfStage2SetZero, bitSame: surfStage2BitSame, bitChanged: surfStage2BitChanged, pick: surfStage2Pick, build: surfStage2Build, cupSide: surfStage2CupSide, cupFinishTyped: surfStage2CupFinishTyped, slabSide: surfStage2SlabSide, gen: createSurfaceGcode, screen: function() { return surfStage2Screen; }, zero: function() { return surfStage2Zero; }, measureStep: function() { return surfMeasureStep; }, setPoints: function(p) { surfSlabPoints = p; }, addTyped: surfSlabAddTyped, addCircleZ: surfSlabAddCircleZ, confirmCorners: surfSlabConfirmCorners, confirmBack: surfSlabConfirmBack, setUnits: function(u) { surfCurrentUnits = u; }, points: function() { return surfSlabPoints; } };'
    : 'return { gen: createSurfaceGcode, setPoints: function(p) { surfSlabPoints = p; } };';
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\n' + apiTail);
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} }, '');
  return { api: api, fields: fields, htmls: htmls, dialogs: dialogs, sent: sent, gcode: function() { return edVal; },
    killForm: function() { formAlive = false; },
    probe: function(sel) { return jqObj(sel).val(); },
    setInput: function(id, v) { inputs[id] = v; },
    body2: function() { return htmls['#surfStage2Body'] || ''; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; },
    measureBody: function() { return htmls['#surfMeasureBody'] || ''; } };
}
function baProceed(S) {
  // Click Stage 1's Proceed exactly as Metro runs it, then apply Metro's
  // close semantics: an action carrying js-dialog-close closes its
  // dialogue, and removeOnClose destroys the content -- for Stage 1, the
  // whole wizard form.
  const a = S.dialogs[0].actions.filter(function(x) { return x.caption === 'Proceed'; })[0];
  a.onclick();
  if ((a.cls || '').indexOf('js-dialog-close') >= 0) { S.killForm(); }
  return a;
}
// -- THE EXACT LIVE PATH (Dennis, Dec 12 2026 21:48 EST): Stage 1 ->
// Proceed -> bit question -> "No - same bit, use the stored zero" ->
// kind screen -> click "Cupped - n (high middle) - measure the slab".
const baStore = { surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) };
const ba = mkLifeSim(surf21, baStore, true);
ba.api.populate();
azFlatFields(ba);
const baAction = baProceed(ba);
ok(baAction.cls.indexOf('js-dialog-close') < 0 && ba.probe('#surfaceDiameter') === '0.5', 'live path: Proceed leaves Stage 1 standing -- the form still reads back after the click');
ok(ba.api.screen() === 'bit' && ba.body2().indexOf('Has the bit been changed?') >= 0, 'live path: the bit question is Stage 2 front door (a stored zero is on file)');
ba.api.bitSame();
ok(ba.api.screen() === 'kind' && ba.body2().indexOf('using the stored wasteboard zero') >= 0, 'live path: "No - same bit" settles the zero and lands on the kind screen');
const baKind = ba.body2();
ok(baKind.indexOf('<b>Cupped</b>') < 0 && (baKind.match(/Which side/g) || []).length === 1 && baKind.indexOf('finish to thickness') < 0 && baKind.indexOf('finish to height') >= 0 && baKind.indexOf('<b>Slab Flattening</b>') >= 0 && baKind.indexOf('<b>Slab Flattening</b>') < baKind.indexOf('<b>Flat</b>'), 'kind screen (rendered, v3.1.16 items 4-5): one measuring section, one side dropdown, Flat LAST');
ba.api.pick('n');
ok(ba.dialogs.some(function(d) { return d.title.indexOf('Cup Setup') >= 0; }) && ba.api.measureStep() === 0 && ba.measureBody().indexOf('Left Top') >= 0, 'THE LIVE BUG, FIXED: click n opens Cup Setup at Point 1 (Left Top) -- the click that did nothing on v3.1.13');
// -- the same routing on the affirm path, plus both builds
const ba2 = mkLifeSim(surf21, {}, true);
ba2.api.populate(); azFlatFields(ba2); baProceed(ba2);
ok(ba2.api.screen() === 'zero', 'affirm path: no record on file -- Stage 2 opens with "Did you zero?"');
ba2.api.zeroAlready();
ba2.api.pick('U');
ok(ba2.dialogs.some(function(d) { return d.title.indexOf('Cup Setup') >= 0; }) && ba2.api.measureStep() === 0 && ba2.measureBody().indexOf('Left Top') >= 0, 'affirm path: click U opens Cup Setup at Point 1');
ba2.api.pick('slab');
ok(ba2.dialogs.some(function(d) { return d.title.indexOf('Slab Flattening') >= 0; }) && ba2.slabBody().indexOf('Capture height') >= 0, 'affirm path: the Slab pick opens the capture dialogue on the capture screen');
ok(ba2.slabBody().indexOf("id='surfSlabNewX'") >= 0 && ba2.slabBody().indexOf('by hand</button>') >= 0 && ba2.slabBody().indexOf("id='surfSlabCircleZ'") >= 0, 'capture fit: the first capture screen already carries the whole manual-entry block AND the circle-side Z box -- no scrolling to reach either');
ba2.api.pick('flat');
ok(typeof ba2.gcode() === 'string' && ba2.gcode().indexOf('Surfacing / Flattening Operation') >= 0, 'affirm path: the Flat pick builds the job -- generation collects from the surviving form');
// -- the same routing on the fresh-zero path
const ba3 = mkLifeSim(surf21, {}, true);
ba3.api.populate(); azFlatFields(ba3); baProceed(ba3); ba3.api.zeroFlow(); ba3.api.setZero();
ok(ba3.api.screen() === 'kind', 'fresh-zero path: the gate zero settles and the kind screen follows');
ba3.api.pick('n');
ok(ba3.dialogs.some(function(d) { return d.title.indexOf('Cup Setup') >= 0; }) && ba3.api.measureStep() === 0, 'fresh-zero path: click n opens Cup Setup at Point 1');
// -- NEGATIVE CONTROL: force the v3.1.13 condition (form destroyed at
// Proceed) and the same click must die -- proving the sim models the
// defect, so the green paths above mean something.
const ba4 = mkLifeSim(surf21, { surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) }, true);
ba4.api.populate(); azFlatFields(ba4); baProceed(ba4);
ba4.killForm();
ok(typeof ba4.probe('#surfaceDiameter') === 'undefined', 'negative control: with the form destroyed, its fields read back undefined -- the destroyed DOM of v3.1.13');
ba4.api.bitSame();
const ba4Dialogs = ba4.dialogs.length;
ba4.api.pick('n');
ok(ba4.dialogs.length === ba4Dialogs && ba4.api.measureStep() === -1, 'negative control: under the v3.1.13 condition the n click opens NOTHING -- the defect reproduces, so the fix above is what carries the live path');
// -- circle-side Z + corners confirm, end to end (mm form, grain along Y:
// the layout grid of surfMeasureBuildPoints -- ends along the grain,
// Top / Middle / Bottom across, inset by the bit radius)
const baLayout = [[6.35, 6.35], [305, 6.35], [603.65, 6.35], [603.65, 298.65], [305, 298.65], [6.35, 298.65]];
const baTops = ['62.4', '62.4', '62.4', '38.9', '38.9', '38.9'];
const baZs = [25, 20, 25, 25, 20, 25];
const baF = mkLifeSim(surf21, {}, true);
baF.api.populate(); baF.api.setUnits('mm'); azCupFields(baF); baF.fields['#surfaceFinalDepth'] = '5'; baProceed(baF); baF.api.zeroAlready(); baF.api.pick('slab');
for (let ci2 = 0; ci2 < 6; ci2++) {
  const bNow = baF.slabBody();
  ok(bNow.indexOf("id='surfSlabCircleZ'") >= 0 && bNow.indexOf('top:' + baTops[ci2] + '%') >= 0 && bNow.indexOf(ci2 < 3 ? 'translateY(-50%)' : 'translate(-100%,-50%)') >= 0, 'circle Z: the box rides beside the active circle for point ' + (ci2 + 1) + ' of 6');
  baF.setInput('surfSlabCircleZ', String(baZs[ci2]));
  baF.api.addCircleZ();
  const cpt = baF.api.points()[ci2];
  ok(!!cpt && Math.abs(cpt.x - baLayout[ci2][0]) < 1e-9 && Math.abs(cpt.y - baLayout[ci2][1]) < 1e-9 && cpt.z === baZs[ci2], 'circle Z: point ' + (ci2 + 1) + ' stored at its layout X/Y with the typed height');
}
ok(baF.slabBody().indexOf('Check the corners') >= 0 && baF.slabBody().indexOf('<polygon') >= 0 && baF.slabBody().indexOf('All six heights captured') < 0, 'corners confirm: the sixth landing shows the confirm step -- the quadrilateral, not the review');
ok(baF.slabBody().indexOf('>25 mm<') >= 0, 'corners confirm: each corner is labelled with its captured height');
baF.api.confirmCorners();
ok(baF.slabBody().indexOf('All six heights captured') >= 0, 'corners confirm: Confirm proceeds to the review / plan, exactly as before');
baF.api.build();
const baOld = mkLifeSim(surf20c, {}, false);
azCupFields(baOld); baOld.fields['#surfaceFinalDepth'] = '5'; baOld.fields['#surfaceCupMode'] = 'slab';
baOld.api.setPoints(baF.api.points().map(function(p) { return { x: Math.abs(p.x - 6.35) < 1e-6 ? 12.7 : (Math.abs(p.x - 603.65) < 1e-6 ? 597.3 : p.x), y: Math.abs(p.y - 6.35) < 1e-6 ? 12.7 : (Math.abs(p.y - 298.65) < 1e-6 ? 292.3 : p.y), z: p.z }; }));
baOld.api.gen();
ok(typeof baF.gcode() === 'string' && baF.gcode() === baOld.gcode() && baF.gcode().indexOf('Slab Flattening (SBL') >= 0, 'corners confirm (v3.2.2): the job built after Confirm equals the v3.1.15 job for the COMPENSATED six points -- the delta is exactly the half-cutter compensation');
// -- the same six points through the column block land identically
const baC = mkLifeSim(surf21, {}, true);
baC.api.populate(); baC.api.setUnits('mm'); azCupFields(baC); baProceed(baC); baC.api.zeroAlready(); baC.api.pick('slab');
baLayout.forEach(function(L, li) {
  baC.setInput('surfSlabNewX', String(L[0])); baC.setInput('surfSlabNewY', String(L[1])); baC.setInput('surfSlabNewZ', String(baZs[li]));
  baC.api.addTyped();
});
ok(baC.api.points().length === 6 && baC.api.points().every(function(p, li) { const q = baF.api.points()[li]; return Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.y - q.y) < 1e-9 && Math.abs(p.z - q.z) < 1e-9; }), 'circle Z identity: the circle-added set is IDENTICAL to the same set added through the column block with the layout X/Y');
// -- Back from the gate keeps every point
ok(baC.slabBody().indexOf('Check the corners') >= 0, 'corners confirm: a typed sixth point arms the gate too (the push is shared)');
baC.api.confirmBack();
ok(baC.api.points().length === 6 && baC.slabBody().indexOf('All six heights captured') >= 0, 'corners confirm: Back returns to the points with all six intact');
// -- a reopened set of six does NOT re-arm the gate
const baL = mkLifeSim(surf21, { surfSlabZero: JSON.stringify({ setAt: 1700000000000 }), surfSlabPoints: JSON.stringify(azPts) }, true);
baL.api.populate(); baProceed(baL); baL.api.bitSame(); baL.api.pick('slab');
ok(baL.slabBody().indexOf('Is this the same slab?') >= 0 && baL.slabBody().indexOf('All six heights captured') < 0, 'same slab (v3.2.1 Item 4): a loaded COMPLETE set asks before the review -- Dennis\'s ruling supersedes the v3.1.14 straight-to-review load');


// ---------------------------------------------------------------- BB
section('BB. v3.1.15: CUP SETUP TYPED HEIGHTS -- an input field in case of crash for each of the 6 points (surfacing-v37)');
const surf22 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
function bbFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- statics: the fields exist, on the rows both measure
// screens render, wired to the one recorder; the recorder
// lands exactly where Set lands and does nothing else.
ok(surf22.indexOf('function surfMeasureTypeHeight(') >= 0 && surf22.indexOf("id='surfMeasureIn") >= 0 && surf22.indexOf("onchange='surfMeasureTypeHeight(") >= 0, 'typed entry: the recorder exists and every measure row carries its height box wired to it');
const bbTypeSrc = bbFnSrc(surf22, 'surfMeasureTypeHeight');
ok(bbTypeSrc.indexOf('$(p.field).val(disp)') >= 0 && bbTypeSrc.indexOf('surfCupSaveHeights()') >= 0 && bbTypeSrc.indexOf('surfFmt(v, 3)') >= 0, 'typed entry: a typed height lands in the SAME form field, in the SAME format, persisted by the SAME surfCupSaveHeights write Set makes');
ok(bbTypeSrc.indexOf('sendGcode') < 0 && bbTypeSrc.indexOf('surfMeasureMove') < 0 && bbTypeSrc.indexOf('surfMeasureStep++') < 0 && bbTypeSrc.indexOf('surfMeasureStep =') < 0, 'typed entry: typing sends NOTHING to the machine, never moves the carriage, and never advances the step -- it records the point it was typed on');
ok(countIn(surf22, 'surfMeasureRows()') === 3, 'typed entry: the input rows ride BOTH measure screens (capture + all-six-recorded) -- one definition, rendered by both');
// -- the sim: BA's lifecycle world plus the typed-entry
// recorder, with a mutable machine readout so Set can
// record six different heights.
const bbNames = baNames.concat(['surfMeasureTypeHeight', 'surfSlabPointNames']);
function mkCupSim(srcText, store) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) {
        if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; }
        fields[sel] = String(v); return this;
      },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const body = bbNames.map(function(n) { return bbFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openMeasure: surfMeasureOpen, zeroAlready: surfMeasureZeroAlready, record: surfMeasureRecord, typeHeight: surfMeasureTypeHeight, gen: createSurfaceGcode, measureStep: function() { return surfMeasureStep; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, sent: sent, gcode: function() { return edVal; },
    setZ: function(z) { statusObj.machine.position.work.z = z; },
    setInput: function(id, v) { inputs[id] = v; },
    measureBody: function() { return htmls['#surfMeasureBody'] || ''; },
    msg: function() { return htmls['#surfMeasureMsg'] || ''; } };
}
delete global.laststatus;
const bbHeights = [25.4, 12.7, 25.4, 25.4, 12.7, 25.4]; // machine readouts, mm
const bbTyped = ['1', '0.5', '1', '1', '0.5', '1']; // the same heights as Dennis types them -- the wizard opens in INCHES (v3.1.9), so the boxes speak inches
const bbFields = ['#surfaceCupE1S1', '#surfaceCupE1M', '#surfaceCupE1S2', '#surfaceCupE2S1', '#surfaceCupE2M', '#surfaceCupE2S2'];
function bbCupFields(S) {
  S.fields['#surfaceUnits'] = 'in'; S.fields['#surfaceDiameter'] = '0.5'; S.fields['#surfaceStepover'] = '40';
  S.fields['#surfaceFeedrate'] = '2500'; S.fields['#surfaceRPM'] = '18000'; S.fields['#surfaceX'] = '24'; S.fields['#surfaceY'] = '12';
  S.fields['#surfaceDirection'] = 'y'; S.fields['#surfaceDepth'] = '0.08'; S.fields['#surfaceFinalDepth'] = '0.16';
  S.fields['#surfaceCupMode'] = 'U'; S.fields['#surfaceCupSide'] = '1';
  bbFields.forEach(function(f) { S.fields[f] = ''; });
}
function bbHolders(S) { return bbFields.map(function(f) { return String(S.fields[f]); }).join('|'); }
function bbOpen(S) { S.api.populate(); bbCupFields(S); S.api.openMeasure(); S.api.zeroAlready(); }
// -- the Set path: six touched heights (AX's readouts)
const bbSetStore = {};
const bbSet = mkCupSim(surf22, bbSetStore);
bbOpen(bbSet);
ok(bbSet.api.measureStep() === 0, 'typed entry: Cup Setup opens on the capture step for the sims');
// (a) all six boxes ride the capture screen, in the body
const bbCapBody = bbSet.measureBody();
ok([0, 1, 2, 3, 4, 5].every(function(i) { return bbCapBody.indexOf("id='surfMeasureIn" + i + "'") >= 0; }) && (bbCapBody.split('surfMeasureIn').length - 1) === 6, '(a) all six height boxes are on the capture screen at once -- every point has its field, no scrolling to reach any of them');
for (let bsi = 0; bsi < 6; bsi++) { bbSet.setZ(bbHeights[bsi]); bbSet.api.record(); }
ok(bbSet.api.measureStep() === 6, 'set path: six Set records walk the dialogue to the all-recorded screen');
const bbDoneBody = bbSet.measureBody();
ok([0, 1, 2, 3, 4, 5].every(function(i) { return bbDoneBody.indexOf("id='surfMeasureIn" + i + "'") >= 0; }), '(a) the boxes ride the all-six-recorded screen too -- a height can still be corrected there');
// (a) pre-fill: a recorded height shows in its box
ok(bbCapBody.indexOf("value=''") >= 0 && bbDoneBody.indexOf("value='1'") >= 0 && bbDoneBody.indexOf("value='0.5'") >= 0, '(a) the boxes pre-fill with the recorded heights (empty before, the Set values after -- in inches, as the dialogue shows them)');
const bbSetHolders = bbHolders(bbSet);
const bbSetStoreBytes = bbSetStore['lastSurfacingTool'];
bbSet.api.gen();
const bbSetGcode = bbSet.gcode();
ok(typeof bbSetGcode === 'string' && bbSetGcode.length > 100, 'set path: the cup job generates from the six Set heights');
// -- the typed path: the same six heights, typed in
const bbTypStore = {};
const bbTyp = mkCupSim(surf22, bbTypStore);
bbOpen(bbTyp);
bbTyp.setInput('surfMeasureIn0', 'abc'); bbTyp.api.typeHeight(0);
ok(bbHolders(bbTyp) === '|||||' && bbTyp.msg().indexOf('needs a number') >= 0, 'typed entry: a non-number records NOTHING and says so -- a fat-fingered box cannot poison the plan');
for (let bti = 0; bti < 6; bti++) { bbTyp.setInput('surfMeasureIn' + bti, bbTyped[bti]); bbTyp.api.typeHeight(bti); }
ok(bbTyp.api.measureStep() === 0, 'typed entry: typing all six never advances the step and never moves the machine -- the operator stays where he is');
ok(bbTyp.sent.length === 0, 'typed entry: ZERO G-code of any kind across all six typed heights');
ok(bbHolders(bbTyp) === bbSetHolders, '(b) the typed six land in the form fields IDENTICALLY to the Set six');
ok(bbTypStore['lastSurfacingTool'] === bbSetStoreBytes, '(b)+(c) the persisted state after typing is BYTE-IDENTICAL to the persisted state after Set -- the save cannot tell them apart');
bbTyp.api.gen();
ok(bbTyp.gcode() === bbSetGcode && typeof bbTyp.gcode() === 'string', '(b) a fully hand-typed set of six heights produces a plan BYTE-IDENTICAL to the same six recorded via Set');
// -- mixed entry: two touched, four typed
const bbMixStore = {};
const bbMix = mkCupSim(surf22, bbMixStore);
bbOpen(bbMix);
bbMix.setZ(bbHeights[0]); bbMix.api.record();
bbMix.setZ(bbHeights[1]); bbMix.api.record();
for (let bmi = 2; bmi < 6; bmi++) { bbMix.setInput('surfMeasureIn' + bmi, bbTyped[bmi]); bbMix.api.typeHeight(bmi); }
ok(bbHolders(bbMix) === bbSetHolders && bbMixStore['lastSurfacingTool'] === bbSetStoreBytes, '(d) mixed entry -- some Set, some typed -- lands identically to both pure paths');
bbMix.api.gen();
ok(bbMix.gcode() === bbSetGcode, '(d) the mixed-entry plan is byte-identical too');
// -- (c) persistence: a fresh sim on the typed store
// restores the heights and pre-fills the boxes, exactly
// as it does for Set-recorded heights (the crash path:
// reopen, and the six numbers are sitting there).
const bbRe = mkCupSim(surf22, bbTypStore);
bbRe.api.populate();
ok(bbFields.every(function(f, ix) { return parseFloat(bbRe.fields[f]) === parseFloat(bbTyped[ix]); }), '(c) after a restart the typed heights restore into the wizard form from the saved state -- the crash cannot take them');
bbRe.api.openMeasure(); bbRe.api.zeroAlready();
const bbReBody = bbRe.measureBody();
ok(bbReBody.indexOf("value='1'") >= 0 && bbReBody.indexOf("value='0.5'") >= 0, '(c) on reopen the boxes pre-fill with the saved heights -- Dennis sees his six numbers before he touches anything');
delete global.laststatus;


// ---------------------------------------------------------------- BC
section('BC. v3.1.16: VERIFIED CAPTURE SAVES + OUTSIDE CORNER LABELS + TRAFFIC-LIGHT CIRCLES (surfacing-v37)');
const surf23 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
function bcFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- statics: the verified-write machinery, the mirrors,
// the NOT SAVED surfaces, the outside labels.
const bcCupSaveSrc = bcFnSrc(surf23, 'surfCupSaveHeights');
ok(bcCupSaveSrc.indexOf('localStorage.getItem("lastSurfacingTool") === payload') >= 0 && bcCupSaveSrc.indexOf('surfCupHeights') >= 0 && bcCupSaveSrc.indexOf('return okWrite') >= 0, 'verified saves: the cup write counts only when lastSurfacingTool reads back byte-identical, mirrors to surfCupHeights, and reports its landing');
const bcSlabSaveSrc = bcFnSrc(surf23, 'surfSlabSavePoints');
ok(bcSlabSaveSrc.indexOf('localStorage.getItem(SURF_SLAB_POINTS_KEY) === payload') >= 0 && bcSlabSaveSrc.indexOf('dataM.surfaceSlabPoints = surfSlabPoints') >= 0 && bcSlabSaveSrc.indexOf('return okWrite') >= 0, 'verified saves: the slab points write is read back and compared, and mirrors into lastSurfacingTool for the loader fallback');
ok(bcFnSrc(surf23, 'surfSlabLoadPoints').indexOf('data2.surfaceSlabPoints') >= 0, 'verified saves: the points loader itself honours the mirror fallback when the dedicated key is missing');
ok(surf23.indexOf('NOT SAVED') >= 0 && surf23.indexOf('surfSlabSaveFailed') >= 0 && surf23.indexOf('surfCupSaveFailed') >= 0, 'verified saves: a failed write raises a flag the screens render as a red NOT SAVED banner');
const bcSvgSrc = bcFnSrc(surf23, 'surfSlabSvgPoints');
ok(bcSvgSrc.indexOf('"X1"') >= 0 && bcSvgSrc.indexOf('"Y1"') >= 0 && bcSvgSrc.indexOf('"X2"') >= 0 && bcSvgSrc.indexOf('"Y2"') >= 0 && bcSvgSrc.indexOf('"X3"') >= 0 && bcSvgSrc.indexOf('"Y3"') >= 0 && bcSvgSrc.indexOf('"X4"') >= 0 && bcSvgSrc.indexOf('"Y4"') >= 0, 'outside labels: the capture diagram carries all eight corner coordinate labels (X1-X4, Y1-Y4)');
ok(bcSvgSrc.indexOf('surfSlabCornerTarget') >= 0 && bcSvgSrc.indexOf("id='surfSlabCnr") >= 0, 'corner boxes: an uncaptured corner is prefilled from its corner target (the layout point, with any hand-typed edit laid over it) -- where the wizard will send the carriage');
ok(bcSvgSrc.indexOf('#2e9e4f') >= 0 && bcSvgSrc.indexOf('#d40000') >= 0 && bcSvgSrc.indexOf('i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000"') >= 0, 'traffic light: the fill rule stands verbatim -- captured green, the active point red, the rest grey');
ok(bcFnSrc(surf23, 'surfSlabSvgQuad').indexOf('"X1"') >= 0 && bcFnSrc(surf23, 'surfSlabSvgQuad').indexOf('"Y4"') >= 0, 'outside labels: the corners-confirm quadrilateral carries the corner X/Y labels too');
// -- the sim: BB's cup world widened to the whole wizard
// (Stage 2, measure, slab capture, diagrams), with a
// mutable machine position and an optional broken store
// whose writes silently never land -- the Dec 12 2026
// failure, simulated honestly.
function mkBcSim(srcText, store, dropWrites) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) {
        if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; }
        fields[sel] = String(v); return this;
      },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { if (dropWrites && (k === 'surfSlabPoints' || k === 'lastSurfacingTool' || k === 'surfCupHeights')) { return; } store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabSaveFailed = false; var surfCupSaveFailed = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const body = bbNames.map(function(n) { return bcFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openMeasure: surfMeasureOpen, measureZeroAlready: surfMeasureZeroAlready, record: surfMeasureRecord, typeHeight: surfMeasureTypeHeight, openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, capture: surfSlabCapture, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, kindHtml: surfStage2KindHtml, setProfile: surfSlabSetProfile, syncCup: surfSlabSyncCupFromPoints, gen: createSurfaceGcode, layout: surfSlabLayoutPoint, points: function() { return surfSlabPoints; }, measureStep: function() { return surfMeasureStep; }, setUnits: function(u) { surfCurrentUnits = u; }, slabSaveFailed: function() { return surfSlabSaveFailed; }, cupSaveFailed: function() { return surfCupSaveFailed; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, sent: sent, job: function() { return edVal; },
    setZ: function(z) { statusObj.machine.position.work.z = z; },
    setPos: function(x, y, z) { statusObj.machine.position.work.x = x; statusObj.machine.position.work.y = y; statusObj.machine.position.work.z = z; },
    setInput: function(id, v) { inputs[id] = v; },
    measureBody: function() { return htmls['#surfMeasureBody'] || ''; },
    measureMsg: function() { return htmls['#surfMeasureMsg'] || ''; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; } };
}
function bcCount(hay, needle) { return (hay.match(new RegExp(needle.replace('#', '\\#'), 'g')) || []).length; }
delete global.laststatus;
// (a) Cup Setup Set: three touched heights land in the
// form store AND the mirror, verified.
const bcAStore = {};
const bcA = mkBcSim(surf23, bcAStore, false);
bcA.api.populate(); bbCupFields(bcA); bcA.api.openMeasure(); bcA.api.measureZeroAlready();
[30.5054, 28.194, 30.099].forEach(function(z) { bcA.setZ(z); bcA.api.record(); });
const bcAData = JSON.parse(bcAStore['lastSurfacingTool']);
ok(Math.abs(bcAData.surfaceCupE1S1 - 30.5054) < 1e-6 && Math.abs(bcAData.surfaceCupE1M - 28.194) < 1e-6 && Math.abs(bcAData.surfaceCupE1S2 - 30.099) < 1e-6, '(a) three Set heights are in the saved state at once -- the Dec 12 loss, closed: what Set records is what the store holds');
ok(!!bcAStore['surfCupHeights'] && Math.abs(JSON.parse(bcAStore['surfCupHeights']).values.surfaceCupE1S1 - 30.5054) < 1e-6, '(a) the mirror copy is written with the same heights -- a second, independent store carries them');
ok(bcA.api.cupSaveFailed() === false, '(a) a landed write leaves the save-failed flag down');
// (b) typed entry persists the same way.
const bcBStore = {};
const bcB = mkBcSim(surf23, bcBStore, false);
bcB.api.populate(); bbCupFields(bcB); bcB.api.openMeasure(); bcB.api.measureZeroAlready();
bcB.setInput('surfMeasureIn0', '1'); bcB.api.typeHeight(0);
bcB.setInput('surfMeasureIn1', '0.5'); bcB.api.typeHeight(1);
const bcBData = JSON.parse(bcBStore['lastSurfacingTool']);
ok(Math.abs(bcBData.surfaceCupE1S1 - 25.4) < 1e-9 && Math.abs(bcBData.surfaceCupE1M - 12.7) < 1e-9 && Math.abs(JSON.parse(bcBStore['surfCupHeights']).values.surfaceCupE1M - 12.7) < 1e-9, '(b) typed heights persist to the form store and the mirror, exactly as Set heights do');
// (c) reopening loads stored points: cup boxes
// pre-filled from the saved state (BB proved the
// primary path; here the MIRROR rescues a form store
// whose copy is all zeros).
const bcCStore = { lastSurfacingTool: JSON.stringify({ surfaceCupE1S1: 0, surfaceCupE1M: 0, surfaceCupE1S2: 0, surfaceCupE2S1: 0, surfaceCupE2M: 0, surfaceCupE2S2: 0, surfaceSlabPoints: [] }), surfCupHeights: JSON.stringify({ values: { surfaceCupE1S1: 30.5054, surfaceCupE1M: 28.194, surfaceCupE1S2: 30.099, surfaceCupE2S1: 0, surfaceCupE2M: 0, surfaceCupE2S2: 0 } }) };
const bcC = mkBcSim(surf23, bcCStore, false);
bcC.api.populate();
ok(Math.abs(parseFloat(bcC.fields['#surfaceCupE1S1']) - 1.201) < 0.01 && Math.abs(parseFloat(bcC.fields['#surfaceCupE1M']) - 1.11) < 0.01, '(c) mirror rescue: with the form store zeroed, reopening restores the heights from the mirror into the wizard form');
// (c) slab side: captured points load on open and
// their circles paint GREEN, the next one RED.
const bcSStore = {};
const bcS = mkBcSim(surf23, bcSStore, false);
bcS.api.populate(); bcS.api.setUnits('mm');
bcS.fields['#surfaceDiameter'] = '12.7'; bcS.fields['#surfaceX'] = '610'; bcS.fields['#surfaceY'] = '610'; bcS.fields['#surfaceDirection'] = 'y'; bcS.fields['#surfaceCupMode'] = 'slab';
bcS.api.openSlab(); bcS.api.slabZeroAlready();
[[100, 500, 25], [100, 300, 20], [100, 100, 25]].forEach(function(p) { bcS.setPos(p[0], p[1], p[2]); bcS.api.capture(); });
ok(JSON.parse(bcSStore['surfSlabPoints']).length === 3 && JSON.parse(bcSStore['lastSurfacingTool']).surfaceSlabPoints.length === 3, '(a) slab captures write the dedicated key AND the form-store mirror');
const bcS2 = mkBcSim(surf23, bcSStore, false);
bcS2.api.populate(); bcS2.api.setUnits('mm');
bcS2.fields['#surfaceDiameter'] = '12.7'; bcS2.fields['#surfaceX'] = '610'; bcS2.fields['#surfaceY'] = '610'; bcS2.fields['#surfaceDirection'] = 'y'; bcS2.fields['#surfaceCupMode'] = 'slab';
bcS2.api.openSlab();
ok(bcS2.api.points().length === 3, '(c) on reopen the three captured points load back');
const bcSvgLoaded = bcS2.api.svgPoints();
ok(bcCount(bcSvgLoaded, '#2e9e4f') === 3 && bcCount(bcSvgLoaded, '#d40000') === 1, '(c) the loaded points paint GREEN and the next point stands RED -- the state survives the restart, not just the session');
// (f) the traffic light walks 1 -> 6 in order.
const bcFStore = {};
const bcF = mkBcSim(surf23, bcFStore, false);
bcF.api.populate(); bcF.api.setUnits('mm');
bcF.fields['#surfaceDiameter'] = '12.7'; bcF.fields['#surfaceX'] = '610'; bcF.fields['#surfaceY'] = '610'; bcF.fields['#surfaceDirection'] = 'y'; bcF.fields['#surfaceCupMode'] = 'slab';
bcF.api.openSlab(); bcF.api.slabZeroAlready();
const bcWalk = [[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]];
for (let fi = 0; fi < 6; fi++) {
  const svgNow = bcF.api.svgPoints();
  ok(bcCount(svgNow, '#2e9e4f') === fi && bcCount(svgNow, '#d40000') === 1, '(f) before capture ' + (fi + 1) + ': ' + fi + ' green, exactly one red -- the active point, in order');
  bcF.setPos(bcWalk[fi][0], bcWalk[fi][1], bcWalk[fi][2]); bcF.api.capture();
}
const bcSvgFull = bcF.api.svgPoints();
ok(bcCount(bcSvgFull, '#2e9e4f') === 6 && bcCount(bcSvgFull, '#d40000') === 0, '(f) after the sixth capture: all six GREEN, no red -- the set is complete');
// (e) the outside labels carry the captured corner
// values, outside the outline.
ok(bcSvgFull.indexOf("id='surfSlabCnrX1'") >= 0 && bcSvgFull.indexOf("id='surfSlabCnrY1'") >= 0 && bcSvgFull.indexOf("id='surfSlabCnrX2'") >= 0 && bcSvgFull.indexOf("id='surfSlabCnrY2'") >= 0 && bcSvgFull.indexOf("id='surfSlabCnrX3'") >= 0 && bcSvgFull.indexOf("id='surfSlabCnrY3'") >= 0 && bcSvgFull.indexOf("id='surfSlabCnrX4'") >= 0 && bcSvgFull.indexOf("id='surfSlabCnrY4'") >= 0 && (bcSvgFull.match(/value='493.65'/g) || []).length === 4 && (bcSvgFull.match(/value='106.35'/g) || []).length === 4 && bcSvgFull.indexOf('font-weight:bold') >= 0, '(e) every corner box shows its TRUE X/Y in bold -- v3.2.2: the half-cutter is taken out (500 -> 493.65, 100 -> 106.35 at the 12.7 bit), read off the diagram');
ok(bcSvgFull.indexOf('left:17.6%') >= 0 && bcSvgFull.indexOf('left:82.4%') >= 0 && bcSvgFull.indexOf('top:74.0%') >= 0 && bcSvgFull.indexOf('top:22.0%') >= 0, '(e) (v3.5.0 isometric, operator view) the boxes sit beside their corners -- X1 front-left (17.6%), X3 back-right (82.4%), the front Y boxes below the front edge (74.0%), the back Y boxes above the back edge (22.0%)');
const bcQuad = bcF.api.svgQuad();
ok(bcQuad.indexOf('>X1 106.35<') >= 0 && bcQuad.indexOf('>Y4 106.35<') >= 0 && bcQuad.indexOf('>X3 493.65<') >= 0 && bcQuad.indexOf('<polygon') >= 0, '(e) (v3.5.0 labels) the corners-confirm quadrilateral shows the same TRUE X/Y beside the locked outline, under the confirmed corner map (X1 front-left, X3 back-right)');
const bcGStore = {};
const bcG = mkBcSim(surf23, bcGStore, false);
bcG.api.populate(); bcG.api.setUnits('mm');
bcG.fields['#surfaceDiameter'] = '12.7'; bcG.fields['#surfaceX'] = '610'; bcG.fields['#surfaceY'] = '610'; bcG.fields['#surfaceDirection'] = 'y'; bcG.fields['#surfaceCupMode'] = 'slab';
const bcSvgEmpty = bcG.api.svgPoints();
ok(bcSvgEmpty.indexOf("id='surfSlabCnrX1'") >= 0 && bcSvgEmpty.indexOf("value='6.35'") >= 0 && bcSvgEmpty.indexOf('#8a8a8a') >= 0, '(e) before any capture the corner boxes show the layout targets in grey -- where each point will be taken');
// (d) a write that does not land says NOT SAVED, on
// both capture families.
const bcDStore = {};
const bcD = mkBcSim(surf23, bcDStore, true);
bcD.api.populate(); bbCupFields(bcD); bcD.api.openMeasure(); bcD.api.measureZeroAlready();
bcD.setZ(30.5054); bcD.api.record();
ok(bcD.api.cupSaveFailed() === true && bcD.measureMsg().indexOf('NOT SAVED') >= 0, '(d) Cup Setup: when the Set write does not land, the recorder says NOT SAVED instead of reporting a clean record');
const bcD2 = mkBcSim(surf23, {}, true);
bcD2.api.populate(); bcD2.api.setUnits('mm');
bcD2.fields['#surfaceDiameter'] = '12.7'; bcD2.fields['#surfaceX'] = '610'; bcD2.fields['#surfaceY'] = '610'; bcD2.fields['#surfaceDirection'] = 'y'; bcD2.fields['#surfaceCupMode'] = 'slab';
bcD2.api.openSlab(); bcD2.api.slabZeroAlready();
bcD2.setPos(100, 500, 25); bcD2.api.capture();
ok(bcD2.api.slabSaveFailed() === true && bcD2.slabBody().indexOf('NOT SAVED') >= 0 && bcD2.api.points().length === 1, '(d) slab capture: a write that does not land raises the red NOT SAVED banner on the capture screen -- the point stays on screen, and nobody is told it saved');
delete global.laststatus;


// -- (g) items 4-5: the kind screen shows exactly ONE
// measuring entry and ONE side dropdown.
const bcK = mkBcSim(surf23, {}, false);
bcK.api.populate();
const bcKind = bcK.api.kindHtml();
ok(bcKind.indexOf('<b>Cupped</b>') < 0 && bcKind.indexOf('measure the slab') < 0, '(g) the Cupped section and its two measure buttons are gone from the kind screen');
ok((bcKind.match(/Which side/g) || []).length === 1 && (bcKind.match(/capture the six heights/g) || []).length === 1, '(g) exactly ONE side dropdown and ONE measuring entry -- the capture flow');
ok(bcKind.indexOf('finish to height') >= 0 && bcKind.indexOf('finish to thickness') < 0, '(g) Side 2 carries the one surviving wording: finish to height');
ok(bcKind.indexOf('<b>Slab Flattening</b>') >= 0 && bcKind.indexOf('<b>Slab Flattening</b>') < bcKind.indexOf('<b>Flat</b>'), '(g) the measuring section first, Flat LAST');
ok(bcFnSrc(surf23, 'surfStage2Build').indexOf('surfSlabSyncCupFromPoints') >= 0, '(h) Build syncs the captured heights into the cup fields before generating, when a cupping profile is picked');
ok(bcFnSrc(surf23, 'surfSlabRender').indexOf('surfSlabProfileSel') >= 0 && bcFnSrc(surf23, 'surfSlabRender').indexOf('No cup - flat profile') >= 0 && bcFnSrc(surf23, 'surfSlabRender').indexOf('Cupped - U (low middle)') >= 0 && bcFnSrc(surf23, 'surfSlabRender').indexOf('Cupped - n (high middle)') >= 0, '(h) the capture screen carries the profile selector in its middle: no-cup / U / n');
// -- (h) byte-compare: the OLD cup path (heights sitting
// in the cup fields, the way Cup Setup left them) against
// the NEW path (the same heights captured as slab points,
// profile picked on the capture screen).
function bcCaptureSix(sim, zs) {
  sim.api.openSlab(); sim.api.slabZeroAlready();
  for (let i = 0; i < 6; i++) { const lp = sim.api.layout(i); sim.setPos(lp.x, lp.y, zs[i]); sim.api.capture(); }
}
const bcHO = mkBcSim(surf23, {}, false);
bcHO.api.populate();
bcHO.fields['#surfaceCupMode'] = 'n';
bcHO.fields['#surfaceCupE1S1'] = '0.394'; bcHO.fields['#surfaceCupE1M'] = '0.551'; bcHO.fields['#surfaceCupE1S2'] = '0.394';
bcHO.fields['#surfaceCupE2S1'] = '0.394'; bcHO.fields['#surfaceCupE2M'] = '0.551'; bcHO.fields['#surfaceCupE2S2'] = '0.394';
bcHO.api.gen();
const bcOldN = bcHO.job() || '';
ok(bcOldN.length > 100, '(h) the old path generates a cup job to compare against');
const bcHN = mkBcSim(surf23, {}, false);
bcHN.api.populate();
bcCaptureSix(bcHN, [10, 14, 10, 10, 14, 10]);
bcHN.api.setProfile('n');
ok(bcHN.fields['#surfaceCupE1S1'] === '0.394' && bcHN.fields['#surfaceCupE1M'] === '0.551' && bcHN.fields['#surfaceCupE2M'] === '0.551', '(h) picking n on the capture screen syncs the six captured heights into the cup fields, converted exactly as a Set press converted them');
bcHN.api.gen();
ok((bcHN.job() || '') === bcOldN, '(h) BYTE-IDENTICAL: the merged capture path builds the same n-cup job the old Cup Setup path built from the same heights');
const bcHU = mkBcSim(surf23, {}, false);
bcHU.api.populate();
bcHU.fields['#surfaceCupMode'] = 'U';
bcHU.fields['#surfaceCupE1S1'] = '0.551'; bcHU.fields['#surfaceCupE1M'] = '0.394'; bcHU.fields['#surfaceCupE1S2'] = '0.551';
bcHU.fields['#surfaceCupE2S1'] = '0.551'; bcHU.fields['#surfaceCupE2M'] = '0.394'; bcHU.fields['#surfaceCupE2S2'] = '0.551';
bcHU.api.gen();
const bcOldU = bcHU.job() || '';
const bcHU2 = mkBcSim(surf23, {}, false);
bcHU2.api.populate();
bcCaptureSix(bcHU2, [14, 10, 14, 14, 10, 14]);
bcHU2.api.setProfile('U');
bcHU2.api.gen();
ok(bcOldU.length > 100 && bcOldU !== bcOldN && (bcHU2.job() || '') === bcOldU, '(h) BYTE-IDENTICAL: the U case matches too -- and U and n jobs genuinely differ');
// -- (i) the Flat path is unchanged by the merge.
const bcHF = mkBcSim(surf23, {}, false);
bcHF.api.populate();
bcHF.fields['#surfaceCupMode'] = 'flat';
bcHF.api.gen();
const bcFlat = bcHF.job() || '';
ok(bcFlat.length > 100 && bcFlat !== bcOldN && bcFlat !== bcOldU, '(i) the Flat path still builds its own plain job, distinct from both cup jobs');
ok(bcKind.indexOf('surfStage2Pick("flat")') >= 0, '(i) the kind screen still offers Flat, building at once as before');
delete global.laststatus;

// ---------------------------------------------------------------- BD
section('BD. v3.1.17: CORNER INPUT BOXES + Y ON TOP/BOTTOM + WRAPPED CAPTIONS + NO-SCROLL REVIEW (surfacing-v37)');
const surf24 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
function bdFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- statics: the corner-box machinery and placement,
// the wrapped captions, the compact review grid.
ok(surf24.indexOf('var surfSlabCornerEdits = {};') >= 0 && surf24.indexOf('function surfSlabCornerTarget(') >= 0 && surf24.indexOf('function surfSlabEditCorner(') >= 0, 'corner boxes: the edits store, the target overlay and the box editor all exist');
const bdSvgSrc = bdFnSrc(surf24, 'surfSlabSvgPoints');
ok(bdSvgSrc.indexOf("id='surfSlabCnr") >= 0 && bdSvgSrc.indexOf("onchange='surfSlabEditCorner(") >= 0, 'corner boxes: the capture diagram renders an editable input per corner coordinate, wired to the corner editor');
ok(bdSvgSrc.indexOf('left:17.6%') >= 0 && bdSvgSrc.indexOf('left:82.4%') >= 0, 'layout (v3.5.0 isometric): the X boxes sit beside their corners -- the left corners on the left of the drawing, the right corners on the right');
ok(bdSvgSrc.indexOf('top:74.0%') >= 0 && bdSvgSrc.indexOf('top:22.0%') >= 0, 'layout (v3.5.0 isometric, operator view): the Y boxes ride outside the FRONT edge (74.0%, toward the operator) and the BACK edge (22.0%)');
ok(bdSvgSrc.indexOf('Six capture points: the corners + the middle of each end</p>') >= 0 && bdSvgSrc.indexOf('type over one to fix it</p>') >= 0 && bdSvgSrc.indexOf('Six capture points: the corners + the middle of each end</text>') < 0, 'captions (v3.4.1): the caption lines ride UNDER the picture as ordinary HTML -- body size, wrapped, clear of the set boxes (inside the SVG they scaled with the picture and ballooned over the boxes)');
const bdQuadSrc = bdFnSrc(surf24, 'surfSlabSvgQuad');
ok(bdQuadSrc.indexOf('The locked outline: corner to corner,</text>') >= 0 && bdQuadSrc.indexOf("with each corner's height</text>") >= 0, 'captions: the locked-outline caption wraps to two centred lines too');
ok(bdQuadSrc.indexOf('top') >= 0 && bdQuadSrc.indexOf('196') >= 0, 'layout: the locked outline puts its Y labels on the top and bottom edges as well');
const bdFlipSrc = bdFnSrc(surf24, 'surfSlabSvgFlip');
ok(bdFlipSrc.indexOf("x='180' y='160' text-anchor='middle'") >= 0 && bdFlipSrc.indexOf('Flat face down, on the wasteboard') >= 0, 'captions: the flip caption is centred in its 360-wide picture -- it can no longer run off the right edge');
ok(bdFnSrc(surf24, 'surfSlabAddCircleZ').indexOf('surfSlabPointTarget(surfSlabPoints.length)') >= 0, 'corner boxes (v3.5.0): the circle-side Z entry captures its point AT the point target -- the same target the loop walk Z sets land on');
ok(bdFnSrc(surf24, 'surfSlabEditCorner').indexOf('surfSlabSavePoints()') >= 0, 'corner boxes: editing a CAPTURED corner lands through the v3.1.16 verified save');
const bdRowsSrc = bdFnSrc(surf24, 'surfSlabRows');
ok(bdRowsSrc.indexOf('<table') >= 0 && bdRowsSrc.indexOf('Height (') >= 0 && bdRowsSrc.indexOf('margin:3px 0') < 0, 'review: the captured-points review is one compact grid -- X on one line, Y on the next, heights on the third -- not six stacked rows');
// -- the sim: BC's world, exposing the corner editor,
// the circle-Z entry and the review grid.
function mkBdSim(srcText, store, dropWrites) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) {
        if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; }
        fields[sel] = String(v); return this;
      },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { if (dropWrites && (k === 'surfSlabPoints' || k === 'lastSurfacingTool' || k === 'surfCupHeights')) { return; } store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabSaveFailed = false; var surfCupSaveFailed = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const body = bbNames.map(function(n) { return bdFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, capture: surfSlabCapture, editCorner: surfSlabEditCorner, addCircleZ: surfSlabAddCircleZ, rows: surfSlabRows, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, gen: createSurfaceGcode, layout: surfSlabLayoutPoint, target: surfSlabCornerTarget, points: function() { return surfSlabPoints; }, setPoints: function(p) { surfSlabPoints = p; }, setUnits: function(u) { surfCurrentUnits = u; }, slabSaveFailed: function() { return surfSlabSaveFailed; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, sent: sent, job: function() { return edVal; },
    setPos: function(x, y, z) { statusObj.machine.position.work.x = x; statusObj.machine.position.work.y = y; statusObj.machine.position.work.z = z; },
    setInput: function(id, v) { inputs[id] = v; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; },
    slabMsg: function() { return htmls['#surfSlabMsg'] || ''; } };
}
function bdSetup(sim) {
  sim.api.populate(); sim.api.setUnits('mm');
  sim.fields['#surfaceDiameter'] = '12.7'; sim.fields['#surfaceX'] = '610'; sim.fields['#surfaceY'] = '610'; sim.fields['#surfaceDirection'] = 'y'; sim.fields['#surfaceCupMode'] = 'slab';
  sim.api.openSlab(); sim.api.slabZeroAlready();
}
// (a) a hand-typed corner on an UNCAPTURED corner
// becomes that corner's target: the circle-side Z
// entry lands the point on the typed X.
const bdAStore = {};
const bdA = mkBdSim(surf24, bdAStore, false);
bdSetup(bdA);
bdA.setInput('surfSlabCnrX3', '550'); bdA.api.editCorner(3, 'x');
ok(Math.abs(bdA.api.target(3).x - 550) < 1e-9 && Math.abs(bdA.api.target(3).y - bdA.api.layout(3).y) < 1e-9, '(a) typing X3 on an uncaptured corner (the back-right corner X box, v3.5.0 labels) moves only that corner target -- the typed X, the layout Y');
for (let bi = 0; bi < 3; bi++) { const lp = bdA.api.layout(bi); bdA.setPos(lp.x, lp.y, 25); bdA.api.capture(); }
bdA.setInput('surfSlabCircleZ', '25'); bdA.api.addCircleZ();
ok(bdA.api.points().length === 4 && Math.abs(bdA.api.points()[3].x - 550) < 1e-9 && Math.abs(bdA.api.points()[3].z - 25) < 1e-9, '(a) the fourth point (the back-right corner) is captured AT the typed corner -- X 550, not the layout 603.65');
// (b) editing a CAPTURED corner goes through the
// verified save: the store and the mirror both move.
const bdBStore = {};
const bdB = mkBdSim(surf24, bdBStore, false);
bdSetup(bdB);
const bdLp0 = bdB.api.layout(0); bdB.setPos(bdLp0.x, bdLp0.y, 25); bdB.api.capture();
bdB.setInput('surfSlabCnrX1', '120'); bdB.api.editCorner(0, 'x');
ok(Math.abs(bdB.api.points()[0].x - 120) < 1e-9 && Math.abs(JSON.parse(bdBStore['surfSlabPoints'])[0].x - 120) < 1e-9 && Math.abs(JSON.parse(bdBStore['lastSurfacingTool']).surfaceSlabPoints[0].x - 120) < 1e-9, '(b) a captured corner edited by hand lands in the dedicated store AND the mirror -- the verified save, not a session-only change');
ok(bdB.api.slabSaveFailed() === false, '(b) the landed edit leaves the save-failed flag down');
// (c) on a store whose writes never land, the same
// edit raises NOT SAVED instead of pretending.
const bdC = mkBdSim(surf24, {}, true);
bdSetup(bdC);
const bdLp0c = bdC.api.layout(0); bdC.setPos(bdLp0c.x, bdLp0c.y, 25); bdC.api.capture();
bdC.setInput('surfSlabCnrX1', '120'); bdC.api.editCorner(0, 'x');
ok(Math.abs(bdC.api.points()[0].x - 120) < 1e-9 && bdC.api.slabSaveFailed() === true && bdC.slabBody().indexOf('NOT SAVED') >= 0, '(c) a corner edit whose write does not land still shows on screen -- and the red NOT SAVED banner says it did not save');
// (d) the review grid: six points, four rows, every
// field present -- all on screen at once, no scroll.
const bdD = mkBdSim(surf24, {}, false);
bdSetup(bdD);
bdD.api.setPoints([{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }, { x: 7, y: 8, z: 9 }, { x: 10, y: 11, z: 12 }, { x: 13, y: 14, z: 15 }, { x: 16, y: 17, z: 18 }]);
const bdRows = bdD.api.rows();
let bdIds = 0;
['X', 'Y', 'Z'].forEach(function(ax) { for (let pi = 0; pi < 6; pi++) { if (bdRows.indexOf("id='surfSlabPt" + pi + ax + "'") >= 0) { bdIds++; } } });
ok(bdRows.indexOf('<table') >= 0 && (bdRows.match(/<tr>/g) || []).length === 4 && bdIds === 18, '(d) the review is a 4-row grid (points / X / Y / Height) carrying all 18 editable fields -- everything visible at once');
// (e) the rendered diagram carries all eight corner
// boxes with the Y pair on the top and bottom edges.
const bdE = mkBdSim(surf24, {}, false);
bdSetup(bdE);
const bdSvg = bdE.api.svgPoints();
let bdBoxes = 0;
['X1', 'Y1', 'X2', 'Y2', 'X3', 'Y3', 'X4', 'Y4'].forEach(function(nm) { if (bdSvg.indexOf("id='surfSlabCnr" + nm + "'") >= 0) { bdBoxes++; } });
ok(bdBoxes === 8 && bdSvg.indexOf('top:74.0%') >= 0 && bdSvg.indexOf('top:22.0%') >= 0 && bdSvg.indexOf('left:17.6%') >= 0 && bdSvg.indexOf('left:82.4%') >= 0, '(e) (v3.5.0 isometric) the capture diagram renders all eight corner boxes beside their corners in operator view');
bdE.api.setPoints([{ x: 100, y: 500, z: 25 }, { x: 100, y: 300, z: 20 }, { x: 100, y: 100, z: 25 }, { x: 500, y: 500, z: 25 }, { x: 500, y: 300, z: 20 }, { x: 500, y: 100, z: 25 }]);
const bdQuad = bdE.api.svgQuad();
ok(bdQuad.indexOf('The locked outline: corner to corner,') >= 0, '(e) the locked-outline caption renders wrapped, inside its picture');
delete global.laststatus;

// ---------------------------------------------------------------- BE
section('BE. v3.1.17: SPLASH LINGER -- thunder ends, two more seconds, then the program (main-v41)');
const main33be = fs.readFileSync(path.join(__dirname, 'src', 'main-v33.js'), 'utf8');
ok(main15.indexOf('var SBL_THUNDER_LINGER_MS = 2000;') >= 0, 'linger: the two-second hold is a named constant');
ok(main15.indexOf('var splashThunderEnded = false;') >= 0, 'linger: the thunder-ended flag is declared');
ok(main15.indexOf('var holdMs = SBL_THUNDER_INTRO_MS + SBL_THUNDER_LINGER_MS;') >= 0, 'linger: the backstop fallback branch adds the linger');
ok(main15.indexOf('holdMs = Math.round(splashThunder.duration * 1000) + SBL_THUNDER_LINGER_MS;') >= 0, 'linger: the backstop duration branch adds the linger');
const beEnded = main15.match(/addEventListener\('ended', function\(\) \{\n\s+\/\/ Dennis's v3\.1\.17 rule[\s\S]*?\}\);/);
ok(!!beEnded, 'linger: the audio ended listener exists');
ok(beEnded && beEnded[0].indexOf('splashThunderEnded = true;') >= 0, 'linger: the ended listener sets the flag');
ok(beEnded && beEnded[0].indexOf('setTimeout(dismissSplash, SBL_THUNDER_LINGER_MS);') >= 0, 'linger: the ended listener dismisses after the linger -- audio stops, two seconds, program');
const beVid = main15.match(/splashVideo\.addEventListener\('ended', function\(\) \{[\s\S]*?\}\);/);
ok(!!beVid, 'linger: the video ended handler exists');
ok(beVid && beVid[0].indexOf('if (splashThunder && !splashThunderEnded)') >= 0, 'linger: the video can no longer cut the splash while the thunder is still playing (the ~3 s splash Dennis saw)');
ok(beVid && beVid[0].indexOf('setTimeout(dismissSplash, 2000);') >= 0, 'linger: with no thunder, the video keeps its own 2 s hold');
ok(main15.indexOf('splashHardTimer = setTimeout(dismissSplash, 10000);') >= 0, 'linger: the 10 s hard cap still stands (6 s audio + 2 s linger fits under it)');
ok(main15.indexOf("$('#splash').on('click', dismissSplash);") >= 0, 'linger: click-to-skip still stands');
ok(main15.indexOf('splashFallbackTimer = setTimeout(dismissSplash, 2100);') >= 0, 'linger: the static fallback still stands');
ok(main15.indexOf('var SBL_THUNDER_INTRO_MS = 6000;') >= 0 && main15.indexOf('var SBL_THUNDER_CRACK_MS = 270;') >= 0, 'linger: the intro and crack constants are untouched');
ok(main15.indexOf('splashThunderTimer = setTimeout(dismissSplash, holdMs);') >= 0, 'linger: the backstop timer still arms dismissal');
ok(fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8').length > main33be.length && fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8').length - main33be.length < 2500, 'linger: main-v36 (the v3.1.17 generation) grew by the splash change only -- BE reads its own generation');
delete global.laststatus;

// ---------------------------------------------------------------- BF
section('BF. v3.1.18: THE CORNER BOX IS GONE -- the startup tray balloon no longer fires (index-v32)');
const bfIdxNew = fs.readFileSync(path.join(__dirname, 'src', 'index-v31.js'), 'utf8');
const bfIdxOld = fs.readFileSync(path.join(__dirname, 'src', 'index-v30.js'), 'utf8');
ok(bfIdxOld.split('displayBalloon(').length - 1 === 1, 'identification: the v3.1.17 main process fired exactly one tray balloon -- the startup one in the tray-creation code');
ok(bfIdxNew.indexOf('displayBalloon') < 0, 'the balloon call is GONE from index-v32 -- the little corner box and its OS-supplied "OpenBuilds CONTROL" header can no longer appear');
ok(bfIdxNew.indexOf('title: "SBL Control Started"') < 0 && bfIdxNew.indexOf('content: "SBL Control has started successfully"') < 0, 'the balloon title and content assignments are gone with the call');
ok(bfIdxNew.indexOf('index-v31, v3.1.18') >= 0, 'the removal carries its dated SBL note');
const bfOldStart = bfIdxOld.indexOf('        if (appIcon) {\n          appIcon.displayBalloon({');
const bfNewStart = bfIdxNew.indexOf('        // SBL (index-v31, v3.1.18, Dec 13 2026): NO startup');
const bfOldTail = bfIdxOld.indexOf('      } else {', bfOldStart);
const bfNewTail = bfIdxNew.indexOf('      } else {', bfNewStart);
ok(bfOldStart >= 0 && bfNewStart >= 0 && bfOldTail > bfOldStart && bfNewTail > bfNewStart, 'surgery landmarks found in both generations');
ok(bfIdxOld.substring(0, bfOldStart) === bfIdxNew.substring(0, bfNewStart), 'everything before the balloon block is byte-identical to v3.1.17');
ok(bfIdxOld.substring(bfOldTail) === bfIdxNew.substring(bfNewTail), 'everything from the tray else-branch on is byte-identical to v3.1.17');
ok(bfIdxNew.indexOf("label: 'Open User Interface (GUI)'") >= 0, 'tray menu: Open User Interface (GUI) still there');
ok(bfIdxNew.split('Quit SBL Control (Disables all integration until started again)').length - 1 === 2, 'tray menu: the Quit SBL Control items (tray + dock) still there');
ok(bfIdxNew.indexOf('appIcon.setContextMenu(contextMenu)') >= 0 && bfIdxNew.indexOf("appIcon.on('balloon-click'") >= 0, 'tray plumbing intact (the balloon-click handler simply never fires now)');
ok(bfIdxNew.indexOf('electronApp.setAppUserModelId("openbuilds.control")') >= 0, 'the AppUserModelId is unchanged -- we removed the box, not the identity');
const bfMainOld = fs.readFileSync(path.join(__dirname, 'src', 'main-v34.js'), 'utf8');
const bfMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v35.js'), 'utf8');
ok(bfMainNew === bfMainOld.split('Struck By Lightning v3.1.17').join('Struck By Lightning v3.1.18'), 'main-v41 differs from main-v34 by the build label ONLY -- splash timing and thunder untouched');
const bfHtmlOld = fs.readFileSync(path.join(__dirname, 'app-index-v50.html'), 'utf8');
const bfHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v51.html'), 'utf8');
ok(bfHtmlNew === bfHtmlOld.split('app-index-v50').join('app-index-v51').split('main-v34 fires').join('main-v35 fires').split('v3.1.17').join('v3.1.18'), 'app-index-v57 differs from v50 by the version stamps ONLY');
delete global.laststatus;

// ---------------------------------------------------------------- BG
section('BG. v3.2.0: THE IN-PROGRAM UPDATER -- OBS-style window, git releases, tap-to-install (sbl-updater-v1 / update-v1 / index-v32)');
const idx32bg = fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'), 'utf8');
const idx31bg = fs.readFileSync(path.join(__dirname, 'src', 'index-v31.js'), 'utf8');
const bgMod = fs.readFileSync(path.join(__dirname, 'src', 'sbl-updater-v1.js'), 'utf8');
ok(bgMod.indexOf('struckbylightningpa-creator/OpenBuilds-CONTROL') >= 0, 'updater: the check targets Dennis\'s fork on GitHub');
ok(bgMod.indexOf('sbl-update-manifest.json') >= 0, 'updater: releases are read through the update manifest asset');
ok(idx32bg.indexOf("require('./sbl-updater.js')") >= 0 && idx32bg.indexOf('createUpdater') >= 0, 'server: index-v32 wires the updater module (try/catch, like the other engines)');
['sblUpdCheck', 'sblUpdOpen', 'sblUpdInstall', 'sblUpdCancel', 'sblUpdRestart', 'sblUpdClose', 'sblUpdGetState'].forEach(function(ev) {
  ok(idx32bg.indexOf("socket.on('" + ev + "'") >= 0, 'server: socket handler ' + ev + ' exists');
});
ok(idx32bg.indexOf('sblUpdater.autoCheck()') >= 0, 'server: the startup auto-check is armed (createApp timer)');
ok(fs.existsSync(path.join(__dirname, 'src', 'surfacing-v40.js')), 'surfacing: v33 is the v3.2.1 wizard file (Items 3-5 live there) -- its G-code generator is byte-identical to v32 (BH proves it)');
// index-v32 must be index-v31 with insertions ONLY: split v31 at
// the three patch anchors and walk v32 segment by segment.
const bgA1 = "} catch (projectsRequireErr) {\n  debug_log('[Projects] engine unavailable: ' + projectsRequireErr.message);\n  projectsEngine = null;\n}";
const bgA2 = "  socket.on('toggleMiniDro', function() {\n    toggleMiniDroWindow();\n  });";
const bgA3 = "      if (process.platform == 'darwin' || uploadedgcode.length > 1) {\n        showJogWindow()\n      }";
ok((idx31bg.split(bgA1).length - 1) === 1 && (idx31bg.split(bgA2).length - 1) === 1 && (idx31bg.split(bgA3).length - 1) === 1, 'the three patch anchors are unique in index-v31');
const bgP1 = idx31bg.indexOf(bgA1) + bgA1.length;
const bgP2 = idx31bg.indexOf(bgA2) + bgA2.length;
const bgP3 = idx31bg.indexOf(bgA3) + bgA3.length;
const bgSegs = [idx31bg.substring(0, bgP1), idx31bg.substring(bgP1, bgP2), idx31bg.substring(bgP2, bgP3), idx31bg.substring(bgP3)];
let bgPos = 0;
let bgSeqOk = true;
const bgGaps = [];
for (let bgI = 0; bgI < bgSegs.length; bgI++) {
  const bgAt = idx32bg.indexOf(bgSegs[bgI], bgPos);
  if (bgAt < 0) {
    bgSeqOk = false;
    break;
  }
  bgGaps.push(idx32bg.substring(bgPos, bgAt));
  bgPos = bgAt + bgSegs[bgI].length;
}
ok(bgSeqOk && bgPos === idx32bg.length, 'index-v32 is index-v31 with insertions ONLY -- every v3.1.18 byte survives in order, nothing else changed');
ok(bgGaps.length === 4 && bgGaps[1].indexOf("require('./sbl-updater.js')") >= 0 && bgGaps[1].indexOf('createUpdater') >= 0, 'insertion 1 (after the Projects block) is the updater wiring');
ok(bgGaps.length === 4 && bgGaps[2].indexOf("socket.on('sblUpdCheck'") >= 0 && bgGaps[2].indexOf("socket.on('sblUpdGetState'") >= 0, 'insertion 2 (after toggleMiniDro) is the updater socket handlers');
ok(bgGaps.length === 4 && bgGaps[3].indexOf('sblUpdater.autoCheck()') >= 0, 'insertion 3 (end of createApp) is the startup auto-check');
// main-v41 = main-v35 with the label swapped + the badge block.
const bgMainOld = fs.readFileSync(path.join(__dirname, 'src', 'main-v35.js'), 'utf8');
const bgMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8');
const bgMainBase = bgMainOld.split('Struck By Lightning v3.1.18').join('Struck By Lightning v3.2.0');
ok(bgMainNew.indexOf(bgMainBase) === 0, 'main-v41 is main-v35 with the v3.2.0 label, plus additions at the end only');
const bgMainTail = bgMainNew.substring(bgMainBase.length);
ok(bgMainTail.indexOf("socket.on('sblUpdState'") >= 0 && bgMainTail.indexOf('sblUpdReadyBtn') >= 0 && bgMainTail.indexOf('sblUpdWireBadge') >= 0, 'the appended main-v41 block is the updater-ready badge wiring');
// app-index-v57 = v51 with stamps + exactly one inserted block.
const bgHtmlOld = fs.readFileSync(path.join(__dirname, 'app-index-v51.html'), 'utf8');
const bgHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v52.html'), 'utf8');
const bgHtmlStamped = bgHtmlOld.split('app-index-v51').join('app-index-v52').split('main-v35 fires').join('main-v36 fires').split('v3.1.18').join('v3.2.0');
const bgBtnAnchor = '                </button>\n\n                <span class="title">Projects</span>';
const bgBtnBlock = [
  '                </button>',
  '',
  '                <!-- v3.2.0 (Dec 13 2026): the in-program updater.',
  '                     "Check for Updates" asks the server to look on',
  "                     Dennis's git for a newer release (the OBS-style",
  '                     updater window opens and shows the download);',
  '                     the green "Update Ready" badge stays hidden',
  '                     until a downloaded update is ready to install',
  "                     (main-v36 shows it on the server's sblUpdState",
  '                     broadcast) and reopens the updater window. -->',
  '                <button class="ribbon-button" onclick="socket.emit(\'sblUpdCheck\', true);">',
  '                  <span class="icon">',
  '                    <i class="fas fa-cloud-download-alt"></i>',
  '                  </span>',
  '                  <span class="caption">Check for<br>Updates</span>',
  '                </button>',
  '',
  '                <button class="ribbon-button" id="sblUpdReadyBtn" style="display:none;" onclick="socket.emit(\'sblUpdOpen\', true);">',
  '                  <span class="icon">',
  '                    <i class="fas fa-arrow-circle-up" style="color:#2ecc71;"></i>',
  '                  </span>',
  '                  <span class="caption">Update<br>Ready</span>',
  '                </button>',
  '',
  '                <span class="title">Projects</span>'
].join('\n');
ok((bgHtmlStamped.split(bgBtnAnchor).length - 1) === 1, 'the ribbon insertion anchor is unique in the stamped v52 base');
ok(bgHtmlNew === bgHtmlStamped.split(bgBtnAnchor).join(bgBtnBlock), 'app-index-v57 differs from v51 by the stamps and the two updater buttons ONLY');
ok(bgHtmlNew.indexOf("socket.emit('sblUpdCheck', true)") >= 0 && bgHtmlNew.indexOf('id="sblUpdReadyBtn"') >= 0, 'main window: Check for Updates button + hidden Update Ready badge are in the ribbon');
// The OBS-style window page itself.
const bgPage = fs.readFileSync(path.join(__dirname, 'src', 'update-v1.html'), 'utf8');
ok(bgPage.indexOf('<title>SBL Control Update</title>') >= 0, 'updater window: title is "SBL Control Update" (the OBS model: program name + Update)');
ok(bgPage.indexOf('id="sblUpdStatus"') >= 0, 'updater window: the status line is present');
ok(bgPage.indexOf('id="sblUpdBar"') >= 0, 'updater window: the progress bar is present');
ok(bgPage.indexOf('id="sblUpdLog"') >= 0, 'updater window: the scrolling log pane is present');
ok(bgPage.indexOf('id="btnHideLog"') >= 0 && bgPage.indexOf('Hide Log') >= 0 && bgPage.indexOf('Show Log') >= 0, 'updater window: the Hide Log / Show Log toggle is present');
ok(bgPage.indexOf('id="btnCancel"') >= 0 && bgPage.indexOf('>Cancel<') >= 0, 'updater window: the Cancel button is present');
ok(bgPage.indexOf('id="btnInstall"') >= 0 && bgPage.indexOf('Install Update') >= 0, 'updater window: the Install button is present (shown when ready)');
ok(bgPage.indexOf('id="btnRestart"') >= 0 && bgPage.indexOf('Restart Now') >= 0, 'updater window: the Restart button is present (shown when installed)');
ok(bgPage.indexOf("socket.on('sblUpdState'") >= 0 && bgPage.indexOf("socket.emit('sblUpdGetState')") >= 0, 'updater window: renders the server state broadcasts and asks for state on connect');
ok(bgPage.indexOf("socket.emit('sblUpdInstall')") >= 0 && bgPage.indexOf("socket.emit('sblUpdCancel')") >= 0 && bgPage.indexOf("socket.emit('sblUpdRestart')") >= 0 && bgPage.indexOf("socket.emit('sblUpdClose')") >= 0, 'updater window: its buttons emit the sblUpd* actions');

// The updater engine, exercised end to end against a simulated
// GitHub: a fake transport answers the release API, the manifest,
// and the file downloads (one through a redirect, one dripping
// slowly for the cancel test) while the "program folder" and the
// userData folder are temp directories.
async function runUpdaterTests() {
  const updMod = require(path.join(__dirname, 'src', 'sbl-updater-v1.js'));
  const { EventEmitter } = require('events');
  // -- pure helpers
  ok(updMod.compareVersions('3.2.0', '3.1.18') === 1, 'updater fn: 3.2.0 is newer than 3.1.18');
  ok(updMod.compareVersions('v3.2.1', '3.2.0') === 1, 'updater fn: a v-prefixed tag parses and compares');
  ok(updMod.compareVersions('3.1.18', '3.1.18') === 0, 'updater fn: equal versions compare equal');
  ok(updMod.compareVersions('3.1.17', '3.1.18') === -1, 'updater fn: 3.1.17 is older than 3.1.18');
  ok(updMod.isNewerVersion('3.2.0', '3.1.18') === true && updMod.isNewerVersion('3.1.18', '3.1.18') === false && updMod.isNewerVersion('banana', '3.1.18') === false, 'updater fn: isNewerVersion gates equality and garbage');
  ok(updMod.sanitizeRelPath('app/js/main.js') === 'app/js/main.js', 'updater fn: a normal relative path passes');
  ok(updMod.sanitizeRelPath('../evil.js') === null && updMod.sanitizeRelPath('app/../../evil.js') === null, 'updater fn: .. escapes are refused');
  ok(updMod.sanitizeRelPath('/abs/path.js') === null && updMod.sanitizeRelPath('C:/win.js') === null && updMod.sanitizeRelPath('C:\\win.js') === null, 'updater fn: absolute and drive-letter paths are refused');
  const bgGoodFiles = [{ path: 'index.js', asset: 'index.js', size: 9, sha256: 'a'.repeat(64) }];
  ok(updMod.validateManifest({ version: '3.2.1', files: bgGoodFiles }, '3.1.18').ok === true, 'updater fn: a sound manifest validates');
  ok(updMod.validateManifest({ version: '3.1.18', files: bgGoodFiles }, '3.1.18').ok === false, 'updater fn: a manifest that is not newer is refused');
  ok(updMod.validateManifest({ version: '3.2.1', files: [{ path: '../evil.js', asset: 'x', size: 1, sha256: 'a'.repeat(64) }] }, '3.1.18').ok === false, 'updater fn: a manifest with an escaping path is refused');
  ok(updMod.validateManifest({ version: '3.2.1', files: [{ path: 'a.js', asset: 'x', size: 1, sha256: 'xyz' }] }, '3.1.18').ok === false, 'updater fn: a manifest with a bad SHA-256 is refused');
  ok(updMod.validateManifest({ version: '3.2.1', files: [bgGoodFiles[0], bgGoodFiles[0]] }, '3.1.18').ok === false, 'updater fn: a manifest listing a file twice is refused');
  // -- simulated GitHub
  function fakeTransport(routes) {
    return function(urlStr, headers, onResponse) {
      const req = new EventEmitter();
      let resRef = null;
      req.destroyedFlag = false;
      req.destroy = function() {
        if (req.destroyedFlag) {
          return;
        }
        req.destroyedFlag = true;
        process.nextTick(function() {
          if (resRef) {
            resRef.emit('error', new Error('socket hang up'));
          }
          req.emit('error', new Error('socket hang up'));
        });
      };
      req.abort = req.destroy;
      process.nextTick(function() {
        if (req.destroyedFlag) {
          return;
        }
        const route = routes[urlStr] || { status: 404, chunks: [Buffer.from('{"message":"Not Found"}')] };
        const res = new EventEmitter();
        resRef = res;
        res.statusCode = route.status;
        res.headers = route.headers || {};
        onResponse(res);
        const chunks = route.chunks || [];
        let i = 0;
        function pushNext() {
          if (req.destroyedFlag) {
            return;
          }
          if (i < chunks.length) {
            res.emit('data', chunks[i]);
            i++;
            if (route.dripMs) {
              setTimeout(pushNext, route.dripMs);
            } else {
              process.nextTick(pushNext);
            }
          } else {
            res.emit('end');
          }
        }
        process.nextTick(pushNext);
      });
      return req;
    };
  }
  function shaOf(s) {
    return crypto.createHash('sha256').update(s).digest('hex');
  }
  const tmpU = fs.mkdtempSync(path.join(os.tmpdir(), 'sbl-upd-harness-'));
  function seedApp(dir) {
    fs.mkdirSync(path.join(dir, 'app', 'js'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.js'), 'OLD-INDEX');
    fs.writeFileSync(path.join(dir, 'app', 'js', 'main.js'), 'OLD-MAIN');
    fs.writeFileSync(path.join(dir, 'package.json'), '{"version":"3.1.18"}');
  }
  const NEWC = { 'index.js': 'NEW-INDEX-CONTENT', 'app/js/main.js': 'NEW-MAIN-CONTENT', 'package.json': '{"version":"3.2.1"}' };
  const ASSET_FOR = { 'index.js': 'index.js', 'app/js/main.js': 'app-js-main.js', 'package.json': 'package.json' };
  function manifestFor(shaOverride) {
    return {
      version: '3.2.1',
      files: Object.keys(NEWC).map(function(p) {
        return { path: p, asset: ASSET_FOR[p], size: Buffer.byteLength(NEWC[p]), sha256: (shaOverride && shaOverride[p]) || shaOf(NEWC[p]) };
      })
    };
  }
  function releaseRoutes(tag, manifest) {
    const release = {
      tag_name: tag,
      body: 'Test release notes.',
      assets: [{ name: 'sbl-update-manifest.json', browser_download_url: 'https://fake.test/dl/manifest' }].concat(Object.keys(NEWC).map(function(p) {
        return { name: ASSET_FOR[p], browser_download_url: 'https://fake.test/dl/' + ASSET_FOR[p] };
      }))
    };
    const routes = {};
    routes['https://fake.test/latest'] = { status: 200, chunks: [Buffer.from(JSON.stringify(release))] };
    routes['https://fake.test/dl/manifest'] = { status: 200, chunks: [Buffer.from(JSON.stringify(manifest || manifestFor(null)))] };
    routes['https://fake.test/dl/index.js'] = { status: 302, headers: { location: 'https://cdn.fake.test/index.js' }, chunks: [] };
    routes['https://cdn.fake.test/index.js'] = { status: 200, chunks: [Buffer.from('NEW-INDEX-'), Buffer.from('CONTENT')] };
    routes['https://fake.test/dl/app-js-main.js'] = { status: 200, chunks: [Buffer.from(NEWC['app/js/main.js'])] };
    routes['https://fake.test/dl/package.json'] = { status: 200, chunks: [Buffer.from(NEWC['package.json'])] };
    return routes;
  }
  function makeCtx(o) {
    return {
      appDir: o.appDir,
      userDataDir: o.userDataDir,
      currentVersion: '3.1.18',
      isElectron: !!o.electron,
      getStatus: function() { return o.status; },
      getWebPort: function() { return 3000; },
      getElectron: function() { return o.electron || null; },
      emit: function() {},
      log: function() {},
      transport: o.transport,
      latestUrl: 'https://fake.test/latest'
    };
  }
  // -- scenario: full flow (found -> downloaded -> locked -> installed)
  const appDir1 = path.join(tmpU, 'app1');
  const dataDir1 = path.join(tmpU, 'data1');
  fs.mkdirSync(appDir1, { recursive: true });
  fs.mkdirSync(dataDir1, { recursive: true });
  seedApp(appDir1);
  const status1 = { comms: { connectionStatus: 2 } };
  const electronCalls = [];
  const upd1 = updMod.createUpdater(makeCtx({
    appDir: appDir1,
    userDataDir: dataDir1,
    status: status1,
    transport: fakeTransport(releaseRoutes('v3.2.1', null)),
    electron: {
      app: {
        relaunch: function() { electronCalls.push('relaunch'); },
        exit: function() { electronCalls.push('exit'); }
      },
      BrowserWindow: null
    }
  }));
  const ready1 = await upd1.manualCheck();
  ok(ready1.phase === 'ready', 'updater fn: a newer release downloads to READY (simulated GitHub)');
  ok(ready1.latestVersion === '3.2.1' && ready1.progress === 100, 'updater fn: the ready state carries the new version and 100% progress');
  ok(ready1.notes === 'Test release notes.', 'updater fn: the release notes reach the window state');
  const stagedIndex = path.join(dataDir1, 'sbl-updates', '3.2.1', 'index.js');
  ok(fs.existsSync(stagedIndex) && fs.readFileSync(stagedIndex, 'utf8') === NEWC['index.js'], 'updater fn: files are staged under userData, byte-exact (incl. the redirected download)');
  ok(ready1.log.some(function(l) { return l.indexOf('Downloading https://fake.test/dl/index.js') >= 0; }), 'updater fn: the log lists each download URL (OBS-style)');
  ok(ready1.log.some(function(l) { return l.indexOf('SHA-256 verified') >= 0; }), 'updater fn: the log records the SHA-256 verifications');
  ok(fs.readFileSync(path.join(appDir1, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: downloading changed NOTHING in the running program');
  status1.comms.connectionStatus = 3;
  const lockedTry = await upd1.install();
  ok(lockedTry.phase === 'ready' && lockedTry.jobLocked === true, 'updater fn: install is LOCKED OUT while a job is playing');
  ok(fs.readFileSync(path.join(appDir1, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: the lockout refusal installed nothing');
  status1.comms.connectionStatus = 4;
  const lockedTry2 = await upd1.install();
  ok(lockedTry2.jobLocked === true && lockedTry2.phase === 'ready', 'updater fn: install is locked out while a job is paused too');
  status1.comms.connectionStatus = 2;
  const installed1 = await upd1.install();
  ok(installed1.phase === 'installed', 'updater fn: install completes once no job is running');
  ok(fs.readFileSync(path.join(appDir1, 'index.js'), 'utf8') === NEWC['index.js'] && fs.readFileSync(path.join(appDir1, 'app', 'js', 'main.js'), 'utf8') === NEWC['app/js/main.js'] && fs.readFileSync(path.join(appDir1, 'package.json'), 'utf8') === NEWC['package.json'], 'updater fn: the live files are the verified new files');
  ok(fs.readFileSync(path.join(appDir1, 'index.js.pre-v321'), 'utf8') === 'OLD-INDEX', 'updater fn: the outgoing file was backed up as .pre-v321');
  ok(installed1.log.some(function(l) { return l.indexOf('Backup: index.js') >= 0; }) && installed1.log.some(function(l) { return l.indexOf('Installed index.js') >= 0; }), 'updater fn: the install phase logs each backup and install');
  upd1.restart();
  ok(electronCalls.join(',') === 'relaunch,exit', 'updater fn: Restart (offered after install) relaunches the program on tap');
  // -- scenario: no published release yet (the pre-publish reality)
  const appDir2 = path.join(tmpU, 'app2');
  const dataDir2 = path.join(tmpU, 'data2');
  fs.mkdirSync(appDir2, { recursive: true });
  fs.mkdirSync(dataDir2, { recursive: true });
  seedApp(appDir2);
  const upd2 = updMod.createUpdater(makeCtx({ appDir: appDir2, userDataDir: dataDir2, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport({}) }));
  const noneRes = await upd2.manualCheck();
  ok(noneRes.phase === 'none', 'updater fn: no published release yet reports NONE, not a crash (expected until the git publish lands)');
  ok(fs.readFileSync(path.join(appDir2, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: the no-release path changed nothing');
  // -- scenario: already up to date
  const appDir3 = path.join(tmpU, 'app3');
  const dataDir3 = path.join(tmpU, 'data3');
  fs.mkdirSync(appDir3, { recursive: true });
  fs.mkdirSync(dataDir3, { recursive: true });
  seedApp(appDir3);
  const upd3 = updMod.createUpdater(makeCtx({ appDir: appDir3, userDataDir: dataDir3, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport(releaseRoutes('v3.1.18', null)) }));
  const uptodateRes = await upd3.manualCheck();
  ok(uptodateRes.phase === 'uptodate', 'updater fn: when the latest tag matches the running version, the answer is UP TO DATE');
  ok(!fs.existsSync(path.join(dataDir3, 'sbl-updates')), 'updater fn: the up-to-date path downloads nothing');
  // -- scenario: a downloaded file that fails its SHA-256 check
  const appDir4 = path.join(tmpU, 'app4');
  const dataDir4 = path.join(tmpU, 'data4');
  fs.mkdirSync(appDir4, { recursive: true });
  fs.mkdirSync(dataDir4, { recursive: true });
  seedApp(appDir4);
  const lieManifest = manifestFor({ 'index.js': shaOf('SOMETHING ELSE ENTIRELY') });
  const upd4 = updMod.createUpdater(makeCtx({ appDir: appDir4, userDataDir: dataDir4, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport(releaseRoutes('v3.2.1', lieManifest)) }));
  const lieRes = await upd4.manualCheck();
  ok(lieRes.phase === 'error', 'updater fn: a SHA-256 mismatch kills the update with an error, never a READY');
  ok(fs.readFileSync(path.join(appDir4, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: the failed-verification path installed nothing');
  // -- scenario: cancel mid-download
  const appDir5 = path.join(tmpU, 'app5');
  const dataDir5 = path.join(tmpU, 'data5');
  fs.mkdirSync(appDir5, { recursive: true });
  fs.mkdirSync(dataDir5, { recursive: true });
  seedApp(appDir5);
  const dripRoutes = releaseRoutes('v3.2.1', null);
  dripRoutes['https://cdn.fake.test/index.js'] = { status: 200, dripMs: 25, chunks: [Buffer.from('NEW-'), Buffer.from('INDEX-'), Buffer.from('CONTENT')] };
  const upd5 = updMod.createUpdater(makeCtx({ appDir: appDir5, userDataDir: dataDir5, status: { comms: { connectionStatus: 0 } }, transport: fakeTransport(dripRoutes) }));
  const p5 = upd5.manualCheck();
  await new Promise(function(r) { setTimeout(r, 40); });
  upd5.cancel();
  const cancelRes = await p5;
  ok(cancelRes.phase === 'cancelled', 'updater fn: Cancel aborts a download cleanly');
  ok(fs.readFileSync(path.join(appDir5, 'index.js'), 'utf8') === 'OLD-INDEX', 'updater fn: after Cancel the running program is untouched');
  ok(!fs.existsSync(path.join(dataDir5, 'sbl-updates', '3.2.1')), 'updater fn: after Cancel the partial staging is removed');
  fs.rmSync(tmpU, { recursive: true, force: true });
}
delete global.laststatus;

// ---------------------------------------------------------------- BH
section('BH. v3.2.1: STARTUP WIZARD JUMP + DRAGGABLE DIALOGS (main-v41) -- REVIEW DIAGRAM, SAME-SLAB QUESTION, SET-POSITION LABELS (surfacing-v37)');
const bhMain36 = fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8');
const bhSurf33 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v33.js'), 'utf8');
const bhSurf32 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v32.js'), 'utf8');
function bhFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function bhCount(hay, needle) { return hay.split(needle).length - 1; }
// -- structure: main-v41 is main-v36 (label swapped) + the two
// appended blocks; app-index-v57 is v52 with stamps only; the
// server file is byte-identical to the deployed v3.2.0 one.
const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('SBL Mission Control v3.5.5').split('OpenBuilds CONTROL Devtools').join('SBL Mission Control Devtools');
ok(main15.indexOf(bhMainBase) === 0, 'v3.2.1 structure: main-v41 is main-v36 with the v3.2.1 label, plus additions at the end only');
const bhMainTail = main15.substring(bhMainBase.length);
const BH_JB = '// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) BEGIN ---';
const BH_JE = '// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) END -----';
const BH_DB = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----';
const BH_DE = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------';
ok(bhMainTail.indexOf(BH_JB) >= 0 && bhMainTail.indexOf(BH_JE) > bhMainTail.indexOf(BH_JB), 'startup jump: its marked block is in the appended tail');
ok(bhMainTail.indexOf(BH_DB) >= 0 && bhMainTail.indexOf(BH_DE) > bhMainTail.indexOf(BH_DB), 'draggable dialogs: its marked block is in the appended tail');
const bhJumpBlock = bhMainTail.substring(bhMainTail.indexOf(BH_JB), bhMainTail.indexOf(BH_JE) + BH_JE.length);
const bhDragBlock = bhMainTail.substring(bhMainTail.indexOf(BH_DB), bhMainTail.indexOf(BH_DE) + BH_DE.length);
ok(bhJumpBlock.indexOf('populateSurfaceToolForm') >= 0 && bhJumpBlock.indexOf('resumePromptDismissed') >= 0 && bhJumpBlock.indexOf('resumePromptShown') >= 0 && bhJumpBlock.indexOf('connectionStatus') >= 0, 'startup jump: fires the normal wizard entry, defers to the recovery-prompt state, and watches the job state');
ok(bhDragBlock.indexOf('dialog-title') >= 0 && bhDragBlock.indexOf('sblDragClamp') >= 0 && bhDragBlock.indexOf('addEventListener') >= 0 && bhDragBlock.indexOf('surfacingDialog') < 0, 'draggable dialogs: one central delegated title-bar handler with clamping -- no per-dialog hacks');
const bhHtml52 = fs.readFileSync(path.join(__dirname, 'app-index-v52.html'), 'utf8');
const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '').replace(/\n[ ]*<!-- SBL v3\.4\.0 tool sheet item BEGIN -->[\s\S]*?<!-- SBL v3\.4\.0 tool sheet item END -->/, '').replace(/\n[ ]*<!-- SBL v3\.5\.2 \(Dec 13 2026\): the Dimension[\s\S]*?<\/button>\n/, '').replace(/\n[ ]*<!-- SBL v3\.5\.3 \(Dec 13 2026\): Help[\s\S]*?<\/button>\n/, '');
ok(bhHtml55NoTools.split('v3.4.1').join('v3.5.0').split('v3.5.1').join('v3.5.0').split('v3.5.2').join('v3.5.0').split('v3.5.3').join('v3.5.0').split('v3.5.4').join('v3.5.0').split('v3.5.5').join('v3.5.0').split('> Keyboard Shortcuts</a>').join('> Customize Keyboard Shortcuts</a>') === bhHtml52.split('app-index-v52').join('app-index-v58').split('main-v36 fires').join('main-v42 fires').split('v3.2.0').join('v3.5.0').split('Struck By Lightning build v3.5.0 - based on OpenBuilds CONTROL v1.0.390').join('SBL Mission Control build v3.5.0').split('Struck By Lightning CONTROL').join('SBL Mission Control').split('Struck By Lightning v3.5.0').join('SBL Mission Control v3.5.0').split('Enjoying SBL Control?').join('Enjoying SBL Mission Control?'), 'v3.5.5 structure: app-index-v63 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v63 = v62 with the two v3.5.5 stamps ONLY -- no markup change; v61 itself carried the Help ribbon button, stripped for this comparison; v60 carried the Keyboard Shortcuts menu rename and the Dimension Wizard button, mapped/stripped as in v3.5.2) -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison');
ok(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'))).digest('hex').indexOf('f6f6db49') === 0, 'v3.5.0 structure: index-v32.js (the base) is byte-identical to the deployed v3.2.0 server; the renamed server is index-v33.js, diff-proven in BM');
// -- surfacing-v37 statics: the generator and the territory /
// dimension math are byte-identical to v32; Items 3-5 are
// present in the render / diagram code only.
ok(bhFnSrc(bhSurf33, 'createSurfaceGcode') === bhFnSrc(bhSurf32, 'createSurfaceGcode'), 'surfacing-v37: the G-code generator function is BYTE-IDENTICAL to v32 -- no pass math changed');
ok(bhFnSrc(bhSurf33, 'surfSlabQuad') === bhFnSrc(bhSurf32, 'surfSlabQuad') && bhFnSrc(bhSurf33, 'surfSlabCorners') === bhFnSrc(bhSurf32, 'surfSlabCorners') && bhFnSrc(bhSurf33, 'surfSlabRegion') === bhFnSrc(bhSurf32, 'surfSlabRegion') && bhFnSrc(bhSurf33, 'surfSlabInsetQuad') === bhFnSrc(bhSurf32, 'surfSlabInsetQuad'), 'surfacing-v37: the territory / dimension math (quad, corners, region, inset) is byte-identical to v32');
const bhRender33 = bhFnSrc(bhSurf33, 'surfSlabRender');
const bhRevAt = bhRender33.indexOf('All six heights captured');
const bhRevSeg = bhRender33.substring(bhRevAt, bhRender33.indexOf('surfSlabRows()', bhRevAt));
ok(bhRevSeg.indexOf('surfSlabSvgPoints()') >= 0, 'item 3: the REVIEW branch renders the capture diagram above the editable grid');
ok(bhSurf33.indexOf('Is this the same slab?') >= 0 && bhSurf33.indexOf('function surfSlabSameSlab(') >= 0 && bhSurf33.indexOf('function surfSlabDifferentSlab(') >= 0, 'item 4: the same-slab question and both of its answers exist');
ok(bhFnSrc(bhSurf33, 'surfSlabOpen').indexOf('surfSlabRestoredSet = surfSlabPoints.length >= 6') >= 0, 'item 4: wizard open arms the question only for a COMPLETE restored set');
const bhSvg33 = bhFnSrc(bhSurf33, 'surfSlabSvgPoints');
ok(bhSvg33.indexOf('</b> set: <input') >= 0 && bhSvg33.indexOf('Corner X/Y set positions') >= 0, 'item 5: the corner boxes read as SET positions in the capture diagram');
ok(bhFnSrc(bhSurf33, 'surfSlabSvgQuad').indexOf("font-size='15' font-weight='bold'") >= 0, 'item 5: the quadrilateral outside labels are enlarged to match');

// -- Item 1 functional: the jump block, driven against stub
// worlds (splash element, dialog list, status, prompt flags).
function bhJumpWorld(o) {
  const doc = {
    getElementById: function(id) { return id === 'splash' ? o.splash : null; },
    querySelectorAll: function(sel) { return sel === '.dialog' ? o.dialogs : []; }
  };
  const timers = [];
  global.laststatus = o.status;
  global.resumePromptShown = !!o.shown;
  global.resumePromptDismissed = !!o.dismissed;
  if (o.wizard === 'missing') { delete global.populateSurfaceToolForm; }
  else { global.populateSurfaceToolForm = o.wizard; }
  global.printLog = function() {};
  const factory = new Function('document', 'window', 'setTimeout',
    bhJumpBlock + '\nreturn { poll: sblStartJumpPoll, state: function() { return sblStartJumpState; } };');
  return factory(doc, {}, function(fn, ms) { timers.push(fn); return timers.length; });
}
function bhCounter() { let n = 0; return { fn: function() { n++; }, n: function() { return n; } }; }
const bhRealNow = Date.now;
let bhNow = 1700000000000;
Date.now = function() { return bhNow; };
try {
  const bhCleanStatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } };
  const cA = bhCounter();
  const wA = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: bhCleanStatus, wizard: cA.fn });
  wA.poll();
  ok(cA.n() === 1 && wA.state() === 'fired', 'jump (a): a clean start fires the wizard entry exactly once');
  wA.poll();
  ok(cA.n() === 1, 'jump (a): later polls never fire it again');
  const cB = bhCounter();
  const splashB = { style: { display: '' } };
  const wB = bhJumpWorld({ splash: splashB, dialogs: [], status: bhCleanStatus, wizard: cB.fn });
  wB.poll();
  ok(cB.n() === 0, 'jump (b): while the splash is up, no jump');
  splashB.style.display = 'none';
  wB.poll();
  ok(cB.n() === 1, 'jump (b): once the splash is gone, the jump fires');
  const candStatus = { comms: { connectionStatus: 2, resumeRecovery: { fileName: 'banked.gcode' }, resumeRecoveryList: [{ fileName: 'banked.gcode' }] }, machine: { modals: { homedRecently: true } } };
  const cC = bhCounter();
  const dlgC = [{ style: {} }];
  const wC = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: dlgC, status: candStatus, shown: true, wizard: cC.fn });
  wC.poll();
  ok(cC.n() === 0, 'jump (c): the recovery prompt on screen pre-empts the jump');
  dlgC.length = 0;
  wC.poll();
  ok(cC.n() === 1, 'jump (c): after the prompt is handled (Keep it), the jump lands in the wizard');
  const cD = bhCounter();
  const wD = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: candStatus, shown: true, dismissed: true, wizard: cD.fn });
  wD.poll();
  ok(cD.n() === 1, 'jump (d): a dismissed recovery prompt lets the jump fire');
  const cE = bhCounter();
  const wE = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: candStatus, wizard: cE.fn });
  wE.poll();
  ok(cE.n() === 0, 'jump (e): a due-but-unshown recovery prompt holds the jump');
  bhNow += 13000;
  wE.poll();
  ok(cE.n() === 1, 'jump (e): after the grace period the jump proceeds -- the prompt machinery itself is untouched');
  bhNow = 1700000000000;
  const cF = bhCounter();
  const jobStatus = { comms: { connectionStatus: 3, resumeRecovery: null, resumeRecoveryList: [] } };
  const wF = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: jobStatus, wizard: cF.fn });
  wF.poll();
  ok(cF.n() === 0 && wF.state() === 'down', 'jump (f): a job running stands the jump down for this run');
  jobStatus.comms.connectionStatus = 2;
  wF.poll();
  ok(cF.n() === 0, 'jump (f): the stand-down is permanent -- no late jump after the job');
  const cG = bhCounter();
  const wG = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: { comms: { connectionStatus: 4, resumeRecovery: null, resumeRecoveryList: [] } }, wizard: cG.fn });
  wG.poll();
  ok(cG.n() === 0 && wG.state() === 'down', 'jump (g): a paused job stands the jump down too');
  let bhThrew = false;
  const wH = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: bhCleanStatus, wizard: 'missing' });
  try { wH.poll(); } catch (bhErrH) { bhThrew = true; }
  ok(!bhThrew && wH.state() === 'fired', 'jump (h): wizard entry unavailable -- no crash, the main screen stands (graceful fallback)');
  bhThrew = false;
  const wI = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: bhCleanStatus, wizard: function() { throw new Error('boom'); } });
  try { wI.poll(); } catch (bhErrI) { bhThrew = true; }
  ok(!bhThrew && wI.state() === 'fired', 'jump (i): a wizard entry that throws is caught -- the main screen stands');
  const cJ = bhCounter();
  const wJ = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: undefined, wizard: cJ.fn });
  wJ.poll();
  ok(cJ.n() === 0 && wJ.state() === 'waiting', 'jump (j): no status yet -- the jump waits');
  global.laststatus = bhCleanStatus;
  wJ.poll();
  ok(cJ.n() === 1, 'jump (j): once status flows, the jump fires');
  const cK = bhCounter();
  const dlgK = [{ style: {} }];
  const wK = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: dlgK, status: bhCleanStatus, wizard: cK.fn });
  wK.poll();
  ok(cK.n() === 0, 'jump (k): any open dialog holds the jump');
  dlgK.length = 0;
  wK.poll();
  ok(cK.n() === 1, 'jump (k): once the screen is clear, the jump fires');
} finally {
  Date.now = bhRealNow;
}
delete global.laststatus;
delete global.populateSurfaceToolForm;
delete global.resumePromptShown;
delete global.resumePromptDismissed;
delete global.printLog;

// -- Item 2 functional: the drag block against stub elements.
function bhEl(classes, tag, parent, rect) {
  return {
    classList: { contains: function(c) { return classes.indexOf(c) >= 0; } },
    tagName: tag || 'DIV',
    parentNode: parent || null,
    style: {},
    offsetWidth: rect ? rect.w : 0,
    offsetHeight: rect ? rect.h : 0,
    getBoundingClientRect: rect ? function() { return { left: rect.l, top: rect.t, width: rect.w, height: rect.h }; } : undefined
  };
}
const bhListeners = {};
const bhDragDoc = {
  addEventListener: function(t, fn) { bhListeners[t] = fn; },
  createElement: function() { return { textContent: '' }; },
  head: { appendChild: function() {} },
  documentElement: { appendChild: function() {} }
};
const bhDragFactory = new Function('document', 'window', bhDragBlock + '\nreturn { clamp: sblDragClamp, titleOf: sblDragTitleOf, drag: function() { return sblDrag; } };');
const bhDrag = bhDragFactory(bhDragDoc, { innerWidth: 1920, innerHeight: 1080 });
const bhDlg = bhEl(['dialog'], 'DIV', null, { l: 100, t: 50, w: 480, h: 300 });
const bhTitle = bhEl(['dialog-title'], 'DIV', bhDlg);
const bhTitleKid = bhEl([], 'SPAN', bhTitle);
const bhContent = bhEl(['dialog-content'], 'DIV', bhDlg);
ok(bhDrag.titleOf(bhTitleKid) === bhTitle, 'drag: a press on the title (or its contents) finds the title bar');
ok(bhDrag.titleOf(bhContent) === null, 'drag: a press in the dialog content is not a title press');
const bhC1 = bhDrag.clamp(100, 100, 480, 300, 1920, 1080);
ok(bhC1.left === 100 && bhC1.top === 100, 'drag clamp: an in-viewport position passes through unchanged');
ok(bhDrag.clamp(5000, 100, 480, 300, 1920, 1080).left === 1856, 'drag clamp: the right edge keeps 64px on screen');
ok(bhDrag.clamp(-5000, 100, 480, 300, 1920, 1080).left === -416, 'drag clamp: the left edge keeps 64px on screen');
ok(bhDrag.clamp(100, -50, 480, 300, 1920, 1080).top === 0, 'drag clamp: the title can never go above the top edge');
ok(bhDrag.clamp(100, 5000, 480, 300, 1920, 1080).top === 1016, 'drag clamp: the bottom keeps 64px on screen');
function bhEv(x, y, target, btn) { return { target: target, clientX: x, clientY: y, button: btn || 0, preventDefault: function() {} }; }
bhListeners.pointerdown(bhEv(150, 75, bhTitleKid));
ok(bhDlg.style.left === '100px' && bhDlg.style.top === '50px', 'drag: the press pins the dialog at its current position');
bhListeners.pointermove(bhEv(400, 300, bhTitleKid));
ok(bhDlg.style.left === '350px' && bhDlg.style.top === '275px', 'drag: the dialog follows the pointer by the grab offset');
bhListeners.pointermove(bhEv(5000, 5000, bhTitleKid));
ok(bhDlg.style.left === '1856px' && bhDlg.style.top === '1016px', 'drag: a fling to the corner clamps at the viewport edges');
ok(bhDlg.style.width === '480px' && bhDlg.style.height === '300px', 'drag (v3.5.5, FLIPPED from v3.2.1): a drag now WRITES width/height once at drag start -- pinned to the size the dialog already has (480x300 here), so the px left/top rewrite can never collapse a CSS-sized dialog (the 17-37-50 video resize, ~1:02 in)');
bhListeners.pointerup(bhEv(5000, 5000, bhTitleKid));
bhListeners.pointermove(bhEv(600, 600, bhTitleKid));
ok(bhDlg.style.left === '1856px' && bhDlg.style.top === '1016px', 'drag: after release the dialog stays where it was dropped');
const bhDlg2 = bhEl(['dialog'], 'DIV', null, { l: 10, t: 10, w: 300, h: 200 });
const bhTitle2 = bhEl(['dialog-title'], 'DIV', bhDlg2);
const bhContent2 = bhEl(['dialog-content'], 'DIV', bhDlg2);
bhListeners.pointerdown(bhEv(20, 20, bhContent2));
ok(bhDrag.drag() === null, 'drag: a press in the dialog content starts no drag (controls keep their presses)');
bhListeners.pointerdown(bhEv(20, 20, bhEl([], 'BUTTON', bhTitle2)));
ok(bhDrag.drag() === null, 'drag: a press on a control inside the title starts no drag');
bhListeners.pointerdown(bhEv(20, 20, bhTitle2, 2));
ok(bhDrag.drag() === null, 'drag: a right-button press starts no drag');

// -- Items 3-5 functional: the wizard sim (BC's world, with
// the Item 4 state declared and the two answers exposed).
function mkBhSim(srcText, store, dropWrites) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) {
        if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; }
        fields[sel] = String(v); return this;
      },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { if (dropWrites && (k === 'surfSlabPoints' || k === 'lastSurfacingTool' || k === 'surfCupHeights')) { return; } store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabRestoredSet = false; var surfSlabSlabAsked = false;',
    'var surfSlabSaveFailed = false; var surfCupSaveFailed = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const bhNames = bbNames.concat(['surfSlabSameSlab', 'surfSlabDifferentSlab', 'surfSlabZeroUseStored']).filter(function(n, i, a) { return a.indexOf(n) === i; });
  const body = bhNames.map(function(n) { return bcFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openSlab: surfSlabOpen, zeroUseStored: surfSlabZeroUseStored, sameSlab: surfSlabSameSlab, differentSlab: surfSlabDifferentSlab, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, points: function() { return surfSlabPoints; }, setUnits: function(u) { surfCurrentUnits = u; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, sent: sent,
    slabBody: function() { return htmls['#surfSlabBody'] || ''; } };
}
const bhPts6 = [[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; });
const bhStoreQ = { surfSlabPoints: JSON.stringify(bhPts6), surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) };
const bhQ = mkBhSim(bhSurf33, bhStoreQ, false);
bhQ.api.populate();
bhQ.api.openSlab();
ok(bhQ.slabBody().indexOf('Has the bit been changed?') >= 0, 'item 4: the bit question still comes first on a stored-zero open');
bhQ.api.zeroUseStored();
ok(bhQ.slabBody().indexOf('Is this the same slab?') >= 0 && bhQ.slabBody().indexOf('All six heights captured') < 0, 'item 4: a complete restored set asks SAME SLAB before the review');
bhQ.api.sameSlab();
const bhRev = bhQ.slabBody();
ok(bhRev.indexOf('All six heights captured') >= 0 && bhRev.indexOf('Is this the same slab?') < 0, 'item 4: YES proceeds to the review -- and the question does not repeat');
ok(bhCount(bhRev, "fill='#2e9e4f'") === 6 && bhCount(bhRev, "fill='#d40000'") === 0, 'item 3: the review diagram shows all six circles GREEN and no red');
ok(bhRev.indexOf("id='surfSlabCnrX1'") >= 0 && bhRev.indexOf("id='surfSlabPt0X'") >= 0 && bhRev.indexOf("id='surfSlabCnrX1'") < bhRev.indexOf("id='surfSlabPt0X'"), 'item 3: the capture diagram sits ABOVE the editable grid on the review');
ok(bhRev.indexOf('</b> set:') >= 0, 'item 5: the review diagram carries the SET-position labels too');
bhQ.api.openSlab();
ok(bhQ.slabBody().indexOf('Has the bit been changed?') >= 0, 'item 4: a fresh open replays the zero gate as always');
bhQ.api.zeroUseStored();
ok(bhQ.slabBody().indexOf('Is this the same slab?') >= 0, 'item 4: the question fires once per wizard open -- a reopen asks again');
const bhStoreD = { surfSlabPoints: JSON.stringify(bhPts6), surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) };
const bhD = mkBhSim(bhSurf33, bhStoreD, false);
bhD.api.populate();
bhD.api.openSlab();
bhD.api.zeroUseStored();
bhD.api.differentSlab();
ok(bhD.api.points().length === 0 && bhStoreD['surfSlabPoints'] === '[]', 'item 4: NO clears the restored set -- and the clear is saved');
const bhCap = bhD.slabBody();
ok(bhCap.indexOf('Point <b>1 of 6</b>') >= 0 && bhCount(bhCap, "fill='#d40000'") === 1, 'item 4: NO lands on the capture screen with point 1 standing RED');
const bhStoreP = { surfSlabPoints: JSON.stringify(bhPts6.slice(0, 3)), surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) };
const bhP = mkBhSim(bhSurf33, bhStoreP, false);
bhP.api.populate();
bhP.api.openSlab();
bhP.api.zeroUseStored();
ok(bhP.slabBody().indexOf('Is this the same slab?') < 0 && bhP.slabBody().indexOf('Point <b>4 of 6</b>') >= 0, 'item 4: a PARTIAL restored set asks nothing -- it resumes at the first missing point');
const bhSvgP = bhP.api.svgPoints();
['X1', 'X2', 'X3', 'X4', 'Y1', 'Y2', 'Y3', 'Y4'].forEach(function(nm) {
  ok(bhSvgP.indexOf('>' + nm + '</b> set:') >= 0, 'item 5: the capture diagram marks ' + nm + ' as that corner\'s SET position, in bold');
});
const bhQuad6 = bhQ.api.svgQuad();
['X1', 'X2', 'X3', 'X4', 'Y1', 'Y2', 'Y3', 'Y4'].forEach(function(nm) {
  ok(bhQuad6.indexOf('>' + nm + ' ') >= 0, 'item 5: the quadrilateral renders ' + nm + ' as a visible text element');
});
delete global.laststatus;

// ---------------------------------------------------------------- BI
section('BI. v3.2.2: HALF-CUTTER COMPENSATION + DIMENSION-TO (anchored at true 0,0, actual quad) + COUNTER-OFFER REFUSAL + STORED DIMENSIONED 0,0 (surfacing-v37)');
const biSurf34 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
const biSurf33 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v33.js'), 'utf8');
function biFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function biCount(hay, needle) { return hay.split(needle).length - 1; }
function biNear(a, b, tol) { return Math.abs(a - b) <= tol; }
// -- statics: the pass math the ruling said to leave
// alone is byte-identical; the slab generator is the one
// function that changed.
['createSurfaceGcode', 'surfSlabQuad', 'surfSlabCorners', 'surfSlabRegion', 'surfSlabInsetQuad'].forEach(function(fn) {
  ok(biFnSrc(biSurf34, fn) === biFnSrc(biSurf33, fn), 'statics: ' + fn + ' is BYTE-IDENTICAL v33 -> v34 -- the radius inset and the flat/cup generator operate on the (now true) outline as designed, no double compensation');
});
ok(biFnSrc(biSurf34, 'createSlabFlattenGcode') !== biFnSrc(biSurf33, 'createSlabFlattenGcode'), 'statics: createSlabFlattenGcode is the changed function (sanity)');

// -- the wizard sim (BH's world, plus inputs, logs, and
// the v3.2.2 holders and functions).
function mkBiSim(srcText, store) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfaceSlabTargetX': '0', '#surfaceSlabTargetY': '0', '#surfaceSlabOriginX': '0', '#surfaceSlabOriginY': '0',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  const logs = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) {
        if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; }
        fields[sel] = String(v); return this;
      },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabRestoredSet = false; var surfSlabSlabAsked = false;',
    'var surfSlabSaveFailed = false; var surfCupSaveFailed = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish", "#surfaceSlabTargetX", "#surfaceSlabTargetY", "#surfaceSlabOriginX", "#surfaceSlabOriginY"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const biNames = azNames.concat(baNames).filter(function(n, i, a) { return a.indexOf(n) === i; });
  const body = biNames.map(function(n) { return biFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, gen: createSurfaceGcode, planHtml: surfSlabPlanHtml, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, truePoints: (typeof surfSlabTruePoints === "function") ? surfSlabTruePoints : null, targetRect: (typeof surfSlabTargetRect === "function") ? surfSlabTargetRect : null, storedOriginMm: (typeof surfSlabStoredOriginMm === "function") ? surfSlabStoredOriginMm : null, updateStoredOrigin: (typeof surfSlabUpdateStoredOrigin === "function") ? surfSlabUpdateStoredOrigin : null, targetTyped: (typeof surfSlabTargetTyped === "function") ? surfSlabTargetTyped : null, targetAccept: (typeof surfSlabTargetAccept === "function") ? surfSlabTargetAccept : null, points: function() { return surfSlabPoints; }, setPoints: function(p) { surfSlabPoints = p; }, setUnits: function(u) { surfCurrentUnits = u; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function(m) { logs.push(m); }, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, store: store, logs: logs,
    setInput: function(id, v) { inputs[id] = String(v); },
    gcode: function() { return edVal; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; } };
}
function biSlabFields(S, dia) {
  S.fields['#surfaceUnits'] = 'mm'; S.fields['#surfaceDiameter'] = String(dia); S.fields['#surfaceStepover'] = '40';
  S.fields['#surfaceFeedrate'] = '2500'; S.fields['#surfaceRPM'] = '18000'; S.fields['#surfaceX'] = '610'; S.fields['#surfaceY'] = '610';
  S.fields['#surfaceDirection'] = 'y'; S.fields['#surfaceDepth'] = '2'; S.fields['#surfaceFinalDepth'] = '4';
  S.fields['#surfaceCupMode'] = 'slab'; S.fields['#surfaceSlabSide'] = '1'; S.fields['#surfaceSlabFinish'] = '0';
  S.fields['#surfaceCoolant'] = 'enabled'; S.fields['#surfaceFraming'] = 'enabled';
}
function biPts(list, z) { return list.map(function(p, i) { return { x: p[0], y: p[1], z: Array.isArray(z) ? z[i] : z }; }); }
const biZ = [50.8, 48, 50.8, 50.8, 48, 50.8]; // corners high, end middles low -- there is wood to cut

// -- DENNIS'S TAPER (his example, Dec 13 2026 ~13:57 EST):
// ~20 in wide (X), depth (Y) tapering 13 in at one end to
// 15 in at the other; 1 in bit (25.4 mm). The readings sit
// half a bit (12.7) OUTSIDE the true edges.
const biTaperRead = [[-12.7, 341.696], [-12.7, 165.1], [-12.7, -12.7], [520.7, 395.036], [520.7, 190.5], [520.7, -12.7]];
const biTaperTrue = [[0, 330.2], [0, 165.1], [0, 0], [508, 381], [508, 190.5], [508, 0]];
const biT = mkBiSim(biSurf34, {});
const biTp = biT.api.truePoints(biPts(biTaperRead, biZ), 25.4);
let biCornersOk = true, biMidOk = true;
[0, 2, 3, 5].forEach(function(i) { if (!biNear(biTp[i].x, biTaperTrue[i][0], 0.01) || !biNear(biTp[i].y, biTaperTrue[i][1], 0.01)) { biCornersOk = false; } });
[1, 4].forEach(function(i) { if (!biNear(biTp[i].x, biTaperTrue[i][0], 0.01) || !biNear(biTp[i].y, biTaperTrue[i][1], 1.0)) { biMidOk = false; } });
ok(biCornersOk, 'taper compensation: the four corner readings come out EXACTLY on the true edges -- true slab 508 wide, depth 330.2 at the X=0 end tapering to 381 (20 in wide, 13 -> 15 in deep)');
ok(biMidOk && biTp.every(function(p, i) { return p.z === biZ[i]; }), 'taper compensation: the end middles land on the true edges (X exact; Y within the readings own construction), and Z is copied untouched -- heights carry no flank offset');
// -- the plan reports the true size and the datum corner.
const biP = mkBiSim(biSurf34, {});
biSlabFields(biP, 25.4); biP.api.setPoints(biPts(biTaperRead, biZ));
const biPlan0 = biP.api.planHtml();
ok(biPlan0.indexOf('True size (half-cutter taken out of the readings)') >= 0 && biPlan0.indexOf('true 0,0 at X 508, Y 0') >= 0, 'taper plan: the reported size is the TRUE size and true 0,0 lands on the compensated datum corner (508, 0) -- the front edges max-X end');
// -- dimension-to on the taper: 20 wide x 12 deep FITS.
const biFit = biT.api.targetRect(biTp, 508, 304.8, 25.4);
ok(!!biFit && !biFit.refusal && biNear(biFit.w, 508, 0.01) && biNear(biFit.l, 304.8, 0.01) && biNear(biFit.origin.x, 0, 0.01) && biNear(biFit.origin.y, 0, 0.01), 'dimension-to (taper): 508 wide x 304.8 deep (20 x 12) FITS, anchored at CORNER 1 (0, 0) -- item D as ruled (v3.5.1); the datum corner (508, 0) anchored it before the ruling');
ok(!!biFit && biFit.territory.some(function(v) { return biNear(v.x, 495.3, 0.01) && biNear(v.y, 12.7, 0.01); }) && biFit.territory.some(function(v) { return biNear(v.x, 12.7, 0.01) && biNear(v.y, 292.1, 0.01); }), 'dimension-to (taper): the tool-center territory is the anchored rectangle inset by the bit radius -- (495.3, 12.7) to (12.7, 292.1)');
// -- dimension-to 20 x 14 on the taper: REFUSAL with the
// counter-offer. From corner 1 (v3.5.1, item D as ruled)
// it keeps the WIDTH and maximises the length; from the
// datum corner (v3.5.0 and before) it kept the length.
const biRef = biT.api.targetRect(biTp, 508, 355.6, 25.4);
ok(!!biRef && !!biRef.refusal && !!biRef.best && biRef.best.kept === 'width' && biNear(biRef.best.w, 508, 0.01) && biNear(biRef.best.l, 330.2, 0.01), 'dimension-to refusal (taper): 508 x 355.6 (20 x 14) does not fit the set points -- best make keeps the WIDTH 508 and maximises length to 330.2 (corner 1 own side edge) -- the counter-offer FLIPPED by the item-D ruling (v3.5.1); it kept the length (254.03 x 355.6) in v3.5.0 and before');
// -- generation delta proof: v34(readings) ===
// v33(true points), and differs from v33(readings).
const biGNew = mkBiSim(biSurf34, {}); biSlabFields(biGNew, 25.4); biGNew.api.setPoints(biPts(biTaperRead, biZ)); biGNew.api.gen();
const biGOldT = mkBiSim(biSurf33, {}); biSlabFields(biGOldT, 25.4); biGOldT.api.setPoints(biTp.map(function(p) { return { x: p.x, y: p.y, z: p.z }; })); biGOldT.api.gen();
const biGOldR = mkBiSim(biSurf33, {}); biSlabFields(biGOldR, 25.4); biGOldR.api.setPoints(biPts(biTaperRead, biZ)); biGOldR.api.gen();
ok(typeof biGNew.gcode() === 'string' && biGNew.gcode() === biGOldT.gcode(), 'delta proof: the v3.2.2 job for the readings is BYTE-IDENTICAL to the v3.2.1 job for the true points -- the compensation is the only change');
ok(biGNew.gcode() !== biGOldR.gcode(), 'delta proof: and it DIFFERS from the v3.2.1 job for the raw readings (the uncompensated job)');
// -- generation with the target: the framing pass traces
// the anchored rectangle territory, and the dimensioned
// 0,0 is stored by the build.
const biGT = mkBiSim(biSurf34, {}); biSlabFields(biGT, 25.4); biGT.api.setPoints(biPts(biTaperRead, biZ));
biGT.fields['#surfaceSlabTargetX'] = '508'; biGT.fields['#surfaceSlabTargetY'] = '304.8';
biGT.api.gen();
ok(typeof biGT.gcode() === 'string' && biGT.gcode().length === 8739 && biGT.gcode().indexOf('Dimensioned to 508.00mm wide x 304.80mm deep from true 0,0 at X 0.00, Y 0.00') >= 0 && biGT.gcode().indexOf('G0 X12.700 Y12.700') >= 0 && biGT.gcode().indexOf('G1 X495.300 Y292.100') >= 0, 'dimension-to generation: the job is headed as dimensioned 508 x 304.8 from true 0,0 at X 0.00, Y 0.00 (corner 1), runs 8,739 chars, and the framing pass traces the anchored rectangles territory from corner 1');
ok(biGT.fields['#surfaceSlabOriginX'] === '0' && biGT.fields['#surfaceSlabOriginY'] === '0' && Math.abs(JSON.parse(biGT.store['lastSurfacingTool']).surfaceSlabOriginX - 0) < 1e-9, 'dimension-to generation: the dimensioned 0,0 (0, 0) -- corner 1 -- is written to the holders AND persisted in the form store');
// -- generation refusal: no job, plain words, best make.
const biGR = mkBiSim(biSurf34, {}); biSlabFields(biGR, 25.4); biGR.api.setPoints(biPts(biTaperRead, biZ));
biGR.fields['#surfaceSlabTargetX'] = '508'; biGR.fields['#surfaceSlabTargetY'] = '355.6';
biGR.api.gen();
ok(biGR.gcode() === null && biGR.logs.join(' ').indexOf('will not be sufficient for this piece') >= 0 && biGR.logs.join(' ').indexOf('The best we can make this piece is 508') >= 0, 'dimension-to refusal (generation): NO job is built -- the log says plainly the dimensions will not be sufficient for this piece and names the best make (508mm wide x 330.2mm deep from corner 1 -- the flipped counter-offer)');
// -- the plan carries the same refusal, and accepting the
// best size rebuilds at those numbers.
const biPA = mkBiSim(biSurf34, {}); biSlabFields(biPA, 25.4); biPA.api.setPoints(biPts(biTaperRead, biZ));
biPA.fields['#surfaceSlabTargetX'] = '508'; biPA.fields['#surfaceSlabTargetY'] = '355.6';
const biPlanR = biPA.api.planHtml();
ok(biPlanR.indexOf('will not be sufficient for this piece') >= 0 && biPlanR.indexOf('The best we can make this piece is') >= 0 && biPlanR.indexOf('keeping your width') >= 0 && biPlanR.indexOf('Use the best size') >= 0, 'counter-offer: the review states the refusal, the best make, which dimension was kept, and offers the one-action accept');
biPA.api.targetAccept();
ok(biNear(parseFloat(biPA.fields['#surfaceSlabTargetX']), 508, 0.01) && biNear(parseFloat(biPA.fields['#surfaceSlabTargetY']), 330.2, 0.01), 'counter-offer: accepting sets the targets to the best numbers (508 x 330.2 -- the flipped best make) without retyping');
const biPlanA = biPA.api.planHtml();
ok(biPlanA.indexOf('Dimensioned to') >= 0 && biPlanA.indexOf('will not be sufficient') < 0, 'counter-offer: after accepting, the plan works at the best size -- the refusal is gone');
biPA.api.gen();
ok(typeof biPA.gcode() === 'string' && biPA.gcode().indexOf('Dimensioned to 508') >= 0, 'counter-offer: and the job builds at the accepted best size');

// -- DENNIS'S TRAPEZOID (his sketch, Dec 13 2026 ~14:00
// EST, superseding the earlier figures): ends 12 in and
// 10 in, sides 24 in and 22 in -- a true general
// quadrilateral, nothing parallel or equal. 1 in bit.
const biTrapRead = [[-12.7, 316.8377], [-12.7, 151.1140], [-12.7, -14.6097], [568.4826, 347.9807], [593.5112, 211.0430], [618.5398, 74.1053]];
const biTrapTrue = [[0, 304.8], [0, 152.4], [0, 0], [557.9994, 334.7008], [580.8334, 209.7703], [603.6674, 84.8399]];
const biTr = mkBiSim(biSurf34, {});
const biTrP = biTr.api.truePoints(biPts(biTrapRead, biZ), 25.4);
let biTrapOk = true;
for (let ti = 0; ti < 6; ti++) { if (!biNear(biTrP[ti].x, biTrapTrue[ti][0], 0.05) || !biNear(biTrP[ti].y, biTrapTrue[ti][1], 0.05)) { biTrapOk = false; } }
ok(biTrapOk, 'trapezoid compensation: the outset readings inset back to the sketched quad EXACTLY -- ends 12 and 10, sides 24 and 22 (mm-verified to 0.05)');
const biTrapFit = biTr.api.targetRect(biTrP, 508, 228.6, 25.4);
ok(!!biTrapFit && !biTrapFit.refusal && biNear(biTrapFit.origin.x, 0, 0.05) && biNear(biTrapFit.origin.y, 0, 0.05), 'trapezoid fit: 508 x 228.6 (20 x 9) FITS inside the actual quadrilateral, anchored at CORNER 1 (0, 0) -- item D as ruled (v3.5.1); the datum corner (603.67, 84.84) anchored it before the ruling');
const biTrapRef1 = biTr.api.targetRect(biTrP, 508, 279.4, 25.4);
ok(!!biTrapRef1 && !!biTrapRef1.refusal && !!biTrapRef1.best && biTrapRef1.best.kept === 'length' && biNear(biTrapRef1.best.l, 279.4, 0.01) && biNear(biTrapRef1.best.w, 295, 0.5), 'trapezoid refusal: 508 x 279.4 (20 x 11) does not fit from corner 1 -- best make keeps the LENGTH 279.4 and maximises width to 295 (the back edge, met from corner 1); before the ruling it kept the width (508 x 254)');
const biTrapRef2 = biTr.api.targetRect(biTrP, 635, 228.6, 25.4);
ok(!!biTrapRef2 && !!biTrapRef2.refusal && !!biTrapRef2.best && biTrapRef2.best.kept === 'length' && biNear(biTrapRef2.best.l, 228.6, 0.01) && biNear(biTrapRef2.best.w, 568.46, 1.5), 'trapezoid refusal: 635 x 228.6 (25 x 9) does not fit -- best make keeps the LENGTH 228.6 and maximises width to ~568.5 from corner 1 (the front edge only gives 24 in; 568.1 from the datum corner before the ruling)');

// -- THE STORED DIMENSIONED 0,0 (Dennis, ~14:05 EST:
// "when the piece is dimensional to user spec say 15 x
// 20 rectangle, 0,0 is now recalculate and stored"): a
// true 20 wide x 15 deep rectangle, dimensioned to
// 508 x 381 (20 x 15) -- the origin is recalculated from
// the initial compensated set, stored, and read back by
// a reopen.
const biRectRead = [[-12.7, 393.7], [-12.7, 190.5], [-12.7, -12.7], [520.7, 393.7], [520.7, 190.5], [520.7, -12.7]];
const biStore15 = {};
const biS = mkBiSim(biSurf34, biStore15);
biSlabFields(biS, 25.4); biS.api.setPoints(biPts(biRectRead, biZ));
biS.setInput('surfSlabTargetXIn', '508'); biS.setInput('surfSlabTargetYIn', '381');
biS.api.targetTyped();
const biOrg = biS.api.storedOriginMm();
ok(!!biOrg && biNear(biOrg.x, 0, 0.01) && biNear(biOrg.y, 0, 0.01), 'stored 0,0: dimensioning to 508 x 381 (20 x 15) recalculates 0,0 from the initial compensated coordinates set -- the anchor corner is CORNER 1 (0, 0), item D as ruled (v3.5.1)');
ok(Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginX - 0) < 1e-9 && Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginY - 0) < 1e-9, 'stored 0,0: the recalculated origin is PERSISTED in the form store, the way the points are');
const biPlan15 = biS.api.planHtml();
ok(biPlan15.indexOf('Dimensioned to') >= 0 && biPlan15.indexOf('dimensioned 0,0 stored at X 0, Y 0') >= 0, 'stored 0,0: the plan/report works from the stored dimensioned 0,0 and says so');
const biS2 = mkBiSim(biSurf34, biStore15);
biS2.api.populate();
ok(biS2.fields['#surfaceSlabOriginX'] === '0' && biS2.fields['#surfaceSlabTargetX'] === '20', 'stored 0,0: a simulated REOPEN reads the dimensioned origin and the targets back from the store (the wizard opens in inches, as always -- the corner-1 origin holder reads 0, the 508mm target reads 20)');
const biOrg2 = biS2.api.storedOriginMm();
ok(!!biOrg2 && biNear(biOrg2.x, 0, 0.01) && biNear(biOrg2.y, 0, 0.01), 'stored 0,0: after the reopen the stored origin still reads (0, 0) -- corner 1; resume works from it, not from a re-derivation');

// -- display compensation at the 12.7 bit (the BC walk):
// complete-set corner boxes and the quadrilateral print
// TRUE values.
const biD = mkBiSim(biSurf34, {});
biSlabFields(biD, 12.7);
biD.api.setPoints([[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; }));
const biSvg = biD.api.svgPoints();
ok((biSvg.match(/value='493.65'/g) || []).length === 4 && (biSvg.match(/value='106.35'/g) || []).length === 4, 'display: the complete-set corner boxes print TRUE positions (500 -> 493.65, 100 -> 106.35 at the 12.7 bit)');
ok(biD.api.svgQuad().indexOf('>X1 106.35<') >= 0 && biD.api.svgQuad().indexOf('>Y4 106.35<') >= 0, 'display (v3.5.0 labels): the locked quadrilateral prints the same TRUE corner coordinates under the confirmed corner map (X1 front-left)');

// -- flat and cup generation stay byte-identical to
// v3.2.1 (the ruling touches slab jobs only).
const biFlatNew = mkStageSim(biSurf34, {}, false); azFlatFields(biFlatNew); biFlatNew.api.gen();
const biFlatOld = mkStageSim(biSurf33, {}, false); azFlatFields(biFlatOld); biFlatOld.api.gen();
ok(typeof biFlatNew.gcode() === 'string' && biFlatNew.gcode() === biFlatOld.gcode(), 'flat identity: flat surfacing output is BYTE-IDENTICAL to v3.2.1');
const biCupNew = mkStageSim(biSurf34, {}, false); azCupFields(biCupNew); biCupNew.api.gen();
const biCupOld = mkStageSim(biSurf33, {}, false); azCupFields(biCupOld); biCupOld.api.gen();
ok(typeof biCupNew.gcode() === 'string' && biCupNew.gcode() === biCupOld.gcode(), 'cup identity: cupped-slab output is BYTE-IDENTICAL to v3.2.1');

// ---------------------------------------------------------------- BJ
section('BJ. v3.5.0: THE UNIFIED LOOP WALK supersedes the guided edge walk (its full proof is BM) + THIS IS MY MACHINE + TOOL SETUP, 27 woods (derived feeds, roughing + finishing sheet) (surfacing-v38, main-v42)');
const bjSurf35 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
const bjMain39 = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');
const bjHtml55 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');
function bjFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function bjStepsSrc(text) {
  const start = text.indexOf('var surfSlabLoopSets = [');
  if (start < 0) { return ''; }
  const end = text.indexOf('];', start);
  return text.substring(start, end + 2);
}
const bjBlockStart = bjMain39.indexOf('// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---');
const bjBlockEnd = bjMain39.indexOf('// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----');
ok(bjBlockStart >= 0 && bjBlockEnd > bjBlockStart, 'statics: the profile / tool-setup block is present in main-v42, marked BEGIN/END');
const bjMainBlock = bjMain39.substring(bjBlockStart, bjBlockEnd);

// ---------- the main-program sim (profile + tool setup data) ----------
function mkBjMain(store, docFields, corruptKey) {
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = (k === corruptKey) ? String(v) + 'X' : String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const docStub = { getElementById: function(id) { if (!docFields[id]) { docFields[id] = { value: '', style: {}, innerHTML: '' }; } return docFields[id]; }, activeElement: null };
  const dialogs = [];
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const factory = new Function('localStorage', 'document', 'Metro',
    bjMainBlock + '\nreturn { seed: sblLibSeed, load: sblLibLoad, saveLib: sblLibSave, mLoad: sblMachineLoad, mSave: sblMachineSave, advice: sblLibAdvice, dialFor: sblLibDialFor, chipLoad: sblLibChipLoad, machineOpen: sblMachineOpen, machineSaveDlg: sblMachineSaveFromDialog, toolSetupOpen: sblToolSetupOpen, pickLoad: sblSetupPickLoad, requestWood: (typeof sblLibraryRequestWood === "function") ? sblLibraryRequestWood : null };');
  const api = factory(lsStub, docStub, metroStub);
  return { api: api, store: store, dialogs: dialogs, docFields: docFields };
}
const bjStore1 = {};
const bjM1 = mkBjMain(bjStore1, {}, null);
const bjSeed = bjM1.api.seed();
const bjDw = bjSeed.routers[0];
ok(bjDw.id === 'dewalt-611' && JSON.stringify(bjDw.dial) === JSON.stringify([[1, 16000], [2, 18200], [3, 20400], [4, 22600], [5, 24800], [6, 27000]]), 'seed: the DeWalt 611 is first and its dial table is the FACTORY table (1=16,000 ... 6=27,000)');
ok(bjSeed.routers.length === 6 && bjSeed.bits.length === 4 && bjSeed.woods.length === 27, 'seed: 6 routers/spindles, 4 bits, 27 woods in the setup data (v3.5.0 item E: Purple Heart, African Bubinga, Mahogany + 17 North American natives join the original 7)');
const bjJanka = {}; bjSeed.woods.forEach(function(w) { bjJanka[w.id] = w.janka; });
ok(bjJanka['red-oak'] === 1290 && bjJanka['hard-maple'] === 1450 && bjJanka['white-oak'] === 1360 && bjJanka['black-walnut'] === 1010 && bjJanka['black-cherry'] === 950 && bjJanka['poplar'] === 540 && bjJanka['white-pine'] === 380 && bjJanka['purple-heart'] === 2520 && bjJanka['african-bubinga'] === 1980 && bjJanka['mahogany'] === 800 && bjJanka['osage-orange'] === 2620 && bjJanka['honey-mesquite'] === 2340 && bjJanka['american-persimmon'] === 2300 && bjJanka['shagbark-hickory'] === 1820 && bjJanka['black-locust'] === 1700 && bjJanka['honey-locust'] === 1580 && bjJanka['white-ash'] === 1320 && bjJanka['hackberry'] === 880 && bjJanka['sweetgum'] === 850 && bjJanka['american-elm'] === 830 && bjJanka['sycamore'] === 770 && bjJanka['douglas-fir'] === 660 && bjJanka['sassafras'] === 630 && bjJanka['tulipwood'] === 540 && bjJanka['butternut'] === 490 && bjJanka['basswood'] === 410 && bjJanka['western-red-cedar'] === 350, 'seed: the woods carry their published Janka hardness (USDA Wood Handbook) -- under the hood, where the numbers come from');
ok(bjSeed.bits.every(function(b) { return b.diaMm > 0 && b.flutes > 0 && b.chipRef > 0 && b.rpmTarget > 0; }), 'seed: every bit is a STORED entry with its diameter and flute count (plus chip load and target RPM) -- picked from the list, never re-typed');
ok(bjSeed.driveCaps.belt === 120 && bjSeed.driveCaps.leadscrew === 200 && bjSeed.driveCaps.servo === 300, 'seed: per-drive feed caps -- belt honest, lead screw and servo allowed faster');
const bjLib1 = bjM1.api.load();
ok(!!bjLib1 && bjStore1['sblBitWoodLibrary'] === JSON.stringify(bjLib1), 'setup data: first load seeds and persists');
const bjProf = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' };
ok(bjM1.api.mSave(bjProf) === true && bjStore1['sblMachineProfile'] === JSON.stringify(bjProf), 'profile: the verified save writes the exact bytes');
ok(JSON.stringify(bjM1.api.mLoad()) === JSON.stringify(bjProf), 'profile: saves and reads back byte-identical');
const bjBad = mkBjMain({}, {}, 'sblMachineProfile');
ok(bjBad.api.mSave(bjProf) === false, 'profile: a store that cannot read back what it wrote makes the save report failure (the verified-save pattern)');
// -- Dennis's example, exactly as he said it
const bjAdv = bjM1.api.advice(bjProf, bjLib1, 'upcut-250', 'red-oak');
ok(!!bjAdv && bjAdv.dial === 3 && bjAdv.rpm === 20400, 'example: belt machine + DeWalt 611 + 1/4 upcut + red oak -> dial 3 (20,400 RPM off the factory table)');
ok(!!bjAdv && bjAdv.feedIpm === 80, 'example: ... and feed 80 in/min -- DERIVED: 20,400 RPM x 0.002 chip load x 2 flutes');
ok(!!bjAdv && bjAdv.text.indexOf('dial setting at 3') >= 0 && bjAdv.text.indexOf('80 in/min') >= 0, 'example: the answer is spoken in the user\'s real controls -- a dial setting and a feed rate');
ok(!!bjAdv && !/janka/i.test(bjAdv.text) && bjAdv.text.indexOf('1290') < 0 && !/janka/i.test(bjAdv.sheet) && bjAdv.sheet.indexOf('1290') < 0, 'hardness stays under the hood: neither the spoken answer nor the sheet quotes it');
// -- the sheet: roughing + finishing for the CAM program
ok(!!bjAdv && bjAdv.sheet.indexOf('3D ROUGHING PASS') >= 0 && bjAdv.sheet.indexOf('3D FINISHING PASS') >= 0 && bjAdv.sheet.indexOf('Aspire') >= 0, 'sheet: carries BOTH the 3D roughing and the 3D finishing setup, addressed to the CAM program (Aspire / VCarve / Carveco)');
ok(!!bjAdv && bjAdv.sheet.indexOf('Depth per pass: 0.100 in') >= 0 && Math.abs(bjAdv.passes.roughing.depthMm - 2.54) < 0.01, 'sheet: the roughing entry carries DEPTH PER PASS, derived from bit diameter x hardness x drive (6.35 x 0.5 x 1 x 0.8 belt = 2.54 mm = 0.100 in)');
ok(!!bjAdv && bjAdv.passes.finishing.feedIpm === 50 && bjAdv.passes.finishing.stepoverPct === 10 && bjAdv.sheet.indexOf('Stepover: 10% of bit diameter') >= 0, 'sheet: the finishing entry runs the gentler chip load (50 in/min) and carries the STEPOVER (10% of bit diameter)');
// -- drive type changes the answer
const bjAdvPineBelt = bjM1.api.advice(bjProf, bjLib1, 'upcut-250', 'white-pine');
const bjProfLead = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'leadscrew' };
const bjAdvPineLead = bjM1.api.advice(bjProfLead, bjLib1, 'upcut-250', 'white-pine');
ok(!!bjAdvPineBelt && bjAdvPineBelt.feedIpm === 120 && bjAdvPineBelt.capped === true, 'drive cap: soft pine on a BELT profile is capped at the belt limit (120 in/min)');
ok(!!bjAdvPineLead && bjAdvPineLead.feedIpm === 150, 'drive cap: the same pick on a LEAD SCREW profile returns the lead-screw numbers (150 in/min under its higher cap)');
// -- a spindle hears RPM, not a dial number
const bjProfSpindle = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'spindle-80', drive: 'servo' };
const bjAdvSp = bjM1.api.advice(bjProfSpindle, bjLib1, 'upcut-250', 'red-oak');
ok(!!bjAdvSp && bjAdvSp.dial === null && bjAdvSp.rpm === 20000 && bjAdvSp.text.indexOf('RPM') >= 0 && bjAdvSp.text.indexOf('dial') < 0, 'spindle: the answer is an RPM figure (20,000 RPM), never a dial number');
// -- the feed is derived, not stored per combination
const bjLib2 = JSON.parse(JSON.stringify(bjLib1));
bjLib2.bits.forEach(function(b) { if (b.id === 'upcut-250') { b.chipRef = 0.004; } });
const bjAdvDerived = bjM1.api.advice(bjProfLead, bjLib2, 'upcut-250', 'red-oak');
ok(!!bjAdvDerived && bjAdvDerived.feedIpm === 165, 'derived, not stored: doubling the bit\'s stored chip load moves the feed (20,400 x 0.004 x 2 = 165 in/min) -- feed follows RPM x chip load x flutes');
ok(bjM1.api.dialFor(bjDw, 20000) === 3 && bjM1.api.dialFor(bjDw, 26000) === 6 && bjM1.api.dialFor(bjDw, 15000) === 1, 'dial lookup: nearest dial number for the target RPM, clamped at the ends of the table');
ok(bjM1.api.dialFor(bjSeed.routers[1], 20000) === null, 'dial lookup: a router with no published dial table gets NO invented dial -- it is answered in RPM');
bjLib2.bits.forEach(function(b) { if (b.id === 'upcut-250') { b.chipRef = 0.0025; } });
ok(bjM1.api.saveLib(bjLib2) === true && JSON.parse(bjStore1['sblBitWoodLibrary']).bits[0].chipRef === 0.0025, 'setup data: edited numbers save and read back -- every seeded number is editable data, never hard-coded');
// -- the dialogs
function bjDocFields(ids) { const o = {}; ids.forEach(function(id) { o[id] = { value: '', style: {}, innerHTML: '' }; }); return o; }
const bjStore2 = {};
const bjDoc2 = bjDocFields(['sblMchTravelX', 'sblMchTravelY', 'sblMchTravelZ', 'sblMchCutter', 'sblMchDrive', 'sblMchCustomRow', 'sblMchMsg']);
bjDoc2.sblMchTravelX.value = '24'; bjDoc2.sblMchTravelY.value = '36'; bjDoc2.sblMchTravelZ.value = '5'; bjDoc2.sblMchCutter.value = 'dewalt-611'; bjDoc2.sblMchDrive.value = 'leadscrew';
const bjM2 = mkBjMain(bjStore2, bjDoc2, null);
bjM2.api.machineOpen();
ok(bjM2.dialogs.length === 1 && bjM2.dialogs[0].content.indexOf('X max travel') >= 0 && bjM2.dialogs[0].content.indexOf('Y max travel') >= 0 && bjM2.dialogs[0].content.indexOf('Max Z height') >= 0 && bjM2.dialogs[0].content.indexOf('DeWalt 611 (DWP611)') >= 0 && bjM2.dialogs[0].content.indexOf('Drive type') >= 0, 'machine dialog: X max travel, Y max travel, max Z height, the router-or-spindle list (DeWalt 611 first) and drive type -- Dennis\'s fields, exactly');
bjM2.api.machineSaveDlg();
const bjProf2 = bjM2.api.mLoad();
ok(!!bjProf2 && Math.abs(bjProf2.travelX - 609.6) < 0.001 && Math.abs(bjProf2.travelY - 914.4) < 0.001 && bjProf2.cutter === 'dewalt-611' && bjProf2.drive === 'leadscrew', 'machine dialog: saving through the dialog stores the profile (inches in the fields, mm in the record)');
const bjDoc3 = bjDocFields(['sblLibBitSel', 'sblLibWoodSel', 'sblLibDriveSel', 'sblLibSheet', 'sblLibChipIn', 'sblLibRpmTargetIn', 'sblLibFlutesIn', 'sblLibDiaIn', 'sblLibCapIn', 'sblLibMsg']);
bjDoc3.sblLibBitSel.value = 'upcut-250'; bjDoc3.sblLibWoodSel.value = 'red-oak'; bjDoc3.sblLibDriveSel.value = 'belt';
const bjM3 = mkBjMain(bjStore2, bjDoc3, null);
bjM3.api.toolSetupOpen();
ok(bjM3.dialogs.length === 1 && bjM3.dialogs[0].title.indexOf('Tool Setup') >= 0 && bjM3.dialogs[0].content.indexOf('3D roughing and 3D finishing passes') >= 0, 'tool setup dialog: set up the tool -> get the sheet for the roughing and finishing passes');
ok(bjDoc3.sblLibSheet.value.indexOf('3D ROUGHING PASS') >= 0 && bjDoc3.sblLibSheet.value.indexOf('dial setting 3') >= 0 && bjDoc3.sblLibSheet.value.indexOf('Depth per pass') >= 0, 'tool setup dialog: the sheet is written for the saved machine and the current pick');
const bjPick = bjM3.api.pickLoad();
ok(!!bjPick && bjPick.bitId === 'upcut-250' && bjPick.woodId === 'red-oak' && bjPick.drive === 'belt', 'saved setup: the last setup (bit, wood, drive) is remembered and restored');
ok(bjHtml55.indexOf('onclick="sblMachineOpen();"') >= 0 && bjHtml55.indexOf('This Is My Machine') >= 0, 'statics: the Tools menu carries This Is My Machine');
ok(bjHtml55.indexOf('onclick="sblToolSetupOpen();"') >= 0 && bjHtml55.indexOf('> Tool Setup<') >= 0, 'statics: the Tools menu carries the Tool Setup');

// ---------- the surfacing sim (guided walk + wizard pick) ----------
function mkBjSim(srcText, store, withMain) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfaceSlabTargetX': '', '#surfaceSlabTargetY': '', '#surfaceSlabOriginX': '', '#surfaceSlabOriginY': '',
    '#surfStage2CupFinish': '', '#surfLibBit': '', '#surfLibWood': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) { if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; } fields[sel] = String(v); return this; },
      html: function(h) { if (typeof h === 'undefined') { return htmls[sel] || ''; } htmls[sel] = h; return this; },
      text: function() { return this; }, prop: function() { return false; }, toggle: function() { return this; },
      on: function() { return this; }, find: function() { return this; }, filter: function() { return this; },
      not: function() { return this; }, each: function() { return this; }, closest: function() { return null; },
      empty: function() { return this; }, append: function() { return this; }, remove: function() { return this; },
      addClass: function() { return this; }, removeClass: function() { return this; }, attr: function() { return ''; }, css: function() { return this; }
    };
  }
  function $(sel) { return jqObj(sel); }
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabLoopStep = 0;',
    'var surfSlabLoopLanded = {};',
    'var surfSlabLoopDroPrior = null;',
    bjStepsSrc(srcText),
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabRestoredSet = false; var surfSlabSlabAsked = false;',
    'var surfSlabSaveFailed = false; var surfCupSaveFailed = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const names = azNames.concat(baNames).filter(function(n, i, a) { return a.indexOf(n) === i; });
  const body = (withMain ? bjMainBlock + '\n' : '') + names.map(function(n) { return bjFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, render: surfSlabRender, capture: surfSlabCapture, editCorner: surfSlabEditCorner, addCircleZ: surfSlabAddCircleZ, addTyped: surfSlabAddTyped, svgPoints: surfSlabSvgPoints, gen: createSurfaceGcode, layout: surfSlabLayoutPoint, target: surfSlabCornerTarget, loopStart: surfSlabLoopStart, loopSet: surfSlabLoopSet, loopBack: surfSlabLoopBack, loopStop: surfSlabLoopStop, loopPanel: surfSlabLoopPanelHtml, boxSet: (typeof surfSlabBoxSet === "function") ? surfSlabBoxSet : null, boxPanel: (typeof surfSlabBoxPanelHtml === "function") ? surfSlabBoxPanelHtml : null, pointTarget: surfSlabPointTarget, cornerOf: surfSlabCornerOf, setProfile: surfSlabSetProfile, rows: surfSlabRows, libFill: (typeof surfLibFill === "function") ? surfLibFill : null, libAsk: (typeof surfLibAsk === "function") ? surfLibAsk : null, loopStep: function() { return surfSlabLoopStep; }, loopLanded: function() { return surfSlabLoopLanded; }, cornerEdits: function() { return surfSlabCornerEdits; }, points: function() { return surfSlabPoints; }, setPoints: function(p) { surfSlabPoints = p; }, setUnits: function(u) { surfCurrentUnits = u; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, htmls: htmls, sent: sent, dialogs: dialogs, job: function() { return edVal; },
    setPos: function(x, y, z) { statusObj.machine.position.work.x = x; statusObj.machine.position.work.y = y; statusObj.machine.position.work.z = z; },
    setConn: function(n) { statusObj.comms.connectionStatus = n; },
    setInput: function(id, v) { inputs[id] = v; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; },
    slabMsg: function() { return htmls['#surfSlabMsg'] || ''; } };
}
function bjSetupGuide(S) {
  S.api.populate(); S.api.setUnits('mm');
  S.fields['#surfaceDiameter'] = '25.4'; S.fields['#surfaceX'] = '533.4'; S.fields['#surfaceY'] = '407.7';
  S.fields['#surfaceDirection'] = 'y'; S.fields['#surfaceCupMode'] = 'slab'; S.fields['#surfaceSlabFinish'] = '0';
  S.api.openSlab(); S.api.slabZeroAlready();
}
// -- v3.5.0: the split guided walk is SUPERSEDED by the
// unified loop (section BM carries its full proof). What
// BJ still proves here: the loop is the capture screen's
// offered path, the old guide is gone from the source
// (no competing guided flow), and the first set offered
// is corner 1's Y1 (item J: points, not edges).
ok(bjSurf35.indexOf('function surfSlabGuideSet(') < 0 && bjSurf35.indexOf('surfSlabGuideSteps') < 0 && bjSurf35.indexOf('surfSlabGuideStart') < 0, 'loop: the old edge guide is gone from the source -- one guided flow only');
ok(bjSurf35.indexOf('function surfSlabLoopSet(') >= 0 && bjSurf35.indexOf('var surfSlabLoopSets = [') >= 0, 'loop: the unified loop walk is in the source');
const bjL = mkBjSim(bjSurf35, {}, false);
bjSetupGuide(bjL);
ok(bjL.slabBody().indexOf('Walk me around the slab') >= 0 && bjL.slabBody().indexOf('surfSlabLoopStart()') >= 0, 'loop: the capture screen offers the one walk around the slab');
ok(bjL.slabBody().indexOf('Walk me through the edges') < 0 && bjL.slabBody().indexOf('Set this edge') < 0, 'loop (item J): no edge-step staging anywhere on the capture screen');
bjL.api.loopStart();
ok(bjL.api.loopStep() === 1 && bjL.slabBody().indexOf('Set Y1') >= 0 && bjL.slabBody().indexOf('FRONT-LEFT') >= 0, 'loop (item J): the walk opens at corner 1 (front-left) and the first set offered is Y1');
ok(bjL.api.svgPoints().indexOf("data-loop-active='Y1'") >= 0, 'loop: the diagram marks the active set (Y1) while its step is up');
bjL.api.loopStop();
ok(bjL.api.loopStep() === 0, 'loop: Stop puts the walk away');

// -- Dennis's OBS video items (recorded Dec 13 2026 13:21 EST on v3.2.0; folded in as acceptance checks ~14:39 EST)
const bjV = mkBjSim(bjSurf35, {}, false);
bjSetupGuide(bjV);
bjV.api.setPoints([{ x: 505.46, y: -12.7, z: 25 }, { x: 254, y: -12.7, z: 20 }, { x: -12.7, y: -12.7, z: 25 }, { x: 508, y: 330.2, z: 25 }, { x: 254, y: 330.2, z: 20 }, { x: -12.7, y: 330.2, z: 25 }]);
const bjSvgV = bjV.api.svgPoints();
ok(['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6'].every(function(z) { return bjSvgV.indexOf('>' + z + '</text>') >= 0; }), 'video item 1: the capture diagram in the review labels the six height points Z1-Z6');
ok(bjSvgV.indexOf('>1</text>') < 0 && bjSvgV.indexOf('>6</text>') < 0, 'video item 1: no bare numbers on the height points -- X1-X4 / Y1-Y4 stay outside, as designed');
const bjRows = bjV.api.rows();
ok(['X1 · Y1 · Z1', 'Z2', 'X4 · Y4 · Z3', 'X3 · Y3 · Z4', 'Z5', 'X2 · Y2 · Z6'].every(function(z) { return bjRows.indexOf('<b>' + z + '</b>') >= 0; }), 'video item 1 (v3.5.5, superseded by the 17-37-50 video): the review grid heads its point columns with each point own readings, named by surfSlabCornerOf -- under this grain-Y grid point 3 sits at the front-right (corner 4) and point 6 at the back-left (corner 2); under grain-X (BS) they read X2 Y2 Z3 and X4 Y4 Z6, as dictated');
ok(bjRows.indexOf("value='505.46'") >= 0 && bjRows.indexOf("value='-12.7'") >= 0 && bjRows.indexOf("value='330.2'") >= 0, 'video item 2: the review grid carries full values at full precision (505.46, -12.7, 330.2 -- nothing cut off)');
ok((bjRows.split('width:104px').length - 1) === 18, 'video item 2 (v3.4.1): every review grid input is widened to 104px so a 7-character value renders in full (was 96px -- the v3.4.0 video still clipped 19.875 / 16.982)');
bjV.api.setUnits('in');
ok(bjV.api.rows().indexOf("value='19.9'") >= 0, 'video item 2: in inches the grid shows 19.9 in full -- the very value the video clipped to 19.');
ok(bjSurf35.indexOf('width:104px; font-size:13px; font-weight:bold') >= 0 && bjSurf35.indexOf('width:84px; font-weight:bold') < 0, 'video item 2 (v3.4.1): the diagram corner set boxes are widened too (104px, was 84px) -- 7-character values in full');
// -- the wizard's Tool Setup pick (integration: real main block + real wizard)
const bjStore3 = { sblMachineProfile: JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' }) };
const bjI = mkBjSim(bjSurf35, bjStore3, true);
bjI.api.populate();
ok((bjI.htmls['#surfLibWood'] || '').indexOf('Red Oak') >= 0 && (bjI.htmls['#surfLibWood'] || '').indexOf('Janka') < 0 && (bjI.htmls['#surfLibWood'] || '').indexOf('1290') < 0, 'wizard pick: the wood list is filled from the setup data -- names only, hardness stays under the hood');
ok((bjI.htmls['#surfLibBit'] || '').indexOf('1/4 in upcut spiral') >= 0, 'wizard pick: the bit list is filled from the stored bits');
bjI.fields['#surfLibBit'] = 'upcut-250'; bjI.fields['#surfLibWood'] = 'red-oak';
bjI.api.libAsk();
ok(bjI.fields['#surfaceFeedrate'] === '80' && bjI.fields['#surfaceRPM'] === '20400', 'wizard pick: Ask fills Feedrate and RPM from the setup for THIS machine (80 in/min -- the wizard opens in inches -- and 20,400 RPM)');
ok((bjI.htmls['#surfLibAnswer'] || '').indexOf('dial setting at 3') >= 0, 'wizard pick: the answer line speaks the dial setting for the user\'s own router');
const bjTpl35 = bjSurf35.substring(bjSurf35.indexOf('var surfacingWizardTemplate = `') + 'var surfacingWizardTemplate = `'.length, bjSurf35.indexOf('`;', bjSurf35.indexOf('var surfacingWizardTemplate = `')));
ok(bjTpl35.indexOf('id="surfLibBit"') >= 0 && bjTpl35.indexOf('id="surfaceFeedrate"') >= 0, 'statics: Stage 1 carries the Tool Setup pick AND the typed Feedrate -- typing was not removed');
delete global.laststatus;


// ---------------------------------------------------------------- BK
section('BK. v3.5.1 (carrying the v3.4.0 tool sheet; the dimensioned piece origin is CORNER 1 as ruled): THE TOOL SHEET -- the plain-language document (wood + machine + bit -> dial/RPM, feed, depth per pass, stepover; roughing + finishing) + the DXF companion (true outline + dimensioned rectangle, origin on the stored 0,0) (main-v46, surfacing-v39)');
const bkMain40 = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');
const bkSurf36 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v39.js'), 'utf8');
const bkSurf35 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v35.js'), 'utf8');
const bkHtml56 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');
function bkFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- the surfacing changes are ADDITIVE ONLY: v36 is v35 plus the
//    tool-sheet block at the end of the file, and the generator
//    itself is byte-identical.
const bkSurf36Base = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v38.js'), 'utf8');
ok(bkFnSrc(bkSurf36, 'surfSlabTruePoints') === bkFnSrc(bkSurf36Base, 'surfSlabTruePoints') && bkFnSrc(bkSurf36, 'surfSlabDatumFrame') === bkFnSrc(bkSurf36Base, 'surfSlabDatumFrame'), 'byte-identity (v3.5.1): the compensation + datum math is byte-identical v38 -> v39 -- v3.5.1 changes ONLY the dimension-to anchor, inside surfSlabTargetRect (item D as ruled; proof in BN)');
ok(bkFnSrc(bkSurf36, 'createSurfaceGcode') === bkFnSrc(bkSurf36Base, 'createSurfaceGcode') && bkFnSrc(bkSurf36, 'createSurfaceGcode').length > 1000, 'byte-identity: createSurfaceGcode is byte-identical v38 -> v39 (the G-code generator is untouched)');
ok(bkFnSrc(bkSurf36, 'surfSlabTargetRect') !== bkFnSrc(bkSurf36Base, 'surfSlabTargetRect') && bkFnSrc(bkSurf36, 'surfSlabTargetRect').length > 1000, 'item D (v3.5.1): surfSlabTargetRect is the ONE geometry function that changes v38 -> v39 -- the corner-1 re-anchor Dennis ruled on; every other geometry function in this section is byte-identical');
// ---------- the surfacing sim (piece data + DXF, pure store + geometry) ----------
const bkSurfNames = ['surfSlabTruePoints', 'surfSlabCorners', 'surfSlabOrderQuad', 'surfSlabInsetQuad', 'surfSlabDatumFrame', 'surfSlabPointInQuad', 'surfSlabMaxT', 'surfSlabTargetRect', 'surfToolSheetStoredPoints', 'surfToolSheetPieceData', 'surfToolSheetDxfNum', 'surfToolSheetDxf'];
ok(bkSurfNames.every(function(n) { return bkFnSrc(bkSurf36, n).length > 0; }), 'statics: every geometry / tool-sheet function the DXF needs is present in surfacing-v38');
const bkSurfBody = bkSurfNames.map(function(n) { return bkFnSrc(bkSurf36, n); }).join('\n');
function mkBkSurf(store) {
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const factory = new Function('localStorage',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";\n' + bkSurfBody + '\nreturn { piece: surfToolSheetPieceData, dxf: surfToolSheetDxf };');
  return factory(lsStub);
}
// ---------- the main sim (profile + library + tool sheet block) ----------
const bkBlockStart = bkMain40.indexOf('// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---');
const bkBlockEndMark = '// --- SBL Tool Sheet (main-v40, v3.4.0, Dec 13 2026) END -----';
const bkBlockEnd = bkMain40.indexOf(bkBlockEndMark);
ok(bkBlockStart >= 0 && bkBlockEnd > bkBlockStart, 'statics: the tool-sheet block is present in main-v42, marked BEGIN/END, right after the v3.3.0 block');
const bkMainBlock = bkMain40.substring(bkBlockStart, bkBlockEnd + bkBlockEndMark.length);
function BkBlob(parts, opts) { this.parts = parts; this.type = opts ? opts.type : ''; }
function mkBkMain(store, surfApi) {
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const docFields = {};
  const docStub = { getElementById: function(id) { if (!docFields[id]) { docFields[id] = { value: '', style: {}, innerHTML: '' }; } return docFields[id]; }, activeElement: null };
  const dialogs = [];
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const printed = { html: '', printed: false };
  const winStub = { open: function() { return { document: { write: function(s) { printed.html += s; }, close: function() {} }, focus: function() {}, print: function() { printed.printed = true; } }; } };
  const saves = [];
  const saveStub = function(blob, name) { saves.push({ blob: blob, name: name }); };
  const factory = new Function('localStorage', 'document', 'Metro', 'window', 'Blob', 'invokeSaveAsDialog', 'surfToolSheetPieceData', 'surfToolSheetDxf',
    bkMainBlock + '\nreturn { text: sblToolSheetText, open: sblToolSheetOpen, setupSheet: sblToolSetupSheet, saveText: sblToolSheetSaveText, saveDxf: sblToolSheetSaveDxf, printSheet: sblToolSheetPrint, pickLoad: sblSetupPickLoad };');
  const api = factory(lsStub, docStub, metroStub, winStub, BkBlob, saveStub,
    surfApi ? surfApi.piece : undefined, surfApi ? surfApi.dxf : undefined);
  return { api: api, dialogs: dialogs, docFields: docFields, saves: saves, printed: printed };
}
// ---------- the stores ----------
// Dennis's taper readings (the v3.2.2 worked example): a 1 in
// bit; true slab 508 wide, depth 330.2 tapering to 381.
const bkReadings = [
  { x: -12.7, y: 341.696, z: 50.8 }, { x: -12.7, y: 165.1, z: 50.8 }, { x: -12.7, y: -12.7, z: 50.8 },
  { x: 520.7, y: 395.036, z: 50.8 }, { x: 520.7, y: 190.5, z: 50.8 }, { x: 520.7, y: -12.7, z: 50.8 }
];
function bkPieceStore(targetY) {
  return {
    surfSlabPoints: JSON.stringify(bkReadings),
    lastSurfacingTool: JSON.stringify({ surfaceDiameter: 25.4, surfaceSlabTargetX: 508, surfaceSlabTargetY: targetY, surfaceSlabOriginX: 508, surfaceSlabOriginY: 0, surfaceSlabFinish: 0 })
  };
}
const bkProfBelt = JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' });
const bkPick = JSON.stringify({ bitId: 'upcut-250', woodId: 'red-oak', drive: 'belt' });
// ---------- piece data: the taper + a 20 x 12 dimension-to ----------
const bkSurfA = mkBkSurf(bkPieceStore(304.8));
const bkPd = bkSurfA.piece();
ok(bkPd.ok === true && bkPd.targetSet === true, 'piece: the stored taper set + a 20 x 12 target gives a dimensioned piece');
ok(Math.abs(bkPd.origin.x - 0) < 0.001 && Math.abs(bkPd.origin.y - 0) < 0.001, 'piece: the dimensioned piece 0,0 is CORNER 1 (0, 0) -- item D as ruled (v3.5.1); everything based off the initial coordinates set');
ok(Math.abs(bkPd.measW - 508) < 0.01 && bkPd.depths.length === 2 && Math.abs(bkPd.depths[0] - 330.2) < 0.01 && Math.abs(bkPd.depths[1] - 381) < 0.01, 'piece: measured true size 508 wide, deep 330.2 at one end and 381 at the other (the taper, honestly)');
ok(Math.abs(bkPd.finW - 508) < 0.01 && Math.abs(bkPd.finL - 304.8) < 0.01, 'piece: the finished size is the dimensioned rectangle, 508 x 304.8');
// ---------- the DXF ----------
const bkDxfRes = bkSurfA.dxf();
ok(bkDxfRes.ok === true && typeof bkDxfRes.dxf === 'string', 'dxf: a dimensioned piece draws');
function bkDxfPairs(dxf) {
  const lines = dxf.split('\r\n');
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) { pairs.push([lines[i].trim(), lines[i + 1].trim()]); }
  return pairs;
}
function bkDxfPolys(dxf) {
  const pairs = bkDxfPairs(dxf);
  const polys = [];
  let cur = null;
  for (let i = 0; i < pairs.length; i++) {
    const c = pairs[i][0], v = pairs[i][1];
    if (c === '0') {
      if (v === 'LWPOLYLINE') { cur = { layer: null, closed: false, verts: [] }; polys.push(cur); }
      else { cur = null; }
      continue;
    }
    if (!cur) { continue; }
    if (c === '8') { cur.layer = v; }
    else if (c === '70') { cur.closed = v === '1'; }
    else if (c === '10') { cur.verts.push([parseFloat(v), 0]); }
    else if (c === '20' && cur.verts.length) { cur.verts[cur.verts.length - 1][1] = parseFloat(v); }
  }
  return polys;
}
function bkVertSet(poly) { return poly.verts.map(function(v) { return (Math.round(v[0] * 100) / 100) + ',' + (Math.round(v[1] * 100) / 100); }).sort().join(' | '); }
const bkPairs = bkDxfPairs(bkDxfRes.dxf);
const bkAcad = bkPairs.filter(function(p) { return p[0] === '1' && p[1] === 'AC1015'; }).length;
const bkInsIdx = bkPairs.findIndex(function(p) { return p[1] === '$INSUNITS'; });
ok(bkAcad === 1 && bkInsIdx >= 0 && bkPairs[bkInsIdx + 1][0] === '70' && bkPairs[bkInsIdx + 1][1] === '4', 'dxf: an R2000 drawing in millimetres ($ACADVER AC1015, $INSUNITS 4) -- the units Aspire / VCarve / Carveco import');
const bkPolys = bkDxfPolys(bkDxfRes.dxf);
const bkOutline = bkPolys.filter(function(p) { return p.layer === 'SLAB-OUTLINE'; })[0];
const bkPiecePoly = bkPolys.filter(function(p) { return p.layer === 'PIECE'; })[0];
ok(!!bkOutline && bkOutline.closed === true && bkVertSet(bkOutline) === '0,0 | 0,330.2 | 508,0 | 508,381', 'dxf: the SLAB-OUTLINE is the TRUE outline as a closed vector, drawn relative to the stored 0,0 -- corner 1, so the outline own corner sits at the drawing origin (v3.5.1)');
ok(!!bkPiecePoly && bkPiecePoly.closed === true && bkPiecePoly.verts[0][0] === 0 && bkPiecePoly.verts[0][1] === 0 && bkVertSet(bkPiecePoly) === '0,0 | 0,304.8 | 508,0 | 508,304.8', 'dxf: the PIECE rectangle is closed, at real size, ANCHORED on the origin -- corner 1 sits at (0,0), so the import lands with its corner at the origin');
ok(bkDxfRes.dxf.indexOf('ORIGIN') >= 0 && bkDxfRes.dxf.trim().endsWith('EOF'), 'dxf: the origin is marked on its own layer and the file ends at EOF');
// ---------- when there is no dimensioned piece, the answer is plain ----------
const bkSurfEmpty = mkBkSurf({});
const bkPdEmpty = bkSurfEmpty.piece();
ok(bkPdEmpty.ok === false && bkPdEmpty.reason.indexOf('No slab has been measured yet') >= 0, 'no piece: the reason is stated plainly, not a silent blank');
ok(bkSurfEmpty.dxf().ok === false, 'no piece: no DXF is drawn');
const bkSurfPartial = mkBkSurf({ surfSlabPoints: JSON.stringify(bkReadings.slice(0, 3)), lastSurfacingTool: JSON.stringify({ surfaceDiameter: 25.4 }) });
ok(bkSurfPartial.piece().ok === false && bkSurfPartial.piece().reason.indexOf('3 of the 6 points') >= 0, 'partial set: the sheet says how far the measuring got (3 of the 6 points)');
const bkSurfRefuse = mkBkSurf(bkPieceStore(355.6));
const bkPdRefuse = bkSurfRefuse.piece();
ok(bkPdRefuse.ok === false && bkPdRefuse.reason.indexOf('will not fit this piece') >= 0 && bkPdRefuse.reason.indexOf('best we can make this piece is 20 in wide and 13 in long') >= 0, 'refusal: a target the set points cannot give refuses the DXF too, WITH the counter-offer -- flipped by the item-D ruling: 20 in wide and 13 in long from corner 1 (10 wide x 14 long from the datum corner before it) (Dennis, ~14:02 EST)');
// ---------- the document: Dennis's worked example, with the piece ----------
const bkStoreA = Object.assign({ sblMachineProfile: bkProfBelt, sblToolSetupPick: bkPick }, bkPieceStore(304.8));
const bkMainA = mkBkMain(bkStoreA, mkBkSurf(bkStoreA));
const bkText = bkMainA.api.text();
ok(bkText.indexOf('dial setting at 3 and your feed rate at 80 in/min') >= 0, 'document: the headline is Dennis\'s sentence -- belt driven machine, DeWalt router, this bit: dial setting at 3, feed rate at 80 in/min');
ok(bkText.indexOf('3D ROUGHING PASS') >= 0 && bkText.indexOf('Depth per pass: 0.100 in (2.5 mm)') >= 0, 'document: the roughing entry carries speed, feed and DEPTH PER PASS');
ok(bkText.indexOf('3D FINISHING PASS') >= 0 && bkText.indexOf('Feed rate: 50 in/min') >= 0 && bkText.indexOf('Stepover: 10% of bit diameter (0.025 in)') >= 0, 'document: the finishing entry carries its gentler feed and the STEPOVER');
ok(bkText.indexOf('Measured true size: 20.00 in wide, 13.00 in deep at one end and 15.00 in at the other') >= 0, 'document: the piece block states the measured TRUE size, taper and all');
ok(bkText.indexOf('Finished size: 20.00 in wide x 12.00 in deep') >= 0 && bkText.indexOf("This piece's 0,0: X 0.0, Y 0.0") >= 0, 'document: the finished size and the stored 0,0 ride on the sheet -- corner 1 (X 0.0, Y 0.0) since the v3.5.1 ruling');
ok(!/janka/i.test(bkText) && bkText.indexOf('1290') < 0, 'document: the hardness is NEVER quoted -- it does its figuring under the hood (Dennis, ~14:25 EST)');
// ---------- the document without a piece / without a profile ----------
const bkStoreB = { sblMachineProfile: bkProfBelt, sblToolSetupPick: bkPick };
const bkTextB = mkBkMain(bkStoreB, mkBkSurf(bkStoreB)).api.text();
ok(bkTextB.indexOf('dial setting at 3') >= 0 && bkTextB.indexOf('No slab has been measured yet') >= 0, 'document: no piece yet -- the setup numbers still print, and the piece block says why, plainly');
const bkStoreC = { sblMachineProfile: JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'spindle-80', drive: 'servo' }), sblToolSetupPick: bkPick };
const bkTextC = mkBkMain(bkStoreC, mkBkSurf(bkStoreC)).api.text();
ok(bkTextC.indexOf('20,000 RPM') >= 0 && bkTextC.indexOf('dial setting') < 0, 'document: a spindle is answered in RPM (20,000 RPM), never a dial number');
const bkTextD = mkBkMain({}, mkBkSurf({})).api.text();
ok(bkTextD.indexOf('No machine profile yet') >= 0 && bkTextD.indexOf('Bit: 1/4 in upcut spiral') >= 0, 'document: no profile yet -- the sheet says so plainly and still names the stored bit it would use');
// ---------- the dialog, the saves, the print ----------
const bkMainDlg = mkBkMain(bkStoreA, mkBkSurf(bkStoreA));
bkMainDlg.api.open();
ok(bkMainDlg.dialogs.length === 1 && bkMainDlg.dialogs[0].title.indexOf('Tool Sheet') >= 0, 'dialog: the Tool Sheet opens from the menu');
ok(bkMainDlg.dialogs[0].content.indexOf('Save DXF (.dxf)</button>') >= 0 && bkMainDlg.dialogs[0].content.indexOf('disabled') < 0, 'dialog: with a dimensioned piece on record, the DXF button is live');
ok((bkMainDlg.docFields['sblTsText'].value || '').indexOf('SBL MISSION CONTROL - TOOL SHEET') >= 0, 'dialog: the document is written into the sheet view');
const bkMainDlgB = mkBkMain(bkStoreB, mkBkSurf(bkStoreB));
bkMainDlgB.api.open();
ok(bkMainDlgB.dialogs[0].content.indexOf('disabled') >= 0 && bkMainDlgB.dialogs[0].content.indexOf('No DXF yet:') >= 0, 'dialog: with NO dimensioned piece, the DXF button is greyed WITH the plain reason under it');
bkMainDlg.api.saveText();
ok(bkMainDlg.saves.length === 1 && bkMainDlg.saves[0].name === 'tool-sheet.txt' && bkMainDlg.saves[0].blob.parts[0].indexOf('TOOL SHEET') >= 0, 'save: the document saves as tool-sheet.txt through the program\'s own save path');
bkMainDlg.api.saveDxf();
ok(bkMainDlg.saves.length === 2 && bkMainDlg.saves[1].name === 'tool-sheet.dxf' && bkMainDlg.saves[1].blob.parts[0].indexOf('SLAB-OUTLINE') >= 0, 'save: the DXF saves as tool-sheet.dxf, outline inside');
bkMainDlg.api.printSheet();
ok(bkMainDlg.printed.printed === true && bkMainDlg.printed.html.indexOf('TOOL SHEET') >= 0, 'print: the sheet prints from a clean print window');
// ---------- from the Tool Setup dialog: the sheet follows the pick on screen ----------
const bkStoreE = { sblMachineProfile: bkProfBelt };
const bkMainE = mkBkMain(bkStoreE, mkBkSurf(bkStoreE));
bkMainE.docFields['sblLibBitSel'] = { value: 'downcut-125', style: {}, innerHTML: '' };
bkMainE.docFields['sblLibWoodSel'] = { value: 'black-walnut', style: {}, innerHTML: '' };
bkMainE.docFields['sblLibDriveSel'] = { value: 'belt', style: {}, innerHTML: '' };
bkMainE.api.setupSheet();
const bkPickE = bkMainE.api.pickLoad();
ok(!!bkPickE && bkPickE.bitId === 'downcut-125' && bkPickE.woodId === 'black-walnut' && bkMainE.dialogs.length === 1, 'tool setup handoff: Make my tool sheet stores the pick on screen and opens the sheet on it');
ok((bkMainE.docFields['sblTsText'].value || '').indexOf('Black Walnut') >= 0, 'tool setup handoff: the sheet is written for the bit and wood on screen');
// ---------- statics ----------
ok(bkHtml56.indexOf('onclick="sblToolSheetOpen();"') >= 0 && bkHtml56.indexOf('> Tool Sheet<') >= 0, 'statics: the Tools menu carries the Tool Sheet');
ok(bkMain40.indexOf('Make my tool sheet') >= 0 && bkMain40.indexOf("onclick='sblToolSetupSheet()'") >= 0, 'statics: the Tool Setup dialog carries Make my tool sheet');
delete global.laststatus;


// ---------------------------------------------------------------- BL
section('BL. v3.5.0: THE VIDEO FIXES CARRIED INTO THE LOOP -- machine Save feedback + controller prefill, minimizable dialogs docked at the bottom (main-v42); capture layout, loop-walk tidy + continuous-jog safety at every loop Set (surfacing-v38)');
const blMain41 = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');
const blSurf37 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v38.js'), 'utf8');
const blSurf36 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v36.js'), 'utf8');
function blFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// ---- no cutting math moved ---------------------------------------------
ok(blFnSrc(blSurf37, 'createSurfaceGcode') === blFnSrc(blSurf36, 'createSurfaceGcode') && blFnSrc(blSurf37, 'createSurfaceGcode').length > 1000, 'no cutting math: createSurfaceGcode is byte-identical v36 -> v37');
ok(blFnSrc(blSurf37, 'createSlabFlattenGcode') === blFnSrc(blSurf36, 'createSlabFlattenGcode') && blFnSrc(blSurf37, 'createSlabFlattenGcode').length > 100, 'no cutting math: createSlabFlattenGcode is byte-identical v36 -> v37');
ok(['surfSlabTruePoints', 'surfSlabCorners', 'surfSlabOrderQuad', 'surfSlabInsetQuad', 'surfSlabDatumFrame', 'surfSlabTargetRect', 'surfSlabPlan', 'surfSlabQuad', 'surfSlabRegion'].every(function(n) { const a = blFnSrc(blSurf37, n), b = blFnSrc(blSurf36, n); return a.length > 0 && a === b; }), 'no cutting math: the compensation / dimension / plan functions are byte-identical v36 -> v37');
// ---- Item 1 statics -------------------------------------------------------
const blSaveSrc = blFnSrc(blMain41, 'sblMachineSaveFromDialog');
ok(blSaveSrc.indexOf('Saved - your machine is on record.') >= 0 && blSaveSrc.indexOf('closest(".dialog")') >= 0 && blSaveSrc.indexOf('Metro.dialog.close();') < 0, 'machine save: a verified save SPEAKS (the green Saved line) and closes THAT dialog by its own element -- the untargeted close is gone');
ok(blSaveSrc.indexOf('storage refused the write') >= 0, 'machine save: the storage-refused path keeps its red message (and no close is scheduled on it)');
const blOpenSrc = blFnSrc(blMain41, 'sblMachineOpen');
ok(blOpenSrc.indexOf('grblParams') >= 0 && blOpenSrc.indexOf('"$130"') >= 0 && blOpenSrc.indexOf('"$131"') >= 0 && blOpenSrc.indexOf('"$132"') >= 0 && blOpenSrc.indexOf("came from your controller's own settings") >= 0, 'machine prefill: empty travel fields are offered from the controller GRBL settings ($130/$131/$132), with the note saying where they came from');
// ---- Item 2 statics -------------------------------------------------------
ok(blMain41.indexOf('// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---') >= 0 && blFnSrc(blMain41, 'sblMinSet').length > 0 && blFnSrc(blMain41, 'sblMinDecorate').length > 0 && blFnSrc(blMain41, 'sblMinLayoutDock').length > 0, 'minimize: the central block and its machinery are present in main-v41');
ok(blFnSrc(blMain41, 'sblDragOnDown').indexOf('sbl-minimized') >= 0, 'minimize + drag: the drag handler refuses a minimized dialog (it is not draggable until restored)');
// ---- Item 2 functional: a fake-DOM world for the drag + minimize blocks ---
const blDragB = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----';
const blDragE = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------';
const blMinB = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---';
const blMinE = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) END -----';
const blDragBlock = blMain41.substring(blMain41.indexOf(blDragB), blMain41.indexOf(blDragE) + blDragE.length);
const blMinBlock = blMain41.substring(blMain41.indexOf(blMinB), blMain41.indexOf(blMinE) + blMinE.length);
ok(blDragBlock.length > 500 && blMinBlock.length > 500, 'minimize: both central blocks extracted for the sim');
function blMakeEl(tag, classes) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), children: [], parentNode: null, style: {}, __handlers: {},
    className: (classes || []).join(' '), textContent: '', title: '', value: '',
    appendChild: function(ch) { ch.parentNode = el; el.children.push(ch); return ch; },
    insertBefore: function(ch, ref) { ch.parentNode = el; const i = el.children.indexOf(ref); if (i < 0) { el.children.push(ch); } else { el.children.splice(i, 0, ch); } return ch; },
    addEventListener: function(t, fn) { (el.__handlers[t] = el.__handlers[t] || []).push(fn); },
    getBoundingClientRect: function() { return { left: parseFloat(el.style.left) || 100, top: parseFloat(el.style.top) || 80, width: el.offsetWidth, height: 200 }; }
  };
  el.classList = {
    contains: function(c) { return el.className.split(' ').indexOf(c) >= 0; },
    add: function(c) { if (!el.classList.contains(c)) { el.className = (el.className + ' ' + c).trim(); } },
    remove: function(c) { el.className = el.className.split(' ').filter(function(x) { return x && x !== c; }).join(' '); }
  };
  Object.defineProperty(el, 'offsetWidth', { get: function() { const w = parseInt(el.style.width, 10); return isNaN(w) ? 300 : w; } });
  return el;
}
function blMinWorld() {
  const listeners = {};
  const doc = {
    __dialogs: [],
    addEventListener: function(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    createElement: function(tag) { return blMakeEl(tag, []); },
    head: blMakeEl('head', []),
    documentElement: blMakeEl('html', []),
    body: blMakeEl('body', []),
    querySelectorAll: function(sel) { return sel === '.dialog' ? doc.__dialogs.slice() : []; },
    getElementById: function() { return null; }
  };
  const factory = new Function('document', 'window',
    blDragBlock + '\n' + blMinBlock + '\nreturn { dragDown: sblDragOnDown, dragState: function() { return sblDrag; }, minSet: sblMinSet, onClick: sblMinOnClick, decorate: sblMinDecorate, docked: function() { return sblDockedDialogs.slice(); } };');
  const api = factory(doc, { innerWidth: 1920, innerHeight: 1080 });
  return { api: api, doc: doc };
}
function blMakeDialog(w, titleText) {
  const dlg = blMakeEl('div', ['dialog', 'dark']);
  dlg.style.left = '120px'; dlg.style.top = '90px'; dlg.style.width = '560px';
  const title = blMakeEl('div', ['dialog-title']); title.textContent = titleText;
  const closer = blMakeEl('button', ['closer']);
  title.appendChild(closer);
  const content = blMakeEl('div', ['dialog-content']);
  const input = blMakeEl('input', []); input.value = '24'; content.appendChild(input);
  const actions = blMakeEl('div', ['dialog-actions']);
  dlg.appendChild(title); dlg.appendChild(content); dlg.appendChild(actions);
  w.doc.__dialogs.push(dlg);
  return { dlg: dlg, title: title, content: content, actions: actions, input: input };
}
const blW = blMinWorld();
const blA = blMakeDialog(blW, 'Wizard');
blW.api.decorate(blA.dlg);
ok(blA.title.children.length === 2 && !!blA.dlg.__sblMinBtn && blA.dlg.__sblMinBtn.textContent === '\u2013', 'minimize: decorating a dialog adds its button to the title bar, ahead of the closer');
blW.api.minSet(blA.dlg, true);
ok(blA.dlg.classList.contains('sbl-minimized') && blA.content.style.display === 'none' && blA.actions.style.display === 'none' && blA.title.style.display !== 'none', 'minimize: the dialog body hides -- the title bar stays');
ok(blA.dlg.style.bottom === '0px' && blA.dlg.style.top === 'auto' && blA.dlg.style.left === '8px' && blA.dlg.style.width === '264px', 'minimize: the title bar DOCKS at the bottom of the screen (Dennis\'s placement ruling)');
const blB = blMakeDialog(blW, 'Tools');
blW.api.decorate(blB.dlg);
blW.api.minSet(blB.dlg, true);
ok(blB.dlg.style.left === '280px' && blW.api.docked().length === 2, 'minimize: a second docked dialog sits beside the first -- no overlap');
blW.api.dragDown({ target: blA.title, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
ok(blW.api.dragState() === null, 'minimize + drag: a press on a DOCKED title bar starts no drag');
blW.api.onClick({ target: blA.title });
ok(!blA.dlg.classList.contains('sbl-minimized') && blA.dlg.style.left === '120px' && blA.dlg.style.top === '90px' && blA.dlg.style.width === '560px' && blA.content.style.display === '' && blA.input.value === '24', 'restore: clicking the docked title bar brings the dialog back at its place and size -- everything entered is untouched');
ok(blB.dlg.style.left === '8px' && blW.api.docked().length === 1, 'restore: the remaining docked dialog slides over to close the gap');
const blBtnA = blA.dlg.__sblMinBtn;
blBtnA.__handlers.click[0]({ stopPropagation: function() {} });
ok(blA.dlg.classList.contains('sbl-minimized'), 'minimize: the title-bar button minimizes');
blBtnA.__handlers.click[0]({ stopPropagation: function() {} });
ok(!blA.dlg.classList.contains('sbl-minimized'), 'restore: the button on the docked bar restores');
blW.api.dragDown({ target: blBtnA, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
ok(blW.api.dragState() !== null && blW.api.dragState().el === blA.dlg, 'minimize + drag (v3.5.5, FLIPPED from v3.4.1): a press on the minimize button now STARTS a drag like the rest of the title bar -- Dennis\'s drag-minimize report; an unmoved press still clicks through (BR proves both halves)');
blW.api.dragDown({ target: blA.title, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
ok(blW.api.dragState() !== null && blW.api.dragState().el === blA.dlg, 'drag: a plain title press still drags -- the v3.2.1 behavior is intact');
// ---- Item 1 functional: the machine dialog worlds -------------------------
const blMachB = '// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---';
const blMachE = '// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----';
const blMachBlock = blMain41.substring(blMain41.indexOf(blMachB), blMain41.indexOf(blMachE));
ok(blMachBlock.length > 1000, 'machine sim: the profile block extracted');
function blMachineWorld(store, grbl, corruptKey) {
  const fields = {};
  const doc = { getElementById: function(id) { if (!fields[id]) { fields[id] = { value: '', style: {}, innerHTML: '', className: '' }; } return fields[id]; }, activeElement: null };
  const dialogs = []; const timers = [];
  const metro = { dialog: { create: function(o) { dialogs.push(o); }, close: function(el) { metro.__closed = el; } } };
  const ls = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = (k === corruptKey) ? String(v) + 'X' : String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const factory = new Function('localStorage', 'document', 'Metro', 'grblParams', 'setTimeout',
    blMachBlock + '\nreturn { open: sblMachineOpen, saveDlg: sblMachineSaveFromDialog, load: sblMachineLoad };');
  const api = factory(ls, doc, metro, grbl, function(fn, ms) { timers.push({ fn: fn, ms: ms }); return timers.length; });
  return { api: api, fields: fields, doc: doc, dialogs: dialogs, timers: timers, metro: metro, store: store };
}
const blCtl = blMachineWorld({}, { $130: '800', $131: '750', $132: '150' }, null);
blCtl.api.open();
ok(blCtl.dialogs.length === 1 && blCtl.dialogs[0].content.indexOf("came from your controller's own settings") >= 0, 'prefill: with a controller connected and nothing on record, the dialog says the travels came from the controller');
ok(blCtl.dialogs[0].content.indexOf("id='sblMchTravelX' value='31.5'") >= 0 && blCtl.dialogs[0].content.indexOf("id='sblMchTravelY' value='29.53'") >= 0 && blCtl.dialogs[0].content.indexOf("id='sblMchTravelZ' value='5.91'") >= 0, 'prefill: $130/$131/$132 (800/750/150 mm) arrive as inches (31.5 / 29.53 / 5.91)');
const blNoCtl = blMachineWorld({}, undefined, null);
blNoCtl.api.open();
ok(blNoCtl.dialogs[0].content.indexOf("came from your controller") < 0 && blNoCtl.dialogs[0].content.indexOf("id='sblMchTravelX' value=''") >= 0, 'prefill: no controller settings on hand -- the fields open empty, as before, and no note is claimed');
const blHaveProf = blMachineWorld({ sblMachineProfile: JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' }) }, { $130: '800', $131: '750', $132: '150' }, null);
blHaveProf.api.open();
ok(blHaveProf.dialogs[0].content.indexOf("id='sblMchTravelX' value='24'") >= 0 && blHaveProf.dialogs[0].content.indexOf("came from your controller") < 0, 'prefill: a profile on record wins -- the controller numbers never overwrite his saved travels');
const blSaveW = blMachineWorld({}, undefined, null);
blSaveW.api.open();
blSaveW.doc.getElementById('sblMchTravelX').value = '24'; blSaveW.doc.getElementById('sblMchTravelY').value = '36'; blSaveW.doc.getElementById('sblMchTravelZ').value = '5';
blSaveW.doc.getElementById('sblMchCutter').value = 'dewalt-611'; blSaveW.doc.getElementById('sblMchDrive').value = 'belt';
const blFakeDlg = { iam: 'the machine dialog' };
blSaveW.doc.getElementById('sblMchMsg').closest = function() { return blFakeDlg; };
blSaveW.api.saveDlg();
ok(blSaveW.fields['sblMchMsg'].innerHTML.indexOf('Saved - your machine is on record.') >= 0 && blSaveW.fields['sblMchMsg'].className === 'fg-green', 'save feedback: a verified save shows the green Saved line on the dialog itself');
const blSavedProf = blSaveW.api.load();
ok(!!blSavedProf && Math.abs(blSavedProf.travelX - 609.6) < 0.001 && blSaveW.timers.length === 1 && blSaveW.timers[0].ms === 1200, 'save feedback: the profile is stored and the close is scheduled a moment later (so the confirmation is seen)');
blSaveW.timers[0].fn();
ok(blSaveW.metro.__closed === blFakeDlg, 'save feedback: the close targets THAT dialog, by its own element');
const blFailW = blMachineWorld({}, undefined, 'sblMachineProfile');
blFailW.api.open();
blFailW.doc.getElementById('sblMchTravelX').value = '24'; blFailW.doc.getElementById('sblMchTravelY').value = '36'; blFailW.doc.getElementById('sblMchTravelZ').value = '5';
blFailW.doc.getElementById('sblMchCutter').value = 'dewalt-611'; blFailW.doc.getElementById('sblMchDrive').value = 'belt';
blFailW.api.saveDlg();
ok(blFailW.fields['sblMchMsg'].innerHTML.indexOf('could not be saved') >= 0 && blFailW.fields['sblMchMsg'].className !== 'fg-green' && blFailW.timers.length === 0, 'save feedback: storage refused -- the red message stays, the dialog stays open, no close is scheduled');
// ---- Item 4 functional, v3.5.0: a loop Set forces continuous jog off ------
const blLoopNames = ['surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabPointTarget', 'surfSlabCornerTarget', 'surfSlabLayoutPoint', 'surfSlabCornerOf', 'surfJogContinuousOn', 'surfJogSetContinuous', 'surfJogTravelStop', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];
const blLoopBody = blLoopNames.map(function(n) { return blFnSrc(blSurf37, n); }).join('\n');
const blStepsAt = blSurf37.indexOf('var surfSlabLoopSets = [');
const blStepsSrc = blSurf37.substring(blStepsAt, blSurf37.indexOf('];', blStepsAt) + 2);
ok(blLoopBody.length > 500 && blStepsSrc.indexOf('surfSlabLoopSets') >= 0, 'loop sim: the loop + jog functions extracted');
function blLoopWorld() {
  const store = {};
  const mainToggle = { checked: true };
  const doc = { getElementById: function(id) { return id === 'jogTypeContinuous' ? mainToggle : {}; }, activeElement: null };
  const ls = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  let cancels = 0;
  const emits = [];
  const factory = new Function('document', 'localStorage', 'surfMeasureConnected', 'surfJobRunning', 'surfStatus', 'surfSlabRender', 'surfSlabMsg', 'cancelJog', 'socket', 'laststatus',
    'var surfSlabLoopStep = 1; var surfSlabLoopLanded = {}; var surfSlabLoopDroPrior = null; var surfSlabPoints = []; var surfSlabCornerEdits = [{}, null, null, null, null, null, null, null]; var surfSlabConfirmStep = false; var surfSlabRestoredSet = false; var surfUnitFactor = 1; var surfSlabDiaMm = 25.4; var allowContinuousJog = true; var surfJogContRunning = true; var continuousJogRunning = true; var surfJogHoldTimer = null;\n' +
    'function surfSlabSavePoints() {} function surfSlabSummaryUpdate() {} function surfSlabPushPoint(p) { surfSlabPoints.push(p); if (surfSlabPoints.length >= 6) { surfSlabConfirmStep = true; } }\n' +
    blStepsSrc + '\n' + blLoopBody +
    '\nreturn { set: surfSlabLoopSet, step: function() { return surfSlabLoopStep; }, edits: function() { return surfSlabCornerEdits; }, contOn: function() { return allowContinuousJog; }, contRunning: function() { return surfJogContRunning; } };');
  const api = factory(doc, ls,
    function() { return true; }, function() { return false; },
    function() { return { machine: { position: { work: { x: 520.7, y: 200, z: 30 } } } }; },
    function() {}, function() {}, function() { cancels++; },
    { emit: function(ev) { emits.push(ev); } },
    { comms: { connectionStatus: 2 }, miniDroOpen: true });
  return { api: api, store: store, mainToggle: mainToggle, cancels: function() { return cancels; }, emits: emits };
}
const blG = blLoopWorld();
blG.api.set();
ok(blG.api.step() === 2 && blG.api.edits()[0] && blG.api.edits()[0].y === 200, 'loop: the first Set (Y1) lands the reading in corner 1 and advances the walk');
ok(blG.api.contOn() === false && blG.mainToggle.checked === false && blG.store['continuousJog'] === 'false', 'loop safety: the Set forced continuous jog OFF -- the mode flag, the main toggle and the stored mode all clear');
ok(blG.cancels() === 1 && blG.api.contRunning() === false, 'loop safety: any continuous travel still running was stopped (the jog cancel fired)');
ok(blFnSrc(blSurf37, 'surfSlabLoopSet').indexOf('surfJogSetContinuous("slab", false)') >= 0, 'loop safety: the force-off rides in the loop Set itself');
// ---- Items 3 + 4a functional: the wizard sim (mkBjSim from section BJ) -----
const blS = mkBjSim(blSurf37, {}, false);
bjSetupGuide(blS);
const blSvg0 = blS.api.svgPoints();
ok(blSvg0.indexOf("id='surfSlabCircleZ'") >= 0, 'capture: before the walk, the circle-side Z entry rides beside the active point');
ok(blSvg0.indexOf('Six capture points: the corners + the middle of each end</p>') >= 0 && blSvg0.indexOf('Six capture points: the corners + the middle of each end</text>') < 0, 'layout: the caption lines are HTML under the picture -- body size, wrapped, clear of the set boxes');
ok(blSvg0.indexOf('max-width:680px') >= 0, 'layout: the capture picture is capped at 680px wide -- diagram + right rail fit the viewport at 1920x1080 and 1366x768');
ok(blSvg0.indexOf('width:104px') >= 0, 'layout: the corner set boxes render at 104px');
blS.api.loopStart();
const blSvgW = blS.api.svgPoints();
ok(blSvgW.indexOf("id='surfSlabCircleZ'") < 0 && blSvgW.indexOf("data-loop-active='Y1'") >= 0, 'walk tidy: while the loop runs, the Z entry is closed and the diagram marks the active set (Y1) -- the diagram belongs to the walk');
blS.api.setPoints([{ x: 505.46, y: -12.7, z: 25 }, { x: 254, y: -12.7, z: 20 }, { x: -12.7, y: -12.7, z: 25 }, { x: 508, y: 330.2, z: 25 }, { x: 254, y: 330.2, z: 20 }, { x: -12.7, y: 330.2, z: 25 }]);
blS.api.setUnits('in');
const blRows = blS.api.rows();
ok((blRows.split('width:104px').length - 1) === 18 && blRows.indexOf("value='19.9'") >= 0, 'layout: the review grid inputs are 104px too -- and 19.9 renders in full');
delete global.laststatus;


// ---------------------------------------------------------------- BM
section('BM. v3.5.0: THE UNIFIED LOOP WALK (locked spec) + ITEMS E (27 woods + seed-merge) / F (wood request) / G (startup gate) / H (SBL MISSION CONTROL rename) / I (Mini DRO rides the walk) / J (points, not edges) + THE ITEM-D GATE RECORD (resolved in v3.5.1 -- see the D record below and section BN)');
const bmSurf = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
const bmMain = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');

// ---- A + J: the loop table and a full simulated walk on
// Dennis's taper readings (the BJ fixture: 1 in bit, form
// 533.4 x 407.7 mm, cut along Y).
const bmStepsAt = bmSurf.indexOf('var surfSlabLoopSets = [');
const bmStepsSrc = bmSurf.substring(bmStepsAt, bmSurf.indexOf('];', bmStepsAt) + 2);
let bmSets = null;
try { bmSets = new Function(bmStepsSrc + '\nreturn surfSlabLoopSets;')(); } catch (e) { ok(false, 'BM: the loop sets table parses: ' + e.message); }
ok(!!bmSets && bmSets.length === 15, 'BM-A: the loop table holds the 14 sets (plus its null head)');
ok(bmSets.slice(1).map(function(s) { return s.label; }).join(',') === 'Y1,X1,Z1,Z2,Z3,X2,Y2,Y3,X3,Z4,Z5,X4,Y4,Z6', 'BM-A/J: the set order is the dictated loop -- corner 1 (front-left) Y1,X1,Z1; middle left Z2; corner 2 (back-left) Z3,X2,Y2; corner 3 (back-right) Y3,X3,Z4; middle right Z5; corner 4 (front-right) X4,Y4,Z6 (the front-right order is the filled-in piece: it follows the loop travel)');
ok(bmSets.slice(1).every(function(s) { return !/Edge [0-9]/.test(s.title) && !/Edge [0-9]/.test(s.body); }), 'BM-J: no step is staged as an edge step -- the walk presents point sets; edges and slab size are derived from the captured corners downstream');
const bmW = mkBjSim(bmSurf, {}, false);
bjSetupGuide(bmW);
const bmReadings = [
  [520.7, -12.7, 25], [-12.7, -12.7, 25], [-12.7, -12.7, 25], [-12.7, 191.168, 20],
  [-12.7, 395.036, 25], [-12.7, 395.036, 25], [-12.7, 395.036, 25], [520.7, 395.036, 25],
  [520.7, 395.036, 25], [520.7, 395.036, 25], [520.7, 191.168, 20], [520.7, -12.7, 25],
  [520.7, -12.7, 25], [520.7, -12.7, 25]
];
bmW.api.loopStart();
ok(bmW.api.loopStep() === 1, 'BM-A: the walk starts at step 1 (corner 1, Y1)');
const bmSeq = [];
for (let bmI = 0; bmI < 14; bmI++) {
  const mBtn = /Set ([XYZ][0-9])/.exec(bmW.api.loopPanel());
  bmSeq.push(mBtn ? mBtn[1] : '?');
  bmW.setPos(bmReadings[bmI][0], bmReadings[bmI][1], bmReadings[bmI][2]);
  bmW.api.loopSet();
}
ok(bmSeq.join(',') === 'Y1,X1,Z1,Z2,Z3,X2,Y2,Y3,X3,Z4,Z5,X4,Y4,Z6', 'BM-A: the panel offers exactly one Set at a time, in the dictated order (offered: ' + bmSeq.join(',') + ')');
ok(bmW.api.loopStep() === 15, 'BM-A: after Z6 the walk is complete');
const bmPts = bmW.api.points().map(function(p) { return [p.x, p.y, p.z]; });
const bmExpectPts = [[-12.7, -12.7, 25], [-12.7, 191.168, 20], [-12.7, 395.036, 25], [520.7, 395.036, 25], [520.7, 191.168, 20], [520.7, -12.7, 25]];
ok(JSON.stringify(bmPts) === JSON.stringify(bmExpectPts), 'BM-A: the walked points equal the typed taper set -- Z3, set before its corner, was refitted onto X2/Y2 when they landed (got ' + JSON.stringify(bmPts) + ')');
const bmJobW = mkStageSim(bmSurf, {}, false); azSlabFields(bmJobW);
bmJobW.fields['#surfaceUnits'] = 'mm'; bmJobW.fields['#surfaceDiameter'] = '25.4'; bmJobW.fields['#surfaceX'] = '533.4'; bmJobW.fields['#surfaceY'] = '407.7';
bmJobW.api.setPoints(bmW.api.points()); bmJobW.api.gen();
const bmJobT = mkStageSim(bmSurf, {}, false); azSlabFields(bmJobT);
bmJobT.fields['#surfaceUnits'] = 'mm'; bmJobT.fields['#surfaceDiameter'] = '25.4'; bmJobT.fields['#surfaceX'] = '533.4'; bmJobT.fields['#surfaceY'] = '407.7';
bmJobT.api.setPoints([[-12.7, -12.7, 25], [-12.7, 191.168, 20], [-12.7, 395.036, 25], [520.7, -12.7, 25], [520.7, 191.168, 20], [520.7, 395.036, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; }));
bmJobT.api.gen();
ok(typeof bmJobW.gcode() === 'string' && bmJobW.gcode() === bmJobT.gcode(), 'BM-A: the job generated from the WALKED set is byte-identical to the job from the same physical set in the pre-v3.5.0 typed array order -- the loop changes capture, never the cut');
ok(bmW.api.points().length === 6, 'BM-A: exactly six points after the walk -- the walk never makes a seventh');

// ---- B: labels everywhere
const bmLab = mkBjSim(bmSurf, {}, false);
bjSetupGuide(bmLab);
bmLab.api.setPoints([[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; }));
const bmSvgFull = bmLab.api.svgPoints();
ok(['surfSlabCnrX1', 'surfSlabCnrY1', 'surfSlabCnrX2', 'surfSlabCnrY2', 'surfSlabCnrX3', 'surfSlabCnrY3', 'surfSlabCnrX4', 'surfSlabCnrY4'].every(function(id) { return bmSvgFull.indexOf("id='" + id + "'") >= 0; }), 'BM-B: all eight corner set boxes carry the confirmed map (C1 front-left X1/Y1, C2 back-left X2/Y2, C3 back-right X3/Y3, C4 front-right X4/Y4)');
const bmRows = bmLab.api.rows();
ok(['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6'].every(function(z) { return bmRows.indexOf(z) >= 0; }), 'BM-B: the review grid names the six heights Z1-Z6 in their loop positions');

// ---- C: the isometric diagram -- fixed point locations,
// the surface wears the selected profile
function bmCircles(html) {
  const out = []; const re = /<circle cx='([\d.]+)' cy='([\d.]+)'/g; let m;
  while ((m = re.exec(html)) !== null) { out.push(m[1] + ',' + m[2]); }
  return out.join(' ');
}
function bmIsoWorld(cup) {
  const w = mkBjSim(bmSurf, {}, false);
  w.api.populate(); w.api.setUnits('mm');
  w.fields['#surfaceDiameter'] = '25.4'; w.fields['#surfaceX'] = '533.4'; w.fields['#surfaceY'] = '407.7';
  w.fields['#surfaceDirection'] = 'y'; w.fields['#surfaceCupMode'] = cup; w.fields['#surfaceSlabFinish'] = '0';
  w.api.openSlab(); w.api.slabZeroAlready();
  w.api.setPoints([]);
  return w;
}
const bmIsoFlat = bmIsoWorld('slab').api.svgPoints();
const bmIsoCup = bmIsoWorld('U').api.svgPoints();
ok(bmCircles(bmIsoFlat).length > 0 && bmCircles(bmIsoFlat) === bmCircles(bmIsoCup), 'BM-C: the six points sit at the SAME drawing locations flat or cupped -- location never changes with profile or state');
ok(bmIsoFlat !== bmIsoCup, 'BM-C: the surface drawing itself wears the selected profile (the cupped slab shows the cup)');
ok(bmIsoWorld('slab').api.svgPoints() === bmIsoFlat, 'BM-C: the flat drawing is the flat drawing, reproducibly');
// cup sync after the renumbering: end 2's fields take the
// points by their physical spots (E2S1 = back-right =
// point 3, E2S2 = front-right = point 5 in the new order)
const bmCup = bmIsoWorld('U');
bmCup.api.setPoints([11, 12, 13, 14, 15, 16].map(function(z, i) { return { x: i * 100, y: i * 50, z: z }; }));
bmCup.api.setProfile('U');
ok(Math.abs(parseFloat(bmCup.fields['#surfaceCupE2S1']) - 16) < 0.001 && Math.abs(parseFloat(bmCup.fields['#surfaceCupE2S2']) - 14) < 0.001, 'BM-C: cup sync still maps end 2 by physical spot after the renumbering (E2S1 = front-right height 16, E2S2 = back-right height 14 -- end 2 side 1 is its front corner, as in v3.4.1)');

// ---- I: the Mini DRO rides the walk
function bmDroRun(droOpen, complete) {
  const emits = [];
  global.socket = { emit: function(ev) { emits.push(ev); } };
  global.laststatus = { comms: { connectionStatus: 2 }, machine: { position: { work: { x: 0, y: 0, z: 0 } } }, miniDroOpen: droOpen };
  const w = mkBjSim(bmSurf, {}, false);
  bjSetupGuide(w);
  w.api.loopStart();
  const afterStart = emits.slice();
  if (complete) {
    for (let k = 0; k < 14; k++) { w.setPos(bmReadings[k][0], bmReadings[k][1], bmReadings[k][2]); w.api.loopSet(); }
  } else {
    w.setPos(bmReadings[0][0], bmReadings[0][1], bmReadings[0][2]); w.api.loopSet();
    w.api.loopStop();
  }
  delete global.socket; delete global.laststatus;
  return { afterStart: afterStart, all: emits };
}
const bmDroHidden = bmDroRun(false, false);
ok(bmDroHidden.afterStart.join(',') === 'openMiniDro', 'BM-I: walk start with the Mini DRO hidden shows it (openMiniDro)');
ok(bmDroHidden.all.join(',') === 'openMiniDro,closeMiniDro', 'BM-I: a mid-walk step changes nothing, and stopping the walk hands the DRO back (closeMiniDro -- it was hidden before)');
const bmDroShown = bmDroRun(true, false);
ok(bmDroShown.all.length === 0, 'BM-I: with the Mini DRO already displayed, the walk neither re-opens nor closes it -- it stays as it was');
const bmDroDone = bmDroRun(false, true);
ok(bmDroDone.all.join(',') === 'openMiniDro,closeMiniDro', 'BM-I: completing the walk restores the prior DRO state too');

// ---- G: the startup gate (the BH jump world, re-driven)
function bmGatePolls(w, n) { for (let i = 0; i < n; i++) { w.poll(); } }
const bmGCtr = bhCounter();
const bmG1 = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: { comms: { connectionStatus: 0, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } }, wizard: bmGCtr.fn });
bmGatePolls(bmG1, 4);
ok(bmGCtr.n() === 0, 'BM-G: no connection -> the wizard never auto-opens');
global.laststatus = { comms: { connectionStatus: 5, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } };
bmGatePolls(bmG1, 4);
ok(bmGCtr.n() === 0, 'BM-G: connected but still in Alarm (not unlocked) -> no wizard');
global.laststatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: false } } };
bmGatePolls(bmG1, 6);
ok(bmGCtr.n() === 0, 'BM-G: connected + unlocked but never homed this session -> no wizard (Dennis: after unlock AND home)');
global.laststatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } };
bmGatePolls(bmG1, 3);
ok(bmGCtr.n() === 1, 'BM-G: homing completes -> the wizard opens exactly once');
bmGatePolls(bmG1, 3);
ok(bmGCtr.n() === 1, 'BM-G: and never twice in the session');
delete global.laststatus; delete global.populateSurfaceToolForm;

// ---- E: the twenty woods + the seed-merge
const bmNewWoods = { 'purple-heart': 2520, 'african-bubinga': 1980, 'mahogany': 800, 'osage-orange': 2620, 'honey-mesquite': 2340, 'american-persimmon': 2300, 'shagbark-hickory': 1820, 'black-locust': 1700, 'honey-locust': 1580, 'white-ash': 1320, 'hackberry': 880, 'sweetgum': 850, 'american-elm': 830, 'sycamore': 770, 'douglas-fir': 660, 'sassafras': 630, 'tulipwood': 540, 'butternut': 490, 'basswood': 410, 'western-red-cedar': 350 };
const bmStore = {};
const bmMW = mkBjMain(bmStore, {}, null);
const bmSeed = bmMW.api.seed();
ok(bmSeed.woods.length === 27, 'BM-E: a fresh install seeds 27 woods');
const bmStoredWoods = bmSeed.woods.filter(function(w) { return !(w.id in bmNewWoods); }).map(function(w) { return { id: w.id, name: w.name, janka: w.id === 'red-oak' ? 1111 : w.janka }; });
bmStoredWoods.push({ id: 'my-custom-wood', name: 'My Custom Wood', janka: 999 });
bmStore['sblBitWoodLibrary'] = JSON.stringify({ woods: bmStoredWoods, bits: bmSeed.bits, routers: bmSeed.routers, driveCaps: bmSeed.driveCaps });
const bmLib = bmMW.api.load();
const bmById = {}; bmLib.woods.forEach(function(w) { bmById[w.id] = w; });
ok(Object.keys(bmNewWoods).every(function(id) { return bmById[id] && bmById[id].janka === bmNewWoods[id]; }), 'BM-E: loading with a pre-existing stored library merges in all 20 new woods at their published Janka (Purple Heart 2520, African Bubinga 1980, Mahogany 800 + the 17 natives)');
ok(bmById['red-oak'].janka === 1111 && bmById['my-custom-wood'] && bmById['my-custom-wood'].janka === 999, 'BM-E: stored entries and his edits always win -- the edited red-oak and the custom wood are untouched');
ok(bmLib.woods.slice(0, bmStoredWoods.length).map(function(w) { return w.id; }).join(',') === bmStoredWoods.map(function(w) { return w.id; }).join(','), 'BM-E: the stored order is preserved; merged woods are appended, nothing reordered');
const bmProf = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' };
const bmFeed = function(wid) { const a = bmMW.api.advice(bmProf, bmLib, 'upcut-250', wid); return a ? a.feedIpm : null; };
const bmFeedSeed = function(wid) { const a = bmMW.api.advice(bmProf, bmSeed, 'upcut-250', wid); return a ? a.feedIpm : null; };
ok(bmFeedSeed('red-oak') === 80, 'BM-E: the reference setup on red oak still advises 80 in/min (read on the pristine seed library -- the merged fixture library above carries his edited red-oak at 1111 on purpose)');
ok(bmFeed('purple-heart') === 60, 'BM-E: Purple Heart (2520) advises 60 in/min -- below red oak, as a much harder wood must');
ok(bmFeed('african-bubinga') === 65, 'BM-E: African Bubinga (1980) advises 65 in/min -- below red oak');
ok(bmFeed('mahogany') === 105, 'BM-E: Mahogany (800) advises 105 in/min -- above red oak; that is the capped result and it sits UNDER the 120 belt cap, so the cap never engaged');
ok(bmFeed('osage-orange') === 55, 'BM-E: Osage Orange (2620) advises 55 in/min -- below red oak');
const bmBass = bmMW.api.advice(bmProf, bmLib, 'upcut-250', 'basswood');
ok(!!bmBass && bmBass.feedIpm === 120 && bmBass.capped === true, 'BM-E: Basswood (410) derives 145 in/min and the belt cap brings it to 120 (capped flag set)');

// ---- F: the wood-request path
const bmFStore = {};
const bmFW = mkBjMain(bmFStore, {}, null);
bmFW.api.load();
bmFW.api.toolSetupOpen();
const bmFDlg = bmFW.dialogs[bmFW.dialogs.length - 1];
ok(!!bmFDlg && bmFDlg.content.indexOf('My wood is not listed here') >= 0 && bmFDlg.content.indexOf('Ask for it to be added') >= 0 && bmFDlg.content.indexOf('sblLibWoodReqName') >= 0, 'BM-F: the Tool Setup dialog carries the request row -- line, name input, Ask button');
const bmOpened = [];
global.window = { open: function(u) { bmOpened.push(u); } };
bmFW.docFields['sblLibWoodReqName'] = { value: 'Wenge', style: {}, innerHTML: '' };
bmFW.api.requestWood();
ok(bmOpened.length === 1 && bmOpened[0].indexOf('github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new') >= 0 && bmOpened[0].indexOf('title=' + encodeURIComponent('Wood request: Wenge')) >= 0, 'BM-F: Ask opens the fork issues page with the title pre-filled from the typed name');
bmFW.docFields['sblLibWoodReqName'] = { value: '', style: {}, innerHTML: '' };
bmFW.api.requestWood();
ok(bmOpened.length === 1 && (bmFW.docFields['sblLibMsg'] || {}).innerHTML.indexOf('Type the name') >= 0, 'BM-F: an empty name opens nothing -- the dialog asks for the name instead');
delete global.window;

// ---- H: the rename, proven by diff + grep
function bmDiffLines(a, b) {
  const la = a.split('\n'), lb = b.split('\n'); let d = 0;
  for (let i = 0; i < Math.max(la.length, lb.length); i++) { if (la[i] !== lb[i]) { d++; } }
  return { count: d, la: la.length, lb: lb.length };
}
const bmIdx32 = fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'), 'utf8');
const bmIdx33 = fs.readFileSync(path.join(__dirname, 'src', 'index-v33.js'), 'utf8');
const bmD33 = bmDiffLines(bmIdx32, bmIdx33);
ok(bmD33.lb === bmD33.la + 6, 'BM-H: index-v33 = index-v32 + 6 lines (the Mini DRO status line and its comment) -- the rename changes no server behavior');
ok(bmIdx33.indexOf('Quit SBL Mission Control (Disables all integration until started again)') >= 0 && bmIdx33.indexOf('Starting SBL Mission Control v') >= 0 && bmIdx33.indexOf('status.miniDroOpen') >= 0, 'BM-H: the server presents as SBL Mission Control (tray, startup line) and carries the DRO state');
const bmUpd1 = fs.readFileSync(path.join(__dirname, 'src', 'sbl-updater-v1.js'), 'utf8');
const bmUpd2 = fs.readFileSync(path.join(__dirname, 'src', 'sbl-updater-v2.js'), 'utf8');
ok(bmDiffLines(bmUpd1, bmUpd2).count === 4 && bmUpd2.indexOf('SBL Mission Control Update') >= 0, 'BM-H: the updater differs from v1 in exactly its 4 name lines');
const bmUpg1 = fs.readFileSync(path.join(__dirname, 'src', 'update-v1.html'), 'utf8');
const bmUpg2 = fs.readFileSync(path.join(__dirname, 'src', 'update-v2.html'), 'utf8');
ok(bmDiffLines(bmUpg1, bmUpg2).count === 3 && bmUpg2.indexOf('<title>SBL Mission Control Update</title>') >= 0, 'BM-H: the update page differs in exactly its 3 name lines');
const bmWs21 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v21.js'), 'utf8');
const bmWs22 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v22.js'), 'utf8');
ok(bmDiffLines(bmWs21, bmWs22).count === 1 && bmWs22.indexOf('SBL Mission Control probably quit or crashed') >= 0, 'BM-H: the websocket client differs in exactly its 1 name line');
const bmWs23 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v23.js'), 'utf8');
const bmGateB = '// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) BEGIN ---';
const bmGateE = '// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) END -----';
const bmGateBlock = bmWs23.substring(bmWs23.indexOf(bmGateB), bmWs23.indexOf(bmGateE) + bmGateE.length);
ok(bmGateBlock.length > 400 && bmWs23.split(bmGateBlock).join('').split('\n').filter(function(l) { return l.indexOf('the three gates render with the lock') < 0 && l !== ''; }).join('\n') === bmWs22.split('\n').filter(function(l) { return l !== ''; }).join('\n'), 'BM scope: websocket-v23 is v22 plus the three-gates block and its two render calls ONLY -- the v3.1.9 startup lock is byte-identical (blank lines aside)');
const bmShip = { 'main-v47.js': bmMain, 'surfacing-v41.js': bmSurf, 'app-index-v63.html': fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8'), 'package-v3.5.5.json': fs.readFileSync(path.join(__dirname, 'src', 'package-v3.5.5.json'), 'utf8'), 'index-v33.js': bmIdx33, 'sbl-updater-v2.js': bmUpd2, 'update-v2.html': bmUpg2, 'websocket-v23.js': bmWs23 };
ok(Object.keys(bmShip).every(function(k) { return bmShip[k].indexOf('Control-Test') < 0; }), 'BM-H: no shipped source names the old Control-Test path');
const bmNameHits = [];
Object.keys(bmShip).forEach(function(k) {
  bmShip[k].split('\n').forEach(function(line, ix) {
    if (/SBL Control|OpenBuilds CONTROL|Struck By Lightning v|Struck By Lightning CONTROL/.test(line) && line.indexOf('//') < 0) { bmNameHits.push(k + ':' + (ix + 1)); }
  });
});
ok(bmNameHits.length === 0, 'BM-H: no old program-name string survives in any user-facing (non-comment) line of the shipped sources' + (bmNameHits.length ? ' -- hits: ' + bmNameHits.join(', ') : ''));
const bmPkg = JSON.parse(bmShip['package-v3.5.5.json']);
ok(bmPkg.build.productName === 'SBL Mission Control' && bmPkg.description.indexOf('SBL Mission Control') === 0 && bmPkg.name === 'OpenBuildsCONTROL', 'BM-H: package product naming is SBL Mission Control; the internal name field stays OpenBuildsCONTROL on purpose -- Electron keys the AppData userData folder off it, and the rename leaves user data untouched');
ok(bmMain.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.5";') >= 0 && bmMain.indexOf('SBL MISSION CONTROL - TOOL SHEET') >= 0, 'BM-H: the window-title label and the Tool Sheet document header read SBL Mission Control');
ok(bmShip['app-index-v63.html'].indexOf('<title>SBL Mission Control</title>') >= 0, 'BM-H: the page title (the window title source) reads SBL Mission Control');

// ---- D: RESOLVED -- ITEM D AS RULED (v3.5.1). Item D
// asked for the stored 0,0 to become corner 1's
// compensated position. In v3.5.0 the hard gate HELD
// it: measured on this taper fixture, the dimension-to
// jobs changed (8,742 -> 8,739; 10,800 -> 10,797), the
// counter-offer flipped (254.03 x 355.6 kept-length ->
// 508 x 330.20 kept-width) and the stored origin moved
// (508, 0) -> (0, 0). Dennis ruled Dec 13 2026 ~16:31
// EST: "Anchor 0,0 at corner 1 -- X1, Y1 becomes X0,
// Y0 as I designed it." v3.5.1 ships the corner-1
// anchor; the job-level proof is section BN. The
// derivation-level proof that the ruling is in:
const bmBi = mkBiSim(bmSurf, {});
biSlabFields(bmBi);
const bmBiReadings = [[-12.7, 341.696], [-12.7, 165.1], [-12.7, -12.7], [520.7, 395.036], [520.7, 190.5], [520.7, -12.7]];
const bmBiZ = [50.8, 48, 50.8, 50.8, 48, 50.8];
const bmTp = bmBi.api.truePoints(bmBiReadings.map(function(p, i) { return { x: p[0], y: p[1], z: bmBiZ[i] }; }), 25.4);
const bmTr = bmBi.api.targetRect(bmTp, 508, 304.8, 25.4);
ok(!!bmTr && Math.abs(bmTr.origin.x - 0) < 0.01 && Math.abs(bmTr.origin.y - 0) < 0.01, 'BM-D RULED: the dimension-to origin on the taper is CORNER 1 -- (0, 0), the compensated X1/Y1 position (in v3.5.0 this same call derived (508, 0) and the gate held it for the ruling)');
const bmTrR = bmBi.api.targetRect(bmTp, 508, 355.6, 25.4);
ok(!!bmTrR && !!bmTrR.refusal && !!bmTrR.best && bmTrR.best.kept === 'width' && Math.abs(bmTrR.best.w - 508) < 0.01 && Math.abs(bmTrR.best.l - 330.2) < 0.01, 'BM-D RULED: the counter-offer flipped with the anchor -- 508 x 355.6 now offers best 508 x 330.20 keeping the WIDTH (v3.5.0 offered 254.03 x 355.6 keeping the length)');
// ---------------------------------------------------------------- BN
section('BN. v3.5.1: ITEM D AS RULED -- the dimension-to derivation anchors the stored 0,0 at CORNER 1 (the compensated X1/Y1 position); the gate numbers from the v3.5.0 record, reproduced on the ruled side (surfacing-v40)');
const bnSurf = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
// -- the taper, dimensioned 508 x 304.8: the job the
// gate measured at 8,742 chars from the datum corner
// is 8,739 from corner 1, headed from X 0.00, and its
// framing trace starts at corner 1's inset vertex.
const bnDim = mkBiSim(bnSurf, {}); biSlabFields(bnDim, 25.4); bnDim.api.setPoints(biPts(biTaperRead, biZ));
bnDim.fields['#surfaceSlabTargetX'] = '508'; bnDim.fields['#surfaceSlabTargetY'] = '304.8';
bnDim.api.gen();
ok(typeof bnDim.gcode() === 'string' && bnDim.gcode().length === 8739 && bnDim.gcode().indexOf('Dimensioned to 508.00mm wide x 304.80mm deep from true 0,0 at X 0.00, Y 0.00') >= 0 && bnDim.gcode().indexOf('G0 X12.700 Y12.700') >= 0, 'BN: taper dimension-to 508 x 304.8 job = 8,739 chars (8,742 from the datum corner in v3.5.0), headed from true 0,0 at X 0.00, Y 0.00, framing trace opening at corner 1 (G0 X12.700 Y12.700)');
ok(bnDim.fields['#surfaceSlabOriginX'] === '0' && bnDim.fields['#surfaceSlabOriginY'] === '0', 'BN: the stored dimensioned 0,0 on the taper is (0, 0) -- corner 1, written to the holders by the build');
// -- the true rectangle, dimensioned to its full
// 508 x 381: 10,800 -> 10,797 chars.
const bnRect = mkBiSim(bnSurf, {}); biSlabFields(bnRect, 25.4); bnRect.api.setPoints(biPts(biRectRead, biZ));
bnRect.fields['#surfaceSlabTargetX'] = '508'; bnRect.fields['#surfaceSlabTargetY'] = '381';
bnRect.api.gen();
ok(typeof bnRect.gcode() === 'string' && bnRect.gcode().length === 10797, 'BN: rectangle dimension-to 508 x 381 job = 10,797 chars (10,800 from the datum corner in v3.5.0)');
// -- no dimension-to: the invariant the gate recorded
// holds under the ruling -- byte-identical, 10,846.
const bnPlain = mkBiSim(bnSurf, {}); biSlabFields(bnPlain, 25.4); bnPlain.api.setPoints(biPts(biTaperRead, biZ));
bnPlain.api.gen();
ok(typeof bnPlain.gcode() === 'string' && bnPlain.gcode().length === 10846, 'BN: with NO dimension-to target the taper job is byte-identical to v3.5.0 (10,846 chars) -- the ruling changes dimension-to outputs only');
// -- the counter-offer at generation: the refusal log
// names the flipped best make.
const bnRef = mkBiSim(bnSurf, {}); biSlabFields(bnRef, 25.4); bnRef.api.setPoints(biPts(biTaperRead, biZ));
bnRef.fields['#surfaceSlabTargetX'] = '508'; bnRef.fields['#surfaceSlabTargetY'] = '355.6';
bnRef.api.gen();
ok(bnRef.gcode() === null && bnRef.logs.join(' ').indexOf('The best we can make this piece is 508') >= 0, 'BN: the 508 x 355.6 refusal builds no job and names the flipped best make (508 wide, keeping the width)');

delete global.laststatus;

// ---------------------------------------------------------------- BO
section('BO. v3.5.2: HOTKEYS TO DENNIS STANDARD (keyboard-v3) -- the factory map complete (feed Q/A, spindle W/S ship assigned; F opens the Dimension Wizard; one-axis zeros offered), THE TYPING GUARD driven with fake events (typing in a box fires NOTHING; the editor key boxes are the one exception; machine actions blocked while disconnected; the stop key never blocked), stored maps gaining the new actions, conflicts refused in plain words, hotkeys firing the very handlers the buttons fire -- and the DIMENSION WIZARD BUTTON on the ribbon (app-index-v62), same handler as the menu route, which still works');
const boKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v4.js'), 'utf8');
const boKbPrev = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v2.js'), 'utf8');
function boFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function boVarSrc(text, name) {
  const start = text.indexOf('var ' + name);
  if (start < 0) { return ''; }
  const end = text.indexOf('};', start);
  return text.substring(start, end + 2);
}
// -- the factory map
const boDefaults = new Function(boFnSrc(boKb, 'sblHotkeyDefaults') + '\nreturn sblHotkeyDefaults();')();
ok(boDefaults.xP === 'right' && boDefaults.xM === 'left' && boDefaults.yP === 'up' && boDefaults.yM === 'down' && boDefaults.zP === 'pageup' && boDefaults.zM === 'pagedown', 'BO defaults: jog keys are the arrow keys, PgUp/PgDn for Z -- the safe heritage defaults');
ok(boDefaults.playpause === 'space' && boDefaults.estop === 'esc' && boDefaults.home === 'home' && boDefaults.unlockAlarm === 'end' && boDefaults.setzeroxyz === 'insert' && boDefaults.gotozeroxyz === 'del', 'BO defaults: Space = run/pause/resume, Esc = stop, Home = home, End = unlock, Insert = set zero XYZ, Del = go to zero');
ok(boDefaults.froInc === 'q' && boDefaults.froDec === 'a' && boDefaults.toInc === 'w' && boDefaults.toDec === 's', 'BO defaults: feed override Q/A and spindle override W/S ship ASSIGNED -- v3.5.2 completes the defaults that shipped blank');
ok(boDefaults.openFlattener === 'f' && boDefaults.zeroX === '' && boDefaults.zeroY === '' && boDefaults.zeroZ === '', 'BO defaults: F opens the Dimension Wizard; the one-axis zero keys ship unassigned and are offered in the panel');
// -- the combo builder (the naming the map is stored in)
const boCombo = new Function(boFnSrc(boKb, 'sblHotkeyCombo') + '\nreturn sblHotkeyCombo;')();
function boEvt(key, opts, target) {
  opts = opts || {};
  return { key: key, keyCode: opts.keyCode || 0, altKey: !!opts.alt, ctrlKey: !!opts.ctrl, shiftKey: !!opts.shift, target: target };
}
ok(boCombo(boEvt('ArrowRight')) === 'right' && boCombo(boEvt('ArrowUp')) === 'up' && boCombo(boEvt('q')) === 'q' && boCombo(boEvt('q', { ctrl: true })) === 'ctrl+q' && boCombo(boEvt('Q', { shift: true })) === 'shift+q' && boCombo(boEvt(' ', { keyCode: 32 })) === 'space' && boCombo(boEvt('Escape')) === 'esc' && boCombo(boEvt('Delete')) === 'del' && boCombo(boEvt('PageUp')) === 'pageup', 'BO combo: event naming matches the stored-map naming (arrows, letters, ctrl/shift combos, space, esc, del, pageup)');
ok(boCombo(boEvt('Control', { ctrl: true })) === '' && boCombo(boEvt('Alt', { alt: true })) === '' && boCombo(boEvt('Shift', { shift: true })) === '', 'BO combo: a bare modifier press names no key -- the editor can never assign a bare Ctrl');
// -- THE GUARD, driven with fake events and targets
const boGuardFn = new Function('keyboardShortcuts', 'buttonsarray', 'laststatus',
  boFnSrc(boKb, 'sblHotkeyCombo') + '\n' + boVarSrc(boKb, 'sblHotkeyMachineActions') + '\n' + boFnSrc(boKb, 'sblHotkeyGuard') + '\nreturn sblHotkeyGuard;');
const boOff = { comms: { connectionStatus: 0 } };
const boOn = { comms: { connectionStatus: 2 } };
const boBody = { tagName: 'BODY', classList: { contains: function() { return false; } } };
const boInput = { tagName: 'INPUT', classList: { contains: function() { return false; } } };
const boArea = { tagName: 'TEXTAREA', classList: { contains: function() { return false; } } };
const boSelect = { tagName: 'SELECT', classList: { contains: function() { return false; } } };
const boEditDiv = { tagName: 'DIV', isContentEditable: true, classList: { contains: function() { return false; } } };
const boKeyBox = { tagName: 'INPUT', classList: { contains: function(c) { return c === 'keyboardshortcutinput'; } } };
const boGuardOn = boGuardFn(boDefaults, [], boOn);
const boGuardOff = boGuardFn(boDefaults, [], boOff);
ok(boGuardOn(boEvt('q', {}, boInput)) === 'block-typing', 'BO guard ABSOLUTE RULE: Q typed in a text box is TEXT -- the feed-rate shortcut cannot fire');
ok(boGuardOn(boEvt(' ', { keyCode: 32 }, boArea)) === 'block-typing', 'BO guard ABSOLUTE RULE: Space typed in a textarea cannot run or pause a job');
ok(boGuardOn(boEvt('ArrowLeft', {}, boEditDiv)) === 'block-typing', 'BO guard ABSOLUTE RULE: an arrow key inside the G-code editor (contentEditable) cannot jog the machine');
ok(boGuardOn(boEvt('f', {}, boSelect)) === 'block-typing', 'BO guard ABSOLUTE RULE: F chosen in a dropdown cannot open the Dimension Wizard');
ok(boGuardOn(boEvt('ArrowRight', {}, boBody)) === 'allow' && boGuardOn(boEvt('q', {}, boBody)) === 'allow' && boGuardOn(boEvt('f', {}, boBody)) === 'allow', 'BO guard: on the main screen the same keys are commands again (jog, feed override, wizard)');
ok(boGuardOff(boEvt('ArrowRight', {}, boBody)) === 'block-offline' && boGuardOff(boEvt('Home', {}, boBody)) === 'block-offline' && boGuardOff(boEvt(' ', { keyCode: 32 }, boBody)) === 'block-offline', 'BO guard offline: jog, home and run/pause do not fire while no machine is connected');
ok(boGuardOff(boEvt('Escape', {}, boBody)) === 'allow', 'BO guard: the STOP key is never blocked -- connected or not, Esc stops');
ok(boGuardOff(boEvt('q', {}, boKeyBox)) === 'allow' && boGuardOn(boEvt('ArrowLeft', {}, boKeyBox)) === 'allow', 'BO guard: the shortcut editor own key boxes always accept a press -- that is how a key gets ASSIGNED -- even while disconnected');
ok(boGuardOn(boEvt('z', { ctrl: true, alt: true }, boBody)) === 'allow', 'BO guard: an unmapped combination is not the guard business');
const boGuardMacro = boGuardFn(boDefaults, [{ macrokeyboardshortcut: 'ctrl+m', title: 'Test Macro' }], boOn);
ok(boGuardMacro(boEvt('m', { ctrl: true }, boInput)) === 'block-typing' && boGuardMacro(boEvt('m', { ctrl: true }, boBody)) === 'allow', 'BO guard: a macro key is text while typing and a command on the main screen');
ok(boKb.indexOf("document.addEventListener('keydown', sblGuardListener, true)") >= 0 && boKb.indexOf("document.addEventListener('keyup', sblGuardListener, true)") >= 0 && boKb.indexOf('sblHotkeyGuardBound') >= 0, 'BO guard: one capture-phase listener covers keydown AND keyup, registered once inside bindKeys (re-binding never stacks it)');
// -- persistence: the stored map wins; new actions are gained, clears survive
ok(boKb.indexOf('keyboardShortcuts = sblHotkeyDefaults();') >= 0, 'BO persistence: a fresh install starts from the one factory map');
ok(boKb.indexOf('keyboardShortcuts.openFlattener === undefined') >= 0 && boKb.indexOf('keyboardShortcuts.zeroX === undefined') >= 0 && boKb.indexOf('keyboardShortcuts.zeroY === undefined') >= 0 && boKb.indexOf('keyboardShortcuts.zeroZ === undefined') >= 0, 'BO persistence: a stored custom map gains the v3.5.2 actions only when truly absent -- stored keys win and a deliberate clear survives restarts and updates');
ok(boKb.indexOf("localStorage.setItem('keyboardShortcuts', JSON.stringify(keyboardShortcuts))") >= 0, 'BO persistence: the map still saves to localStorage on every bind');
// -- the panel: plain language, reset, conflicts refused
ok(boKb.indexOf('Put the keys back how they shipped') >= 0, 'BO panel: reset-to-defaults is one tap in the editor');
ok(boKb.indexOf('except while you are typing in a box') >= 0 && boKb.indexOf('no key here can move the machine') >= 0, 'BO panel: the typing rule is stated in plain words at the top');
ok(boKb.indexOf('Two actions cannot share a key') >= 0 && boKb.indexOf('will not steal it') >= 0, 'BO panel: the no-sharing rule is stated in plain words');
ok(boFnSrc(boKb, 'keyInUse') === boFnSrc(boKbPrev, 'keyInUse'), 'BO panel: keyInUse -- the conflict referee -- is byte-identical to v2; v3.5.2 only translates its answer into plain words');
ok(boKb.indexOf('is already the key for') >= 0 && boKb.indexOf('sblHotkeyLabels') >= 0, 'BO panel: a refused rebind names the action that owns the key, in its plain name');
// -- same handlers as the buttons (no parallel logic)
ok(boKb.indexOf("sendGcode('G10 P0 L20 X0')") >= 0 && boKb.indexOf("sendGcode('G10 P0 L20 Y0')") >= 0 && boKb.indexOf("sendGcode('G10 P0 L20 Z0')") >= 0, 'BO same-handler: the one-axis zero keys send the very G-code the DRO setzero buttons send (G10 P0 L20 X0 / Y0 / Z0)');
ok(boKb.indexOf('populateSurfaceToolForm();') >= 0, 'BO same-handler: the Dimension Wizard key calls populateSurfaceToolForm() -- the ribbon button and menu handler');
// -- the index: the wizard button, the menu route, the renamed item
ok(html30.indexOf('<button class="ribbon-button" onclick="populateSurfaceToolForm();">') >= 0 && html30.indexOf('Dimension<br>Wizard') >= 0, 'BO index: the Dimension Wizard has its own labeled ribbon button (Dennis, ~16:47 EST), wired to populateSurfaceToolForm()');
ok(html30.split('populateSurfaceToolForm();').length - 1 >= 2, 'BO index: the wizard handler is referenced by BOTH the new button and the Wizards & Tools menu item -- the menu route still works');
ok(html30.indexOf('Keyboard Shortcuts</a>') >= 0 && html30.indexOf('Customize Keyboard Shortcuts') < 0, 'BO index: the Wizards & Tools menu item takes the panel name -- Keyboard Shortcuts');

// ---------------------------------------------------------------- BP
section('BP. v3.5.3: THE BUILT-IN HELP (main-v45) -- dialog-by-dialog, thorough and searchable (Dennis, ~16:35-16:37 EST): the ribbon Help button opens it; F1 still lands on the Troubleshooting tab (untouched); ALL 34 pages of the audit inventory are present BY LIST; every page presents its dialog by its own title and walks every field label on it; search answers plain-language questions; and the Help search box sits under the v3.5.2 typing guard -- typing there is TEXT');
const bpMain = fs.readFileSync(path.join(__dirname, 'src', 'main-v45.js'), 'utf8');
const BP_B = '// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) BEGIN ---';
const BP_E = '// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) END -----';
const bpB = bpMain.indexOf(BP_B);
const bpE = bpMain.indexOf(BP_E);
ok(bpB >= 0 && bpE > bpB, 'BP structure: the Help block is present in main-v45 between its markers');
const bpBlock = bpMain.substring(bpB, bpE + BP_E.length);
let bpCaptured = null;
global.Metro = { dialog: { create: function(o) { bpCaptured = o; } } };
const bpHelp = new Function(bpBlock + '\nreturn { entries: SBL_HELP_ENTRIES, groups: SBL_HELP_GROUPS, search: sblHelpSearchEntries, entryHtml: sblHelpEntryHtml, listHtml: sblHelpListHtml, open: sblHelpOpen, byId: sblHelpEntryById };')();
delete global.Metro;
// -- the entry list: the audit's 34, one for one
const BP_IDS = ['machine-control', 'grbl-settings', 'fluidnc-settings', 'troubleshooting', 'mini-dro', 'updater', 'splash-startup', 'my-machine', 'tool-setup', 'tool-sheet', 'g53-tip', 'coffee-feedback', 'flattener-main', 'the-slab', 'loop-walk', 'cup-setup', 'capture-heights', 'two-sided', 'review-dimension', 'job-complete', 'grbl-alarm-error', 'resume-job', 'resume-warnings', 'unfinished-job', 'network-scan', 'download-update', 'keyboard-shortcuts', 'macros', 'probe', 'mobile-jog', 'calibration', 'flashing', 'job-log', 'saving-settings'];
ok(bpHelp.entries.length === 34, 'BP coverage: exactly 34 help pages -- the full audit inventory, no dialog skipped');
const bpIdSet = {};
bpHelp.entries.forEach(function(en) { bpIdSet[en.id] = (bpIdSet[en.id] || 0) + 1; });
ok(BP_IDS.every(function(id) { return bpIdSet[id] === 1; }), 'BP coverage: every one of the 34 inventory ids is present exactly once (asserted BY LIST, not by sampling): ' + BP_IDS.join(', '));
ok(bpHelp.entries.every(function(en) { return bpHelp.groups.indexOf(en.group) >= 0 && en.items.length >= 2 && en.intro.length > 40; }), 'BP coverage: every page sits in a named group, has a real intro, and walks at least two parts of its dialog');
// -- every page presents its dialog and walks its fields
ok(bpHelp.entries.every(function(en) { const h = bpHelp.entryHtml(en); return h.indexOf(en.screen) >= 0 && en.items.every(function(it) { return h.indexOf(it[0]) >= 0 && h.indexOf(it[1]) >= 0; }); }), 'BP fidelity: every page renders its dialog own title AND every field label and explanation on it -- the page shows the user exactly what is in the dialog');
ok(bpHelp.entries.every(function(en) { return bpHelp.entryHtml(en).indexOf('THE SCREEN THIS PAGE IS ABOUT') >= 0; }), 'BP fidelity: every page presents the dialog on its title plate before breaking it down');
const bpList = bpHelp.listHtml(bpHelp.entries, '');
ok(BP_IDS.every(function(id) { return bpList.indexOf('sblHelpShow("' + id + '")') >= 0; }), 'BP contents: the full list offers all 34 pages, grouped');
// -- the dialog itself: search box + body, entry jump
global.Metro = { dialog: { create: function(o) { bpCaptured = o; } } };
bpHelp.open();
ok(bpCaptured && bpCaptured.title.indexOf('Help - SBL Mission Control') >= 0, 'BP open: the Help dialog opens under its own plain title');
ok(bpCaptured.content.indexOf("type='text' id='sblHelpSearchInput'") >= 0 && bpCaptured.content.indexOf("oninput='sblHelpSearch()'") >= 0 && bpCaptured.content.indexOf("id='sblHelpBody'") >= 0, 'BP open: the dialog carries the search box (a plain text input) over the page body');
ok(bpCaptured.content.indexOf('sblHelpShow("tool-setup")') >= 0, 'BP open: the dialog opens on the full contents list');
bpHelp.open('tool-setup');
ok(bpCaptured.content.indexOf('Tool Setup') >= 0 && bpCaptured.content.indexOf('My wood is not listed here') >= 0, 'BP open: opening Help at a page lands straight on that page, fields and all');
delete global.Metro;
// -- search: plain-language questions land right
const bpQ1 = bpHelp.search('where do I set my wood');
ok(bpQ1.length > 0 && bpQ1[0].id === 'tool-setup', 'BP search: "where do I set my wood" lands FIRST on Tool Setup');
const bpQ2 = bpHelp.search('my bit');
ok(bpQ2.length > 0 && bpQ2[0].id === 'tool-setup', 'BP search: "my bit" lands FIRST on Tool Setup');
const bpQ3 = bpHelp.search('resume').map(function(en) { return en.id; });
ok(bpQ3.indexOf('resume-job') >= 0 && bpQ3.indexOf('unfinished-job') >= 0, 'BP search: "resume" finds BOTH the resume helper page and the startup Unfinished job page');
ok(bpHelp.search('alarm')[0].id === 'grbl-alarm-error' && bpHelp.search('update')[0].id === 'updater', 'BP search: "alarm" lands on Grbl Alarm and Grbl Error; "update" lands on the updater page');
ok(bpHelp.search('').length === 34 && bpHelp.search('zzzzqq').length === 0, 'BP search: an empty search lists everything; a word nothing answers returns nothing (and the page says how to plainer-word it)');
const bpResHtml = bpHelp.listHtml(bpQ1, 'where do I set my wood');
ok(bpResHtml.indexOf('sblHelpShow("tool-setup")') >= 0 && bpResHtml.indexOf('Pages that answer') >= 0, 'BP search: results render as the same pickable page buttons -- picking one jumps straight to it');
// -- the typing guard covers the Help search box
const bpKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v4.js'), 'utf8');
function bpFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function bpVarSrc(text, name) {
  const start = text.indexOf('var ' + name);
  if (start < 0) { return ''; }
  const end = text.indexOf('};', start);
  return text.substring(start, end + 2);
}
const bpDefaults = new Function(bpFnSrc(bpKb, 'sblHotkeyDefaults') + '\nreturn sblHotkeyDefaults();')();
const bpGuard = new Function('keyboardShortcuts', 'buttonsarray', 'laststatus',
  bpFnSrc(bpKb, 'sblHotkeyCombo') + '\n' + bpVarSrc(bpKb, 'sblHotkeyMachineActions') + '\n' + bpFnSrc(bpKb, 'sblHotkeyGuard') + '\nreturn sblHotkeyGuard;')(bpDefaults, [], { comms: { connectionStatus: 2 } });
const bpSearchBoxTarget = { tagName: 'INPUT', classList: { contains: function() { return false; } } };
ok(bpGuard({ key: 'q', keyCode: 0, target: bpSearchBoxTarget }) === 'block-typing' && bpGuard({ key: 'f', keyCode: 0, target: bpSearchBoxTarget }) === 'block-typing' && bpGuard({ key: ' ', keyCode: 32, target: bpSearchBoxTarget }) === 'block-typing', 'BP typing guard: Q, F and Space typed into the Help search box (a text input) are TEXT -- the feed override, the Dimension Wizard key and run/pause can never fire from Help search');
// -- the entry point, and F1 untouched
ok(html30.indexOf('<button class="ribbon-button" onclick="sblHelpOpen();">') >= 0 && html30.indexOf('<span class="caption">Help</span>') >= 0, 'BP entry point: the ribbon carries a big labeled Help button wired to sblHelpOpen() -- Help has its own unmistakable door');
ok(bpKb.indexOf('evt.which === 112') >= 0 && bpKb.indexOf('$("#troubleshootingTab").click();') >= 0, 'BP entry point: F1 still lands on the Troubleshooting tab, byte for byte as v3.5.2 shipped it -- the tab is not broken or shadowed');

// ---------------------------------------------------------------- BQ
section('BQ. v3.5.4: THE INTRO DIAGRAM -- the 0,0,0 moves to the BOTTOM RIGHT corner (Dennis, Dec 13 2026 ~17:17 EST, from a photo of his screen: the 0,0,0 leader pointed at the front edge run, not at the corner; the left side of the drawing was too busy). The stock wizard1.png is redrawn as an inline SVG; the 0,0,0 label sits at the lower right and its leader terminates EXACTLY on the corner where the Width edge meets the Length edge -- asserted by the numbers; every other label and leader is pinned to its drawn coordinate; surfacing-v40 is byte-identical to v39 outside this one block');
const bqSurf = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v40.js'), 'utf8');
const bqBase = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v39.js'), 'utf8');
const BQ_B = '<!-- SBL v3.5.4 intro diagram BEGIN -->';
const BQ_E = '<!-- SBL v3.5.4 intro diagram END -->';
const bqB = bqSurf.indexOf(BQ_B);
const bqE = bqSurf.indexOf(BQ_E);
ok(bqB >= 0 && bqE > bqB, 'BQ structure: the intro diagram block is present in surfacing-v40 between its markers');
const bqSvg = bqSurf.substring(bqB, bqE);
ok(bqSvg.indexOf('<svg') >= 0 && bqSurf.indexOf('wizard1.png') < 0 && bqBase.indexOf('wizard1.png') >= 0, 'BQ structure: the flat explainer is an inline SVG in v40; the stock wizard1.png reference is gone from v40 (and still on record in the v39 base)');
const bqDivStart = bqSurf.indexOf('<div id="surfDiagramFlat">');
const bqBlockFull = bqSurf.substring(bqDivStart, bqE + BQ_E.length + '</div>'.length);
const bqOldLine = '<div id="surfDiagramFlat"><img src="img/surfacing/wizard1.png" alt="diameter" border="0" style="max-width: calc(100% - 10px); "></div>';
ok(bqSurf.replace(bqBlockFull, bqOldLine) === bqBase, 'BQ scope: surfacing-v40 differs from v39 ONLY in the intro diagram block -- every other byte of the wizard (the capture diagram, the locked corner spec, all cutting math) is identical');
function bqTag(part) { const m = bqSvg.match(new RegExp("<[a-z]+[^>]*data-part='" + part + "'[^>]*>")); return m ? m[0] : ''; }
function bqAttr(tag, name) { const m = tag.match(new RegExp(name + "='([^']*)'")); return m ? m[1] : null; }
function bqTextXY(part) { const t = bqTag(part); return [parseFloat(bqAttr(t, 'x')), parseFloat(bqAttr(t, 'y'))]; }
function bqLineXY(part) { const t = bqTag(part); return [parseFloat(bqAttr(t, 'x1')), parseFloat(bqAttr(t, 'y1')), parseFloat(bqAttr(t, 'x2')), parseFloat(bqAttr(t, 'y2'))]; }
const bqVerts = bqAttr(bqTag('slab-top'), 'points').split(' ').map(function(p) { const a = p.split(','); return [parseFloat(a[0]), parseFloat(a[1])]; });
ok(bqVerts.length === 4, 'BQ geometry: the drawn slab top has exactly four corners');
const bqFront = bqVerts.slice().sort(function(a, b) { return b[1] - a[1]; }).slice(0, 2);
const bqRight = bqVerts.slice().sort(function(a, b) { return b[0] - a[0]; }).slice(0, 2);
const bqShared = bqFront.filter(function(v) { return bqRight.some(function(w) { return w[0] === v[0] && w[1] === v[1]; }); });
ok(bqShared.length === 1, 'BQ geometry: the front edge (the one the Width label measures) and the right edge (the one the Length label measures) share exactly ONE vertex -- the origin corner both dimensions spring from');
const bqCorner = bqShared[0];
const bqMaxSum = Math.max.apply(null, bqVerts.map(function(v) { return v[0] + v[1]; }));
ok(bqCorner[0] + bqCorner[1] === bqMaxSum, 'BQ geometry: that shared vertex is the BOTTOM RIGHT corner of the drawing (the greatest x+y of the four corners)');
const bqLeader = bqLineXY('leader-000');
ok(bqLeader[2] === bqCorner[0] && bqLeader[3] === bqCorner[1], 'BQ THE FIX: the 0,0,0 leader ENDPOINT equals the bottom-right corner vertex (' + bqCorner[0] + ',' + bqCorner[1] + ') exactly -- asserted by the numbers, not by eyeball');
const bqDot = bqTag('origin-dot');
ok(parseFloat(bqAttr(bqDot, 'cx')) === bqCorner[0] && parseFloat(bqAttr(bqDot, 'cy')) === bqCorner[1], 'BQ THE FIX: the red origin dot sits on the same corner vertex');
const bqT000 = bqTextXY('text-000');
ok(bqT000[0] > bqCorner[0] && bqT000[1] > bqCorner[1], 'BQ placement (Dennis): the 0,0,0 label sits right of and below the corner -- the lower-right side of the drawing, off the busy left side');
const bqDimW = bqLineXY('dim-width');
const bqFL = bqFront[0][0] < bqFront[1][0] ? bqFront[0] : bqFront[1];
ok(bqDimW[0] === bqFL[0] && bqDimW[2] === bqCorner[0] && bqDimW[1] === bqDimW[3] && bqDimW[1] > bqCorner[1], 'BQ geometry: the Width dimension line spans the front edge exactly, corner to corner, below it');
const bqDimL = bqLineXY('dim-length');
const bqBR = bqRight[0][0] === bqCorner[0] && bqRight[0][1] === bqCorner[1] ? bqRight[1] : bqRight[0];
const bqEdgeVec = [bqBR[0] - bqCorner[0], bqBR[1] - bqCorner[1]];
const bqDimVec = [bqDimL[2] - bqDimL[0], bqDimL[3] - bqDimL[1]];
ok(bqEdgeVec[0] * bqDimVec[1] - bqEdgeVec[1] * bqDimVec[0] === 0, 'BQ geometry: the Length dimension line runs exactly parallel to the right edge it measures');
ok(['Bit Diameter', 'Final Cut Depth', 'Depth per Pass', 'Width', 'Length', '0,0,0'].every(function(s) { return bqSvg.indexOf('>' + s + '<') >= 0; }), 'BQ labels: all six explainer labels are on the drawing -- Bit Diameter, Final Cut Depth, Depth per Pass, Width, Length, 0,0,0');
const BQ_TEXT_PINS = [['text-bit', 118, 42], ['text-fcd', 8, 94], ['text-dpp', 8, 134], ['text-width', 148, 284], ['text-length', 452, 170], ['text-000', 428, 266]];
ok(BQ_TEXT_PINS.every(function(p) { const xy = bqTextXY(p[0]); return xy[0] === p[1] && xy[1] === p[2]; }), 'BQ pins: every label sits at its drawn coordinate -- Bit Diameter top, Final Cut Depth and Depth per Pass on the left (the only labels left there), Width at the bottom, Length at the right, 0,0,0 at the lower right');
const BQ_LINE_PINS = [['leader-bit', 238, 40, 274, 120], ['leader-fcd', 128, 92, 140, 160], ['leader-dpp', 122, 132, 152, 168], ['leader-width', 196, 276, 228, 256], ['leader-length', 448, 162, 430, 156], ['leader-000', 424, 258, 370, 210], ['dim-width', 110, 254, 370, 254], ['dim-length', 394, 216, 454, 116]];
ok(BQ_LINE_PINS.every(function(p) { const xy = bqLineXY(p[0]); return xy[0] === p[1] && xy[1] === p[2] && xy[2] === p[3] && xy[3] === p[4]; }), 'BQ pins: every leader and dimension line sits at its drawn coordinates -- NO other label or leader moved; the only relocated pair is the 0,0,0 label and its leader, now ending on the bottom-right corner');

setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9), 'pending state was flushed to disk after the reset');
  ok(R.getWriteInFlight() === false, 'writer latch is clear after the flush');
  R.setStuckWriter(Date.now());
  ok(R.resumeWriterWatchdog(Date.now()) === false, 'fresh in-flight write is NOT flagged as stalled');
  R.clearWriter();
  runEngineTests().then(function() {
    return runUpdaterTests();
  }).then(function() {
    console.log('\n' + pass + ' passed, ' + fail + ' failed');
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(fail === 0 ? 0 : 1);
  }, function(engineErr) {
    ok(false, 'projects engine tests crashed: ' + (engineErr && engineErr.message));
    console.log('\n' + pass + ' passed, ' + fail + ' failed');
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(1);
  });
}, 250);

// ---------------------------------------------------------------- BR
section('BR. v3.5.5: THE THREE GATES FIRST (websocket-v23: grayed out until Connect; while the v3.1.9 lock is engaged the Unlock & Home banner button is the only live action; the whole program live only after homing completes; the stop never gated), EVERY BOX ITS OWN SET (surfacing-v41: fourteen readings, fourteen Set buttons, each capturing the live coordinate into its own box only; failures visible, never silent; box sets == walk sets), and DRAG IS NOT MINIMIZE OR RESIZE (main-v47: a moved press is a drag and its click is swallowed; the minimize button drags like the title; an unmoved press still minimizes; a drag pins the size the dialog had when the drag began -- position is the only thing a drag can change)');
// ---- BR-G: the three gates, on the real lock + gate code ----
const brWs23 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v23.js'), 'utf8');
const brGateVarAt = brWs23.indexOf('var SBL_GATE_SELECTORS');
const brGateVar = brWs23.substring(brGateVarAt, brWs23.indexOf(';', brGateVarAt) + 1);
ok(brGateVar.indexOf('.ribbon-button') >= 0 && brGateVar.indexOf('#command') >= 0 && brGateVar.indexOf('#connectBtn') < 0 && brGateVar.indexOf('#disconnectBtn') < 0 && brGateVar.indexOf('#stopBtn') < 0, 'gate: the gated set is the program action controls -- Connect, Disconnect and Stop are NOT in it');
function brGateWorld() {
  const sent = []; const homes = { n: 0 }; const els = {};
  const docStub = { getElementById: function(id) { if (!els[id]) { els[id] = { style: {}, textContent: '', disabled: false, className: '' }; } return els[id]; } };
  const buckets = {}; const gatedList = [];
  function bucket(sel) { if (!buckets[sel]) { buckets[sel] = { disabled: null, classes: {}, css: {} }; } return buckets[sel]; }
  const jqStub = function(sel) {
    if (sel === '.sbl-gate-off') {
      return {
        removeAttr: function(k) { gatedList.slice().forEach(function(s) { if (k === 'disabled') { buckets[s].disabled = false; } }); return this; },
        removeClass: function(c) { gatedList.slice().forEach(function(s) { delete buckets[s].classes[c]; }); gatedList.length = 0; return this; },
        css: function(k, v) { gatedList.slice().forEach(function(s) { buckets[s].css[k] = v; }); return this; },
        attr: function() { return this; }, addClass: function() { return this; }
      };
    }
    const b = bucket(sel);
    return {
      attr: function(k, v) { if (typeof v !== 'undefined' && k === 'disabled') { b.disabled = v; } return this; },
      removeAttr: function(k) { if (k === 'disabled') { b.disabled = false; } return this; },
      addClass: function(c) { b.classes[c] = true; if (c === 'sbl-gate-off' && gatedList.indexOf(sel) < 0) { gatedList.push(sel); } return this; },
      removeClass: function(c) { delete b.classes[c]; return this; },
      css: function(k, v) { b.css[k] = v; return this; }
    };
  };
  let fakeNow = 1000000;
  const dateStub = { now: function() { return fakeNow; } };
  const gateSrc = asStateSrc + '\n' + ['var SBL_LOCK_UNLOCK_TIMEOUT_MS = 4000;', 'var SBL_LOCK_HOMING_TIMEOUT_MS = 180000;', 'var SBL_LOCK_NOHOME_GRACE_MS = 6000;'].join('\n') + '\n' + brGateVar + '\n' + asNames.concat(['sblGateState', 'sblGateRender']).map(wsFnSrc).join('\n');
  const factory = new Function('document', '$', 'sendGcode', 'home', 'Date',
    gateSrc + '\nreturn { onStatus: sblLockOnStatus, unlock: sblLockUnlock, lock: function() { return sblLock; }, gate: sblGateState };');
  const api = factory(docStub, jqStub, function(g) { sent.push(g); }, function() { homes.n++; }, dateStub);
  return { api: api, sent: sent, homes: homes, els: els, buckets: buckets };
}
function brTick(G, prevCs, cs, run) {
  global.laststatus = (prevCs === null) ? undefined : { comms: { connectionStatus: prevCs, runStatus: '' } };
  G.api.onStatus({ comms: { connectionStatus: cs, runStatus: run } });
}
const BR_GATE_SEL = '.ribbon-button, .ribbon-icon-button, .jogbtn, .macrobtn, #command';
const brG = brGateWorld();
brTick(brG, null, 0, '');
ok(brG.api.gate() === 'preconnect' && brG.buckets[BR_GATE_SEL] && brG.buckets[BR_GATE_SEL].disabled === true, 'gate 1 (before Connect): every action control is disabled -- nothing in the program looks live that cannot work');
ok(brG.buckets['#stopBtn'].disabled !== true && !brG.buckets['#connectBtn'] && !brG.buckets['#disconnectBtn'] && !brG.buckets['#sblLockBtn'], 'gate 1: the gate never touches Connect, Disconnect or the banner button -- and the stop button is never disabled');
brTick(brG, 0, 5, 'Alarm');
ok(brG.api.gate() === 'locked' && brG.buckets[BR_GATE_SEL].disabled === true && brG.els.sblLockBtn.disabled === false, 'gate 2 (connected, in Alarm): everything stays grayed out except the banner Unlock & Home button, which is live');
brG.api.unlock();
ok(brG.sent.length === 1 && brG.sent[0] === '$X', 'gate 2: Unlock & Home sends $X first -- the v3.1.9 flow he ruled on, unchanged');
brTick(brG, 5, 2, 'Idle');
ok(brG.homes.n === 1 && brG.api.gate() === 'locked' && brG.buckets[BR_GATE_SEL].disabled === true, 'gate 2 to 3: the alarm clears and $H fires AUTOMATICALLY (home called exactly once) -- the program stays grayed while homing runs');
brTick(brG, 2, 2, 'Home');
brTick(brG, 2, 2, 'Idle');
ok(brG.api.gate() === 'free' && brG.buckets[BR_GATE_SEL].disabled === false, 'gate 3 (homing complete, back at Idle): the lock releases and the whole program comes live -- the gate removes exactly its own disables');
brTick(brG, 2, 5, 'Alarm');
ok(brG.api.gate() === 'locked' && brG.buckets[BR_GATE_SEL].disabled === true && brG.buckets['#stopBtn'].disabled !== true, 'mid-session alarm: the gray-out returns -- and the stop is STILL never disabled');
delete global.laststatus;
// ---- BR-S: every box its own Set ----
const brSurf41 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
const brSurf40 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v40.js'), 'utf8');
const BR_BOX_B = '// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) BEGIN ---';
const BR_BOX_E = '// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) END -----';
const brBoxBlock = brSurf41.substring(brSurf41.indexOf(BR_BOX_B), brSurf41.indexOf(BR_BOX_E) + BR_BOX_E.length);
ok(brBoxBlock.length > 1500 && brBoxBlock.indexOf('function surfSlabBoxSet(') >= 0 && brBoxBlock.indexOf('function surfSlabBoxPanelHtml(') >= 0, 'box set: the per-box Set block is present in surfacing-v41');
const brSurf41Stripped = brSurf41.split(brBoxBlock + '\n\n').join('').split('\n').filter(function(l) { return l.indexOf('surfSlabBoxPanelHtml') < 0 && l.indexOf('surfStartupLocked == "function"') < 0; }).join('\n').split(' : (i2 < 3 ? [0, 0.5, 1][i2 % 3] : [1, 0.5, 0][i2 % 3]); // SBL v3.5.5 video fix: fallback mirrors the end-B flip -- Z4 back-right, Z6 front-right, always').join(' : [0, 0.5, 1][i2 % 3];').split("surfSlabAddCircleZ()'>Set</button>").join("surfSlabAddCircleZ()'>Add</button>").split('beside its red circle, then Set.').join('beside its red circle, then Add.').split('<b>" + ((typeof surfSlabPointNames == "function") ? surfSlabPointNames(h) : ("Z" + (h + 1))) + "</b></td>"; // SBL v3.5.5 video fix: the column names the readings of the point (X1 - Y1 - Z1)').join('<b>Z" + (h + 1) + "</b></td>";');
ok(brSurf41Stripped.split('\n').slice(2).join('\n') === brSurf40, 'box scope: surfacing-v41 is v40 plus the two header lines, the per-box block, one render line, one guard line and the named video-fix lines ONLY (the two diagram fallbacks, the circle-Z Set button and its message, the review-grid column header) -- the locked corner spec and all cutting math are byte-identical');
const BR_LABELS = ['Y1', 'X1', 'Z1', 'Z2', 'Z3', 'X2', 'Y2', 'Y3', 'X3', 'Z4', 'Z5', 'X4', 'Y4', 'Z6'];
const brP = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brP);
const brPanel0 = brP.api.boxPanel();
let brOrderOk = brPanel0.indexOf('Set any reading on its own') >= 0;
let brLastIx = -1;
BR_LABELS.forEach(function(lab) { const ix = brPanel0.indexOf('surfSlabBoxSet("' + lab + '")'); if (ix < 0 || ix < brLastIx) { brOrderOk = false; } brLastIx = ix; });
ok(brOrderOk, 'box panel: all fourteen readings render in the walk order, each with its OWN Set button');
ok((brPanel0.match(/not set/g) || []).length === 14, 'box panel: before any set, every reading honestly shows not set');
const BR_POS = { Y1: [-12.7, -12.7, 50.8], X1: [-12.7, -12.7, 50.8], Z1: [-12.7, -12.7, 50.8], Z2: [-12.7, 247.65, 48], Z3: [-12.7, 508, 50.8], X2: [-12.7, 508, 50.8], Y2: [-12.7, 508, 50.8], Y3: [508, 508, 50.8], X3: [508, 508, 50.8], Z4: [508, 508, 50.8], Z5: [508, 247.65, 48], X4: [508, -12.7, 50.8], Y4: [508, -12.7, 50.8], Z6: [508, -12.7, 50.8] };
const brB = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brB);
brB.setPos(-12.7, -12.7, 50.8);
brB.api.boxSet('Y1');
ok(brB.api.cornerEdits()[0] && brB.api.cornerEdits()[0].y === -12.7 && typeof brB.api.cornerEdits()[0].x === 'undefined' && brB.api.points().length === 0, 'box set: Y1 captured the live Y into corner 1 Y box ONLY -- no X, no point, nothing else moved');
ok(brB.api.loopStep() === 0 && brB.slabMsg().indexOf('was NOT set') < 0, 'box set: the walk is untouched (never started, never advanced) and the set spoke its success');
['Y1', 'X1', 'Z1', 'Z2', 'X2', 'Y2', 'Z3', 'Y3', 'X3', 'Z4', 'Z5', 'X4', 'Y4', 'Z6'].forEach(function(lab) { const p = BR_POS[lab]; brB.setPos(p[0], p[1], p[2]); brB.api.boxSet(lab); });
ok(brB.api.points().length === 6, 'box set: the full fourteen, set box by box (each corner\'s X/Y before its Z, middles in point order), land all six points');
ok((brB.api.boxPanel().match(/not set/g) || []).length === 0, 'box panel: after the fourteen sets, no reading shows not set');
const brW = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brW);
brW.api.loopStart();
BR_LABELS.forEach(function(lab) { const p = BR_POS[lab]; brW.setPos(p[0], p[1], p[2]); brW.api.loopSet(); });
ok(brW.api.loopStep() === 15 && brW.api.points().length === 6, 'walk (control): the same fourteen readings through the walk land all six points and finish the loop');
ok(JSON.stringify(brB.api.points()) === JSON.stringify(brW.api.points()) && JSON.stringify(brB.api.cornerEdits()) === JSON.stringify(brW.api.cornerEdits()), 'box set == walk set: identical points and corner edits -- the same job either way');
const brF = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brF);
brF.setPos(-12.7, 508, 50.8);
brF.api.boxSet('Z3');
ok(brF.api.points().length === 0 && brF.slabMsg().indexOf('was NOT set') >= 0, 'box set failure (height before its corner): NOT set, said out loud on the wizard -- never silent');
brF.setConn(0);
brF.api.boxSet('X1');
ok(Object.keys(brF.api.cornerEdits()).length === 0 && brF.slabMsg().indexOf('was NOT set') >= 0, 'box set failure (not connected): NOT set, said out loud, nothing stored');
brF.setConn(2);
brF.setPos(NaN, 0, 0);
brF.api.boxSet('X1');
ok(Object.keys(brF.api.cornerEdits()).length === 0 && brF.slabMsg().indexOf('was NOT set') >= 0, 'box set failure (no live reading): NOT set, said out loud, nothing stored');
ok(brBoxBlock.indexOf('surfJogContinuousOn') >= 0 && brBoxBlock.indexOf('surfJogSetContinuous("slab", false)') >= 0, 'box set: the continuous-jog force-off rides in the box Set, mirrored from the walk');
// ---- BR-D: drag is not minimize ----
const brMain47 = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');
const brDragB = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----';
const brDragE = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------';
const brMinB = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---';
const brMinE = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) END -----';
const brDragBlock = brMain47.substring(brMain47.indexOf(brDragB), brMain47.indexOf(brDragE) + brDragE.length);
const brMinBlock = brMain47.substring(brMain47.indexOf(brMinB), brMain47.indexOf(brMinE) + brMinE.length);
ok(brDragBlock.indexOf('function sblDragSwallowClick(') >= 0 && brDragBlock.indexOf("addEventListener('click', sblDragSwallowClick, true)") >= 0, 'drag guard: the capture-phase click swallow is registered in the drag block');
function brMinWorld() {
  const listeners = {};
  const doc = {
    __dialogs: [],
    addEventListener: function(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    createElement: function(tag) { return blMakeEl(tag, []); },
    head: blMakeEl('head', []),
    documentElement: blMakeEl('html', []),
    body: blMakeEl('body', []),
    querySelectorAll: function(sel) { return sel === '.dialog' ? doc.__dialogs.slice() : []; },
    getElementById: function() { return null; }
  };
  const factory = new Function('document', 'window',
    brDragBlock + '\n' + brMinBlock + '\nreturn { dragDown: sblDragOnDown, dragMove: sblDragOnMove, dragUp: sblDragOnUp, pressDown: sblDragPressDown, pressUp: sblDragPressUp, swallow: sblDragSwallowClick, dragState: function() { return sblDrag; }, minSet: sblMinSet, decorate: sblMinDecorate, docked: function() { return sblDockedDialogs.slice(); } };');
  const api = factory(doc, { innerWidth: 1920, innerHeight: 1080 });
  return { api: api, doc: doc };
}
function brEv(x, y) { const ev = { clientX: x, clientY: y, stopped: false, prevented: false, stopPropagation: function() { ev.stopped = true; }, stopImmediatePropagation: function() { ev.stopped = true; }, preventDefault: function() { ev.prevented = true; } }; return ev; }
const brDW = brMinWorld();
const brDA = blMakeDialog(brDW, 'Wizard');
brDW.api.decorate(brDA.dlg);
brDW.api.pressDown(brEv(130, 95));
brDW.api.dragDown({ target: brDA.title, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
brDW.api.dragMove({ clientX: 330, clientY: 195, preventDefault: function() {} });
brDW.api.pressUp(brEv(330, 195));
const brClick1 = brEv(330, 195);
brDW.api.swallow(brClick1);
brDW.api.dragUp();
ok(brDA.dlg.style.left === '320px' && brDA.dlg.style.top === '190px', 'drag: a title drag MOVES the dialog to the drop point (120,90 -> 320,190)');
ok(brDA.dlg.style.width === '560px' && brDA.dlg.style.height === '200px', 'drag (the video resize, ~1:02 in -- "not supposed to resize when I move it"): the drag PINNED the size the dialog had when the drag began (560x200 in this world) -- the px left/top rewrite can no longer collapse a CSS-sized dialog');
ok(!brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 0 && brClick1.stopped === true, 'drag: the moved press changed NOTHING about minimize state -- and its trailing click was swallowed, so no click handler anywhere can act on it');
const brBtn = brDA.dlg.__sblMinBtn;
brDW.api.pressDown(brEv(400, 95));
brDW.api.dragDown({ target: brBtn, button: 0, clientX: 400, clientY: 95, preventDefault: function() {} });
ok(brDW.api.dragState() !== null && brDW.api.dragState().el === brDA.dlg, 'drag (the reported bug): a press ON the minimize button now starts the drag instead of arming a minimize');
brDW.api.dragMove({ clientX: 550, clientY: 155, preventDefault: function() {} });
brDW.api.pressUp(brEv(550, 155));
const brClick2 = brEv(550, 155);
brDW.api.swallow(brClick2);
brDW.api.dragUp();
ok(brClick2.stopped === true && !brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 0, 'drag (the reported bug): pulling the dialog by its minimize button moves it and does NOT minimize it -- the moved click never reaches the button');
ok(brDA.dlg.style.left === '470px' && brDA.dlg.style.top === '250px' && brDA.dlg.style.width === '560px' && brDA.dlg.style.height === '200px', 'drag (the video resize, second drag): the dialog sits at the second drop point (470,250) at the SAME pinned size -- two drags, zero resize');
brDW.api.pressDown(brEv(500, 100));
brDW.api.dragDown({ target: brBtn, button: 0, clientX: 500, clientY: 100, preventDefault: function() {} });
brDW.api.dragUp();
brDW.api.pressUp(brEv(500, 100));
const brClick3 = brEv(500, 100);
brDW.api.swallow(brClick3);
ok(brClick3.stopped === false, 'minimize still works: an UNMOVED press on the minimize button is a real click -- nothing swallows it');
brBtn.__handlers.click[0]({ stopPropagation: function() {} });
ok(brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 1, 'minimize still works: that unmoved click minimizes, exactly as v3.4.1 intended');
brBtn.__handlers.click[0]({ stopPropagation: function() {} });
ok(!brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 0 && brDA.dlg.style.left === '470px' && brDA.dlg.style.top === '250px' && brDA.dlg.style.width === '560px' && brDA.dlg.style.height === '200px', 'drag + minimize round trip: restoring a twice-dragged dialog brings back the dragged place at the pinned size -- drag, dock and restore together never resize it');

// ---------------------------------------------------------------- BS
section('BS. v3.5.5 VIDEO FIX (session video 2026-12-13_17-37-50, ~4:45 in): with the Width/Length boxes blank, the capture diagram drew Z4 at the FRONT-right and Z6 at the BACK-right -- swapped against the locked corner map -- because the no-layout fallback in both diagram builders ran the second end front-to-back. The fallback now mirrors surfSlabLayoutPoint\'s end-B flip: Z4 back-right, Z6 front-right, in every state');
ok(bjSurf35.split('[1, 0.5, 0][i2 % 3]').length - 1 === 2, 'video fix: both diagram builders (capture + corners-confirm) carry the flipped no-layout fallback');
function bsZPos(svg) {
  const map = {};
  const re = /<circle cx='([0-9.]+)' cy='([0-9.]+)'[^>]*\/><text[^>]*>(Z[1-6])</g;
  let m;
  while ((m = re.exec(svg)) !== null) { map[m[3]] = { x: parseFloat(m[1]), y: parseFloat(m[2]) }; }
  return map;
}
function bsOrder(map) {
  return !!(map.Z1 && map.Z2 && map.Z3 && map.Z4 && map.Z5 && map.Z6 &&
    map.Z3.y < map.Z2.y && map.Z2.y < map.Z1.y &&
    map.Z4.y < map.Z5.y && map.Z5.y < map.Z6.y &&
    map.Z1.x < map.Z4.x && map.Z3.x < map.Z6.x);
}
const bsSim = mkBdSim(bjSurf35, {}, false);
bsSim.api.populate(); bsSim.api.setUnits('mm');
bsSim.fields['#surfaceDiameter'] = '12.7'; bsSim.fields['#surfaceX'] = '610'; bsSim.fields['#surfaceY'] = '610'; bsSim.fields['#surfaceDirection'] = 'X'; bsSim.fields['#surfaceCupMode'] = 'slab';
bsSim.api.openSlab(); bsSim.api.slabZeroAlready();
ok(bsOrder(bsZPos(bsSim.api.svgPoints())), 'diagram (form filled): Z1 front-left, Z3 back-left, Z4 back-right, Z6 front-right -- the locked corner map');
bsSim.fields['#surfaceX'] = ''; bsSim.fields['#surfaceY'] = '';
ok(bsSim.api.layout(0) === null, 'video state reproduced: with Width/Length blank the layout is null -- the fallback draws the diagram');
ok(bsOrder(bsZPos(bsSim.api.svgPoints())), 'video fix (form blank): the fallback capture diagram STILL puts Z4 at the back-right and Z6 at the front-right -- never swapped');
bsSim.api.setPoints([{x:10,y:10,z:30},{x:10,y:300,z:31},{x:10,y:590,z:32},{x:600,y:590,z:33},{x:600,y:300,z:34},{x:600,y:10,z:35}]);
const bsQuadMap = bsZPos(bsSim.api.svgQuad());
ok(!!(bsQuadMap.Z4 && bsQuadMap.Z6 && bsQuadMap.Z4.y < bsQuadMap.Z6.y && bsQuadMap.Z3.y < bsQuadMap.Z1.y), 'video fix (corners-confirm, form blank): the quadrilateral picture also keeps Z4 back-right and Z6 front-right');
const bsRows = bsSim.api.rows();
ok(bsRows.indexOf('<b>X1 · Y1 · Z1</b>') >= 0 && bsRows.indexOf('<b>X2 · Y2 · Z3</b>') >= 0 && bsRows.indexOf('<b>X3 · Y3 · Z4</b>') >= 0 && bsRows.indexOf('<b>X4 · Y4 · Z6</b>') >= 0, 'grid names (video fix, ~6:15 in): each corner point column in the review grid names all three of its readings -- the captured X says X1, the Y says Y1');
ok(bsRows.indexOf('<b>Z2</b>') >= 0 && bsRows.indexOf('<b>Z5</b>') >= 0, 'grid names: the two middle points keep their Z name alone -- they have no X/Y names of their own');
bsSim.api.setPoints([]);
ok(bsSim.api.svgPoints().indexOf("surfSlabAddCircleZ()'>Set</button>") >= 0, 'circle-Z button (video fix, ~5:42 in): the button beside the red circle says Set -- Dennis: "It says add that should say set"');
// -- the typing fix: the guard verdicts stand; the LISTENER stops eating text --
const bsKb4 = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v4.js'), 'utf8');
const bsKb3 = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v3.js'), 'utf8');
function bsVarFnSrc(text, marker) {
  const at = text.indexOf(marker);
  if (at < 0) { return ''; }
  const fAt = text.indexOf('function', at);
  let depth = 0;
  for (let i = text.indexOf('{', fAt); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(fAt, i + 1); } }
  }
  return '';
}
const bsKb4Body = bsKb4.split('\n').slice(2).join('\n');
const bsListener4Src = bsVarFnSrc(bsKb4Body, 'var sblGuardListener');
const bsListener3Src = bsVarFnSrc(bsKb3, 'var sblGuardListener');
ok(bsListener4Src.length > 200 && bsKb4Body.split(bsListener4Src).join('') === bsKb3.split(bsListener3Src).join(''), 'typing fix scope: keyboard-v4 is keyboard-v3 plus its two header lines and the listener split ONLY -- the guard, the map and every binding are byte-identical');
const bsMap = { xP: 'right', froInc: 'q', jogSpeedM: '0', aM: '1', aP: '2', jogSpeedP: '.', estop: 'esc' };
function bsMakeGuard(cs) {
  return new Function('keyboardShortcuts', 'buttonsarray', 'laststatus',
    boFnSrc(bsKb4, 'sblHotkeyCombo') + '\n' + boVarSrc(bsKb4, 'sblHotkeyMachineActions') + '\n' + boFnSrc(bsKb4, 'sblHotkeyGuard') + '\nreturn sblHotkeyGuard;')(bsMap, [], { comms: { connectionStatus: cs } });
}
const bsListenerOff = new Function('sblHotkeyGuard', 'return (' + bsListener4Src + ');')(bsMakeGuard(0));
const bsListenerOn = new Function('sblHotkeyGuard', 'return (' + bsListener4Src + ');')(bsMakeGuard(2));
function bsKey(listener, key, keyCode, target) {
  const ev = { key: key, keyCode: keyCode || 0, target: target, stopped: false, prevented: false,
    stopPropagation: function() { this.stopped = true; }, stopImmediatePropagation: function() { this.stopped = true; }, preventDefault: function() { this.prevented = true; } };
  listener(ev);
  return ev;
}
const bsInputT = { tagName: 'INPUT', classList: { contains: function() { return false; } } };
const bsBodyT = { tagName: 'BODY', classList: { contains: function() { return false; } } };
const bsEv0 = bsKey(bsListenerOff, '0', 48, bsInputT);
ok(bsEv0.stopped === true && bsEv0.prevented === false, 'typing fix (the video bug, ~1:37 in): "0" typed in a box is stopped as a shortcut but NOT preventDefaulted -- the digit lands as text; in v3.5.4 it vanished');
const bsEv1 = bsKey(bsListenerOff, '1', 49, bsInputT);
const bsEv2 = bsKey(bsListenerOff, '2', 50, bsInputT);
const bsEvDot = bsKey(bsListenerOff, '.', 190, bsInputT);
ok(bsEv1.prevented === false && bsEv2.prevented === false && bsEvDot.prevented === false, 'typing fix: "1", "2" and "." typed in a box also land -- so 20400 types in full, not as "4"');
const bsEvQ = bsKey(bsListenerOff, 'q', 81, bsInputT);
ok(bsEvQ.stopped === true && bsEvQ.prevented === false, 'typing fix: a letter shortcut (Q, feed override) typed in a box is text too -- blocked as a command, kept as a character');
const bsEvOff = bsKey(bsListenerOff, 'ArrowRight', 39, bsBodyT);
ok(bsEvOff.stopped === true && bsEvOff.prevented === true, 'typing fix: a machine key pressed on the main screen while disconnected is still fully blocked -- propagation stopped AND default prevented');
const bsEvOn = bsKey(bsListenerOn, '0', 48, bsBodyT);
ok(bsEvOn.stopped === false && bsEvOn.prevented === false, 'typing fix: "0" on the main screen while connected passes through as the ordinary jog-speed press it always was');
const bsEvEsc = bsKey(bsListenerOff, 'Escape', 27, bsBodyT);
ok(bsEvEsc.stopped === false && bsEvEsc.prevented === false, 'typing fix: the stop key is never blocked by the listener either -- Esc passes through in every state');
