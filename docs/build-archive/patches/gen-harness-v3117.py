import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root / 'harness-v3.1.16.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.1.17 file set (the checks
# themselves are unchanged -- they now read the new
# sources). index-v30.js is unchanged in this build, so
# its mentions stay. The identity bases advance one
# generation: AZ + BA compared against the v3.1.15
# generator (surfacing-v30); identity in v3.1.17 means
# v32 vs the v3.1.16 generator (surfacing-v31).
rep('surfacing-v31', 'surfacing-v32', 21)
rep('surfacing-v30', 'surfacing-v31', 2)
rep('main-v33', 'main-v34', 6)
rep('app-index-v49', 'app-index-v50', 10)
rep('package-v3.1.16', 'package-v3.1.17', 2)

# Section Y stamps -> 3.1.17 (same shape as every bump;
# the file names inside these strings were already
# moved by the blanket retargets above).
rep("section('Y. v3.1.16 stamps — no stale labels');",
    "section('Y. v3.1.17 stamps — no stale labels');", 1)
rep("ok(pkg31.version === '3.1.16', 'package-v3.1.17.json reports version 3.1.16');",
    "ok(pkg31.version === '3.1.17', 'package-v3.1.17.json reports version 3.1.17');", 1)
rep('ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.16";\') >= 0, \'main-v34 window label stamped v3.1.16\');',
    'ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.17";\') >= 0, \'main-v34 window label stamped v3.1.17\');', 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.16') >= 0 && html30.indexOf('build v3.1.16') >= 0, 'app-index-v50 header/title stamped v3.1.16');",
    "ok(html30.indexOf('Struck By Lightning v3.1.17') >= 0 && html30.indexOf('build v3.1.17') >= 0, 'app-index-v50 header/title stamped v3.1.17');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.15') < 0 && html30.indexOf('build v3.1.15') < 0 && main15.indexOf('Struck By Lightning v3.1.15') < 0, 'no stale v3.1.15 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.16') < 0 && html30.indexOf('build v3.1.16') < 0 && main15.indexOf('Struck By Lightning v3.1.16') < 0, 'no stale v3.1.16 user-visible labels (the v2.0.3 lesson)');", 1)

# Sim wiring for the two new v3.1.17 functions: the
# AZ / BA name lists gain surfSlabCornerTarget and
# surfSlabEditCorner (bbNames derives from baNames, so
# BB and BC get them too), and every sim prelude gains
# the corner-edits store the new code reads.
rep("'surfSlabPushPoint', 'surfSlabLayoutPoint', 'surfSlabAddCircleZ',",
    "'surfSlabPushPoint', 'surfSlabLayoutPoint', 'surfSlabCornerTarget', 'surfSlabEditCorner', 'surfSlabAddCircleZ',", 2)
rep("'var surfSlabPoints = []; var surfSlabZeroed = false;',",
    "'var surfSlabPoints = []; var surfSlabZeroed = false;',\n    'var surfSlabCornerEdits = {};',", 7)

# Section BC updates: v3.1.17 deliberately replaced the
# read-only corner TEXT with editable corner BOXES, so
# the three (e) rendering checks and the layout-target
# static now assert the box rendering. The verified-save
# machinery, the traffic light, the quadrilateral labels
# and every behavioural check in BC stand unchanged.
rep("ok(bcSvgSrc.indexOf('surfSlabLayoutPoint') >= 0, 'outside labels: an uncaptured corner is labelled from its layout target -- where the wizard will send the carriage');",
    "ok(bcSvgSrc.indexOf('surfSlabCornerTarget') >= 0 && bcSvgSrc.indexOf(\"id='surfSlabCnr\") >= 0, 'corner boxes: an uncaptured corner is prefilled from its corner target (the layout point, with any hand-typed edit laid over it) -- where the wizard will send the carriage');", 1)
