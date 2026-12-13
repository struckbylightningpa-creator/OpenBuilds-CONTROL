import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.2.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v313: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget the sources for v3.1.3: main-v18 -> main-v19,
# app-index-v34 -> app-index-v35, package-v3.1.2 -> package-v3.1.3.
# index-v29 is unchanged (the server is not part of this build).
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v34)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v35)')")
rep("'main window: app-index-v34 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v35 carries the same two emits -- one shared pause/resume path'")
rep("section('AD. v3.1.1: Buy Me a Coffee button (app-index-v34 / index-v29)')",
    "section('AD. v3.1.1: Buy Me a Coffee button (app-index-v35 / index-v29)')")
rep("section('AE. v3.1.1: Feedback button (app-index-v34 / index-v29)')",
    "section('AE. v3.1.1: Feedback button (app-index-v35 / index-v29)')")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v34)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v35)')")
rep("section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v34 / index-v29)')",
    "section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v35 / index-v29)')")
rep("section('AJ. v3.1.2: lightning crack on the splash intro (main-v18 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2: lightning crack on the splash intro (main-v19 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v18 loads the asset for the splash'",
    "'thunder: main-v19 loads the asset for the splash'")

# Section Y becomes the v3.1.3 stamp section.
rep("section('Y. v3.1.2 stamps — no stale labels')",
    "section('Y. v3.1.3 stamps — no stale labels')")
rep("'src', 'package-v3.1.2.json'", "'src', 'package-v3.1.3.json'")
rep("'src', 'main-v18.js'", "'src', 'main-v19.js'")
rep("'app-index-v34.html'", "'app-index-v35.html'")
rep("ok(pkg31.version === '3.1.2', 'package-v3.1.2.json reports version 3.1.2');",
    "ok(pkg31.version === '3.1.3', 'package-v3.1.3.json reports version 3.1.3');")
rep("""ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.2";') >= 0, 'main-v18 window label stamped v3.1.2');""",
    """ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.3";') >= 0, 'main-v19 window label stamped v3.1.3');""")
rep("ok(html30.indexOf('Struck By Lightning v3.1.2') >= 0 && html30.indexOf('build v3.1.2') >= 0, 'app-index-v34 header/title stamped v3.1.2');",
    "ok(html30.indexOf('Struck By Lightning v3.1.3') >= 0 && html30.indexOf('build v3.1.3') >= 0, 'app-index-v35 header/title stamped v3.1.3');")
rep("ok(html30.indexOf('Struck By Lightning v3.1.1') < 0 && html30.indexOf('build v3.1.1') < 0 && main15.indexOf('Struck By Lightning v3.1.1') < 0, 'no stale v3.1.1 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.2') < 0 && html30.indexOf('build v3.1.2') < 0 && main15.indexOf('Struck By Lightning v3.1.2') < 0, 'no stale v3.1.2 user-visible labels (the v2.0.3 lesson)');")

