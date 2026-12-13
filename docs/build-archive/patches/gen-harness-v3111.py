import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.10.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v3111: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

def blanket(old, new, count):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v3111: blanket expected {count} of {old!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# --- retarget: v3.1.10 -> v3.1.11 sources --------------------------------
# File-version tokens first (counts verified against the
# v3.1.10 harness): every occurrence names the CURRENT file.
blanket('surfacing-v25', 'surfacing-v26', 11)
blanket('main-v27', 'main-v28', 6)
blanket('app-index-v43', 'app-index-v44', 8)
rep("section('Y. v3.1.10 stamps", "section('Y. v3.1.11 stamps")
rep("'package-v3.1.10.json'", "'package-v3.1.11.json'")
rep("pkg31.version === '3.1.10'", "pkg31.version === '3.1.11'")
rep("'package-v3.1.9.json reports version 3.1.10'", "'package-v3.1.11.json reports version 3.1.11'")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.10";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.11";')
rep("'main-v28 window label stamped v3.1.10'", "'main-v28 window label stamped v3.1.11'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.10') >= 0 && html30.indexOf('build v3.1.10') >= 0,",
    "ok(html30.indexOf('Struck By Lightning v3.1.11') >= 0 && html30.indexOf('build v3.1.11') >= 0,")
rep("'app-index-v44 header/title stamped v3.1.10'", "'app-index-v44 header/title stamped v3.1.11'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.9') < 0 && html30.indexOf('build v3.1.9') < 0 && main15.indexOf('Struck By Lightning v3.1.9') < 0, 'no stale v3.1.9 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.10') < 0 && html30.indexOf('build v3.1.10') < 0 && main15.indexOf('Struck By Lightning v3.1.10') < 0, 'no stale v3.1.10 user-visible labels (the v2.0.3 lesson)');")

# --- section AW, inserted before the closing async block ------------------
AW_JS = r'''
// ---------------------------------------------------------------- AW
section('AW. v3.1.11: SAVE-AS-YOU-GO -- the whole surfacing wizard form persists the moment a field changes (surfacing-v26)');
// Dennis (Dec 12 2026, 20:46 EST): "Is there a way to
// store the input from the surfacing wizard? Because
// I'm tired of constantly changing my bit diameter and
// depth of cut and this and that." Root cause: the
// 'lastSurfacingTool' store was only written when a job
// was generated, so edits made without generating were
// lost on close. These checks run the REAL populate /
// save / generate functions against a shared store.
ok(surf19.indexOf('function surfFormSaveNow()') >= 0 && surf19.indexOf('function surfFormBindSave()') >= 0, 'save-as-you-go: the collect + bind functions exist');
ok(surf19.indexOf('surfFormBindSave();') >= 0, 'save-as-you-go: populateSurfaceToolForm binds the form before it returns');
ok(countIn(surf19, 'localStorage.setItem("lastSurfacingTool"') === 4, 'save-as-you-go: FOUR write sites for the form store -- the generate/record paths as before, plus surfFormSaveNow');
ok(surf19.indexOf('surfFormSaveNow(); // SBL v3.1.11') >= 0, 'save-as-you-go: the slab dialogue finish-height sync persists with the rest of the form');

function awFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0, i = text.indexOf('{', start);
  for (; i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    else if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
const surf25src = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v25.js'), 'utf8');
const awNames = ['populateSurfaceToolForm', 'createSurfaceGcode', 'surfFormSaveNow', 'surfFormBindSave', 'surfCupSaveHeights', 'surfUnitsChanged', 'surfSetUnitLabels', 'surfCupModeChanged', 'surfFmt', 'surfSlabLoadPoints'];
const awSrc = awNames.map(function(n) { return surfFnSrc(n); }).join('\n');
ok(awNames.every(function(n) { return awSrc.indexOf('function ' + n + '(') >= 0; }), 'save-as-you-go: all form functions extracted from the real v26 source');
const awSrc25 = awFnSrc(surf25src, 'createSurfaceGcode');
ok(awSrc25.indexOf('function createSurfaceGcode(') >= 0, 'save-as-you-go: the v3.1.10 generator extracted for the byte-identity check');

function mkFormSim(store, genSrc) {
  const fields = {};
  const handlers = {};
  let gcodeOut = null;
  function jq(sel) {
    return {
      val: function(v) { if (typeof v !== 'undefined') { fields[sel] = v; } return fields[sel]; },
      empty: function() { return this; },
      prop: function() { return this; },
      toggle: function() { return this; },
      text: function() { return this; },
      filter: function() { return { prop: function() {} }; },
      on: function(evts, fn) {
        const parts = sel.split(', ');
        for (let i = 0; i < parts.length; i++) {
          const s = parts[i].trim();
          (handlers[s] = handlers[s] || []).push(fn);
        }
        return this;
      }
    };
  }
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function() {} } };
  const editorStub = { session: { setValue: function(g) { gcodeOut = g; } } };
  const prelude = [
    'var surfacingWizardTemplate = "";',
    'var surfCurrentUnits = "mm";',
    'var surfSlabPoints = [];',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";',
    'function surfSlabSummaryUpdate() {}',
    'function printLog() {}',
    'function parseGcodeInWebWorker() {}',
    'function createSlabFlattenGcode() {}',
    ''
  ].join('\n');
  const factory = new Function('document', '$', 'localStorage', 'Metro', 'editor',
    prelude + genSrc +
    '\nreturn { populate: (typeof populateSurfaceToolForm !== "undefined") ? populateSurfaceToolForm : null,' +
    ' generate: createSurfaceGcode,' +
    ' unitsChanged: (typeof surfUnitsChanged !== "undefined") ? surfUnitsChanged : null,' +
    ' setUnits: function(u) { surfCurrentUnits = u; },' +
    ' units: function() { return surfCurrentUnits; } };');
  const api = factory({}, jq, lsStub, metroStub, editorStub);
  return {
    api: api,
    field: function(sel) { return fields[sel]; },
    setField: function(sel, v) { fields[sel] = v; },
    clearFields: function() { for (const k in fields) { delete fields[k]; } },
    fire: function(sel) { const hs = handlers[sel] || []; for (let i = 0; i < hs.length; i++) { hs[i](); } },
    bound: function(sel) { return (handlers[sel] || []).length > 0; },
    gcode: function() { return gcodeOut; },
    stored: function() { return store['lastSurfacingTool'] ? JSON.parse(store['lastSurfacingTool']) : null; }
  };
}
function awApprox(a, b) { return isFinite(parseFloat(a)) && Math.abs(parseFloat(a) - b) < 1e-9; }

// Scenario (a): open the wizard (nothing is written by
// opening), change the bit diameter and the depth of
// cut, generate NOTHING -- the store already holds the
// new values, in canonical millimeters.
const awStore = {};
const aw1 = mkFormSim(awStore, awSrc);
aw1.api.populate();
ok(aw1.api.units() === 'in' && !aw1.stored(), 'save-as-you-go (open): the wizard opens in inches and opening writes NOTHING to the store');
ok(aw1.bound('#surfaceDiameter') && aw1.bound('#surfaceDepth') && aw1.bound('#surfaceSlabFinish') && aw1.bound('#surfaceDirection'), 'save-as-you-go (open): the form fields are bound for change + input');
aw1.setField('#surfaceDiameter', '1.25');
aw1.fire('#surfaceDiameter');
aw1.setField('#surfaceDepth', '0.1');
aw1.fire('#surfaceDepth');
const awD1 = aw1.stored();
ok(!!awD1 && awApprox(awD1.surfaceDiameter, 31.75), 'save-as-you-go (a): bit diameter changed WITHOUT generating is in the store at once -- 1.25 in stored as 31.75 mm');
ok(!!awD1 && awApprox(awD1.surfaceDepth, 2.54), 'save-as-you-go (a): depth of cut changed WITHOUT generating is in the store at once -- 0.1 in stored as 2.54 mm');
ok(aw1.gcode() === null, 'save-as-you-go (a): no job was generated in this scenario -- the save is the field change itself');
// Scenario (b): close (fields wiped, as a fresh dialog
// would render) and reopen in the SAME program run --
// the changed values are what is waiting.
aw1.clearFields();
aw1.api.populate();
ok(String(aw1.field('#surfaceDiameter')) === '1.25' && String(aw1.field('#surfaceDepth')) === '0.1', 'save-as-you-go (b): reopening restores the changed bit diameter + depth of cut (shown in inches, as the wizard opens)');
// Scenario (c): a simulated program RESTART -- a brand
// new instance whose only inheritance is the store.
const aw2 = mkFormSim(awStore, awSrc);
aw2.api.populate();
ok(String(aw2.field('#surfaceDiameter')) === '1.25' && String(aw2.field('#surfaceDepth')) === '0.1', 'save-as-you-go (c): the values survive a program restart -- a fresh instance restores them from the store alone');
// Scenario (d): typed inches round-trip with NO double
// conversion in either direction.
aw2.setField('#surfaceDiameter', '1.5');
aw2.fire('#surfaceDiameter');
aw2.setField('#surfaceDepth', '0.125');
aw2.fire('#surfaceDepth');
const awD2 = aw2.stored();
ok(!!awD2 && awApprox(awD2.surfaceDiameter, 38.1) && awApprox(awD2.surfaceDepth, 3.175), 'save-as-you-go (d): typed inches are stored ONCE-converted -- 1.5 in = 38.1 mm, 0.125 in = 3.175 mm');
const aw3 = mkFormSim(awStore, awSrc);
aw3.api.populate();
ok(String(aw3.field('#surfaceDiameter')) === '1.5' && String(aw3.field('#surfaceDepth')) === '0.125', 'save-as-you-go (d): the reopened wizard shows 1.5 / 0.125 again -- not 38.1 (unconverted) and not 0.059 (double-converted)');
// Scenario (d2): switch the open wizard to mm (the real
// surfUnitsChanged converts the display), then edit --
// the canonical value in the store does not move.
aw3.setField('#surfaceUnits', 'mm');
aw3.api.unitsChanged();
aw3.fire('#surfaceDiameter');
const awD3 = aw3.stored();
ok(aw3.api.units() === 'mm' && !!awD3 && awApprox(awD3.surfaceDiameter, 38.1), 'save-as-you-go (d): after switching to mm and editing, the store still holds the same 38.1 mm -- the unit switch never double-converts');
// Scenario (e): generation is untouched -- the REAL
// v3.1.11 generator and the REAL v3.1.10 generator,
// fed identical form state, produce byte-identical
// G-code and a byte-identical generate-time store.
function awFillGen(sim) {
  const vals = { '#surfaceDiameter': '22', '#surfaceStepover': '40', '#surfaceFeedrate': '800', '#surfaceX': '200', '#surfaceY': '300', '#surfaceDepth': '3', '#surfaceFinalDepth': '3', '#surfaceRPM': '1000', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled', '#surfaceDirection': 'X', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1', '#surfaceCupE1S1': '0', '#surfaceCupE1M': '0', '#surfaceCupE1S2': '0', '#surfaceCupE2S1': '0', '#surfaceCupE2M': '0', '#surfaceCupE2S2': '0', '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', "input[name='surfaceType']:checked": 'both' };
  for (const k in vals) { sim.setField(k, vals[k]); }
  sim.api.setUnits('mm');
}
const awStoreNew = {};
const awGenNew = mkFormSim(awStoreNew, awSrc);
awFillGen(awGenNew);
awGenNew.api.generate();
const awStoreOld = {};
const awGenOld = mkFormSim(awStoreOld, awSrc25);
awFillGen(awGenOld);
awGenOld.api.generate();
ok(!!awGenNew.gcode() && awGenNew.gcode().indexOf('Surfacing / Flattening Operation') >= 0, 'save-as-you-go (e): the v3.1.11 generator produces the surfacing job');
ok(awGenNew.gcode() === awGenOld.gcode(), 'save-as-you-go (e): generated G-code is BYTE-IDENTICAL to v3.1.10 for identical inputs');
ok(awStoreNew['lastSurfacingTool'] === awStoreOld['lastSurfacingTool'], 'save-as-you-go (e): the generate-time store write is byte-identical to v3.1.10');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    AW_JS + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)")

(root/'harness-v3.1.11.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V3111-OK')
