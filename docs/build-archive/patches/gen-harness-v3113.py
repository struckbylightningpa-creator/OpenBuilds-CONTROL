import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root/'harness-v3.1.12.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.1.13 file set (the checks
# themselves are unchanged -- they now read the new
# sources). index-v30.js is unchanged in this build, so
# its 21 mentions stay.
rep('surfacing-v27', 'surfacing-v28', 13)
rep('main-v29', 'main-v30', 6)
rep('app-index-v45', 'app-index-v46', 9)
rep('package-v3.1.12', 'package-v3.1.13', 1)

# Section Y stamps -> 3.1.13 (same shape as every bump).
rep("section('Y. v3.1.12 stamps — no stale labels');",
    "section('Y. v3.1.13 stamps — no stale labels');", 1)
rep("ok(pkg31.version === '3.1.12', 'package-v3.1.11.json reports version 3.1.12');",
    "ok(pkg31.version === '3.1.13', 'package-v3.1.13.json reports version 3.1.13');", 1)
rep('ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.12";\') >= 0, \'main-v30 window label stamped v3.1.12\');',
    'ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.13";\') >= 0, \'main-v30 window label stamped v3.1.13\');', 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.12') >= 0 && html30.indexOf('build v3.1.12') >= 0, 'app-index-v46 header/title stamped v3.1.12');",
    "ok(html30.indexOf('Struck By Lightning v3.1.13') >= 0 && html30.indexOf('build v3.1.13') >= 0, 'app-index-v46 header/title stamped v3.1.13');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.11') < 0 && html30.indexOf('build v3.1.11') < 0 && main15.indexOf('Struck By Lightning v3.1.11') < 0, 'no stale v3.1.11 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.12') < 0 && html30.indexOf('build v3.1.12') < 0 && main15.indexOf('Struck By Lightning v3.1.12') < 0, 'no stale v3.1.12 user-visible labels (the v2.0.3 lesson)');", 1)

# AK adjustments -- the two checks that asserted the OLD
# form layout, rewritten against the two-stage flow (each
# is documented in the v3.1.13 manifest entry):
# (1) the profile <option value="slab"> is gone with the
# selector; what must exist now is Stage 2's slab route.
rep("ok(surf19.indexOf('value=\"slab\"') >= 0, 'slab: the Slab Flattening profile option exists in the wizard');",
    "ok(surf19.indexOf('surfStage2Pick(\\\\\"slab\\\\\")') >= 0, 'slab: Stage 2 offers the Slab Flattening route (v3.1.13 -- the profile selector is gone; the kind pick writes the profile)');", 1)
# (2) the wizard's own action row is Cancel / Proceed
# now; "Measure the slab" moved into Stage 2's picks;
# the dialogues keep Done.
rep("ok(surf19.indexOf('caption: \"Cancel\"') >= 0 && surf19.indexOf('caption: \"Measure the slab\"') >= 0 && surf19.indexOf('caption: \"Proceed\"') >= 0 && surf19.indexOf('caption: \"Done\"') >= 0, 'slab: the wizard action buttons are present (Cancel / Measure / Proceed / Done) and reachable above the scrolling content');",
    "ok(surf19.indexOf('caption: \"Cancel\"') >= 0 && surf19.indexOf('caption: \"Proceed\"') >= 0 && surf19.indexOf('caption: \"Done\"') >= 0 && surf19.indexOf('caption: \"Measure the slab\"') < 0, 'slab: Stage 1 carries Cancel / Proceed only (v3.1.13 -- Measure moved into Stage 2); the dialogues keep Done');", 1)

# Sim preludes gain the Stage 2 session vars: v28's
# surfSlabOpen / surfMeasureOpen READ surfStage2Zero (the
# settlement hand-off), so every sim that opens those
# dialogues must declare it. Duplicate declarations in
# sims that never open them are harmless.
rep("    'var surfSlabZeroFromStore = false;',",
    "    'var surfSlabZeroFromStore = false;',\n    'var surfStage2Zero = null; var surfStage2Screen = \"zero\";',", 3)
rep("    'var surfSlabZeroStored = null; var surfSlabZeroFromStore = false;',",
    "    'var surfSlabZeroStored = null; var surfSlabZeroFromStore = false;',\n    'var surfStage2Zero = null; var surfStage2Screen = \"zero\";',", 1)
rep("    'var surfMeasureStep = 0;',",
    "    'var surfMeasureStep = 0;',\n    'var surfStage2Zero = null; var surfStage2Screen = \"zero\";',", 2)

