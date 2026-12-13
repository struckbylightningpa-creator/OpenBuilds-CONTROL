#!/usr/bin/env python3
# Generates harness-v3.2.2.js from harness-v3.2.1.js:
# retargets the current-file reads to the v3.2.2 set
# (main-v38, app-index-v54, package-v3.2.2, surfacing-v34),
# restamps section Y, restores the historical reads inside
# section BH (the v3.2.1 build's own record), extends the
# sim name lists (azNames / baNames / aqNames) with the
# v3.2.2 functions, updates the expectations Dennis's
# Dec 13 2026 rulings deliberately change, and appends
# section BI with the v3.2.2 checks:
#   - half-cutter compensation (13:47-13:54 EST ruling)
#   - dimension-to anchored at true 0,0 (13:55-13:59),
#     against the actual locked quadrilateral (13:58),
#     worked examples: the taper (508 wide, depth 330.2 ->
#     381) and the trapezoid sketch (14:00: ends 12 / 10,
#     sides 24 / 22)
#   - the counter-offer refusal (14:02)
#   - the stored dimensioned 0,0 (14:05: "say 15 x 20
#     rectangle, 0,0 is now recalculate and stored")
# Every updated inherited expectation is listed in
# control-build-manifest.md under v3.2.2.
import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root / 'harness-v3.2.1.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.2.2 file set. index-v32 is
# NOT in this build (the server is untouched).
rep('main-v37', 'main-v38', 19)
rep('app-index-v53', 'app-index-v54', 16)
rep('package-v3.2.1', 'package-v3.2.2', 2)
rep('surfacing-v33', 'surfacing-v34', 29)

# Section Y stamps -> 3.2.2.
rep("section('Y. v3.2.1 stamps",
    "section('Y. v3.2.2 stamps", 1)
rep("ok(pkg31.version === '3.2.1', 'package-v3.2.2.json reports version 3.2.1');",
    "ok(pkg31.version === '3.2.2', 'package-v3.2.2.json reports version 3.2.2');", 1)
rep("ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.2.1\";') >= 0, 'main-v38 window label stamped v3.2.1');",
    "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.2.2\";') >= 0, 'main-v38 window label stamped v3.2.2');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.2.1') >= 0 && html30.indexOf('build v3.2.1') >= 0, 'app-index-v54 header/title stamped v3.2.1');",
    "ok(html30.indexOf('Struck By Lightning v3.2.2') >= 0 && html30.indexOf('build v3.2.2') >= 0, 'app-index-v54 header/title stamped v3.2.2');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.2.0') < 0 && html30.indexOf('build v3.2.0') < 0 && main15.indexOf('Struck By Lightning v3.2.0') < 0, 'no stale v3.2.0 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.2.1') < 0 && html30.indexOf('build v3.2.1') < 0 && main15.indexOf('Struck By Lightning v3.2.1') < 0, 'no stale v3.2.1 user-visible labels (the v2.0.3 lesson)');", 1)

# BH restores: section BH is the v3.2.1 build's own record
# -- it compares the v3.2.0 / v3.2.1 generations and must
# keep reading THOSE files. Its structure checks are
# re-based on the v3.2.2 label where they read the CURRENT
# main (main-v38 IS main-v36 + the v3.2.1 blocks, relabelled
# 3.2.2 -- patch-v322 changed the label only).
rep("const bhSurf33 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v34.js'), 'utf8');",
    "const bhSurf33 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v33.js'), 'utf8');", 1)
rep("bhHtml52.split('app-index-v52').join('app-index-v54').split('main-v36 fires').join('main-v38 fires').split('v3.2.0').join('v3.2.1')",
    "bhHtml52.split('app-index-v52').join('app-index-v54').split('main-v36 fires').join('main-v38 fires').split('v3.2.0').join('v3.2.2')", 1)
# The jump / drag marker constants name the blocks as they
# stand in the file -- patch-v322 swapped the label only,
# so the markers still read main-v37 / v3.2.1.
rep("SBL Startup wizard jump (main-v38, v3.2.1, Dec 13 2026) BEGIN",
    "SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) BEGIN", 1)
