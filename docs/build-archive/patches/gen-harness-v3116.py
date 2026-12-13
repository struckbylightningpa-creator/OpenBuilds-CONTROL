import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root/'harness-v3.1.15.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.1.16 file set (the checks
# themselves are unchanged -- they now read the new
# sources). index-v30.js is unchanged in this build, so
# its mentions stay. The identity bases advance one
# generation: AZ + BA compared against the v3.1.14
# generator (surfacing-v29); identity in v3.1.16 means
# v31 vs the v3.1.15 generator (surfacing-v30).
rep('surfacing-v30', 'surfacing-v31', 19)
rep('surfacing-v29', 'surfacing-v30', 2)
rep('main-v32', 'main-v33', 6)
rep('app-index-v48', 'app-index-v49', 10)
rep('package-v3.1.15', 'package-v3.1.16', 2)

# Section Y stamps -> 3.1.16 (same shape as every bump;
# the file names inside these strings were already
# moved by the blanket retargets above).
rep("section('Y. v3.1.15 stamps — no stale labels');",
    "section('Y. v3.1.16 stamps — no stale labels');", 1)
rep("ok(pkg31.version === '3.1.15', 'package-v3.1.16.json reports version 3.1.15');",
    "ok(pkg31.version === '3.1.16', 'package-v3.1.16.json reports version 3.1.16');", 1)
rep('ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.15";\') >= 0, \'main-v33 window label stamped v3.1.15\');',
    'ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.16";\') >= 0, \'main-v33 window label stamped v3.1.16\');', 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.15') >= 0 && html30.indexOf('build v3.1.15') >= 0, 'app-index-v49 header/title stamped v3.1.15');",
    "ok(html30.indexOf('Struck By Lightning v3.1.16') >= 0 && html30.indexOf('build v3.1.16') >= 0, 'app-index-v49 header/title stamped v3.1.16');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.14') < 0 && html30.indexOf('build v3.1.14') < 0 && main15.indexOf('Struck By Lightning v3.1.14') < 0, 'no stale v3.1.14 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.15') < 0 && html30.indexOf('build v3.1.15') < 0 && main15.indexOf('Struck By Lightning v3.1.15') < 0, 'no stale v3.1.15 user-visible labels (the v2.0.3 lesson)');", 1)

# The v3.1.11 write-site census advances: v3.1.16 adds
# ONE deliberate writer of the form store -- the slab
# points mirror inside surfSlabSavePoints -- so the
# known set is five, and the check says which five.
rep("ok(countIn(surf19, 'localStorage.setItem(\"lastSurfacingTool\"') === 4, 'save-as-you-go: FOUR write sites for the form store -- the generate/record paths as before, plus surfFormSaveNow');",
    "ok(countIn(surf19, 'localStorage.setItem(\"lastSurfacingTool\"') === 5, 'save-as-you-go: FIVE write sites for the form store -- the generate/record paths as before, plus surfFormSaveNow, plus the v3.1.16 slab-points mirror in surfSlabSavePoints');", 1)

# Identity-prose accuracy: after the retargets the AZ
# checks compare v31 against the v3.1.15 generator and
# BA's after-Confirm check compares against the
# v3.1.15 job -- say so.
rep('to v3.1.14 for identical inputs', 'to v3.1.15 for identical inputs', 3)
rep('BYTE-IDENTICAL to the v3.1.14 job', 'BYTE-IDENTICAL to the v3.1.15 job', 1)

