#!/usr/bin/env python3
# gen-harness-v330.py -- generate harness-v3.3.0.js from
# harness-v3.2.2.js: blanket-retarget the current-build
# references (main-v38 -> main-v39, app-index-v54 ->
# app-index-v55, package-v3.2.2 -> package-v3.3.0,
# surfacing-v34 -> surfacing-v35), restamp section Y, update
# BH's two structural checks for the v3.3.0 deltas (the label
# and the two Tools menu items), add the nine new surfacing
# functions to the sim name lists, and append section BJ
# (guided edge-measuring + This Is My Machine + Tool Setup).
# Historical reads (surfacing-v33/v31, main-v36/v37, index-v32,
# app-index-v52/v53-era bases) stay exactly as they were.
#
# Run: python3 gen-harness-v330.py   (from ~/workspace/openbuilds)
import io
import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = os.path.dirname(os.path.abspath(__file__))


def rd(name):
    with io.open(os.path.join(BASE, name), "r", encoding="utf-8") as f:
        return f.read()


def wr(name, text):
    with io.open(os.path.join(BASE, name), "w", encoding="utf-8", newline="") as f:
        f.write(text)


def rep(text, old, new, count, label):
    found = text.count(old)
    if found != count:
        print("FAIL: %s -- expected %d occurrence(s), found %d" % (label, count, found))
        sys.exit(1)
    print("ok: %s (%d)" % (label, count))
    return text.replace(old, new)


h = rd("harness-v3.2.2.js")

# -- blanket retargets -------------------------------------------------
h = rep(h, "main-v38", "main-v39", 15, "blanket: main-v38 -> main-v39")
h = rep(h, "app-index-v54", "app-index-v55", 16, "blanket: app-index-v54 -> app-index-v55")
h = rep(h, "package-v3.2.2", "package-v3.3.0", 2, "blanket: package-v3.2.2 -> package-v3.3.0")
h = rep(h, "surfacing-v34", "surfacing-v35", 30, "blanket: surfacing-v34 -> surfacing-v35")

# -- section Y restamps --------------------------------------------------
h = rep(h, "section('Y. v3.2.2 stamps — no stale labels');",
        "section('Y. v3.3.0 stamps — no stale labels');", 1, "Y: title")
h = rep(h, "ok(pkg31.version === '3.2.2', 'package-v3.3.0.json reports version 3.2.2');",
        "ok(pkg31.version === '3.3.0', 'package-v3.3.0.json reports version 3.3.0');", 1, "Y: package version")
h = rep(h, "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.2.2\";') >= 0, 'main-v39 window label stamped v3.2.2');",
        "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.3.0\";') >= 0, 'main-v39 window label stamped v3.3.0');", 1, "Y: main label")
h = rep(h, "ok(html30.indexOf('Struck By Lightning v3.2.2') >= 0 && html30.indexOf('build v3.2.2') >= 0, 'app-index-v55 header/title stamped v3.2.2');",
        "ok(html30.indexOf('Struck By Lightning v3.3.0') >= 0 && html30.indexOf('build v3.3.0') >= 0, 'app-index-v55 header/title stamped v3.3.0');", 1, "Y: html stamps")

# -- BH structural updates ------------------------------------------------
h = rep(h, "bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.2.2')",
        "bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.3.0')", 1, "BH: main base label")
h = rep(
    h,
    r"""ok(html30 === bhHtml52.split('app-index-v52').join('app-index-v55').split('main-v36 fires').join('main-v39 fires').split('v3.2.0').join('v3.2.2'), 'v3.2.1 structure: app-index-v55 differs from v52 by the version stamps ONLY');""",
    r"""const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '');
ok(bhHtml55NoTools === bhHtml52.split('app-index-v52').join('app-index-v55').split('main-v36 fires').join('main-v39 fires').split('v3.2.0').join('v3.3.0'), 'v3.2.1 structure: app-index-v55 differs from v52 by the version stamps ONLY -- plus the two v3.3.0 Tools menu items, stripped for this comparison');""",
    1,
    "BH: html equality (strip the v3.3.0 Tools items)",
)

