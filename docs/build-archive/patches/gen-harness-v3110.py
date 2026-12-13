import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.9.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v3110: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

def blanket(old, new, count):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v3110: blanket expected {count} of {old!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# --- retarget: v3.1.9 -> v3.1.10 sources -----------------------------------
# File-version tokens first (counts verified against the
# v3.1.9 harness): every occurrence names the CURRENT file.
blanket('surfacing-v24', 'surfacing-v25', 10)
blanket('main-v26', 'main-v27', 6)
blanket('app-index-v42', 'app-index-v43', 8)
rep("section('Y. v3.1.9 stamps", "section('Y. v3.1.10 stamps")
rep("'package-v3.1.9.json'", "'package-v3.1.10.json'")
rep("pkg31.version === '3.1.9'", "pkg31.version === '3.1.10'")
rep("reports version 3.1.9'", "reports version 3.1.10'")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.9";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.10";')
rep("'main-v27 window label stamped v3.1.9'", "'main-v27 window label stamped v3.1.10'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.9') >= 0 && html30.indexOf('build v3.1.9') >= 0,",
    "ok(html30.indexOf('Struck By Lightning v3.1.10') >= 0 && html30.indexOf('build v3.1.10') >= 0,")
rep("'app-index-v43 header/title stamped v3.1.9'", "'app-index-v43 header/title stamped v3.1.10'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.8') < 0 && html30.indexOf('build v3.1.8') < 0 && main15.indexOf('Struck By Lightning v3.1.8') < 0, 'no stale v3.1.8 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.9') < 0 && html30.indexOf('build v3.1.9') < 0 && main15.indexOf('Struck By Lightning v3.1.9') < 0, 'no stale v3.1.9 user-visible labels (the v2.0.3 lesson)');")

# --- AO sim: surfSlabSetZero now records the stored zero -------------------
# It calls surfSlabSaveZero (v3.1.10), so the AO sim gains
# the function, its state vars, and a localStorage to write
# to. (AP/AR reuse aoSrc but never call the zero path.)
rep("'surfSlabSummaryUpdate', 'surfSlabSavePoints', 'surfStartupLocked'];",
    "'surfSlabSummaryUpdate', 'surfSlabSavePoints', 'surfStartupLocked', 'surfSlabSaveZero'];")
rep("""    'var jogRateX = 4000; var jogRateZ = 2000;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'function surfSlabRender() {}',
    'function surfMeasureRender() {}'""",
    """    'var jogRateX = 4000; var jogRateZ = 2000;',
    'var surfSlabZeroStored = null; var surfSlabZeroFromStore = false;',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'function surfSlabRender() {}',
    'function surfMeasureRender() {}'""")
rep("  const factory = new Function('document', '$', '__msgsBox', prelude + '\\n' + aoSrc + '\\nreturn { connected: surfMeasureConnected, jobRunning: surfJobRunning, jog: surfJog, slabJog: surfSlabJog, measureZero: surfMeasureSetZero, measureMove: surfMeasureMove, slabZero: surfSlabSetZero, slabCapture: surfSlabCapture, sent: __sent, msgs: __msgsBox, slabPoints: function() { return surfSlabPoints; }, slabZeroed: function() { return surfSlabZeroed; }, setMeasurePoints: function(p) { surfMeasurePoints = p; surfMeasureStep = 0; } };');",
    "  const factory = new Function('document', '$', '__msgsBox', 'localStorage', prelude + '\\n' + aoSrc + '\\nreturn { connected: surfMeasureConnected, jobRunning: surfJobRunning, jog: surfJog, slabJog: surfSlabJog, measureZero: surfMeasureSetZero, measureMove: surfMeasureMove, slabZero: surfSlabSetZero, slabCapture: surfSlabCapture, sent: __sent, msgs: __msgsBox, slabPoints: function() { return surfSlabPoints; }, slabZeroed: function() { return surfSlabZeroed; }, setMeasurePoints: function(p) { surfMeasurePoints = p; surfMeasureStep = 0; } };');")
rep("  return factory(docStub, jqStub, extMsgs);\n}\nfunction aoSetStatus(conn, run) {",
    "  return factory(docStub, jqStub, extMsgs, { getItem: function(k) { return null; }, setItem: function(k, v) {} });\n}\nfunction aoSetStatus(conn, run) {")

# --- AQ sim: the render now calls the zero-note helpers --------------------
rep("'surfSlabJogPad', 'surfSlabRender', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear'];",
    "'surfSlabJogPad', 'surfSlabRender', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear',\n  'surfSlabSaveZero', 'surfSlabLoadZero', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroNote', 'surfSlabZeroWhen'];")
rep("    'var SURF_SLAB_POINTS_KEY = \"surfSlabPoints\";',",
    "    'var SURF_SLAB_POINTS_KEY = \"surfSlabPoints\";',\n    'var surfSlabZeroStored = null;',\n    'var surfSlabZeroAsked = false;',\n    'var surfSlabZeroFromStore = false;',\n    'var SURF_SLAB_ZERO_KEY = \"surfSlabZero\";',")

# --- section AV, inserted before the closing async block -------------------
AV_JS = r'''
// ---------------------------------------------------------------- AV
section('AV. v3.1.10: GRAIN DIRECTION label + STORED-ZERO REUSE -- ask about the bit (surfacing-v25)');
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
    'var surfSlabZeroStored = null;',
    'var surfSlabZeroAsked = false;',
    'var surfSlabZeroFromStore = false;',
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

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    AV_JS + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)")

(root/'harness-v3.1.10.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V3110-OK')