rep("SBL Startup wizard jump (main-v38, v3.2.1, Dec 13 2026) END",
    "SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) END", 1)
rep("SBL Draggable dialogs (main-v38, v3.2.1, Dec 13 2026) BEGIN",
    "SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN", 1)
rep("SBL Draggable dialogs (main-v38, v3.2.1, Dec 13 2026) END",
    "SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END", 1)
rep("const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.2.1');",
    "const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.2.2');", 1)

# Sim name lists: the v3.2.2 functions join azNames and
# baNames (their shared tail occurs exactly twice) and
# aqNames (the AQ/AV/AX sims render the slab screens too).
NEWNAMES = ("'surfSlabToDisp', 'surfSlabTruePoints', 'surfSlabFormDiaMm', 'surfSlabTargetsMm', 'surfSlabTargetDisp', "
            "'surfSlabDatumFrame', 'surfSlabPointInQuad', 'surfSlabMaxT', 'surfSlabTargetRect', "
            "'surfSlabStoredOriginMm', 'surfSlabUpdateStoredOrigin', 'surfSlabTargetTyped', 'surfSlabTargetAccept', ")
rep("'surfSlabPlan', 'surfSlabProfileZ', 'surfSlabRegion', 'surfSlabSurfaceZ',",
    "'surfSlabPlan', 'surfSlabProfileZ', 'surfSlabRegion', 'surfSlabSurfaceZ', " + NEWNAMES, 2)
rep("'surfSlabSaveZero', 'surfSlabLoadZero', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroNote', 'surfSlabZeroWhen', 'surfSlabPushPoint', 'surfDialogRecenter', 'surfSlabSvgQuad'];",
    "'surfSlabSaveZero', 'surfSlabLoadZero', 'surfSlabZeroUseStored', 'surfSlabZeroBitChanged', 'surfSlabZeroNote', 'surfSlabZeroWhen', 'surfSlabPushPoint', 'surfDialogRecenter', 'surfSlabSvgQuad', " + NEWNAMES + "];", 1)

# AL static: the generator now feeds the quad the TRUE
# points -- the ruling's own line.
rep("ok(surf19.indexOf('surfSlabQuad(pts, dia)') >= 0",
    "ok(surf19.indexOf('surfSlabQuad(truePts, dia)') >= 0", 1)

# AZ census: four new hidden holders (the two dimension-to
# targets + the stored dimensioned 0,0 pair).
rep("(azTpl.split('type=\"hidden\"').length - 1) === 13, 'stage1: the thirteen removed values ride as hidden holders (mode, cup side, six cup heights, cup finish, slab side, slab finish, coolant, framing) -- controls removed, data kept'",
    "(azTpl.split('type=\"hidden\"').length - 1) === 17, 'stage1: the seventeen values ride as hidden holders (mode, cup side, six cup heights, cup finish, slab side, slab finish, coolant, framing -- plus v3.2.2: the two dimension-to targets and the stored dimensioned 0,0) -- controls removed, data kept'", 1)

# AZ slab identity: the v3.2.2 generator fed the readings
# must equal the v3.1.15 generator fed the COMPENSATED
# points (dia 12.7: x 0 -> 6.35, 610 -> 603.65, 305 stands;
# y 0 -> 6.35, 305 -> 298.65). The delta is exactly the
# half-cutter compensation and nothing else.
rep("const azSlabOld = mkStageSim(surf19z, {}, false); azSlabFields(azSlabOld); azSlabOld.api.gen();",
    "const azSlabOld = mkStageSim(surf19z, {}, false); azSlabFields(azSlabOld); azSlabOld.api.setPoints(azPts.map(function(p) { return { x: p.x === 0 ? 6.35 : (p.x === 610 ? 603.65 : p.x), y: p.y === 0 ? 6.35 : (p.y === 305 ? 298.65 : p.y), z: p.z }; })); azSlabOld.api.gen();", 1)
