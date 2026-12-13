import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root/'harness-v3.1.13.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.1.14 file set (the checks
# themselves are unchanged -- they now read the new
# sources). index-v30.js is unchanged in this build, so
# its mentions stay. AZ's identity base advances from
# v27 (the v3.1.12 generator) to v28 (the v3.1.13
# generator): identity in v3.1.14 means v29 vs v28.
rep('surfacing-v28', 'surfacing-v29', 15)
rep('surfacing-v27', 'surfacing-v28', 1)
rep('main-v30', 'main-v31', 6)
rep('app-index-v46', 'app-index-v47', 9)
rep('package-v3.1.13', 'package-v3.1.14', 2)

# Section Y stamps -> 3.1.14 (same shape as every bump).
rep("section('Y. v3.1.13 stamps — no stale labels');",
    "section('Y. v3.1.14 stamps — no stale labels');", 1)
rep("ok(pkg31.version === '3.1.13', 'package-v3.1.14.json reports version 3.1.13');",
    "ok(pkg31.version === '3.1.14', 'package-v3.1.14.json reports version 3.1.14');", 1)
rep('ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.13";\') >= 0, \'main-v31 window label stamped v3.1.13\');',
    'ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.14";\') >= 0, \'main-v31 window label stamped v3.1.14\');', 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.13') >= 0 && html30.indexOf('build v3.1.13') >= 0, 'app-index-v47 header/title stamped v3.1.13');",
    "ok(html30.indexOf('Struck By Lightning v3.1.14') >= 0 && html30.indexOf('build v3.1.14') >= 0, 'app-index-v47 header/title stamped v3.1.14');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.12') < 0 && html30.indexOf('build v3.1.12') < 0 && main15.indexOf('Struck By Lightning v3.1.12') < 0, 'no stale v3.1.12 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.13') < 0 && html30.indexOf('build v3.1.13') < 0 && main15.indexOf('Struck By Lightning v3.1.13') < 0, 'no stale v3.1.13 user-visible labels (the v2.0.3 lesson)');", 1)

# Static adjustments -- three checks asserted the OLD
# dialogue bodies; v3.1.14 changes them on purpose (each
# is documented in the v3.1.14 manifest entry):
# (1) the scrolling-wrapper census: the capture + Cup
# Setup bodies no longer scroll (their dialogues grow),
# so 7 wrappers become 5 (form, Stage 2, three prompts).
rep("ok(countIn(surf19, 'max-height:74vh; overflow-y:auto') >= 6, 'slab: every wizard dialogue body scrolls on overflow (form, Cup Setup, capture, flip prompts)');",
    "ok(countIn(surf19, 'max-height:74vh; overflow-y:auto') === 5, 'slab: the scrolling wrappers remain on the form, Stage 2 and the prompts (v3.1.14: the capture + Cup Setup bodies do NOT scroll -- their dialogues grow to fit)');", 1)
# (2) the capture dialogue's fixed 92% width is gone --
# it sizes to its content now.
rep("ok(countIn(surf19, 'display:flex') >= 3 && surf19.indexOf(\"width: '92%'\") >= 0, 'slab: the capture dialogue is wide (92%) and columnar (flex columns: picture/plan beside jog/controls), scroll as backstop');",
    "ok(countIn(surf19, 'display:flex') >= 3 && surf19.indexOf(\"width: 'fit-content'\") >= 0, 'slab: the capture dialogue sizes to its content (fit-content, v3.1.14) and stays columnar (flex columns: picture/plan beside jog/controls)');", 1)
# (3) the save census: capture + typed entry now save
# through the shared surfSlabPushPoint, so the direct
# surfSlabSavePoints(); call sites are 4 (the push, undo,
# clear, edit) -- every mutation still saves.
rep("ok(countIn(surf19, 'surfSlabSavePoints();') >= 5, 'persistence: every mutation saves -- capture, undo, clear, edit and typed entry');",
    "ok(countIn(surf19, 'surfSlabSavePoints();') >= 4, 'persistence: every mutation saves -- capture + typed entry save through the shared push (v3.1.14), undo, clear and edit save directly');", 1)

# (4) the capture-store static: capture now lands
# through the shared surfSlabPushPoint -- the intent
# (the live work X/Y/Z stored as one point) is unchanged.
rep("ok(surf19.indexOf('surfSlabPoints.push({ x: w.x, y: w.y, z: w.z })') >= 0, 'slab: capture stores the live work X/Y/Z as one point');",
    "ok(surf19.indexOf('surfSlabPushPoint({ x: w.x, y: w.y, z: w.z })') >= 0, 'slab: capture stores the live work X/Y/Z as one point (v3.1.14: through the shared push every entry path uses)');", 1)

