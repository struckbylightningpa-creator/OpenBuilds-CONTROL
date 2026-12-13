import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.7.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v318: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# --- retarget: v3.1.7 -> v3.1.8 sources -------------------------------------
rep("section('Y. v3.1.7 stamps — no stale labels')",
    "section('Y. v3.1.8 stamps — no stale labels')")
rep("'package-v3.1.7.json'", "'package-v3.1.8.json'")
rep("pkg31.version === '3.1.7', 'package-v3.1.7.json reports version 3.1.7'",
    "pkg31.version === '3.1.8', 'package-v3.1.8.json reports version 3.1.8'")
rep("'src', 'main-v24.js'", "'src', 'main-v25.js'")
rep("'app-index-v40.html'", "'app-index-v41.html'")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.7";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.8";')
rep("'main-v24 window label stamped v3.1.7'", "'main-v25 window label stamped v3.1.8'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.7') >= 0 && html30.indexOf('build v3.1.7') >= 0,",
    "ok(html30.indexOf('Struck By Lightning v3.1.8') >= 0 && html30.indexOf('build v3.1.8') >= 0,")
rep("'app-index-v40 header/title stamped v3.1.7'", "'app-index-v41 header/title stamped v3.1.8'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.6') < 0 && html30.indexOf('build v3.1.6') < 0 && main15.indexOf('Struck By Lightning v3.1.6') < 0, 'no stale v3.1.6 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.7') < 0 && html30.indexOf('build v3.1.7') < 0 && main15.indexOf('Struck By Lightning v3.1.7') < 0, 'no stale v3.1.7 user-visible labels (the v2.0.3 lesson)');")
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v40)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v41)')")
rep("'main window: app-index-v40 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v41 carries the same two emits -- one shared pause/resume path'")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v40)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v41)')")
rep("section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v24 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v25 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v24 loads the asset for the splash'",
    "'thunder: main-v25 loads the asset for the splash'")
rep("section('AK. v3.1.3: Slab Flattening wizard (surfacing-v22)')",
    "section('AK. v3.1.3: Slab Flattening wizard (surfacing-v23)')")
rep("'src', 'surfacing-v22.js'", "'src', 'surfacing-v23.js'")
rep("section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v22)')",
    "section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v23)')")
rep("section('AM. v3.1.6: Dennis\\'s pick -- the classic tearing crackle -- and the splash lasts as long as the thunder (main-v24 / sbl-thunder.wav)')",
    "section('AM. v3.1.6: Dennis\\'s pick -- the classic tearing crackle -- and the splash lasts as long as the thunder (main-v25 / sbl-thunder.wav)')")
rep("section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v24 / app-index-v40)')",
    "section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v25 / app-index-v41)')")
rep("section('AO. v3.1.6 REGRESSION: the wizard reads the SAME connection state as the main window (surfacing-v22)')",
    "section('AO. v3.1.6 REGRESSION: the wizard reads the SAME connection state as the main window (surfacing-v23)')")
rep("// surfacing-v22.js against simulated broadcast states.",
    "// surfacing-v23.js against simulated broadcast states.")
rep("section('AP. v3.1.7: CONTINUOUS travel on the wizard jog pads -- the main window mechanism, mirrored (surfacing-v22)')",
    "section('AP. v3.1.7: CONTINUOUS travel on the wizard jog pads -- the main window mechanism, mirrored (surfacing-v23)')")
rep("// functions extracted from surfacing-v22.js.",
    "// functions extracted from surfacing-v23.js.")

# --- AO: capture now persists -- the sim needs the real save function -------
rep("'surfSlabFmt', 'surfSlabSummaryUpdate'];",
    "'surfSlabFmt', 'surfSlabSummaryUpdate', 'surfSlabSavePoints'];")

# --- AP: the travel sim needs the v3.1.8 hold-cap state vars ----------------
rep("    'var surfJogContRunning = false;',",
    "    'var surfJogContRunning = false;',\n    'var surfJogHoldTimer = null;',\n    'var surfJogMaxHoldMs = 30000;',\n    'var surfJogContFam = \"slab\";',")

# --- section AQ + AR, inserted before the closing async block ----------------
AQ_JS = r'''
// ---------------------------------------------------------------- AQ
section('AQ. v3.1.8: measurements survive a mishap -- persist / resume / edit / type (surfacing-v23)');
ok(surf19.indexOf('localStorage.setItem(SURF_SLAB_POINTS_KEY') >= 0, 'persistence: captured points are written to their own localStorage store');
ok(surf19.indexOf('function surfSlabLoadPoints(') >= 0 && countIn(surf19, 'surfSlabLoadPoints()') >= 3, 'persistence: points load back -- in the wizard restore and when the capture dialogue opens');
ok(countIn(surf19, 'surfSlabSavePoints();') >= 5, 'persistence: every mutation saves -- capture, undo, clear, edit and typed entry');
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
  'surfSlabJogPad', 'surfSlabRender', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear'];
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
    'var surfCurrentUnits = "mm";',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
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
section('AR. v3.1.8: RUNAWAY protection on the wizard jog pads (surfacing-v23)');
ok(surf19.indexOf('STOP - stop the carriage now') >= 0, 'runaway: both pads carry a prominent STOP button (it rides the shared mode row)');
ok(surf19.indexOf('var surfJogMaxHoldMs = 30000;') >= 0, 'runaway: the continuous-hold cap is 30 seconds');
ok(surf19.indexOf('function surfJogStopNow(') >= 0, 'runaway: the STOP handler exists');
ok(surf19.indexOf('window.addEventListener("blur"') >= 0, 'runaway: a window blur cancels a running travel');
ok(countIn(surf19, 'onclick: function() { surfJogTravelStop(); }') === 2, 'runaway: closing either measure dialogue (Done) cancels a running travel');
ok(countIn(surf19, "onmouseleave='surfJogRelease()'") >= 3, 'runaway: the pointer leaving the pad cancels, on top of leaving the button');

const arNames = ['surfJogFamilyMsg', 'surfJogFeedFor', 'surfJogContinuousOn', 'surfJogSetContinuous',
  'surfJogTravelStart', 'surfJogTravelStop', 'surfJogPress', 'surfJogRelease', 'surfJogStopNow',
  'surfJogSafetyInit', 'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfSlabJogPad',
  'surfJog', 'surfSlabJog', 'surfJogStepVal', 'surfSlabJogStepVal'];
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
'''

anchor_old = "\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),"
rep(anchor_old, AQ_JS + anchor_old)

(root/'harness-v3.1.8.js').write_text(h, encoding='utf-8')
print('wrote harness-v3.1.8.js', len(h))