# AR adjustment: the runaway check counted the Done
# actions carrying the travel-stop (exactly 2 in v27).
# Stage 2's Close carries the same guard by the same
# pattern, so the count is >= 2 now (3 in v28) -- the
# intent (both measure dialogues cancel travel on Done)
# is unchanged. Documented in the manifest entry.
rep("ok(countIn(surf19, 'onclick: function() { surfJogTravelStop(); }') === 2, 'runaway: closing either measure dialogue (Done) cancels a running travel');",
    "ok(countIn(surf19, 'onclick: function() { surfJogTravelStop(); }') >= 2, 'runaway: closing either measure dialogue (Done) cancels a running travel (v3.1.13: Stage 2 Close carries the same guard -- the count is 3 now)');", 1)

# AX adjustment: the door check counted the button
# markup (exactly 2 in v27 -- one per dialogue). Stage 2
# carries the same door twice more (its zero + zeroflow
# screens), so the count is 4 in v28. The check now pins
# the two DIALOGUE doors by their own handlers, which is
# what it always meant; AZ proves Stage 2's doors.
# Documented in the manifest entry.
rep("ok(countIn(surf19, '>I already zeroed off the wasteboard</button>') === 2, 'door: the button is labelled in Dennis\\'s words on both steps');",
    "ok(surf19.indexOf(\"surfMeasureZeroAlready()'>I already zeroed off the wasteboard</button>\") >= 0 && surf19.indexOf(\"surfSlabZeroAlready()'>I already zeroed off the wasteboard</button>\") >= 0 && countIn(surf19, '>I already zeroed off the wasteboard</button>') === 4, 'door: the button is labelled in Dennis\\'s words on both dialogue steps (v3.1.13: Stage 2 carries the same door twice more -- 4 in total)');", 1)

# AW: populate now calls surfStage2Reset -- extract it,
# and declare the session vars in the form sim.
rep("const awNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfCupSaveHeights', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfCupModeChanged', 'surfFmt', 'surfSlabLoadPoints'];",
    "const awNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfCupSaveHeights', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfCupModeChanged', 'surfFmt', 'surfSlabLoadPoints', 'surfStage2Reset'];", 1)
rep("    'var surfacingWizardTemplate = \"\";',",
    "    'var surfacingWizardTemplate = \"\";',\n    'var surfStage2Zero = null; var surfStage2Screen = \"zero\";',", 1)

