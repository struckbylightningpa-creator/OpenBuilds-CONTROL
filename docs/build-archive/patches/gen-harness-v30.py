import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v2.5.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

rep("// harness-v2.5.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)",
    "// harness-v3.0.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)\n// + T-Z: v3.0 — defect fixes 1-3 (index-v23 / websocket-v20), the\n//      Projects engine exercised headless with the vendored sql.js,\n//      section 6.1 rendering auto-suspend (viewer-v7), section 6.2\n//      mini DRO statics, and the v3.0.0 stamp checks.")
rep("const SRC = path.join(__dirname, 'src', 'index-v22.js');",
    "const SRC = path.join(__dirname, 'src', 'index-v23.js');")

sections = r'''
// ---------------------------------------------------------------- T
section('T. Defect 1: alarm stop classification (index-v23 / websocket-v20)');
const idx23 = fs.readFileSync(path.join(__dirname, 'src', 'index-v23.js'), 'utf8');
const ws20 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v20.js'), 'utf8');
const main14 = fs.readFileSync(path.join(__dirname, 'src', 'main-v14.js'), 'utf8');
const viewer7 = fs.readFileSync(path.join(__dirname, 'src', 'viewer-v7.js'), 'utf8');
const html29 = fs.readFileSync(path.join(__dirname, 'app-index-v29.html'), 'utf8');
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
section('U. Defect 3: line-number domains (index-v23 / websocket-v20)');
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
section('X. Section 6.2: mini DRO (minidro-v1.html / index-v23 / app-index-v29)');
const minidro = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v1.html'), 'utf8');
ok(minidro.indexOf("socket.on('status'") >= 0 && minidro.indexOf('machine.position') >= 0, 'mini DRO: position comes from the status stream (work position)');
ok(minidro.indexOf("socket.emit('feedOverride', v)") >= 0, 'mini DRO: the feed slider emits the standard feedOverride event');
ok(minidro.indexOf('min="10" max="200" step="5"') >= 0, 'mini DRO: slider range 10-200 step 5');
ok(minidro.indexOf("emit('pause'") < 0 && minidro.indexOf("emit('stop'") < 0 && minidro.toLowerCase().indexOf('feed hold') < 0, 'mini DRO: NO hold/resume/stop controls (Dennis\'s ruling)');
ok(idx23.indexOf("socket.on('toggleMiniDro'") >= 0 && idx23.indexOf('/minidro.html') >= 0, 'server: mini DRO window + toggle event exist');
ok(idx23.indexOf('alwaysOnTop: true') >= 0 && idx23.indexOf('minidro-bounds.json') >= 0, 'server: window is always-on-top with persisted bounds');
ok(html29.indexOf('onclick="toggleMiniDro()"') >= 0 && html29.indexOf('onclick="openProjectsDialog()"') >= 0, 'ribbon: Projects + Mini DRO buttons present');
ok(html29.indexOf('js/projects.js') >= 0, 'app page loads projects.js');
ok(html29.indexOf('id="sblRenderingPausedMsg"') >= 0, 'app page carries the rendering-paused message');

// ---------------------------------------------------------------- Y
section('Y. v3.0.0 stamps — no stale labels');
const pkg30 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v3.0.json'), 'utf8'));
ok(pkg30.version === '3.0.0', 'package-v3.0.json reports version 3.0.0');
ok(main14.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.0.0";') >= 0, 'main-v14 window label stamped v3.0.0');
ok(html29.indexOf('Struck By Lightning v3.0.0') >= 0 && html29.indexOf('build v3.0.0') >= 0, 'app-index-v29 header/title stamped v3.0.0');
ok(html29.indexOf('Struck By Lightning v2.0') < 0 && html29.indexOf('build v2.0') < 0 && main14.indexOf('Struck By Lightning v2.0') < 0, 'no stale v2.0.x user-visible labels (the v2.0.3 lesson)');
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

'''

anchor = "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),"
rep(anchor, sections + anchor)

old_tail = """  R.clearWriter();
  console.log('\\n' + pass + ' passed, ' + fail + ' failed');
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(fail === 0 ? 0 : 1);
}, 250);"""
new_tail = """  R.clearWriter();
  runEngineTests().then(function() {
    console.log('\\n' + pass + ' passed, ' + fail + ' failed');
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(fail === 0 ? 0 : 1);
  }, function(engineErr) {
    ok(false, 'projects engine tests crashed: ' + (engineErr && engineErr.message));
    console.log('\\n' + pass + ' passed, ' + fail + ' failed');
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(1);
  });
}, 250);"""
rep(old_tail, new_tail)

(root/'harness-v3.0.js').write_text(h, encoding='utf-8')
print('generated harness-v3.0.js')