rep("ok(bcSvgFull.indexOf('>X1 500<') >= 0 && bcSvgFull.indexOf('>Y1 500<') >= 0 && bcSvgFull.indexOf('>X2 500<') >= 0 && bcSvgFull.indexOf('>Y2 100<') >= 0 && bcSvgFull.indexOf('>X3 100<') >= 0 && bcSvgFull.indexOf('>Y3 500<') >= 0 && bcSvgFull.indexOf('>X4 100<') >= 0 && bcSvgFull.indexOf('>Y4 100<') >= 0, '(e) every corner label shows its CAPTURED X/Y -- the true dimensions, read off the diagram');",
    "ok(bcSvgFull.indexOf(\"id='surfSlabCnrX1'\") >= 0 && bcSvgFull.indexOf(\"id='surfSlabCnrY1'\") >= 0 && bcSvgFull.indexOf(\"id='surfSlabCnrX2'\") >= 0 && bcSvgFull.indexOf(\"id='surfSlabCnrY2'\") >= 0 && bcSvgFull.indexOf(\"id='surfSlabCnrX3'\") >= 0 && bcSvgFull.indexOf(\"id='surfSlabCnrY3'\") >= 0 && bcSvgFull.indexOf(\"id='surfSlabCnrX4'\") >= 0 && bcSvgFull.indexOf(\"id='surfSlabCnrY4'\") >= 0 && (bcSvgFull.match(/value='500'/g) || []).length === 4 && (bcSvgFull.match(/value='100'/g) || []).length === 4 && bcSvgFull.indexOf('font-weight:bold') >= 0, '(e) every corner box shows its CAPTURED X/Y in bold -- the true dimensions, read off the diagram');", 1)
rep("ok(bcSvgFull.indexOf(\"x='408'\") >= 0 && bcSvgFull.indexOf(\"x='92'\") >= 0, '(e) the labels sit OUTSIDE the slab outline (right labels beyond its right edge, left labels before its left edge)');",
    "ok(bcSvgFull.indexOf('left:81.6%') >= 0 && bcSvgFull.indexOf('left:18.4%') >= 0 && bcSvgFull.indexOf('top:0.5%') >= 0 && bcSvgFull.indexOf('top:79.5%') >= 0, '(e) the boxes sit OUTSIDE the slab outline -- X boxes beyond its left and right edges, Y boxes riding the top and bottom edges');", 1)
rep("ok(bcSvgEmpty.indexOf('>X1 6.35<') >= 0 && bcSvgEmpty.indexOf('#8a8a8a') >= 0, '(e) before any capture the corner labels show the layout targets in grey -- where each point will be taken');",
    "ok(bcSvgEmpty.indexOf(\"id='surfSlabCnrX1'\") >= 0 && bcSvgEmpty.indexOf(\"value='6.35'\") >= 0 && bcSvgEmpty.indexOf('#8a8a8a') >= 0, '(e) before any capture the corner boxes show the layout targets in grey -- where each point will be taken');", 1)

# BA circle-Z placement: v3.1.17 moved the diagram
# rows down inside a taller picture (viewBox 240, rows
# at y 50 / 103 / 156), so the Z box's ride-beside
# percentages are the new rows' shares of 240.
rep("const baTops = ['20.6', '46.6', '72.5', '20.6', '46.6', '72.5'];",
    "const baTops = ['20.8', '42.9', '65.0', '20.8', '42.9', '65.0'];", 1)

