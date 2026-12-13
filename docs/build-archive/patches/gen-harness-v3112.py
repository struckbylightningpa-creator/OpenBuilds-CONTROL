import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.11.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v3112: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

def blanket(old, new, count):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v3112: blanket expected {count} of {old!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# --- retarget: v3.1.11 -> v3.1.12 sources --------------------------------
# File-version tokens first (counts verified against the
# v3.1.11 harness): every occurrence names the CURRENT file.
# index-v29 -> index-v30 is new in this round: v3.1.12 is
# the first build since v3.1.2 to change the main process.
blanket('surfacing-v26', 'surfacing-v27', 12)
blanket('main-v28', 'main-v29', 6)
blanket('app-index-v44', 'app-index-v45', 8)
blanket('index-v29', 'index-v30', 20)
rep("section('Y. v3.1.11 stamps", "section('Y. v3.1.12 stamps")
rep("'package-v3.1.11.json'", "'package-v3.1.12.json'")
rep("pkg31.version === '3.1.11'", "pkg31.version === '3.1.12'")
rep("reports version 3.1.11'", "reports version 3.1.12'")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.11";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.12";')
rep("'main-v29 window label stamped v3.1.11'", "'main-v29 window label stamped v3.1.12'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.11') >= 0 && html30.indexOf('build v3.1.11') >= 0,",
    "ok(html30.indexOf('Struck By Lightning v3.1.12') >= 0 && html30.indexOf('build v3.1.12') >= 0,")
rep("'app-index-v45 header/title stamped v3.1.11'", "'app-index-v45 header/title stamped v3.1.12'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.10') < 0 && html30.indexOf('build v3.1.10') < 0 && main15.indexOf('Struck By Lightning v3.1.10') < 0, 'no stale v3.1.10 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.11') < 0 && html30.indexOf('build v3.1.11') < 0 && main15.indexOf('Struck By Lightning v3.1.11') < 0, 'no stale v3.1.11 user-visible labels (the v2.0.3 lesson)');")

# --- sections AX + AY, inserted before the closing async block ------------
AX_JS = r'''
// ---------------------------------------------------------------- AX
section('AX. v3.1.12: THE ALREADY-ZEROED DOOR -- "I already zeroed off the wasteboard" on both zero steps (surfacing-v27)');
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
ok(countIn(surf19, '>I already zeroed off the wasteboard</button>') === 2, 'door: the button is labelled in Dennis\'s words on both steps');
const axMeasureAffirmSrc = surfFnSrc('surfMeasureZeroAlready');
ok(axMeasureAffirmSrc.indexOf('surfSlabSaveZero();') >= 0 && axMeasureAffirmSrc.indexOf('sendGcode') < 0 && axMeasureAffirmSrc.indexOf('surfMeasureMove') < 0, 'door (measure): the affirm writes the record and cannot send anything -- no zeroing call, no move call in its source');
const axSlabAffirmSrc = surfFnSrc('surfSlabZeroAlready');
ok(axSlabAffirmSrc.indexOf('surfSlabSaveZero();') >= 0 && axSlabAffirmSrc.indexOf('surfSlabZeroAffirmed = true') >= 0 && axSlabAffirmSrc.indexOf('sendGcode') < 0, 'door (slab): the affirm writes the record, marks the session affirmed, and cannot send anything');
ok(surfFnSrc('surfMeasureZeroDone').indexOf('surfMeasureMove();') >= 0 && surfFnSrc('surfMeasureSetZero').indexOf('G10 P0 L20 Z0') >= 0, 'door: the FRESH measure zero path is untouched -- it still zeroes (G10) and still auto-moves to Point 1');

const axNames = ['surfStatus', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfMeasureMsg', 'surfSlabMsg', 'surfFmt', 'surfJogStepVal', 'surfJog', 'surfJogContinuousOn', 'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfCupSaveHeights', 'surfMeasureBuildPoints', 'surfMeasureOpen', 'surfMeasureRender', 'surfMeasureRows', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureMove', 'surfMeasureRecord', 'surfMeasureZeroAlready', 'surfSlabSaveZero'];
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
    'var surfSlabZeroStored = null;',
    'var surfSlabZeroAsked = false;',
    'var surfSlabZeroFromStore = false;',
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
section('AY. v3.1.12: THE X QUITS -- closing the main window closes the program (index-v30 / app-index-v45)');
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

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    AX_JS + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)")

(root/'harness-v3.1.12.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V3112-OK')