# -- sim name lists: the nine new surfacing functions ---------------------
NEWNAMES = "'surfSlabGuideStart', 'surfSlabGuideSet', 'surfSlabGuideBack', 'surfSlabGuideStop', 'surfSlabGuideTarget', 'surfSlabGuideSvgEdges', 'surfSlabGuidePanelHtml', 'surfLibFill', 'surfLibAsk'"
h = rep(h, "'surfSlabTargetAccept', ];",
        "'surfSlabTargetAccept', " + NEWNAMES + "];", 1, "names: aqNames")
h = rep(h, "'surfSlabTargetAccept', \n",
        "'surfSlabTargetAccept', " + NEWNAMES + ", \n", 2, "names: azNames + baNames")

# -- section BJ -----------------------------------------------------------
BJ_JS = r'''
// ---------------------------------------------------------------- BJ
section('BJ. v3.3.0: GUIDED EDGE-MEASURING (the four flank touches, same corner state as typed entry) + THIS IS MY MACHINE + TOOL SETUP (derived feeds, roughing + finishing sheet) (surfacing-v35, main-v39)');
const bjSurf35 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v35.js'), 'utf8');
const bjMain39 = fs.readFileSync(path.join(__dirname, 'src', 'main-v39.js'), 'utf8');
const bjHtml55 = fs.readFileSync(path.join(__dirname, 'app-index-v55.html'), 'utf8');
function bjFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function bjStepsSrc(text) {
  const start = text.indexOf('var surfSlabGuideSteps = [');
  if (start < 0) { return ''; }
  const end = text.indexOf('];', start);
  return text.substring(start, end + 2);
}
const bjBlockStart = bjMain39.indexOf('// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---');
const bjBlockEnd = bjMain39.indexOf('// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----');
ok(bjBlockStart >= 0 && bjBlockEnd > bjBlockStart, 'statics: the profile / tool-setup block is present in main-v39, marked BEGIN/END');
const bjMainBlock = bjMain39.substring(bjBlockStart, bjBlockEnd);

// ---------- the main-program sim (profile + tool setup data) ----------
function mkBjMain(store, docFields, corruptKey) {
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = (k === corruptKey) ? String(v) + 'X' : String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const docStub = { getElementById: function(id) { if (!docFields[id]) { docFields[id] = { value: '', style: {}, innerHTML: '' }; } return docFields[id]; }, activeElement: null };
  const dialogs = [];
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const factory = new Function('localStorage', 'document', 'Metro',
    bjMainBlock + '\nreturn { seed: sblLibSeed, load: sblLibLoad, saveLib: sblLibSave, mLoad: sblMachineLoad, mSave: sblMachineSave, advice: sblLibAdvice, dialFor: sblLibDialFor, chipLoad: sblLibChipLoad, machineOpen: sblMachineOpen, machineSaveDlg: sblMachineSaveFromDialog, toolSetupOpen: sblToolSetupOpen, pickLoad: sblSetupPickLoad };');
  const api = factory(lsStub, docStub, metroStub);
  return { api: api, store: store, dialogs: dialogs, docFields: docFields };
}
const bjStore1 = {};
const bjM1 = mkBjMain(bjStore1, {}, null);
const bjSeed = bjM1.api.seed();
const bjDw = bjSeed.routers[0];
ok(bjDw.id === 'dewalt-611' && JSON.stringify(bjDw.dial) === JSON.stringify([[1, 16000], [2, 18200], [3, 20400], [4, 22600], [5, 24800], [6, 27000]]), 'seed: the DeWalt 611 is first and its dial table is the FACTORY table (1=16,000 ... 6=27,000)');
ok(bjSeed.routers.length === 6 && bjSeed.bits.length === 4 && bjSeed.woods.length === 7, 'seed: 6 routers/spindles, 4 bits, 7 woods in the setup data');
const bjJanka = {}; bjSeed.woods.forEach(function(w) { bjJanka[w.id] = w.janka; });
ok(bjJanka['red-oak'] === 1290 && bjJanka['hard-maple'] === 1450 && bjJanka['white-oak'] === 1360 && bjJanka['black-walnut'] === 1010 && bjJanka['black-cherry'] === 950 && bjJanka['poplar'] === 540 && bjJanka['white-pine'] === 380, 'seed: the woods carry their published Janka hardness (USDA Wood Handbook) -- under the hood, where the numbers come from');
ok(bjSeed.bits.every(function(b) { return b.diaMm > 0 && b.flutes > 0 && b.chipRef > 0 && b.rpmTarget > 0; }), 'seed: every bit is a STORED entry with its diameter and flute count (plus chip load and target RPM) -- picked from the list, never re-typed');
ok(bjSeed.driveCaps.belt === 120 && bjSeed.driveCaps.leadscrew === 200 && bjSeed.driveCaps.servo === 300, 'seed: per-drive feed caps -- belt honest, lead screw and servo allowed faster');
const bjLib1 = bjM1.api.load();
ok(!!bjLib1 && bjStore1['sblBitWoodLibrary'] === JSON.stringify(bjLib1), 'setup data: first load seeds and persists');
const bjProf = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' };
ok(bjM1.api.mSave(bjProf) === true && bjStore1['sblMachineProfile'] === JSON.stringify(bjProf), 'profile: the verified save writes the exact bytes');
ok(JSON.stringify(bjM1.api.mLoad()) === JSON.stringify(bjProf), 'profile: saves and reads back byte-identical');
const bjBad = mkBjMain({}, {}, 'sblMachineProfile');
ok(bjBad.api.mSave(bjProf) === false, 'profile: a store that cannot read back what it wrote makes the save report failure (the verified-save pattern)');
// -- Dennis's example, exactly as he said it
const bjAdv = bjM1.api.advice(bjProf, bjLib1, 'upcut-250', 'red-oak');
ok(!!bjAdv && bjAdv.dial === 3 && bjAdv.rpm === 20400, 'example: belt machine + DeWalt 611 + 1/4 upcut + red oak -> dial 3 (20,400 RPM off the factory table)');
ok(!!bjAdv && bjAdv.feedIpm === 80, 'example: ... and feed 80 in/min -- DERIVED: 20,400 RPM x 0.002 chip load x 2 flutes');
ok(!!bjAdv && bjAdv.text.indexOf('dial setting at 3') >= 0 && bjAdv.text.indexOf('80 in/min') >= 0, 'example: the answer is spoken in the user\'s real controls -- a dial setting and a feed rate');
ok(!!bjAdv && !/janka/i.test(bjAdv.text) && bjAdv.text.indexOf('1290') < 0 && !/janka/i.test(bjAdv.sheet) && bjAdv.sheet.indexOf('1290') < 0, 'hardness stays under the hood: neither the spoken answer nor the sheet quotes it');
// -- the sheet: roughing + finishing for the CAM program
ok(!!bjAdv && bjAdv.sheet.indexOf('3D ROUGHING PASS') >= 0 && bjAdv.sheet.indexOf('3D FINISHING PASS') >= 0 && bjAdv.sheet.indexOf('Aspire') >= 0, 'sheet: carries BOTH the 3D roughing and the 3D finishing setup, addressed to the CAM program (Aspire / VCarve / Carveco)');
ok(!!bjAdv && bjAdv.sheet.indexOf('Depth per pass: 0.100 in') >= 0 && Math.abs(bjAdv.passes.roughing.depthMm - 2.54) < 0.01, 'sheet: the roughing entry carries DEPTH PER PASS, derived from bit diameter x hardness x drive (6.35 x 0.5 x 1 x 0.8 belt = 2.54 mm = 0.100 in)');
ok(!!bjAdv && bjAdv.passes.finishing.feedIpm === 50 && bjAdv.passes.finishing.stepoverPct === 10 && bjAdv.sheet.indexOf('Stepover: 10% of bit diameter') >= 0, 'sheet: the finishing entry runs the gentler chip load (50 in/min) and carries the STEPOVER (10% of bit diameter)');
// -- drive type changes the answer
const bjAdvPineBelt = bjM1.api.advice(bjProf, bjLib1, 'upcut-250', 'white-pine');
const bjProfLead = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'leadscrew' };
const bjAdvPineLead = bjM1.api.advice(bjProfLead, bjLib1, 'upcut-250', 'white-pine');
ok(!!bjAdvPineBelt && bjAdvPineBelt.feedIpm === 120 && bjAdvPineBelt.capped === true, 'drive cap: soft pine on a BELT profile is capped at the belt limit (120 in/min)');
ok(!!bjAdvPineLead && bjAdvPineLead.feedIpm === 150, 'drive cap: the same pick on a LEAD SCREW profile returns the lead-screw numbers (150 in/min under its higher cap)');
// -- a spindle hears RPM, not a dial number
const bjProfSpindle = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'spindle-80', drive: 'servo' };
const bjAdvSp = bjM1.api.advice(bjProfSpindle, bjLib1, 'upcut-250', 'red-oak');
ok(!!bjAdvSp && bjAdvSp.dial === null && bjAdvSp.rpm === 20000 && bjAdvSp.text.indexOf('RPM') >= 0 && bjAdvSp.text.indexOf('dial') < 0, 'spindle: the answer is an RPM figure (20,000 RPM), never a dial number');
// -- the feed is derived, not stored per combination
const bjLib2 = JSON.parse(JSON.stringify(bjLib1));
bjLib2.bits.forEach(function(b) { if (b.id === 'upcut-250') { b.chipRef = 0.004; } });
const bjAdvDerived = bjM1.api.advice(bjProfLead, bjLib2, 'upcut-250', 'red-oak');
ok(!!bjAdvDerived && bjAdvDerived.feedIpm === 165, 'derived, not stored: doubling the bit\'s stored chip load moves the feed (20,400 x 0.004 x 2 = 165 in/min) -- feed follows RPM x chip load x flutes');
ok(bjM1.api.dialFor(bjDw, 20000) === 3 && bjM1.api.dialFor(bjDw, 26000) === 6 && bjM1.api.dialFor(bjDw, 15000) === 1, 'dial lookup: nearest dial number for the target RPM, clamped at the ends of the table');
ok(bjM1.api.dialFor(bjSeed.routers[1], 20000) === null, 'dial lookup: a router with no published dial table gets NO invented dial -- it is answered in RPM');
bjLib2.bits.forEach(function(b) { if (b.id === 'upcut-250') { b.chipRef = 0.0025; } });
ok(bjM1.api.saveLib(bjLib2) === true && JSON.parse(bjStore1['sblBitWoodLibrary']).bits[0].chipRef === 0.0025, 'setup data: edited numbers save and read back -- every seeded number is editable data, never hard-coded');
// -- the dialogs
function bjDocFields(ids) { const o = {}; ids.forEach(function(id) { o[id] = { value: '', style: {}, innerHTML: '' }; }); return o; }
const bjStore2 = {};
const bjDoc2 = bjDocFields(['sblMchTravelX', 'sblMchTravelY', 'sblMchTravelZ', 'sblMchCutter', 'sblMchDrive', 'sblMchCustomRow', 'sblMchMsg']);
bjDoc2.sblMchTravelX.value = '24'; bjDoc2.sblMchTravelY.value = '36'; bjDoc2.sblMchTravelZ.value = '5'; bjDoc2.sblMchCutter.value = 'dewalt-611'; bjDoc2.sblMchDrive.value = 'leadscrew';
const bjM2 = mkBjMain(bjStore2, bjDoc2, null);
bjM2.api.machineOpen();
ok(bjM2.dialogs.length === 1 && bjM2.dialogs[0].content.indexOf('X max travel') >= 0 && bjM2.dialogs[0].content.indexOf('Y max travel') >= 0 && bjM2.dialogs[0].content.indexOf('Max Z height') >= 0 && bjM2.dialogs[0].content.indexOf('DeWalt 611 (DWP611)') >= 0 && bjM2.dialogs[0].content.indexOf('Drive type') >= 0, 'machine dialog: X max travel, Y max travel, max Z height, the router-or-spindle list (DeWalt 611 first) and drive type -- Dennis\'s fields, exactly');
bjM2.api.machineSaveDlg();
const bjProf2 = bjM2.api.mLoad();
ok(!!bjProf2 && Math.abs(bjProf2.travelX - 609.6) < 0.001 && Math.abs(bjProf2.travelY - 914.4) < 0.001 && bjProf2.cutter === 'dewalt-611' && bjProf2.drive === 'leadscrew', 'machine dialog: saving through the dialog stores the profile (inches in the fields, mm in the record)');
const bjDoc3 = bjDocFields(['sblLibBitSel', 'sblLibWoodSel', 'sblLibDriveSel', 'sblLibSheet', 'sblLibChipIn', 'sblLibRpmTargetIn', 'sblLibFlutesIn', 'sblLibDiaIn', 'sblLibCapIn', 'sblLibMsg']);
bjDoc3.sblLibBitSel.value = 'upcut-250'; bjDoc3.sblLibWoodSel.value = 'red-oak'; bjDoc3.sblLibDriveSel.value = 'belt';
const bjM3 = mkBjMain(bjStore2, bjDoc3, null);
bjM3.api.toolSetupOpen();
ok(bjM3.dialogs.length === 1 && bjM3.dialogs[0].title.indexOf('Tool Setup') >= 0 && bjM3.dialogs[0].content.indexOf('3D roughing and 3D finishing passes') >= 0, 'tool setup dialog: set up the tool -> get the sheet for the roughing and finishing passes');
ok(bjDoc3.sblLibSheet.value.indexOf('3D ROUGHING PASS') >= 0 && bjDoc3.sblLibSheet.value.indexOf('dial setting 3') >= 0 && bjDoc3.sblLibSheet.value.indexOf('Depth per pass') >= 0, 'tool setup dialog: the sheet is written for the saved machine and the current pick');
const bjPick = bjM3.api.pickLoad();
ok(!!bjPick && bjPick.bitId === 'upcut-250' && bjPick.woodId === 'red-oak' && bjPick.drive === 'belt', 'saved setup: the last setup (bit, wood, drive) is remembered and restored');
ok(bjHtml55.indexOf('onclick="sblMachineOpen();"') >= 0 && bjHtml55.indexOf('This Is My Machine') >= 0, 'statics: the Tools menu carries This Is My Machine');
ok(bjHtml55.indexOf('onclick="sblToolSetupOpen();"') >= 0 && bjHtml55.indexOf('> Tool Setup<') >= 0, 'statics: the Tools menu carries the Tool Setup');

// ---------- the surfacing sim (guided walk + wizard pick) ----------
function mkBjSim(srcText, store, withMain) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfaceSlabTargetX': '', '#surfaceSlabTargetY': '', '#surfaceSlabOriginX': '', '#surfaceSlabOriginY': '',
    '#surfStage2CupFinish': '', '#surfLibBit': '', '#surfLibWood': ''
  };
  const inputs = {};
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
  const docStub = { getElementById: function(id) { if (Object.prototype.hasOwnProperty.call(inputs, id)) { return { value: inputs[id] }; } return {}; }, activeElement: null };
  const lsStub = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
    'var surfSlabGuideStep = 0;',
    'var surfSlabGuideEdges = { xMax: null, xMin: null, yMin: null, yMax: null };',
    bjStepsSrc(srcText),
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
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfJogContRunning = false; var surfJogHoldTimer = null; var surfJogMaxHoldMs = 30000; var surfJogContFam = "slab";',
    ''
  ].join('\n');
  const names = azNames.concat(baNames).filter(function(n, i, a) { return a.indexOf(n) === i; });
  const body = (withMain ? bjMainBlock + '\n' : '') + names.map(function(n) { return bjFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openSlab: surfSlabOpen, slabZeroAlready: surfSlabZeroAlready, render: surfSlabRender, capture: surfSlabCapture, editCorner: surfSlabEditCorner, addCircleZ: surfSlabAddCircleZ, addTyped: surfSlabAddTyped, svgPoints: surfSlabSvgPoints, gen: createSurfaceGcode, layout: surfSlabLayoutPoint, target: surfSlabCornerTarget, guideStart: surfSlabGuideStart, guideSet: surfSlabGuideSet, guideBack: surfSlabGuideBack, guideStop: surfSlabGuideStop, guideTarget: surfSlabGuideTarget, rows: surfSlabRows, libFill: (typeof surfLibFill === "function") ? surfLibFill : null, libAsk: (typeof surfLibAsk === "function") ? surfLibAsk : null, guideStep: function() { return surfSlabGuideStep; }, guideEdges: function() { return surfSlabGuideEdges; }, cornerEdits: function() { return surfSlabCornerEdits; }, points: function() { return surfSlabPoints; }, setPoints: function(p) { surfSlabPoints = p; }, setUnits: function(u) { surfCurrentUnits = u; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, htmls: htmls, sent: sent, dialogs: dialogs, job: function() { return edVal; },
    setPos: function(x, y, z) { statusObj.machine.position.work.x = x; statusObj.machine.position.work.y = y; statusObj.machine.position.work.z = z; },
    setConn: function(n) { statusObj.comms.connectionStatus = n; },
    setInput: function(id, v) { inputs[id] = v; },
    slabBody: function() { return htmls['#surfSlabBody'] || ''; },
    slabMsg: function() { return htmls['#surfSlabMsg'] || ''; } };
}
function bjSetupGuide(S) {
  S.api.populate(); S.api.setUnits('mm');
  S.fields['#surfaceDiameter'] = '25.4'; S.fields['#surfaceX'] = '533.4'; S.fields['#surfaceY'] = '407.7';
  S.fields['#surfaceDirection'] = 'y'; S.fields['#surfaceCupMode'] = 'slab'; S.fields['#surfaceSlabFinish'] = '0';
  S.api.openSlab(); S.api.slabZeroAlready();
}
// -- the walk, in Dennis's order, on the taper readings
const bjW = mkBjSim(bjSurf35, {}, false);
bjSetupGuide(bjW);
ok(bjW.slabBody().indexOf('Walk me through the edges') >= 0, 'guide: the capture screen offers the walk as the primary corners path (typed entry stays, below it)');
bjW.api.guideStart();
ok(bjW.api.guideStep() === 1 && bjW.slabBody().indexOf("the slab's RIGHT side") >= 0 && bjW.slabBody().indexOf('LEFT side of the cutter') >= 0, 'guide step 1 of 4: the slab\'s RIGHT side, LEFT side of the cutter to it');
ok(bjW.api.svgPoints().indexOf("data-guide-active='xMax'") >= 0, 'guide step 1: the capture diagram marks the right edge as the one being set');
ok(bjW.slabBody().indexOf('Capture height') < 0 && bjW.slabBody().indexOf('Set this edge') >= 0, 'guide: while walking, the hand capture controls step aside -- the walk owns the screen');
bjW.setConn(0); bjW.api.guideSet();
ok(bjW.api.guideStep() === 1, 'guide: a Set with the machine disconnected does not advance and sets nothing');
bjW.setConn(2);
bjW.setPos(520.7, 200, 30); bjW.api.guideSet();
const bjEdits = bjW.api.cornerEdits();
ok(bjW.api.guideStep() === 2 && bjEdits[3] && bjEdits[3].x === 520.7 && bjEdits[5] && bjEdits[5].x === 520.7, 'guide step 1 Set: the reading lands in the corner edits of BOTH right-end corners -- the same corner state typed entry writes');
ok(bjW.slabBody().indexOf("the slab's LEFT side") >= 0 && bjW.slabBody().indexOf('RIGHT side of the cutter') >= 0, 'guide step 2 of 4: the slab\'s LEFT side, RIGHT side of the cutter to it');
bjW.setPos(-12.7, 200, 30); bjW.api.guideSet();
ok(bjW.api.guideStep() === 3 && bjW.slabBody().indexOf('CLOSEST TO YOU') >= 0 && bjW.slabBody().indexOf('BACK side of the cutter') >= 0, 'guide step 3 of 4: the edge CLOSEST TO THE OPERATOR, BACK side of the cutter -- that edge is Y0');
bjW.setPos(0, -12.7, 30); bjW.api.guideSet();
ok(bjW.api.guideStep() === 4 && bjW.slabBody().indexOf('BACK edge') >= 0 && bjW.slabBody().indexOf('FRONT side of the cutter') >= 0, 'guide step 4 of 4: the BACK edge, FRONT side of the cutter to it');
bjW.setPos(0, 395.036, 30); bjW.api.guideSet();
ok(bjW.api.guideStep() === 5, 'guide: the fourth Set completes the walk');
const bjSvgDone = bjW.api.svgPoints();
ok(bjSvgDone.indexOf("data-guide-set='xMax'") >= 0 && bjSvgDone.indexOf("data-guide-set='xMin'") >= 0 && bjSvgDone.indexOf("data-guide-set='yMin'") >= 0 && bjSvgDone.indexOf("data-guide-set='yMax'") >= 0, 'guide: the diagram shows all four edges SET');
// -- the walk lands on the SAME corner state as typed entry
const bjT = mkBjSim(bjSurf35, {}, false);
bjSetupGuide(bjT);
bjT.setInput('surfSlabCnrX1', '520.7'); bjT.api.editCorner(3, 'x');
bjT.setInput('surfSlabCnrX2', '520.7'); bjT.api.editCorner(5, 'x');
bjT.setInput('surfSlabCnrX3', '-12.7'); bjT.api.editCorner(0, 'x');
bjT.setInput('surfSlabCnrX4', '-12.7'); bjT.api.editCorner(2, 'x');
bjT.setInput('surfSlabCnrY1', '-12.7'); bjT.api.editCorner(3, 'y');
bjT.setInput('surfSlabCnrY2', '395.036'); bjT.api.editCorner(5, 'y');
bjT.setInput('surfSlabCnrY3', '-12.7'); bjT.api.editCorner(0, 'y');
bjT.setInput('surfSlabCnrY4', '395.036'); bjT.api.editCorner(2, 'y');
[0, 2, 3, 5].forEach(function(ci) {
  const a = bjW.api.target(ci), b = bjT.api.target(ci);
  ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9, 'guide == typed: corner ' + ci + ' target is identical (' + a.x + ', ' + a.y + ')');
});
// -- heights land on the walked edges; the job equals the typed job
const bjZ = [50.8, 44.45, 38.1, 50.8, 44.45, 38.1];
for (let zi = 0; zi < 6; zi++) { bjW.setInput('surfSlabCircleZ', String(bjZ[zi])); bjW.api.addCircleZ(); }
const bjPts = bjW.api.points();
ok(bjPts.length === 6, 'guide: the six heights are captured through the circle-Z path after the walk');
ok(Math.abs(bjPts[0].x - (-12.7)) < 1e-9 && Math.abs(bjPts[0].y - (-12.7)) < 1e-9, 'guide landing: point 1 sits on the left + front readings');
ok(Math.abs(bjPts[1].x - 254) < 1e-9 && Math.abs(bjPts[1].y - (-12.7)) < 1e-9, 'guide landing: a middle point takes the middle of the left/right edges');
ok(Math.abs(bjPts[5].x - 520.7) < 1e-9 && Math.abs(bjPts[5].y - 395.036) < 1e-9, 'guide landing: point 6 sits on the right + back readings');
const bjT2 = mkBjSim(bjSurf35, {}, false);
bjSetupGuide(bjT2);
const bjExpect = [[-12.7, -12.7], [254, -12.7], [520.7, -12.7], [-12.7, 395.036], [254, 395.036], [520.7, 395.036]];
for (let ti = 0; ti < 6; ti++) {
  bjT2.setInput('surfSlabNewX', String(bjExpect[ti][0])); bjT2.setInput('surfSlabNewY', String(bjExpect[ti][1])); bjT2.setInput('surfSlabNewZ', String(bjZ[ti]));
  bjT2.api.addTyped();
}
ok(JSON.stringify(bjT2.api.points()) === JSON.stringify(bjPts), 'guide == typed: the six points are the same six points');
bjW.api.gen(); bjT2.api.gen();
ok(typeof bjW.job() === 'string' && bjW.job().indexOf('Slab Flattening (SBL') >= 0 && bjW.job() === bjT2.job(), 'guide == typed: the generated job is BYTE-IDENTICAL -- dimension-to, the plan and the stored 0,0 downstream work unchanged');
// -- Dennis's OBS video items (recorded Dec 13 2026 13:21 EST on v3.2.0; folded in as acceptance checks ~14:39 EST)
const bjV = mkBjSim(bjSurf35, {}, false);
bjSetupGuide(bjV);
bjV.api.setPoints([{ x: 505.46, y: -12.7, z: 25 }, { x: 254, y: -12.7, z: 20 }, { x: -12.7, y: -12.7, z: 25 }, { x: 508, y: 330.2, z: 25 }, { x: 254, y: 330.2, z: 20 }, { x: -12.7, y: 330.2, z: 25 }]);
const bjSvgV = bjV.api.svgPoints();
ok(['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6'].every(function(z) { return bjSvgV.indexOf('>' + z + '</text>') >= 0; }), 'video item 1: the capture diagram in the review labels the six height points Z1-Z6');
ok(bjSvgV.indexOf('>1</text>') < 0 && bjSvgV.indexOf('>6</text>') < 0, 'video item 1: no bare numbers on the height points -- X1-X4 / Y1-Y4 stay outside, as designed');
const bjRows = bjV.api.rows();
ok(['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6'].every(function(z) { return bjRows.indexOf('<b>' + z + '</b>') >= 0; }), 'video item 1: the review grid heads its six point columns Z1-Z6');
ok(bjRows.indexOf("value='505.46'") >= 0 && bjRows.indexOf("value='-12.7'") >= 0 && bjRows.indexOf("value='330.2'") >= 0, 'video item 2: the review grid carries full values at full precision (505.46, -12.7, 330.2 -- nothing cut off)');
ok((bjRows.split('width:96px').length - 1) === 18, 'video item 2: every review grid input is widened to 96px so values cannot clip (was 62px -- the video showed 19. cut off from 19.9)');
bjV.api.setUnits('in');
ok(bjV.api.rows().indexOf("value='19.9'") >= 0, 'video item 2: in inches the grid shows 19.9 in full -- the very value the video clipped to 19.');
ok(bjSurf35.indexOf('width:84px') >= 0 && bjSurf35.indexOf('width:60px') < 0, 'video item 2: the diagram corner set boxes are widened too (84px, was 60px)');
// -- the wizard's Tool Setup pick (integration: real main block + real wizard)
const bjStore3 = { sblMachineProfile: JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' }) };
const bjI = mkBjSim(bjSurf35, bjStore3, true);
bjI.api.populate();
ok((bjI.htmls['#surfLibWood'] || '').indexOf('Red Oak') >= 0 && (bjI.htmls['#surfLibWood'] || '').indexOf('Janka') < 0 && (bjI.htmls['#surfLibWood'] || '').indexOf('1290') < 0, 'wizard pick: the wood list is filled from the setup data -- names only, hardness stays under the hood');
ok((bjI.htmls['#surfLibBit'] || '').indexOf('1/4 in upcut spiral') >= 0, 'wizard pick: the bit list is filled from the stored bits');
bjI.fields['#surfLibBit'] = 'upcut-250'; bjI.fields['#surfLibWood'] = 'red-oak';
bjI.api.libAsk();
ok(bjI.fields['#surfaceFeedrate'] === '80' && bjI.fields['#surfaceRPM'] === '20400', 'wizard pick: Ask fills Feedrate and RPM from the setup for THIS machine (80 in/min -- the wizard opens in inches -- and 20,400 RPM)');
ok((bjI.htmls['#surfLibAnswer'] || '').indexOf('dial setting at 3') >= 0, 'wizard pick: the answer line speaks the dial setting for the user\'s own router');
const bjTpl35 = bjSurf35.substring(bjSurf35.indexOf('var surfacingWizardTemplate = `') + 'var surfacingWizardTemplate = `'.length, bjSurf35.indexOf('`;', bjSurf35.indexOf('var surfacingWizardTemplate = `')));
ok(bjTpl35.indexOf('id="surfLibBit"') >= 0 && bjTpl35.indexOf('id="surfaceFeedrate"') >= 0, 'statics: Stage 1 carries the Tool Setup pick AND the typed Feedrate -- typing was not removed');
delete global.laststatus;
'''

anchor = "\ndelete global.laststatus;\n\nsetTimeout(function() {"
idx = h.rfind(anchor)
if idx < 0:
    print("FAIL: tail anchor not found")
    sys.exit(1)
h = h[:idx] + "\n" + BJ_JS + h[idx:]
print("ok: section BJ inserted before the final tail")

wr("harness-v3.3.0.js", h)
print("wrote harness-v3.3.0.js")