# ---------------------------------------------------------------- AZ
AZ = r'''
// ---------------------------------------------------------------- AZ
section('AZ. v3.1.13: THE TWO-STAGE WIZARD -- Stage 1 is his ten fields and nothing else; Proceed stores and advances; Stage 2 opens with the zero check, then asks what kind of slab (surfacing-v28)');
const surf20 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v28.js'), 'utf8');
const surf19z = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v27.js'), 'utf8');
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
ok((azTpl.split('type="hidden"').length - 1) === 13, 'stage1: the thirteen removed values ride as hidden holders (mode, cup side, six cup heights, cup finish, slab side, slab finish, coolant, framing) -- controls removed, data kept');
['surfaceCupMode', 'surfaceCupSide', 'surfaceCupFinished', 'surfaceSlabSide', 'surfaceSlabFinish', 'surfaceCoolant', 'surfaceFraming'].forEach(function(id) {
  ok(azTpl.indexOf('type="hidden" id="' + id + '"') >= 0, 'stage1: hidden holder present: #' + id);
});
const azProceedSrc = azFnSrc(surf20, 'surfWizardProceed');
ok(azProceedSrc.indexOf('surfFormSaveNow()') >= 0 && azProceedSrc.indexOf('surfStage2Open()') >= 0 && azProceedSrc.indexOf('createSurfaceGcode') < 0, 'proceed: commits the full form (the v3.1.11 write) and advances to Stage 2 -- it does NOT generate');
// -- the behavioural sim: real v28 functions, stubbed world
const azNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'createSlabFlattenGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfFmt', 'surfSlabSummaryUpdate', 'surfSlabLoadPoints', 'surfSlabSavePoints', 'surfSlabLoadZero', 'surfSlabSaveZero', 'surfSlabZeroWhen', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroAlready', 'surfCupSaveHeights', 'surfCupModeChanged',
  'surfStage2Reset', 'surfWizardProceed', 'surfStage2Open', 'surfStage2Msg', 'surfStage2Render', 'surfStage2KindHtml', 'surfStage2BitSame', 'surfStage2BitChanged', 'surfStage2ZeroFlow', 'surfStage2ZeroAlready', 'surfStage2SetZero', 'surfStage2CupSide', 'surfStage2CupFinishTyped', 'surfStage2SlabSide', 'surfStage2Pick', 'surfStage2Build', 'surfStage2Close',
  'surfMeasureOpen', 'surfMeasureRender', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureZeroAlready', 'surfMeasureMove', 'surfMeasureRecord', 'surfMeasureRows', 'surfMeasureBuildPoints', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfStatus',
  'surfJogPad', 'surfJogModeRow', 'surfJogBtn', 'surfJog', 'surfJogSetStep', 'surfJogStepVal', 'surfJogContinuousOn', 'surfJogModeVal', 'surfJogRunAllowed', 'surfJogStartTravel', 'surfJogTravelTick', 'surfJogTravelStop',
  'surfSlabOpen', 'surfSlabRender', 'surfSlabSetZero', 'surfSlabCapture', 'surfSlabUndo', 'surfSlabClear', 'surfSlabEditPoint', 'surfSlabFinishTyped', 'surfSlabRows', 'surfSlabSavedBlock', 'surfSlabManualBlock', 'surfSlabPlanHtml', 'surfSlabZeroNote', 'surfSlabFormDepthMm', 'surfSlabSvgSide', 'surfSlabSvgTop', 'surfSlabSvgFlip', 'surfSlabSvgPoints', 'surfSlabSvgCup',
  'surfSlabJogPad', 'surfSlabJog', 'surfSlabJogBtn', 'surfSlabJogModeRow', 'surfSlabJogSetStep', 'surfSlabJogStepVal', 'surfSlabJogContinuousOn', 'surfSlabJogModeVal', 'surfSlabJogRunAllowed', 'surfSlabJogStartTravel', 'surfSlabJogTravelTick',
  'surfSlabHighLow', 'surfSlabQuad', 'surfSlabSurfaceModel', 'surfSlabLineSegments', 'surfSlabClipSpan', 'surfSlabLevels', 'surfSlabCorners', 'surfSlabInsetQuad', 'surfSlabOrderQuad', 'surfSlabPlan', 'surfSlabProfileZ', 'surfSlabRegion', 'surfSlabSurfaceZ',
  'buildEnd', 'inside', 'profileOf', 'surfAt', 'pt', 'putNum', 'putStr', 'cupLineMinDepth', 'cupParabola', 'surfJogPress', 'surfJogRelease', 'surfJogSetContinuous', 'surfJogStopNow', 'surfMeasureBack', 'surfMeasureMsg', 'surfSlabAddTyped', 'surfSlabFieldNum', 'surfSlabFmt', 'surfSlabFormFinishMm', 'surfSlabMsg', 'surfSlabPlanUpdate', 'surfSlabToMm', 'surfSlabUnitWord'];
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
ok(azOld.gcode() === azFlatNew.gcode() && typeof azFlatNew.gcode() === 'string' && azFlatNew.gcode().indexOf('Surfacing / Flattening Operation') >= 0, 'identity: flat G-code from the two-stage flow is BYTE-IDENTICAL to v3.1.12 for identical inputs');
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
ok(azCupNew.gcode() === azCupOld.gcode() && typeof azCupNew.gcode() === 'string' && azCupNew.gcode().length > 100, 'identity: the cup plan is byte-identical to v3.1.12 for identical inputs');
const azPts = [{ x: 0, y: 0, z: 23 }, { x: 305, y: 0, z: 21 }, { x: 610, y: 0, z: 22 }, { x: 0, y: 305, z: 20 }, { x: 305, y: 305, z: 19 }, { x: 610, y: 305, z: 21 }];
function azSlabFields(S) {
  azCupFields(S);
  S.fields['#surfaceCupMode'] = 'slab'; S.fields['#surfaceY'] = '305'; S.fields['#surfaceFinalDepth'] = '5';
  S.api.setPoints(azPts.map(function(p) { return { x: p.x, y: p.y, z: p.z }; }));
}
const azSlabNew = mkStageSim(surf20, {}, false); azSlabFields(azSlabNew); azSlabNew.api.gen();
const azSlabOld = mkStageSim(surf19z, {}, false); azSlabFields(azSlabOld); azSlabOld.api.gen();
ok(azSlabNew.gcode() === azSlabOld.gcode() && azSlabNew.gcode().indexOf('Slab Flattening (SBL') >= 0, 'identity: the slab plan is byte-identical to v3.1.12 for identical inputs');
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
'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    AZ + "\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)", 1)

(root/'harness-v3.1.13.js').write_text(text, encoding='utf-8')
print('GEN-HARNESS-V3113-OK')