# Sim updates -- v29's functions call new helpers, and
# the renders read the new confirm-gate state; the sims
# that extract those functions gain the names, and every
# slab prelude gains the state declaration.
rep("'surfStartupLocked', 'surfSlabSaveZero'];",
    "'surfStartupLocked', 'surfSlabSaveZero', 'surfSlabPushPoint'];", 1)
rep("'surfSlabZeroNote', 'surfSlabZeroWhen'];",
    "'surfSlabZeroNote', 'surfSlabZeroWhen', 'surfSlabPushPoint', 'surfDialogRecenter', 'surfSlabSvgQuad'];", 1)
rep("'surfMeasureZeroAlready', 'surfSlabSaveZero'];",
    "'surfMeasureZeroAlready', 'surfSlabSaveZero', 'surfDialogRecenter'];", 1)
rep("'surfStage2Pick', 'surfStage2Build', 'surfStage2Close',",
    "'surfStage2Pick', 'surfStage2Build', 'surfStage2Close', 'surfStage1Close', 'surfDialogRecenter',", 1)
rep("'surfSlabSvgSide', 'surfSlabSvgTop', 'surfSlabSvgFlip', 'surfSlabSvgPoints', 'surfSlabSvgCup',",
    "'surfSlabSvgSide', 'surfSlabSvgTop', 'surfSlabSvgFlip', 'surfSlabSvgPoints', 'surfSlabSvgCup', 'surfSlabSvgQuad', 'surfSlabPushPoint', 'surfSlabLayoutPoint', 'surfSlabAddCircleZ', 'surfSlabConfirmCorners', 'surfSlabConfirmBack',", 1)
rep("'var surfSlabPoints = []; var surfSlabZeroed = false;',",
    "'var surfSlabPoints = []; var surfSlabZeroed = false;',\n    'var surfSlabConfirmStep = false;',", 4)
rep("'var surfSlabZeroed = false;',",
    "'var surfSlabZeroed = false;',\n    'var surfSlabConfirmStep = false;',", 3)

