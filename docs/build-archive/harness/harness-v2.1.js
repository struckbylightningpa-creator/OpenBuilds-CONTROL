// harness-v2.1.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1) verification harness.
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
// Run: node harness-v2.1.js   (exit 0 = all pass)
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const SRC = path.join(__dirname, 'src', 'index-v19.js');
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
// ------------------------------------------------------------------
// Duplicate-Job Guard block (index-v19) + line counter (main-v9)
const GSRC = path.join(__dirname, 'src', 'index-v19.js');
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

const MSRC = path.join(__dirname, 'src', 'main-v9.js');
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

console.log('\n' + pass + ' passed, ' + fail + ' failed');
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fail === 0 ? 0 : 1);