section_ak = r'''
// ---------------------------------------------------------------- AK
section('AK. v3.1.3: Slab Flattening wizard (surfacing-v19)');
const surf19 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v19.js'), 'utf8');
function countIn(text, needle) { return text.split(needle).length - 1; }
ok(surf19.indexOf('value="slab"') >= 0, 'slab: the Slab Flattening profile option exists in the wizard');
ok(surf19.indexOf('id="surfaceSlabSide"') >= 0 && surf19.indexOf('id="surfaceSlabFinish"') >= 0, 'slab: Side + Finish Height fields exist in the wizard form');
ok(surf19.indexOf('// SBL-SLAB-PURE-BEGIN') >= 0 && surf19.indexOf('// SBL-SLAB-PURE-END') > surf19.indexOf('// SBL-SLAB-PURE-BEGIN'), 'slab: the pure pass-math block markers are present');
ok(surf19.indexOf('function surfSlabLevels(') >= 0 && surf19.indexOf('function surfSlabHighLow(') >= 0 && surf19.indexOf('function surfSlabRegion(') >= 0, 'slab: the pass-math helpers exist (levels / high-low / region)');
ok(surf19.indexOf('function surfSlabOpen()') >= 0 && surf19.indexOf('function surfSlabCapture()') >= 0, 'slab: the capture dialogue + capture function exist');
ok(surf19.indexOf('surfSlabPoints.push({ x: w.x, y: w.y, z: w.z })') >= 0, 'slab: capture stores the live work X/Y/Z as one point');
ok(surf19.indexOf('st.machine.position.work') >= 0, 'slab: capture reads the machine position from the live status (the DRO values)');
ok(countIn(surf19, 'G10 P0 L20 Z0') >= 2, 'slab: zeroing off the wasteboard uses the program zero mechanism (Cup Setup + slab capture)');
ok(surf19.indexOf('function surfSlabJogPad()') >= 0 && countIn(surf19, 'surfSlabJog(') >= 7, 'slab: the wizard carries its OWN X/Y/Z jog pad (all six directions inside the dialogue)');
ok(countIn(surf19, 'sendGcode("$J=G91 G21 " + axis') >= 2, 'slab: in-wizard jogging uses the same sendGcode $J machinery as the main window (Cup Setup pad + slab pad)');
ok(surf19.indexOf('function surfJobRunning()') >= 0 && countIn(surf19, 'surfJobRunning()') >= 5, 'slab: the job-state lockout exists and guards jogging, zeroing and capturing');
ok(surf19.indexOf('rs.indexOf("Run") == 0') >= 0 && surf19.indexOf('rs.indexOf("Hold") == 0') >= 0 && surf19.indexOf('rs.indexOf("Door") == 0') >= 0, 'slab: the lockout reads the broadcast run state (Run / Hold / Door)');
ok(surf19.indexOf('data.surfaceCupMode == "slab"') >= 0 && surf19.indexOf('createSlabFlattenGcode(data)') >= 0, 'slab: job generation dispatches the slab profile to its own generator');
ok(countIn(surf19, 'editor.session.setValue(gcode)') >= 2 && countIn(surf19, 'parseGcodeInWebWorker(gcode)') >= 2, 'slab: the generated flattening loads through the normal job pipeline (editor + worker), like every wizard job');
ok(surf19.indexOf('function surfSlabSvgCup()') >= 0 && surf19.indexOf('function surfSlabSvgPoints()') >= 0 && surf19.indexOf('function surfSlabSvgFlip()') >= 0, 'slab: the un-cupping pictures exist (cup cross-section / six-point map / flip diagram)');
ok(surf19.indexOf('Flatten one side first, then flip the slab') >= 0 && surf19.indexOf('Side 1, flip, Side 2') >= 0, 'slab: the two-sided workflow is stated in the wizard (flatten, flip, flatten against the true face)');
ok(countIn(surf19, 'What is your finish height?') >= 2, 'slab: the flip step prompts for the finish height (plan preview + Side 2 screen)');
ok(surf19.indexOf("is above the flipped slab's lowest point") >= 0, 'slab: a finish height above the flipped slab lowest point is refused');
ok(surf19.indexOf('function surfSlabPlanHtml()') >= 0 && surf19.indexOf('No pass starts above the highest point - no air carving.') >= 0 && surf19.indexOf('id="surfaceSlabSummary"') >= 0, 'slab: the wizard shows the noted highest/lowest and the computed pass plan before running');
ok(countIn(surf19, 'max-height:74vh; overflow-y:auto') >= 6, 'slab: every wizard dialogue body scrolls on overflow (form, Cup Setup, capture, flip prompts)');
ok(surf19.indexOf('padding-right:6px;"><div id="surfSlabBody">') >= 0 && surf19.indexOf('padding-right:6px;"><div id="surfMeasureBody">') >= 0, 'slab: the capture + Cup Setup dialogue bodies sit inside the scroll wrappers');
ok(surf19.indexOf('caption: "Cancel"') >= 0 && surf19.indexOf('caption: "Measure the slab"') >= 0 && surf19.indexOf('caption: "Proceed"') >= 0 && surf19.indexOf('caption: "Done"') >= 0, 'slab: the wizard action buttons are present (Cancel / Measure / Proceed / Done) and reachable above the scrolling content');
ok(countIn(surf19, 'display:flex') >= 3 && surf19.indexOf("width: '92%'") >= 0, 'slab: the capture dialogue is wide (92%) and columnar (flex columns: picture/plan beside jog/controls), scroll as backstop');
const slabPure = surf19.substring(surf19.indexOf('// SBL-SLAB-PURE-BEGIN'), surf19.indexOf('// SBL-SLAB-PURE-END'));
const slabFns = new Function(slabPure + '\nreturn { levels: surfSlabLevels, highlow: surfSlabHighLow, region: surfSlabRegion, plan: surfSlabPlan };')();
function levelsEq(got, want) { return JSON.stringify(got) === JSON.stringify(want); }
ok(levelsEq(slabFns.levels(25, 21, 2), [23, 21]), 'slab math: highest 25, lowest 21, 2 per pass -> 2 passes [23, 21], final exactly on the lowest (Dennis formula: ceil(4/2))');
ok(levelsEq(slabFns.levels(25, 20, 2), [23, 21, 20]), 'slab math: a partial final step lands exactly on the lowest point [23, 21, 20]');
ok(levelsEq(slabFns.levels(22, 22, 2), []), 'slab math: level readings -> nothing to cut');
ok(levelsEq(slabFns.levels(10, -3, 2), [8, 6, 4, 2, 0]), 'slab math: a lowest reading below zero clamps the floor at wasteboard zero - never below Z0');
const s2 = slabFns.levels(30, 19.05, 2);
ok(s2.length === 6 && Math.abs(s2[s2.length - 1] - 19.05) < 1e-9 && s2.every(function(z) { return z >= 19.05 - 1e-9 && z < 30; }), 'slab math (Side 2): passes run from the flipped slab heights down to the finish height, never below it');
const sweepCases = [[26.4, 21.05, 1.5], [19.2, 18.9, 0.4], [50, 0.2, 3]];
let sweepOk = true;
for (const sc of sweepCases) {
  const lv = slabFns.levels(sc[0], sc[1], sc[2]);
  if (!lv.length) { sweepOk = false; break; }
  for (let i = 0; i < lv.length; i++) {
    const above = i === 0 ? sc[0] : lv[i - 1];
    if (!(lv[i] < sc[0] && lv[i] >= Math.max(sc[1], 0) - 1e-9 && (above - lv[i]) <= sc[2] + 1e-9)) { sweepOk = false; }
  }
  if (Math.abs(lv[lv.length - 1] - Math.max(sc[1], 0)) > 1e-9) { sweepOk = false; }
}
ok(sweepOk, 'slab math: bounded sweep - no level above the highest, none below the floor, steps never exceed depth-per-pass, final exactly on the floor');
const hlTest = slabFns.highlow([{ z: 3 }, { z: 9 }, { z: 5 }]);
ok(hlTest && hlTest.high === 9 && hlTest.low === 3 && slabFns.highlow([]) === null, 'slab math: the wizard notes the highest and lowest of the captured heights');
const rgTest = slabFns.region([{ x: 10, y: 10, z: 5 }, { x: 110, y: 10, z: 5 }, { x: 10, y: 60, z: 5 }, { x: 110, y: 60, z: 5 }, { x: 60, y: 10, z: 5 }, { x: 60, y: 60, z: 5 }], 20);
ok(rgTest.x0 === 20 && rgTest.x1 === 100 && rgTest.y0 === 20 && rgTest.y1 === 50, 'slab math: the raster region spans the captured points, inset by the bit radius');
const planTest = slabFns.plan([{ x: 0, y: 0, z: 25 }, { x: 10, y: 0, z: 21 }], 2, null);
ok(planTest && planTest.floor === 21 && levelsEq(planTest.levels, [23, 21]), 'slab math: the plan preview uses the same bounded levels the generator runs');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_ak + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.3.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V313-OK')
