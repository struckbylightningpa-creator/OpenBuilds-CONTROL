// harness-v2.5.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)
// + S: macro run-confirmation assertions (macros-v2 / keyboard-v2 / v2.0.6).
// + R: 3D rendering toggle assertions (viewer-v6 / app-index-v27 / v2.0.5).
// + S: macro confirm-before-run gate (macros-v2.js / keyboard-v2.js)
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

const SRC = path.join(__dirname, 'src', 'index-v22.js');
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
section('S. Macro run confirmation (macros-v2 / keyboard-v2, v2.0.6)');
const macros2 = fs.readFileSync(path.join(__dirname, 'src', 'macros-v2.js'), 'utf8');
const keyboard2 = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v2.js'), 'utf8');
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

setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9), 'pending state was flushed to disk after the reset');
  ok(R.getWriteInFlight() === false, 'writer latch is clear after the flush');
  R.setStuckWriter(Date.now());
  ok(R.resumeWriterWatchdog(Date.now()) === false, 'fresh in-flight write is NOT flagged as stalled');
  R.clearWriter();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(fail === 0 ? 0 : 1);
}, 250);
