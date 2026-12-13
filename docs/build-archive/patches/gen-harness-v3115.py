import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root/'harness-v3.1.14.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.1.15 file set (the checks
# themselves are unchanged -- they now read the new
# sources). index-v30.js is unchanged in this build, so
# its mentions stay. The identity bases advance one
# generation: AZ + BA compared against the v3.1.13
# generator (surfacing-v28); identity in v3.1.15 means
# v30 vs the v3.1.14 generator (surfacing-v29).
rep('surfacing-v29', 'surfacing-v30', 17)
rep('surfacing-v28', 'surfacing-v29', 2)
rep('main-v31', 'main-v32', 6)
rep('app-index-v47', 'app-index-v48', 10)
rep('package-v3.1.14', 'package-v3.1.15', 2)

# Section Y stamps -> 3.1.15 (same shape as every bump;
# the file names inside these strings were already
# moved by the blanket retargets above).
rep("section('Y. v3.1.14 stamps — no stale labels');",
    "section('Y. v3.1.15 stamps — no stale labels');", 1)
rep("ok(pkg31.version === '3.1.14', 'package-v3.1.15.json reports version 3.1.14');",
    "ok(pkg31.version === '3.1.15', 'package-v3.1.15.json reports version 3.1.15');", 1)
rep('ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.14";\') >= 0, \'main-v32 window label stamped v3.1.14\');',
    'ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.15";\') >= 0, \'main-v32 window label stamped v3.1.15\');', 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.14') >= 0 && html30.indexOf('build v3.1.14') >= 0, 'app-index-v48 header/title stamped v3.1.14');",
    "ok(html30.indexOf('Struck By Lightning v3.1.15') >= 0 && html30.indexOf('build v3.1.15') >= 0, 'app-index-v48 header/title stamped v3.1.15');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.13') < 0 && html30.indexOf('build v3.1.13') < 0 && main15.indexOf('Struck By Lightning v3.1.13') < 0, 'no stale v3.1.13 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.14') < 0 && html30.indexOf('build v3.1.14') < 0 && main15.indexOf('Struck By Lightning v3.1.14') < 0, 'no stale v3.1.14 user-visible labels (the v2.0.3 lesson)');", 1)

# Identity-prose accuracy: after the retargets the AZ
# checks compare v30 against the v3.1.14 generator and
# BA's after-Confirm check compares against the v3.1.14
# job -- say so (the strings were one generation stale).
rep('to v3.1.12 for identical inputs', 'to v3.1.14 for identical inputs', 3)
rep('BYTE-IDENTICAL to the v3.1.13 job', 'BYTE-IDENTICAL to the v3.1.14 job', 1)

# ---------------------------------------------------------------- BB
BB = r'''
// ---------------------------------------------------------------- BB
section('BB. v3.1.15: CUP SETUP TYPED HEIGHTS -- an input field in case of crash for each of the 6 points (surfacing-v30)');
const surf22 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v30.js'), 'utf8');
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
const bbNames = baNames.concat(['surfMeasureTypeHeight']);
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
'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    BB + "\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)", 1)

(root/'harness-v3.1.15.js').write_text(text, encoding='utf-8')
print('GEN-HARNESS-V3115-OK')