rep("ok(azSlabNew.gcode() === azSlabOld.gcode() && azSlabNew.gcode().indexOf('Slab Flattening (SBL') >= 0, 'identity: the slab plan is byte-identical to v3.1.15 for identical inputs');",
    "ok(azSlabNew.gcode() === azSlabOld.gcode() && azSlabNew.gcode().indexOf('Slab Flattening (SBL') >= 0, 'identity (v3.2.2): the slab plan for the readings is byte-identical to the v3.1.15 plan for the COMPENSATED points -- the delta is exactly the half-cutter compensation');", 1)

# BA corners-confirm identity: same rule -- the old
# generator is fed the compensated baF points (layout
# 6.35 -> 12.7, 603.65 -> 597.3, 305 stands; 298.65 ->
# 292.3 on Y).
rep("baOld.api.setPoints(baF.api.points().map(function(p) { return { x: p.x, y: p.y, z: p.z }; }));",
    "baOld.api.setPoints(baF.api.points().map(function(p) { return { x: Math.abs(p.x - 6.35) < 1e-6 ? 12.7 : (Math.abs(p.x - 603.65) < 1e-6 ? 597.3 : p.x), y: Math.abs(p.y - 6.35) < 1e-6 ? 12.7 : (Math.abs(p.y - 298.65) < 1e-6 ? 292.3 : p.y), z: p.z }; }));", 1)
rep("ok(typeof baF.gcode() === 'string' && baF.gcode() === baOld.gcode() && baF.gcode().indexOf('Slab Flattening (SBL') >= 0, 'corners confirm: the job built after Confirm is BYTE-IDENTICAL to the v3.1.15 job for the same six points');",
    "ok(typeof baF.gcode() === 'string' && baF.gcode() === baOld.gcode() && baF.gcode().indexOf('Slab Flattening (SBL') >= 0, 'corners confirm (v3.2.2): the job built after Confirm equals the v3.1.15 job for the COMPENSATED six points -- the delta is exactly the half-cutter compensation');", 1)

# BC (e): on a complete set the corner boxes and the
# quadrilateral now print TRUE values (dia 12.7: 500 ->
# 493.65, 100 -> 106.35). The grey-target check before any
# capture stands -- the uncaptured path is unchanged.
rep("(bcSvgFull.match(/value='500'/g) || []).length === 4",
    "(bcSvgFull.match(/value='493.65'/g) || []).length === 4", 1)
rep("(bcSvgFull.match(/value='100'/g) || []).length === 4",
    "(bcSvgFull.match(/value='106.35'/g) || []).length === 4", 1)
rep("'(e) every corner box shows its CAPTURED X/Y in bold -- the true dimensions, read off the diagram'",
    "'(e) every corner box shows its TRUE X/Y in bold -- v3.2.2: the half-cutter is taken out (500 -> 493.65, 100 -> 106.35 at the 12.7 bit), read off the diagram'", 1)
rep("ok(bcQuad.indexOf('>X1 500<') >= 0 && bcQuad.indexOf('>Y4 100<') >= 0",
    "ok(bcQuad.indexOf('>X1 493.65<') >= 0 && bcQuad.indexOf('>Y4 106.35<') >= 0", 1)

