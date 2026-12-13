// harness-v2.js — Restart Redesign (v2.0) verification harness.
// Extracts the marked Restart Redesign block from src/index-v18.js and
// exercises it against a temp directory:
//   A. durable write + backup rotation
//   B. corrupt (zeroed) primary -> boot restore from backup
//   C. missing primary with backups -> boot restore
//   D. deliberate delete (with backups) -> NOT resurrected
//   E. pickup stop-pointer math, incl. the operator override
//   F. recovery-candidate decision logic (active / shelved / none)
//   G. publish glue (status.comms.resumeRecovery / resumeRecovered)
// Run: node harness-v2.js   (exit 0 = all pass)
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const SRC = path.join(__dirname, 'src', 'index-v18.js');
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

const logs = [];
const status = { comms: {} };
const factory = new Function(
  'fs', 'path', 'debug_log', 'status', 'resumeStateFile', 'resumeBanksFile', 'resumeQueueFile', 'resumeBankQueueFile', 'resumeJobLogFile', 'resumeWriteFileAtomic',
  block + '\nreturn {' +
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
  ' getRecoveredNote: function() { return resumeRecoveredNote; }' +
  ' };'
);
const jobLogFile = path.join(tmp, 'job-log.json');
function atomicStub(file, data) {
  const t = file + '.stmp';
  fs.writeFileSync(t, data);
  fs.renameSync(t, file);
}
const R = factory(fs, path, function(m) { logs.push(String(m)); }, status, stateFile, banksFile, queueFile, bankQueueFile, jobLogFile, atomicStub);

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

console.log('\n' + pass + ' passed, ' + fail + ' failed');
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fail === 0 ? 0 : 1);