# ---------------------------------------------------------------- BA
BA = r'''
// ---------------------------------------------------------------- BA
section('BA. v3.1.14: THE DEAD-n FIX (Stage 1 stays open under Stage 2), width-expands, kind order Cupped/Slab/Flat, capture fit + circle-side Z, corners confirm (surfacing-v29)');
const surf21 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v29.js'), 'utf8');
const surf20c = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v28.js'), 'utf8');
const html31 = fs.readFileSync(path.join(__dirname, 'app-index-v47.html'), 'utf8');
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
ok(surf21.indexOf('function surfDialogRecenter(') >= 0 && countIn(surf21, 'surfDialogRecenter("surfStage2Body")') >= 1 && countIn(surf21, 'surfDialogRecenter("surfMeasureBody")') === 3 && countIn(surf21, 'surfDialogRecenter("surfSlabBody")') === 5, 'width: the recenter helper exists and every Stage 2 / measure / slab render calls it (fit-content widths move as screens change)');
const baKindSrc = baFnSrc(surf21, 'surfStage2KindHtml');
ok(baKindSrc.indexOf('<b>Cupped</b>') >= 0 && baKindSrc.indexOf('<b>Cupped</b>') < baKindSrc.indexOf('<b>Slab Flattening</b>') && baKindSrc.indexOf('<b>Slab Flattening</b>') < baKindSrc.indexOf('<b>Flat</b>'), 'kind order (source): Cupped, then Slab Flattening, then Flat LAST');
ok(surf21.indexOf('function surfSlabPushPoint(') >= 0 && surf21.indexOf('function surfSlabLayoutPoint(') >= 0 && surf21.indexOf('function surfSlabAddCircleZ(') >= 0 && surf21.indexOf("id='surfSlabCircleZ'") >= 0, 'circle Z: the shared push, the layout grid and the circle-side Z box all exist');
ok(surf21.indexOf('function surfSlabSvgQuad(') >= 0 && surf21.indexOf('<polygon') >= 0 && surf21.indexOf('Check the corners') >= 0 && surf21.indexOf('function surfSlabConfirmCorners(') >= 0 && surf21.indexOf('function surfSlabConfirmBack(') >= 0, 'corners confirm: the quadrilateral picture, the step and both ways through it exist');
// -- the lifecycle sim: AZ's world, except the $ stub models what Metro
// actually does to a closed dialogue -- with the form "removed", reads of
// the wizard's form fields come back undefined, exactly as a destroyed
// DOM answers. (The v3.1.13 harness stub kept the values in a map that
// survived removal -- that blind spot is why the dead-n bug shipped.)
const baNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'createSlabFlattenGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfFmt', 'surfSlabSummaryUpdate', 'surfSlabLoadPoints', 'surfSlabSavePoints', 'surfSlabLoadZero', 'surfSlabSaveZero', 'surfSlabZeroWhen', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroAlready', 'surfCupSaveHeights', 'surfCupModeChanged',
  'surfStage2Reset', 'surfWizardProceed', 'surfStage2Open', 'surfStage2Msg', 'surfStage2Render', 'surfStage2KindHtml', 'surfStage2BitSame', 'surfStage2BitChanged', 'surfStage2ZeroFlow', 'surfStage2ZeroAlready', 'surfStage2SetZero', 'surfStage2CupSide', 'surfStage2CupFinishTyped', 'surfStage2SlabSide', 'surfStage2Pick', 'surfStage2Build', 'surfStage2Close', 'surfStage1Close', 'surfDialogRecenter',
  'surfMeasureOpen', 'surfMeasureRender', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureZeroAlready', 'surfMeasureMove', 'surfMeasureRecord', 'surfMeasureRows', 'surfMeasureBuildPoints', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfStatus',
  'surfJogPad', 'surfJogModeRow', 'surfJogBtn', 'surfJog', 'surfJogSetStep', 'surfJogStepVal', 'surfJogContinuousOn', 'surfJogModeVal', 'surfJogRunAllowed', 'surfJogStartTravel', 'surfJogTravelTick', 'surfJogTravelStop',
  'surfSlabOpen', 'surfSlabRender', 'surfSlabSetZero', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear', 'surfSlabEditPoint', 'surfSlabFinishTyped', 'surfSlabRows', 'surfSlabSavedBlock', 'surfSlabManualBlock', 'surfSlabPlanHtml', 'surfSlabZeroNote', 'surfSlabFormDepthMm', 'surfSlabSvgSide', 'surfSlabSvgTop', 'surfSlabSvgFlip', 'surfSlabSvgPoints', 'surfSlabSvgCup', 'surfSlabSvgQuad', 'surfSlabPushPoint', 'surfSlabLayoutPoint', 'surfSlabAddCircleZ', 'surfSlabConfirmCorners', 'surfSlabConfirmBack',
  'surfSlabJogPad', 'surfSlabJog', 'surfSlabJogBtn', 'surfSlabJogModeRow', 'surfSlabJogSetStep', 'surfSlabJogStepVal', 'surfSlabJogContinuousOn', 'surfSlabJogModeRow', 'surfSlabJogModeVal', 'surfSlabJogRunAllowed', 'surfSlabJogStartTravel', 'surfSlabJogTravelTick',
  'surfSlabHighLow', 'surfSlabQuad', 'surfSlabSurfaceModel', 'surfSlabLineSegments', 'surfSlabClipSpan', 'surfSlabLevels', 'surfSlabCorners', 'surfSlabInsetQuad', 'surfSlabOrderQuad', 'surfSlabPlan', 'surfSlabProfileZ', 'surfSlabRegion', 'surfSlabSurfaceZ',
  'buildEnd', 'inside', 'profileOf', 'surfAt', 'pt', 'putNum', 'putStr', 'cupLineMinDepth', 'cupParabola', 'surfJogPress', 'surfJogRelease', 'surfJogSetContinuous', 'surfJogStopNow', 'surfMeasureBack', 'surfMeasureMsg', 'surfSlabAddTyped', 'surfSlabFieldNum', 'surfSlabFmt', 'surfSlabFormFinishMm', 'surfSlabMsg', 'surfSlabPlanUpdate', 'surfSlabToMm', 'surfSlabUnitWord'];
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
ok(baKind.indexOf('<b>Cupped</b>') >= 0 && baKind.indexOf('<b>Cupped</b>') < baKind.indexOf('<b>Slab Flattening</b>') && baKind.indexOf('<b>Slab Flattening</b>') < baKind.indexOf('<b>Flat</b>'), 'kind order (rendered): Cupped first, Slab Flattening second, Flat LAST');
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
const baLayout = [[6.35, 6.35], [305, 6.35], [603.65, 6.35], [6.35, 298.65], [305, 298.65], [603.65, 298.65]];
const baTops = ['20.6', '46.6', '72.5', '20.6', '46.6', '72.5'];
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
baOld.api.setPoints(baF.api.points().map(function(p) { return { x: p.x, y: p.y, z: p.z }; }));
baOld.api.gen();
ok(typeof baF.gcode() === 'string' && baF.gcode() === baOld.gcode() && baF.gcode().indexOf('Slab Flattening (SBL') >= 0, 'corners confirm: the job built after Confirm is BYTE-IDENTICAL to the v3.1.13 job for the same six points');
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
ok(baL.slabBody().indexOf('All six heights captured') >= 0 && baL.slabBody().indexOf('Check the corners') < 0, 'corners confirm: a loaded set goes straight to the review -- the gate fires on a landing, not on a load');
'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    BA + "\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)", 1)

(root/'harness-v3.1.14.js').write_text(text, encoding='utf-8')
print('GEN-HARNESS-V3114-OK')