# ---------------------------------------------------------------- BI
BI = r'''
// ---------------------------------------------------------------- BI
section('BI. v3.2.2: HALF-CUTTER COMPENSATION + DIMENSION-TO (anchored at true 0,0, actual quad) + COUNTER-OFFER REFUSAL + STORED DIMENSIONED 0,0 (surfacing-v34)');
const biSurf34 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v34.js'), 'utf8');
const biSurf33 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v33.js'), 'utf8');
function biFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function biCount(hay, needle) { return hay.split(needle).length - 1; }
function biNear(a, b, tol) { return Math.abs(a - b) <= tol; }
// -- statics: the pass math the ruling said to leave
// alone is byte-identical; the slab generator is the one
// function that changed.
['createSurfaceGcode', 'surfSlabQuad', 'surfSlabCorners', 'surfSlabRegion', 'surfSlabInsetQuad'].forEach(function(fn) {
  ok(biFnSrc(biSurf34, fn) === biFnSrc(biSurf33, fn), 'statics: ' + fn + ' is BYTE-IDENTICAL v33 -> v34 -- the radius inset and the flat/cup generator operate on the (now true) outline as designed, no double compensation');
});
ok(biFnSrc(biSurf34, 'createSlabFlattenGcode') !== biFnSrc(biSurf33, 'createSlabFlattenGcode'), 'statics: createSlabFlattenGcode is the changed function (sanity)');

// -- the wizard sim (BH's world, plus inputs, logs, and
// the v3.2.2 holders and functions).
function mkBiSim(srcText, store) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfaceSlabTargetX': '0', '#surfaceSlabTargetY': '0', '#surfaceSlabOriginX': '0', '#surfaceSlabOriginY': '0',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  const logs = [];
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
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabZeroStored = null; var surfSlabZeroAsked = false; var surfSlabZeroFromStore = false; var surfSlabZeroAffirmed = false;',
    'var surfSlabConfirmStep = false;',
    'var surfSlabRestoredSet = false; var surfSlabSlabAsked = false;',
    'var surfSlabSaveFailed = false; var surfCupSaveFailed = false;',
    'var surfStage2Zero = null; var surfStage2Screen = "zero";',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var allowContinuousJog = false;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'var SURF_SLAB_ZERO_KEY = "surfSlabZero";',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish", "#surfaceSlabTargetX", "#surfaceSlabTargetY", "#surfaceSlabOriginX", "#surfaceSlabOriginY"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const biNames = azNames.concat(baNames).filter(function(n, i, a) { return a.indexOf(n) === i; });
  const body = biNames.map(function(n) { return biFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, gen: createSurfaceGcode, planHtml: surfSlabPlanHtml, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, truePoints: (typeof surfSlabTruePoints === "function") ? surfSlabTruePoints : null, targetRect: (typeof surfSlabTargetRect === "function") ? surfSlabTargetRect : null, storedOriginMm: (typeof surfSlabStoredOriginMm === "function") ? surfSlabStoredOriginMm : null, updateStoredOrigin: (typeof surfSlabUpdateStoredOrigin === "function") ? surfSlabUpdateStoredOrigin : null, targetTyped: (typeof surfSlabTargetTyped === "function") ? surfSlabTargetTyped : null, targetAccept: (typeof surfSlabTargetAccept === "function") ? surfSlabTargetAccept : null, points: function() { return surfSlabPoints; }, setPoints: function(p) { surfSlabPoints = p; }, setUnits: function(u) { surfCurrentUnits = u; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function(m) { logs.push(m); }, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, store: store, logs: logs,
    setInput: function(id, v) { inputs[id] = String(v); },
    gcode: function() { return edVal; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; } };
}
function biSlabFields(S, dia) {
  S.fields['#surfaceUnits'] = 'mm'; S.fields['#surfaceDiameter'] = String(dia); S.fields['#surfaceStepover'] = '40';
  S.fields['#surfaceFeedrate'] = '2500'; S.fields['#surfaceRPM'] = '18000'; S.fields['#surfaceX'] = '610'; S.fields['#surfaceY'] = '610';
  S.fields['#surfaceDirection'] = 'y'; S.fields['#surfaceDepth'] = '2'; S.fields['#surfaceFinalDepth'] = '4';
  S.fields['#surfaceCupMode'] = 'slab'; S.fields['#surfaceSlabSide'] = '1'; S.fields['#surfaceSlabFinish'] = '0';
  S.fields['#surfaceCoolant'] = 'enabled'; S.fields['#surfaceFraming'] = 'enabled';
}
function biPts(list, z) { return list.map(function(p, i) { return { x: p[0], y: p[1], z: Array.isArray(z) ? z[i] : z }; }); }
const biZ = [50.8, 48, 50.8, 50.8, 48, 50.8]; // corners high, end middles low -- there is wood to cut

// -- DENNIS'S TAPER (his example, Dec 13 2026 ~13:57 EST):
// ~20 in wide (X), depth (Y) tapering 13 in at one end to
// 15 in at the other; 1 in bit (25.4 mm). The readings sit
// half a bit (12.7) OUTSIDE the true edges.
const biTaperRead = [[-12.7, 341.696], [-12.7, 165.1], [-12.7, -12.7], [520.7, 395.036], [520.7, 190.5], [520.7, -12.7]];
const biTaperTrue = [[0, 330.2], [0, 165.1], [0, 0], [508, 381], [508, 190.5], [508, 0]];
const biT = mkBiSim(biSurf34, {});
const biTp = biT.api.truePoints(biPts(biTaperRead, biZ), 25.4);
let biCornersOk = true, biMidOk = true;
[0, 2, 3, 5].forEach(function(i) { if (!biNear(biTp[i].x, biTaperTrue[i][0], 0.01) || !biNear(biTp[i].y, biTaperTrue[i][1], 0.01)) { biCornersOk = false; } });
[1, 4].forEach(function(i) { if (!biNear(biTp[i].x, biTaperTrue[i][0], 0.01) || !biNear(biTp[i].y, biTaperTrue[i][1], 1.0)) { biMidOk = false; } });
ok(biCornersOk, 'taper compensation: the four corner readings come out EXACTLY on the true edges -- true slab 508 wide, depth 330.2 at the X=0 end tapering to 381 (20 in wide, 13 -> 15 in deep)');
ok(biMidOk && biTp.every(function(p, i) { return p.z === biZ[i]; }), 'taper compensation: the end middles land on the true edges (X exact; Y within the readings own construction), and Z is copied untouched -- heights carry no flank offset');
// -- the plan reports the true size and the datum corner.
const biP = mkBiSim(biSurf34, {});
biSlabFields(biP, 25.4); biP.api.setPoints(biPts(biTaperRead, biZ));
const biPlan0 = biP.api.planHtml();
ok(biPlan0.indexOf('True size (half-cutter taken out of the readings)') >= 0 && biPlan0.indexOf('true 0,0 at X 508, Y 0') >= 0, 'taper plan: the reported size is the TRUE size and true 0,0 lands on the compensated datum corner (508, 0) -- the front edges max-X end');
// -- dimension-to on the taper: 20 wide x 12 deep FITS.
const biFit = biT.api.targetRect(biTp, 508, 304.8, 25.4);
ok(!!biFit && !biFit.refusal && biNear(biFit.w, 508, 0.01) && biNear(biFit.l, 304.8, 0.01) && biNear(biFit.origin.x, 508, 0.01) && biNear(biFit.origin.y, 0, 0.01), 'dimension-to (taper): 508 wide x 304.8 deep (20 x 12) FITS, anchored at true 0,0 (508, 0)');
ok(!!biFit && biFit.territory.some(function(v) { return biNear(v.x, 495.3, 0.01) && biNear(v.y, 12.7, 0.01); }) && biFit.territory.some(function(v) { return biNear(v.x, 12.7, 0.01) && biNear(v.y, 292.1, 0.01); }), 'dimension-to (taper): the tool-center territory is the anchored rectangle inset by the bit radius -- (495.3, 12.7) to (12.7, 292.1)');
// -- dimension-to 20 x 14 on the taper: REFUSAL with the
// counter-offer (keep the length, maximise the width).
const biRef = biT.api.targetRect(biTp, 508, 355.6, 25.4);
ok(!!biRef && !!biRef.refusal && !!biRef.best && biRef.best.kept === 'length' && biNear(biRef.best.l, 355.6, 0.01) && biNear(biRef.best.w, 254, 0.5), 'dimension-to refusal (taper): 508 x 355.6 (20 x 14) does not fit the set points -- best make keeps the LENGTH 355.6 and maximises width to 254 (the back edge reaches 355.6 at x = 254)');
// -- generation delta proof: v34(readings) ===
// v33(true points), and differs from v33(readings).
const biGNew = mkBiSim(biSurf34, {}); biSlabFields(biGNew, 25.4); biGNew.api.setPoints(biPts(biTaperRead, biZ)); biGNew.api.gen();
const biGOldT = mkBiSim(biSurf33, {}); biSlabFields(biGOldT, 25.4); biGOldT.api.setPoints(biTp.map(function(p) { return { x: p.x, y: p.y, z: p.z }; })); biGOldT.api.gen();
const biGOldR = mkBiSim(biSurf33, {}); biSlabFields(biGOldR, 25.4); biGOldR.api.setPoints(biPts(biTaperRead, biZ)); biGOldR.api.gen();
ok(typeof biGNew.gcode() === 'string' && biGNew.gcode() === biGOldT.gcode(), 'delta proof: the v3.2.2 job for the readings is BYTE-IDENTICAL to the v3.2.1 job for the true points -- the compensation is the only change');
ok(biGNew.gcode() !== biGOldR.gcode(), 'delta proof: and it DIFFERS from the v3.2.1 job for the raw readings (the uncompensated job)');
// -- generation with the target: the framing pass traces
// the anchored rectangle territory, and the dimensioned
// 0,0 is stored by the build.
const biGT = mkBiSim(biSurf34, {}); biSlabFields(biGT, 25.4); biGT.api.setPoints(biPts(biTaperRead, biZ));
biGT.fields['#surfaceSlabTargetX'] = '508'; biGT.fields['#surfaceSlabTargetY'] = '304.8';
biGT.api.gen();
ok(typeof biGT.gcode() === 'string' && biGT.gcode().indexOf('Dimensioned to 508.00mm wide x 304.80mm deep') >= 0 && biGT.gcode().indexOf('G0 X495.300 Y12.700') >= 0 && biGT.gcode().indexOf('G1 X12.700 Y292.100') >= 0, 'dimension-to generation: the job is headed as dimensioned 508 x 304.8 from true 0,0 and the framing pass traces the anchored rectangles territory');
ok(biGT.fields['#surfaceSlabOriginX'] === '508' && biGT.fields['#surfaceSlabOriginY'] === '0' && Math.abs(JSON.parse(biGT.store['lastSurfacingTool']).surfaceSlabOriginX - 508) < 1e-9, 'dimension-to generation: the dimensioned 0,0 (508, 0) is written to the holders AND persisted in the form store');
// -- generation refusal: no job, plain words, best make.
const biGR = mkBiSim(biSurf34, {}); biSlabFields(biGR, 25.4); biGR.api.setPoints(biPts(biTaperRead, biZ));
biGR.fields['#surfaceSlabTargetX'] = '508'; biGR.fields['#surfaceSlabTargetY'] = '355.6';
biGR.api.gen();
ok(biGR.gcode() === null && biGR.logs.join(' ').indexOf('will not be sufficient for this piece') >= 0 && biGR.logs.join(' ').indexOf('The best we can make this piece is 254') >= 0, 'dimension-to refusal (generation): NO job is built -- the log says plainly the dimensions will not be sufficient for this piece and names the best make (254mm wide, from the readings as given)');
// -- the plan carries the same refusal, and accepting the
// best size rebuilds at those numbers.
const biPA = mkBiSim(biSurf34, {}); biSlabFields(biPA, 25.4); biPA.api.setPoints(biPts(biTaperRead, biZ));
biPA.fields['#surfaceSlabTargetX'] = '508'; biPA.fields['#surfaceSlabTargetY'] = '355.6';
const biPlanR = biPA.api.planHtml();
ok(biPlanR.indexOf('will not be sufficient for this piece') >= 0 && biPlanR.indexOf('The best we can make this piece is') >= 0 && biPlanR.indexOf('keeping your length') >= 0 && biPlanR.indexOf('Use the best size') >= 0, 'counter-offer: the review states the refusal, the best make, which dimension was kept, and offers the one-action accept');
biPA.api.targetAccept();
ok(biNear(parseFloat(biPA.fields['#surfaceSlabTargetX']), 254, 0.5) && biNear(parseFloat(biPA.fields['#surfaceSlabTargetY']), 355.6, 0.01), 'counter-offer: accepting sets the targets to the best numbers (254 x 355.6) without retyping');
const biPlanA = biPA.api.planHtml();
ok(biPlanA.indexOf('Dimensioned to') >= 0 && biPlanA.indexOf('will not be sufficient') < 0, 'counter-offer: after accepting, the plan works at the best size -- the refusal is gone');
biPA.api.gen();
ok(typeof biPA.gcode() === 'string' && biPA.gcode().indexOf('Dimensioned to 254') >= 0, 'counter-offer: and the job builds at the accepted best size');

// -- DENNIS'S TRAPEZOID (his sketch, Dec 13 2026 ~14:00
// EST, superseding the earlier figures): ends 12 in and
// 10 in, sides 24 in and 22 in -- a true general
// quadrilateral, nothing parallel or equal. 1 in bit.
const biTrapRead = [[-12.7, 316.8377], [-12.7, 151.1140], [-12.7, -14.6097], [568.4826, 347.9807], [593.5112, 211.0430], [618.5398, 74.1053]];
const biTrapTrue = [[0, 304.8], [0, 152.4], [0, 0], [557.9994, 334.7008], [580.8334, 209.7703], [603.6674, 84.8399]];
const biTr = mkBiSim(biSurf34, {});
const biTrP = biTr.api.truePoints(biPts(biTrapRead, biZ), 25.4);
let biTrapOk = true;
for (let ti = 0; ti < 6; ti++) { if (!biNear(biTrP[ti].x, biTrapTrue[ti][0], 0.05) || !biNear(biTrP[ti].y, biTrapTrue[ti][1], 0.05)) { biTrapOk = false; } }
ok(biTrapOk, 'trapezoid compensation: the outset readings inset back to the sketched quad EXACTLY -- ends 12 and 10, sides 24 and 22 (mm-verified to 0.05)');
const biTrapFit = biTr.api.targetRect(biTrP, 508, 228.6, 25.4);
ok(!!biTrapFit && !biTrapFit.refusal && biNear(biTrapFit.origin.x, 603.6674, 0.05) && biNear(biTrapFit.origin.y, 84.8399, 0.05), 'trapezoid fit: 508 x 228.6 (20 x 9) FITS inside the actual quadrilateral, anchored at its datum corner (603.67, 84.84)');
const biTrapRef1 = biTr.api.targetRect(biTrP, 508, 279.4, 25.4);
ok(!!biTrapRef1 && !!biTrapRef1.refusal && !!biTrapRef1.best && biTrapRef1.best.kept === 'width' && biNear(biTrapRef1.best.w, 508, 0.5) && biNear(biTrapRef1.best.l, 254, 0.5), 'trapezoid refusal: 508 x 279.4 (20 x 11) does not fit -- best make keeps the WIDTH 508 and maximises length to 254 (the 10 in datum end)');
const biTrapRef2 = biTr.api.targetRect(biTrP, 635, 228.6, 25.4);
ok(!!biTrapRef2 && !!biTrapRef2.refusal && !!biTrapRef2.best && biTrapRef2.best.kept === 'length' && biNear(biTrapRef2.best.l, 228.6, 0.01) && biNear(biTrapRef2.best.w, 568.1, 1.5), 'trapezoid refusal: 635 x 228.6 (25 x 9) does not fit -- best make keeps the LENGTH 228.6 and maximises width to ~568.1 (the front edge only gives 24 in)');

// -- THE STORED DIMENSIONED 0,0 (Dennis, ~14:05 EST:
// "when the piece is dimensional to user spec say 15 x
// 20 rectangle, 0,0 is now recalculate and stored"): a
// true 20 wide x 15 deep rectangle, dimensioned to
// 508 x 381 (20 x 15) -- the origin is recalculated from
// the initial compensated set, stored, and read back by
// a reopen.
const biRectRead = [[-12.7, 393.7], [-12.7, 190.5], [-12.7, -12.7], [520.7, 393.7], [520.7, 190.5], [520.7, -12.7]];
const biStore15 = {};
const biS = mkBiSim(biSurf34, biStore15);
biSlabFields(biS, 25.4); biS.api.setPoints(biPts(biRectRead, biZ));
biS.setInput('surfSlabTargetXIn', '508'); biS.setInput('surfSlabTargetYIn', '381');
biS.api.targetTyped();
const biOrg = biS.api.storedOriginMm();
ok(!!biOrg && biNear(biOrg.x, 508, 0.01) && biNear(biOrg.y, 0, 0.01), 'stored 0,0: dimensioning to 508 x 381 (20 x 15) recalculates 0,0 from the initial compensated coordinates set -- the anchor corner (508, 0)');
ok(Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginX - 508) < 1e-9 && Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginY - 0) < 1e-9, 'stored 0,0: the recalculated origin is PERSISTED in the form store, the way the points are');
const biPlan15 = biS.api.planHtml();
ok(biPlan15.indexOf('Dimensioned to') >= 0 && biPlan15.indexOf('dimensioned 0,0 stored at X 508, Y 0') >= 0, 'stored 0,0: the plan/report works from the stored dimensioned 0,0 and says so');
const biS2 = mkBiSim(biSurf34, biStore15);
biS2.api.populate();
ok(biS2.fields['#surfaceSlabOriginX'] === '20' && biS2.fields['#surfaceSlabTargetX'] === '20', 'stored 0,0: a simulated REOPEN reads the dimensioned origin and the targets back from the store (the wizard opens in inches, as always -- 508mm on the holders reads 20)');
const biOrg2 = biS2.api.storedOriginMm();
ok(!!biOrg2 && biNear(biOrg2.x, 508, 0.01) && biNear(biOrg2.y, 0, 0.01), 'stored 0,0: after the reopen the stored origin still reads (508, 0) -- resume works from it, not from a re-derivation');

// -- display compensation at the 12.7 bit (the BC walk):
// complete-set corner boxes and the quadrilateral print
// TRUE values.
const biD = mkBiSim(biSurf34, {});
biSlabFields(biD, 12.7);
biD.api.setPoints([[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; }));
const biSvg = biD.api.svgPoints();
ok((biSvg.match(/value='493.65'/g) || []).length === 4 && (biSvg.match(/value='106.35'/g) || []).length === 4, 'display: the complete-set corner boxes print TRUE positions (500 -> 493.65, 100 -> 106.35 at the 12.7 bit)');
ok(biD.api.svgQuad().indexOf('>X1 493.65<') >= 0 && biD.api.svgQuad().indexOf('>Y4 106.35<') >= 0, 'display: the locked quadrilateral prints the same TRUE corner coordinates');

// -- flat and cup generation stay byte-identical to
// v3.2.1 (the ruling touches slab jobs only).
const biFlatNew = mkStageSim(biSurf34, {}, false); azFlatFields(biFlatNew); biFlatNew.api.gen();
const biFlatOld = mkStageSim(biSurf33, {}, false); azFlatFields(biFlatOld); biFlatOld.api.gen();
ok(typeof biFlatNew.gcode() === 'string' && biFlatNew.gcode() === biFlatOld.gcode(), 'flat identity: flat surfacing output is BYTE-IDENTICAL to v3.2.1');
const biCupNew = mkStageSim(biSurf34, {}, false); azCupFields(biCupNew); biCupNew.api.gen();
const biCupOld = mkStageSim(biSurf33, {}, false); azCupFields(biCupOld); biCupOld.api.gen();
ok(typeof biCupNew.gcode() === 'string' && biCupNew.gcode() === biCupOld.gcode(), 'cup identity: cupped-slab output is BYTE-IDENTICAL to v3.2.1');
delete global.laststatus;
'''

tail_marker = '\nsetTimeout(function() {'
idx = text.rfind(tail_marker)
if idx < 0:
    print('FAIL: final setTimeout block not found')
    sys.exit(1)
text = text[:idx] + BI + text[idx:]

out = root / 'harness-v3.2.2.js'
out.write_text(text, encoding='utf-8')
print('wrote', out, len(text), 'bytes')