# ---------------------------------------------------------------- BD + BE
BDBE = r'''
// ---------------------------------------------------------------- BD
section('BD. v3.1.17: CORNER INPUT BOXES + Y ON TOP/BOTTOM + WRAPPED CAPTIONS + NO-SCROLL REVIEW (surfacing-v32)');
const surf24 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v32.js'), 'utf8');
function bdFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- statics: the corner-box machinery and placement,
// the wrapped captions, the compact review grid.
ok(surf24.indexOf('var surfSlabCornerEdits = {};') >= 0 && surf24.indexOf('function surfSlabCornerTarget(') >= 0 && surf24.indexOf('function surfSlabEditCorner(') >= 0, 'corner boxes: the edits store, the target overlay and the box editor all exist');
const bdSvgSrc = bdFnSrc(surf24, 'surfSlabSvgPoints');
ok(bdSvgSrc.indexOf("id='surfSlabCnr") >= 0 && bdSvgSrc.indexOf("onchange='surfSlabEditCorner(") >= 0, 'corner boxes: the capture diagram renders an editable input per corner coordinate, wired to the corner editor');
ok(bdSvgSrc.indexOf('left:81.6%') >= 0 && bdSvgSrc.indexOf('left:18.4%') >= 0, 'layout: the X boxes stay on the SIDES, beyond the outline left and right edges');
ok(bdSvgSrc.indexOf('top:0.5%') >= 0 && bdSvgSrc.indexOf('top:79.5%') >= 0, 'layout: the Y boxes ride the TOP and BOTTOM edges (Dennis: Y on top and bottom)');
ok(bdSvgSrc.indexOf('Six capture points: the corners + the middle of each end</text>') >= 0 && bdSvgSrc.indexOf('type over one to fix it</text>') >= 0, 'captions: the capture caption wraps to two centred lines inside the 500-wide picture');
const bdQuadSrc = bdFnSrc(surf24, 'surfSlabSvgQuad');
ok(bdQuadSrc.indexOf('The locked outline: corner to corner,</text>') >= 0 && bdQuadSrc.indexOf("with each corner's height</text>") >= 0, 'captions: the locked-outline caption wraps to two centred lines too');
ok(bdQuadSrc.indexOf('top') >= 0 && bdQuadSrc.indexOf('196') >= 0, 'layout: the locked outline puts its Y labels on the top and bottom edges as well');
const bdFlipSrc = bdFnSrc(surf24, 'surfSlabSvgFlip');
ok(bdFlipSrc.indexOf("x='180' y='160' text-anchor='middle'") >= 0 && bdFlipSrc.indexOf('Flat face down, on the wasteboard') >= 0, 'captions: the flip caption is centred in its 360-wide picture -- it can no longer run off the right edge');
ok(bdFnSrc(surf24, 'surfSlabAddCircleZ').indexOf('surfSlabCornerTarget(surfSlabPoints.length)') >= 0, 'corner boxes: the circle-side Z entry captures its point AT the corner target -- a typed corner is where the point lands');
ok(bdFnSrc(surf24, 'surfSlabEditCorner').indexOf('surfSlabSavePoints()') >= 0, 'corner boxes: editing a CAPTURED corner lands through the v3.1.16 verified save');
const bdRowsSrc = bdFnSrc(surf24, 'surfSlabRows');
ok(bdRowsSrc.indexOf('<table') >= 0 && bdRowsSrc.indexOf('Height (') >= 0 && bdRowsSrc.indexOf('margin:3px 0') < 0, 'review: the captured-points review is one compact grid -- X on one line, Y on the next, heights on the third -- not six stacked rows');
// -- the sim: BC's world, exposing the corner editor,
// the circle-Z entry and the review grid.
function mkBdSim(srcText, store, dropWrites) {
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
    'var surfSlabCornerEdits = {};',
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
  const body = bbNames.map(function(n) { return bdFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, capture: surfSlabCapture, editCorner: surfSlabEditCorner, addCircleZ: surfSlabAddCircleZ, rows: surfSlabRows, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, gen: createSurfaceGcode, layout: surfSlabLayoutPoint, target: surfSlabCornerTarget, points: function() { return surfSlabPoints; }, setPoints: function(p) { surfSlabPoints = p; }, setUnits: function(u) { surfCurrentUnits = u; }, slabSaveFailed: function() { return surfSlabSaveFailed; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, sent: sent, job: function() { return edVal; },
    setPos: function(x, y, z) { statusObj.machine.position.work.x = x; statusObj.machine.position.work.y = y; statusObj.machine.position.work.z = z; },
    setInput: function(id, v) { inputs[id] = v; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; },
    slabMsg: function() { return htmls['#surfSlabMsg'] || ''; } };
}
function bdSetup(sim) {
  sim.api.populate(); sim.api.setUnits('mm');
  sim.fields['#surfaceDiameter'] = '12.7'; sim.fields['#surfaceX'] = '610'; sim.fields['#surfaceY'] = '610'; sim.fields['#surfaceDirection'] = 'y'; sim.fields['#surfaceCupMode'] = 'slab';
  sim.api.openSlab(); sim.api.slabZeroAlready();
}
// (a) a hand-typed corner on an UNCAPTURED corner
// becomes that corner's target: the circle-side Z
// entry lands the point on the typed X.
const bdAStore = {};
const bdA = mkBdSim(surf24, bdAStore, false);
bdSetup(bdA);
bdA.setInput('surfSlabCnrX1', '550'); bdA.api.editCorner(3, 'x');
ok(Math.abs(bdA.api.target(3).x - 550) < 1e-9 && Math.abs(bdA.api.target(3).y - bdA.api.layout(3).y) < 1e-9, '(a) typing X1 on an uncaptured corner moves only that corner target -- the typed X, the layout Y');
for (let bi = 0; bi < 3; bi++) { const lp = bdA.api.layout(bi); bdA.setPos(lp.x, lp.y, 25); bdA.api.capture(); }
bdA.setInput('surfSlabCircleZ', '25'); bdA.api.addCircleZ();
ok(bdA.api.points().length === 4 && Math.abs(bdA.api.points()[3].x - 550) < 1e-9 && Math.abs(bdA.api.points()[3].z - 25) < 1e-9, '(a) the fourth point (corner X1) is captured AT the typed corner -- X 550, not the layout 6.35');
// (b) editing a CAPTURED corner goes through the
// verified save: the store and the mirror both move.
const bdBStore = {};
const bdB = mkBdSim(surf24, bdBStore, false);
bdSetup(bdB);
const bdLp0 = bdB.api.layout(0); bdB.setPos(bdLp0.x, bdLp0.y, 25); bdB.api.capture();
bdB.setInput('surfSlabCnrX3', '120'); bdB.api.editCorner(0, 'x');
ok(Math.abs(bdB.api.points()[0].x - 120) < 1e-9 && Math.abs(JSON.parse(bdBStore['surfSlabPoints'])[0].x - 120) < 1e-9 && Math.abs(JSON.parse(bdBStore['lastSurfacingTool']).surfaceSlabPoints[0].x - 120) < 1e-9, '(b) a captured corner edited by hand lands in the dedicated store AND the mirror -- the verified save, not a session-only change');
ok(bdB.api.slabSaveFailed() === false, '(b) the landed edit leaves the save-failed flag down');
// (c) on a store whose writes never land, the same
// edit raises NOT SAVED instead of pretending.
const bdC = mkBdSim(surf24, {}, true);
bdSetup(bdC);
const bdLp0c = bdC.api.layout(0); bdC.setPos(bdLp0c.x, bdLp0c.y, 25); bdC.api.capture();
bdC.setInput('surfSlabCnrX3', '120'); bdC.api.editCorner(0, 'x');
ok(Math.abs(bdC.api.points()[0].x - 120) < 1e-9 && bdC.api.slabSaveFailed() === true && bdC.slabBody().indexOf('NOT SAVED') >= 0, '(c) a corner edit whose write does not land still shows on screen -- and the red NOT SAVED banner says it did not save');
// (d) the review grid: six points, four rows, every
// field present -- all on screen at once, no scroll.
const bdD = mkBdSim(surf24, {}, false);
bdSetup(bdD);
bdD.api.setPoints([{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }, { x: 7, y: 8, z: 9 }, { x: 10, y: 11, z: 12 }, { x: 13, y: 14, z: 15 }, { x: 16, y: 17, z: 18 }]);
const bdRows = bdD.api.rows();
let bdIds = 0;
['X', 'Y', 'Z'].forEach(function(ax) { for (let pi = 0; pi < 6; pi++) { if (bdRows.indexOf("id='surfSlabPt" + pi + ax + "'") >= 0) { bdIds++; } } });
ok(bdRows.indexOf('<table') >= 0 && (bdRows.match(/<tr>/g) || []).length === 4 && bdIds === 18, '(d) the review is a 4-row grid (points / X / Y / Height) carrying all 18 editable fields -- everything visible at once');
// (e) the rendered diagram carries all eight corner
// boxes with the Y pair on the top and bottom edges.
const bdE = mkBdSim(surf24, {}, false);
bdSetup(bdE);
const bdSvg = bdE.api.svgPoints();
let bdBoxes = 0;
['X1', 'Y1', 'X2', 'Y2', 'X3', 'Y3', 'X4', 'Y4'].forEach(function(nm) { if (bdSvg.indexOf("id='surfSlabCnr" + nm + "'") >= 0) { bdBoxes++; } });
ok(bdBoxes === 8 && bdSvg.indexOf('top:0.5%') >= 0 && bdSvg.indexOf('top:79.5%') >= 0 && bdSvg.indexOf('left:81.6%') >= 0 && bdSvg.indexOf('left:18.4%') >= 0, '(e) the capture diagram renders all eight corner boxes -- X on the sides, Y on the top and bottom edges');
bdE.api.setPoints([{ x: 100, y: 500, z: 25 }, { x: 100, y: 300, z: 20 }, { x: 100, y: 100, z: 25 }, { x: 500, y: 500, z: 25 }, { x: 500, y: 300, z: 20 }, { x: 500, y: 100, z: 25 }]);
const bdQuad = bdE.api.svgQuad();
ok(bdQuad.indexOf('The locked outline: corner to corner,') >= 0, '(e) the locked-outline caption renders wrapped, inside its picture');
delete global.laststatus;

// ---------------------------------------------------------------- BE
section('BE. v3.1.17: SPLASH LINGER -- thunder ends, two more seconds, then the program (main-v34)');
const main33be = fs.readFileSync(path.join(__dirname, 'src', 'main-v33.js'), 'utf8');
ok(main15.indexOf('var SBL_THUNDER_LINGER_MS = 2000;') >= 0, 'linger: the two-second hold is a named constant');
ok(main15.indexOf('var splashThunderEnded = false;') >= 0, 'linger: the thunder-ended flag is declared');
ok(main15.indexOf('var holdMs = SBL_THUNDER_INTRO_MS + SBL_THUNDER_LINGER_MS;') >= 0, 'linger: the backstop fallback branch adds the linger');
ok(main15.indexOf('holdMs = Math.round(splashThunder.duration * 1000) + SBL_THUNDER_LINGER_MS;') >= 0, 'linger: the backstop duration branch adds the linger');
const beEnded = main15.match(/addEventListener\('ended', function\(\) \{\n\s+\/\/ Dennis's v3\.1\.17 rule[\s\S]*?\}\);/);
ok(!!beEnded, 'linger: the audio ended listener exists');
ok(beEnded && beEnded[0].indexOf('splashThunderEnded = true;') >= 0, 'linger: the ended listener sets the flag');
ok(beEnded && beEnded[0].indexOf('setTimeout(dismissSplash, SBL_THUNDER_LINGER_MS);') >= 0, 'linger: the ended listener dismisses after the linger -- audio stops, two seconds, program');
const beVid = main15.match(/splashVideo\.addEventListener\('ended', function\(\) \{[\s\S]*?\}\);/);
ok(!!beVid, 'linger: the video ended handler exists');
ok(beVid && beVid[0].indexOf('if (splashThunder && !splashThunderEnded)') >= 0, 'linger: the video can no longer cut the splash while the thunder is still playing (the ~3 s splash Dennis saw)');
ok(beVid && beVid[0].indexOf('setTimeout(dismissSplash, 2000);') >= 0, 'linger: with no thunder, the video keeps its own 2 s hold');
ok(main15.indexOf('splashHardTimer = setTimeout(dismissSplash, 10000);') >= 0, 'linger: the 10 s hard cap still stands (6 s audio + 2 s linger fits under it)');
ok(main15.indexOf("$('#splash').on('click', dismissSplash);") >= 0, 'linger: click-to-skip still stands');
ok(main15.indexOf('splashFallbackTimer = setTimeout(dismissSplash, 2100);') >= 0, 'linger: the static fallback still stands');
ok(main15.indexOf('var SBL_THUNDER_INTRO_MS = 6000;') >= 0 && main15.indexOf('var SBL_THUNDER_CRACK_MS = 270;') >= 0, 'linger: the intro and crack constants are untouched');
ok(main15.indexOf('splashThunderTimer = setTimeout(dismissSplash, holdMs);') >= 0, 'linger: the backstop timer still arms dismissal');
ok(main15.length > main33be.length && main15.length - main33be.length < 2500, 'linger: main-v34 grew by the splash change only');
delete global.laststatus;
'''

tail_marker = '\nsetTimeout(function() {'
idx = text.rfind(tail_marker)
if idx < 0:
    print('FAIL: final setTimeout block not found')
    sys.exit(1)
text = text[:idx] + BDBE + text[idx:]

out = root / 'harness-v3.1.17.js'
out.write_text(text, encoding='utf-8')
print('wrote', out, len(text), 'bytes')