# ---------------------------------------------------------------- BC
BC = r'''
// ---------------------------------------------------------------- BC
section('BC. v3.1.16: VERIFIED CAPTURE SAVES + OUTSIDE CORNER LABELS + TRAFFIC-LIGHT CIRCLES (surfacing-v31)');
const surf23 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v31.js'), 'utf8');
function bcFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- statics: the verified-write machinery, the mirrors,
// the NOT SAVED surfaces, the outside labels.
const bcCupSaveSrc = bcFnSrc(surf23, 'surfCupSaveHeights');
ok(bcCupSaveSrc.indexOf('localStorage.getItem("lastSurfacingTool") === payload') >= 0 && bcCupSaveSrc.indexOf('surfCupHeights') >= 0 && bcCupSaveSrc.indexOf('return okWrite') >= 0, 'verified saves: the cup write counts only when lastSurfacingTool reads back byte-identical, mirrors to surfCupHeights, and reports its landing');
const bcSlabSaveSrc = bcFnSrc(surf23, 'surfSlabSavePoints');
ok(bcSlabSaveSrc.indexOf('localStorage.getItem(SURF_SLAB_POINTS_KEY) === payload') >= 0 && bcSlabSaveSrc.indexOf('dataM.surfaceSlabPoints = surfSlabPoints') >= 0 && bcSlabSaveSrc.indexOf('return okWrite') >= 0, 'verified saves: the slab points write is read back and compared, and mirrors into lastSurfacingTool for the loader fallback');
ok(bcFnSrc(surf23, 'surfSlabLoadPoints').indexOf('data2.surfaceSlabPoints') >= 0, 'verified saves: the points loader itself honours the mirror fallback when the dedicated key is missing');
ok(surf23.indexOf('NOT SAVED') >= 0 && surf23.indexOf('surfSlabSaveFailed') >= 0 && surf23.indexOf('surfCupSaveFailed') >= 0, 'verified saves: a failed write raises a flag the screens render as a red NOT SAVED banner');
const bcSvgSrc = bcFnSrc(surf23, 'surfSlabSvgPoints');
ok(bcSvgSrc.indexOf('"X1"') >= 0 && bcSvgSrc.indexOf('"Y1"') >= 0 && bcSvgSrc.indexOf('"X2"') >= 0 && bcSvgSrc.indexOf('"Y2"') >= 0 && bcSvgSrc.indexOf('"X3"') >= 0 && bcSvgSrc.indexOf('"Y3"') >= 0 && bcSvgSrc.indexOf('"X4"') >= 0 && bcSvgSrc.indexOf('"Y4"') >= 0, 'outside labels: the capture diagram carries all eight corner coordinate labels (X1-X4, Y1-Y4)');
ok(bcSvgSrc.indexOf('surfSlabLayoutPoint') >= 0, 'outside labels: an uncaptured corner is labelled from its layout target -- where the wizard will send the carriage');
ok(bcSvgSrc.indexOf('#2e9e4f') >= 0 && bcSvgSrc.indexOf('#d40000') >= 0 && bcSvgSrc.indexOf('i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000"') >= 0, 'traffic light: the fill rule stands verbatim -- captured green, the active point red, the rest grey');
ok(bcFnSrc(surf23, 'surfSlabSvgQuad').indexOf('"X1"') >= 0 && bcFnSrc(surf23, 'surfSlabSvgQuad').indexOf('"Y4"') >= 0, 'outside labels: the corners-confirm quadrilateral carries the corner X/Y labels too');
// -- the sim: BB's cup world widened to the whole wizard
// (Stage 2, measure, slab capture, diagrams), with a
// mutable machine position and an optional broken store
// whose writes silently never land -- the Dec 12 2026
// failure, simulated honestly.
function mkBcSim(srcText, store, dropWrites) {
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
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { if (dropWrites && (k === 'surfSlabPoints' || k === 'lastSurfacingTool' || k === 'surfCupHeights')) { return; } store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabSaveFailed = false; var surfCupSaveFailed = false;',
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
  const body = bbNames.map(function(n) { return bcFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openMeasure: surfMeasureOpen, measureZeroAlready: surfMeasureZeroAlready, record: surfMeasureRecord, typeHeight: surfMeasureTypeHeight, openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, capture: surfSlabCapture, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, points: function() { return surfSlabPoints; }, measureStep: function() { return surfMeasureStep; }, setUnits: function(u) { surfCurrentUnits = u; }, slabSaveFailed: function() { return surfSlabSaveFailed; }, cupSaveFailed: function() { return surfCupSaveFailed; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, sent: sent,
    setZ: function(z) { statusObj.machine.position.work.z = z; },
    setPos: function(x, y, z) { statusObj.machine.position.work.x = x; statusObj.machine.position.work.y = y; statusObj.machine.position.work.z = z; },
    setInput: function(id, v) { inputs[id] = v; },
    measureBody: function() { return htmls['#surfMeasureBody'] || ''; },
    measureMsg: function() { return htmls['#surfMeasureMsg'] || ''; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; } };
}
function bcCount(hay, needle) { return (hay.match(new RegExp(needle.replace('#', '\\#'), 'g')) || []).length; }
delete global.laststatus;
// (a) Cup Setup Set: three touched heights land in the
// form store AND the mirror, verified.
const bcAStore = {};
const bcA = mkBcSim(surf23, bcAStore, false);
bcA.api.populate(); bbCupFields(bcA); bcA.api.openMeasure(); bcA.api.measureZeroAlready();
[30.5054, 28.194, 30.099].forEach(function(z) { bcA.setZ(z); bcA.api.record(); });
const bcAData = JSON.parse(bcAStore['lastSurfacingTool']);
ok(Math.abs(bcAData.surfaceCupE1S1 - 30.5054) < 1e-6 && Math.abs(bcAData.surfaceCupE1M - 28.194) < 1e-6 && Math.abs(bcAData.surfaceCupE1S2 - 30.099) < 1e-6, '(a) three Set heights are in the saved state at once -- the Dec 12 loss, closed: what Set records is what the store holds');
ok(!!bcAStore['surfCupHeights'] && Math.abs(JSON.parse(bcAStore['surfCupHeights']).values.surfaceCupE1S1 - 30.5054) < 1e-6, '(a) the mirror copy is written with the same heights -- a second, independent store carries them');
ok(bcA.api.cupSaveFailed() === false, '(a) a landed write leaves the save-failed flag down');
// (b) typed entry persists the same way.
const bcBStore = {};
const bcB = mkBcSim(surf23, bcBStore, false);
bcB.api.populate(); bbCupFields(bcB); bcB.api.openMeasure(); bcB.api.measureZeroAlready();
bcB.setInput('surfMeasureIn0', '1'); bcB.api.typeHeight(0);
bcB.setInput('surfMeasureIn1', '0.5'); bcB.api.typeHeight(1);
const bcBData = JSON.parse(bcBStore['lastSurfacingTool']);
ok(Math.abs(bcBData.surfaceCupE1S1 - 25.4) < 1e-9 && Math.abs(bcBData.surfaceCupE1M - 12.7) < 1e-9 && Math.abs(JSON.parse(bcBStore['surfCupHeights']).values.surfaceCupE1M - 12.7) < 1e-9, '(b) typed heights persist to the form store and the mirror, exactly as Set heights do');
// (c) reopening loads stored points: cup boxes
// pre-filled from the saved state (BB proved the
// primary path; here the MIRROR rescues a form store
// whose copy is all zeros).
const bcCStore = { lastSurfacingTool: JSON.stringify({ surfaceCupE1S1: 0, surfaceCupE1M: 0, surfaceCupE1S2: 0, surfaceCupE2S1: 0, surfaceCupE2M: 0, surfaceCupE2S2: 0, surfaceSlabPoints: [] }), surfCupHeights: JSON.stringify({ values: { surfaceCupE1S1: 30.5054, surfaceCupE1M: 28.194, surfaceCupE1S2: 30.099, surfaceCupE2S1: 0, surfaceCupE2M: 0, surfaceCupE2S2: 0 } }) };
const bcC = mkBcSim(surf23, bcCStore, false);
bcC.api.populate();
ok(Math.abs(parseFloat(bcC.fields['#surfaceCupE1S1']) - 1.201) < 0.01 && Math.abs(parseFloat(bcC.fields['#surfaceCupE1M']) - 1.11) < 0.01, '(c) mirror rescue: with the form store zeroed, reopening restores the heights from the mirror into the wizard form');
// (c) slab side: captured points load on open and
// their circles paint GREEN, the next one RED.
const bcSStore = {};
const bcS = mkBcSim(surf23, bcSStore, false);
bcS.api.populate(); bcS.api.setUnits('mm');
bcS.fields['#surfaceDiameter'] = '12.7'; bcS.fields['#surfaceX'] = '610'; bcS.fields['#surfaceY'] = '610'; bcS.fields['#surfaceDirection'] = 'y'; bcS.fields['#surfaceCupMode'] = 'slab';
bcS.api.openSlab(); bcS.api.slabZeroAlready();
[[100, 500, 25], [100, 300, 20], [100, 100, 25]].forEach(function(p) { bcS.setPos(p[0], p[1], p[2]); bcS.api.capture(); });
ok(JSON.parse(bcSStore['surfSlabPoints']).length === 3 && JSON.parse(bcSStore['lastSurfacingTool']).surfaceSlabPoints.length === 3, '(a) slab captures write the dedicated key AND the form-store mirror');
const bcS2 = mkBcSim(surf23, bcSStore, false);
bcS2.api.populate(); bcS2.api.setUnits('mm');
bcS2.fields['#surfaceDiameter'] = '12.7'; bcS2.fields['#surfaceX'] = '610'; bcS2.fields['#surfaceY'] = '610'; bcS2.fields['#surfaceDirection'] = 'y'; bcS2.fields['#surfaceCupMode'] = 'slab';
bcS2.api.openSlab();
ok(bcS2.api.points().length === 3, '(c) on reopen the three captured points load back');
const bcSvgLoaded = bcS2.api.svgPoints();
ok(bcCount(bcSvgLoaded, '#2e9e4f') === 3 && bcCount(bcSvgLoaded, '#d40000') === 1, '(c) the loaded points paint GREEN and the next point stands RED -- the state survives the restart, not just the session');
// (f) the traffic light walks 1 -> 6 in order.
const bcFStore = {};
const bcF = mkBcSim(surf23, bcFStore, false);
bcF.api.populate(); bcF.api.setUnits('mm');
bcF.fields['#surfaceDiameter'] = '12.7'; bcF.fields['#surfaceX'] = '610'; bcF.fields['#surfaceY'] = '610'; bcF.fields['#surfaceDirection'] = 'y'; bcF.fields['#surfaceCupMode'] = 'slab';
bcF.api.openSlab(); bcF.api.slabZeroAlready();
const bcWalk = [[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]];
for (let fi = 0; fi < 6; fi++) {
  const svgNow = bcF.api.svgPoints();
  ok(bcCount(svgNow, '#2e9e4f') === fi && bcCount(svgNow, '#d40000') === 1, '(f) before capture ' + (fi + 1) + ': ' + fi + ' green, exactly one red -- the active point, in order');
  bcF.setPos(bcWalk[fi][0], bcWalk[fi][1], bcWalk[fi][2]); bcF.api.capture();
}
const bcSvgFull = bcF.api.svgPoints();
ok(bcCount(bcSvgFull, '#2e9e4f') === 6 && bcCount(bcSvgFull, '#d40000') === 0, '(f) after the sixth capture: all six GREEN, no red -- the set is complete');
// (e) the outside labels carry the captured corner
// values, outside the outline.
ok(bcSvgFull.indexOf('>X1 500<') >= 0 && bcSvgFull.indexOf('>Y1 500<') >= 0 && bcSvgFull.indexOf('>X2 500<') >= 0 && bcSvgFull.indexOf('>Y2 100<') >= 0 && bcSvgFull.indexOf('>X3 100<') >= 0 && bcSvgFull.indexOf('>Y3 500<') >= 0 && bcSvgFull.indexOf('>X4 100<') >= 0 && bcSvgFull.indexOf('>Y4 100<') >= 0, '(e) every corner label shows its CAPTURED X/Y -- the true dimensions, read off the diagram');
ok(bcSvgFull.indexOf("x='408'") >= 0 && bcSvgFull.indexOf("x='92'") >= 0, '(e) the labels sit OUTSIDE the slab outline (right labels beyond its right edge, left labels before its left edge)');
const bcQuad = bcF.api.svgQuad();
ok(bcQuad.indexOf('>X1 500<') >= 0 && bcQuad.indexOf('>Y4 100<') >= 0 && bcQuad.indexOf('<polygon') >= 0, '(e) the corners-confirm quadrilateral shows the same outside X/Y beside the locked outline');
const bcGStore = {};
const bcG = mkBcSim(surf23, bcGStore, false);
bcG.api.populate(); bcG.api.setUnits('mm');
bcG.fields['#surfaceDiameter'] = '12.7'; bcG.fields['#surfaceX'] = '610'; bcG.fields['#surfaceY'] = '610'; bcG.fields['#surfaceDirection'] = 'y'; bcG.fields['#surfaceCupMode'] = 'slab';
const bcSvgEmpty = bcG.api.svgPoints();
ok(bcSvgEmpty.indexOf('>X1 6.35<') >= 0 && bcSvgEmpty.indexOf('#8a8a8a') >= 0, '(e) before any capture the corner labels show the layout targets in grey -- where each point will be taken');
// (d) a write that does not land says NOT SAVED, on
// both capture families.
const bcDStore = {};
const bcD = mkBcSim(surf23, bcDStore, true);
bcD.api.populate(); bbCupFields(bcD); bcD.api.openMeasure(); bcD.api.measureZeroAlready();
bcD.setZ(30.5054); bcD.api.record();
ok(bcD.api.cupSaveFailed() === true && bcD.measureMsg().indexOf('NOT SAVED') >= 0, '(d) Cup Setup: when the Set write does not land, the recorder says NOT SAVED instead of reporting a clean record');
const bcD2 = mkBcSim(surf23, {}, true);
bcD2.api.populate(); bcD2.api.setUnits('mm');
bcD2.fields['#surfaceDiameter'] = '12.7'; bcD2.fields['#surfaceX'] = '610'; bcD2.fields['#surfaceY'] = '610'; bcD2.fields['#surfaceDirection'] = 'y'; bcD2.fields['#surfaceCupMode'] = 'slab';
bcD2.api.openSlab(); bcD2.api.slabZeroAlready();
bcD2.setPos(100, 500, 25); bcD2.api.capture();
ok(bcD2.api.slabSaveFailed() === true && bcD2.slabBody().indexOf('NOT SAVED') >= 0 && bcD2.api.points().length === 1, '(d) slab capture: a write that does not land raises the red NOT SAVED banner on the capture screen -- the point stays on screen, and nobody is told it saved');
delete global.laststatus;
'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    BC + "\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)", 1)

# ------------------------------------------------ items 4-5
# (Dennis's video review, Dec 13, 2026): the merged
# measuring path. The two new functions join every
# extraction list that can reach them (surfStage2Build
# calls the sync; the BC sim drives both directly).
rep("'surfSlabToMm', 'surfSlabUnitWord'];",
    "'surfSlabToMm', 'surfSlabUnitWord', 'surfSlabSyncCupFromPoints', 'surfSlabSetProfile'];", 2)
rep("'surfStage2Pick', 'surfStage2Build', 'surfStage2Close', 'surfStage1Close', 'surfDialogRecenter',",
    "'surfStage2Pick', 'surfStage2Build', 'surfSlabSyncCupFromPoints', 'surfStage2Close', 'surfStage1Close', 'surfDialogRecenter',", 2)

# BA's kind-order checks are re-aimed at the merged
# screen: no Cupped section, one side dropdown in the
# surviving wording, Slab Flattening then Flat LAST.
rep("section('BA. v3.1.14: THE DEAD-n FIX (Stage 1 stays open under Stage 2), width-expands, kind order Cupped/Slab/Flat, capture fit + circle-side Z, corners confirm (surfacing-v31)');",
    "section('BA. v3.1.14: THE DEAD-n FIX (Stage 1 stays open under Stage 2), width-expands, kind screen (v3.1.16: ONE measuring path), capture fit + circle-side Z, corners confirm (surfacing-v31)');", 1)
rep("ok(baKindSrc.indexOf('<b>Cupped</b>') >= 0 && baKindSrc.indexOf('<b>Cupped</b>') < baKindSrc.indexOf('<b>Slab Flattening</b>') && baKindSrc.indexOf('<b>Slab Flattening</b>') < baKindSrc.indexOf('<b>Flat</b>'), 'kind order (source): Cupped, then Slab Flattening, then Flat LAST');",
    "ok(baKindSrc.indexOf('<b>Cupped</b>') < 0 && (baKindSrc.match(/Which side/g) || []).length === 1 && baKindSrc.indexOf('surfStage2CupSide') < 0 && baKindSrc.indexOf('finish to thickness') < 0 && baKindSrc.indexOf('finish to height') >= 0 && baKindSrc.indexOf('<b>Slab Flattening</b>') >= 0 && baKindSrc.indexOf('<b>Slab Flattening</b>') < baKindSrc.indexOf('<b>Flat</b>'), 'kind screen (source, v3.1.16 items 4-5): NO Cupped section, ONE side dropdown in the surviving finish-to-height wording, Slab Flattening then Flat LAST');", 1)
rep("ok(baKind.indexOf('<b>Cupped</b>') >= 0 && baKind.indexOf('<b>Cupped</b>') < baKind.indexOf('<b>Slab Flattening</b>') && baKind.indexOf('<b>Slab Flattening</b>') < baKind.indexOf('<b>Flat</b>'), 'kind order (rendered): Cupped first, Slab Flattening second, Flat LAST');",
    "ok(baKind.indexOf('<b>Cupped</b>') < 0 && (baKind.match(/Which side/g) || []).length === 1 && baKind.indexOf('finish to thickness') < 0 && baKind.indexOf('finish to height') >= 0 && baKind.indexOf('<b>Slab Flattening</b>') >= 0 && baKind.indexOf('<b>Slab Flattening</b>') < baKind.indexOf('<b>Flat</b>'), 'kind screen (rendered, v3.1.16 items 4-5): one measuring section, one side dropdown, Flat LAST');", 1)

# The BC sim's api grows the merged-path surface.
rep("openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, capture: surfSlabCapture, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad,",
    "openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, capture: surfSlabCapture, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, kindHtml: surfStage2KindHtml, setProfile: surfSlabSetProfile, syncCup: surfSlabSyncCupFromPoints, gen: createSurfaceGcode, layout: surfSlabLayoutPoint,", 1)
# The generator emits through the editor, not sendGcode
# -- the BC sim needs its captured job exposed.
rep("return { api: api, fields: fields, sent: sent,\n    setZ: function(z) { statusObj.machine.position.work.z = z; },",
    "return { api: api, fields: fields, sent: sent, job: function() { return edVal; },\n    setZ: function(z) { statusObj.machine.position.work.z = z; },", 1)

BC2 = r'''
// -- (g) items 4-5: the kind screen shows exactly ONE
// measuring entry and ONE side dropdown.
const bcK = mkBcSim(surf23, {}, false);
bcK.api.populate();
const bcKind = bcK.api.kindHtml();
ok(bcKind.indexOf('<b>Cupped</b>') < 0 && bcKind.indexOf('measure the slab') < 0, '(g) the Cupped section and its two measure buttons are gone from the kind screen');
ok((bcKind.match(/Which side/g) || []).length === 1 && (bcKind.match(/capture the six heights/g) || []).length === 1, '(g) exactly ONE side dropdown and ONE measuring entry -- the capture flow');
ok(bcKind.indexOf('finish to height') >= 0 && bcKind.indexOf('finish to thickness') < 0, '(g) Side 2 carries the one surviving wording: finish to height');
ok(bcKind.indexOf('<b>Slab Flattening</b>') >= 0 && bcKind.indexOf('<b>Slab Flattening</b>') < bcKind.indexOf('<b>Flat</b>'), '(g) the measuring section first, Flat LAST');
ok(bcFnSrc(surf23, 'surfStage2Build').indexOf('surfSlabSyncCupFromPoints') >= 0, '(h) Build syncs the captured heights into the cup fields before generating, when a cupping profile is picked');
ok(bcFnSrc(surf23, 'surfSlabRender').indexOf('surfSlabProfileSel') >= 0 && bcFnSrc(surf23, 'surfSlabRender').indexOf('No cup - flat profile') >= 0 && bcFnSrc(surf23, 'surfSlabRender').indexOf('Cupped - U (low middle)') >= 0 && bcFnSrc(surf23, 'surfSlabRender').indexOf('Cupped - n (high middle)') >= 0, '(h) the capture screen carries the profile selector in its middle: no-cup / U / n');
// -- (h) byte-compare: the OLD cup path (heights sitting
// in the cup fields, the way Cup Setup left them) against
// the NEW path (the same heights captured as slab points,
// profile picked on the capture screen).
function bcCaptureSix(sim, zs) {
  sim.api.openSlab(); sim.api.slabZeroAlready();
  for (let i = 0; i < 6; i++) { const lp = sim.api.layout(i); sim.setPos(lp.x, lp.y, zs[i]); sim.api.capture(); }
}
const bcHO = mkBcSim(surf23, {}, false);
bcHO.api.populate();
bcHO.fields['#surfaceCupMode'] = 'n';
bcHO.fields['#surfaceCupE1S1'] = '0.394'; bcHO.fields['#surfaceCupE1M'] = '0.551'; bcHO.fields['#surfaceCupE1S2'] = '0.394';
bcHO.fields['#surfaceCupE2S1'] = '0.394'; bcHO.fields['#surfaceCupE2M'] = '0.551'; bcHO.fields['#surfaceCupE2S2'] = '0.394';
bcHO.api.gen();
const bcOldN = bcHO.job() || '';
ok(bcOldN.length > 100, '(h) the old path generates a cup job to compare against');
const bcHN = mkBcSim(surf23, {}, false);
bcHN.api.populate();
bcCaptureSix(bcHN, [10, 14, 10, 10, 14, 10]);
bcHN.api.setProfile('n');
ok(bcHN.fields['#surfaceCupE1S1'] === '0.394' && bcHN.fields['#surfaceCupE1M'] === '0.551' && bcHN.fields['#surfaceCupE2M'] === '0.551', '(h) picking n on the capture screen syncs the six captured heights into the cup fields, converted exactly as a Set press converted them');
bcHN.api.gen();
ok((bcHN.job() || '') === bcOldN, '(h) BYTE-IDENTICAL: the merged capture path builds the same n-cup job the old Cup Setup path built from the same heights');
const bcHU = mkBcSim(surf23, {}, false);
bcHU.api.populate();
bcHU.fields['#surfaceCupMode'] = 'U';
bcHU.fields['#surfaceCupE1S1'] = '0.551'; bcHU.fields['#surfaceCupE1M'] = '0.394'; bcHU.fields['#surfaceCupE1S2'] = '0.551';
bcHU.fields['#surfaceCupE2S1'] = '0.551'; bcHU.fields['#surfaceCupE2M'] = '0.394'; bcHU.fields['#surfaceCupE2S2'] = '0.551';
bcHU.api.gen();
const bcOldU = bcHU.job() || '';
const bcHU2 = mkBcSim(surf23, {}, false);
bcHU2.api.populate();
bcCaptureSix(bcHU2, [14, 10, 14, 14, 10, 14]);
bcHU2.api.setProfile('U');
bcHU2.api.gen();
ok(bcOldU.length > 100 && bcOldU !== bcOldN && (bcHU2.job() || '') === bcOldU, '(h) BYTE-IDENTICAL: the U case matches too -- and U and n jobs genuinely differ');
// -- (i) the Flat path is unchanged by the merge.
const bcHF = mkBcSim(surf23, {}, false);
bcHF.api.populate();
bcHF.fields['#surfaceCupMode'] = 'flat';
bcHF.api.gen();
const bcFlat = bcHF.job() || '';
ok(bcFlat.length > 100 && bcFlat !== bcOldN && bcFlat !== bcOldU, '(i) the Flat path still builds its own plain job, distinct from both cup jobs');
ok(bcKind.indexOf('surfStage2Pick("flat")') >= 0, '(i) the kind screen still offers Flat, building at once as before');
delete global.laststatus;
'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    BC2 + "\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)", 1)

(root/'harness-v3.1.16.js').write_text(text, encoding='utf-8')
print('GEN-HARNESS-V3116-OK')
