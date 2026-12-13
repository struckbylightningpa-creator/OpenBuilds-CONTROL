import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.6.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v317: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# --- retarget: v3.1.6 -> v3.1.7 sources -------------------------------------
rep("section('Y. v3.1.6 stamps — no stale labels')",
    "section('Y. v3.1.7 stamps — no stale labels')")
rep("'package-v3.1.6.json'", "'package-v3.1.7.json'")
rep("pkg31.version === '3.1.6', 'package-v3.1.6.json reports version 3.1.6'",
    "pkg31.version === '3.1.7', 'package-v3.1.7.json reports version 3.1.7'")
rep("'src', 'main-v23.js'", "'src', 'main-v24.js'")
rep("'app-index-v39.html'", "'app-index-v40.html'")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.6";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.7";')
rep("'main-v23 window label stamped v3.1.6'", "'main-v24 window label stamped v3.1.7'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.6') >= 0 && html30.indexOf('build v3.1.6') >= 0,",
    "ok(html30.indexOf('Struck By Lightning v3.1.7') >= 0 && html30.indexOf('build v3.1.7') >= 0,")
rep("'app-index-v39 header/title stamped v3.1.6'", "'app-index-v40 header/title stamped v3.1.7'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.5') < 0 && html30.indexOf('build v3.1.5') < 0 && main15.indexOf('Struck By Lightning v3.1.5') < 0, 'no stale v3.1.5 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.6') < 0 && html30.indexOf('build v3.1.6') < 0 && main15.indexOf('Struck By Lightning v3.1.6') < 0, 'no stale v3.1.6 user-visible labels (the v2.0.3 lesson)');")
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v39)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v40)')")
rep("'main window: app-index-v39 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v40 carries the same two emits -- one shared pause/resume path'")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v39)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v40)')")
rep("section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v23 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v24 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v23 loads the asset for the splash'",
    "'thunder: main-v24 loads the asset for the splash'")
rep("section('AK. v3.1.3: Slab Flattening wizard (surfacing-v21)')",
    "section('AK. v3.1.3: Slab Flattening wizard (surfacing-v22)')")
rep("'src', 'surfacing-v21.js'", "'src', 'surfacing-v22.js'")
rep("section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v21)')",
    "section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v22)')")
rep("section('AM. v3.1.6: Dennis\\'s pick -- the classic tearing crackle -- and the splash lasts as long as the thunder (main-v23 / sbl-thunder.wav)')",
    "section('AM. v3.1.6: Dennis\\'s pick -- the classic tearing crackle -- and the splash lasts as long as the thunder (main-v24 / sbl-thunder.wav)')")
rep("section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v23 / app-index-v39)')",
    "section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v24 / app-index-v40)')")
rep("section('AO. v3.1.6 REGRESSION: the wizard reads the SAME connection state as the main window (surfacing-v21)')",
    "section('AO. v3.1.6 REGRESSION: the wizard reads the SAME connection state as the main window (surfacing-v22)')")
rep("// surfacing-v21.js against simulated broadcast states.",
    "// surfacing-v22.js against simulated broadcast states.")

# --- AK: the pad-wiring check now counts the press-driven buttons -----------
rep("ok(surf19.indexOf('function surfSlabJogPad()') >= 0 && countIn(surf19, 'surfSlabJog(') >= 7, 'slab: the wizard carries its OWN X/Y/Z jog pad (all six directions inside the dialogue)');",
    "ok(surf19.indexOf('function surfSlabJogPad()') >= 0 && countIn(surf19, 'surfJogBtn(\"slab\"') >= 6 && countIn(surf19, 'surfJogBtn(\"cup\"') >= 6, 'slab: the wizard carries its OWN X/Y/Z jog pads (all six directions inside both dialogues, press-driven since v3.1.7)');")

# --- AP: continuous travel on the wizard pads --------------------------------
section_ap = r'''
// ---------------------------------------------------------------- AP
section('AP. v3.1.7: CONTINUOUS travel on the wizard jog pads -- the main window mechanism, mirrored (surfacing-v22)');
// Dennis, live at the machine on v3.1.6 (Dec 12 2026, 19:28
// EST): the wizard pad worked, but stepping 0.1 / 0.01 / 0.001
// across a slab to the capture points is no way to travel --
// "I need continuous feed on travel instead of .1 .01 .001."
// v3.1.7 mirrors jog.js: the same allowContinuousJog mode,
// the same $J 1000 mm start (soft-limit clamped), the same
// cancelJog() stop. These checks exercise the REAL wizard
// functions extracted from surfacing-v22.js.
ok(surf19.indexOf('function surfJogTravelStart(') >= 0 && surf19.indexOf('function surfJogTravelStop(') >= 0 && surf19.indexOf('function surfJogPress(') >= 0 && surf19.indexOf('function surfJogRelease(') >= 0, 'continuous: the wizard has press-and-hold travel (press / start / stop / release)');
ok(surf19.indexOf("localStorage.setItem('continuousJog'") >= 0 && surf19.indexOf("getElementById('jogTypeContinuous')") >= 0, 'continuous: the wizard toggle writes the main window OWN setting (the allowContinuousJog global, the localStorage continuousJog key, the #jogTypeContinuous checkbox) -- one mode for the whole program');
ok(surf19.indexOf('onmousedown=') >= 0 && surf19.indexOf('onmouseleave=') >= 0 && surf19.indexOf('ontouchstart=') >= 0 && surf19.indexOf('ontouchend=') >= 0, 'continuous: pad buttons are press-driven (mousedown / touchstart to go, mouseup / mouseleave / touchend to stop)');
ok(surf19.indexOf("onclick='surfJog(") < 0 && surf19.indexOf("onclick='surfSlabJog(") < 0, 'continuous: the old click-only direction wiring is gone from both pads');
const apNames = ['surfJogFamilyMsg', 'surfJogFeedFor', 'surfJogContinuousOn', 'surfJogSetContinuous', 'surfJogTravelStart', 'surfJogTravelStop', 'surfJogPress', 'surfJogRelease', 'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfSlabJogPad'];
const apSrc = apNames.map(surfFnSrc).join('\n');
ok(apNames.every(function(n) { return apSrc.indexOf('function ' + n + '(') >= 0; }), 'continuous: all travel functions extracted from the real wizard source');
function mkTravelSim() {
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = 0;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var jogRateX = 4000; var jogRateY = 3000; var jogRateZ = 2000;',
    'var allowContinuousJog = false;',
    'var continuousJogRunning = false;',
    'var waitingForStatus = false;',
    'var grblParams = {};',
    'var surfJogContRunning = false;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'var __cancelCalls = 0;',
    'var cancelJog = function() { __cancelCalls++; continuousJogRunning = false; };',
    'function surfSlabRender() {}',
    'function surfMeasureRender() {}'
  ].join('\n');
  const extMsgs = {};
  const mainToggle = { checked: false };
  const docStub = { getElementById: function(id) { if (id === 'jogTypeContinuous') { return mainToggle; } return (id === 'surfSlabMsg' || id === 'surfMeasureMsg') ? {} : null; }, activeElement: null };
  const jqStub = function(sel) { return { html: function(t) { if (typeof t !== "undefined") { extMsgs[sel] = t; } }, val: function() { return ""; } }; };
  const store = {};
  const lsStub = { getItem: function(k) { return (k in store) ? store[k] : null; }, setItem: function(k, v) { store[k] = "" + v; } };
  const factory = new Function('document', '$', '__msgsBox', 'localStorage', prelude + '\n' + aoSrc + '\n' + apSrc + '\nreturn { press: surfJogPress, release: surfJogRelease, setContinuous: surfJogSetContinuous, contOn: surfJogContinuousOn, sent: __sent, msgs: __msgsBox, cancels: function() { return __cancelCalls; }, contRunning: function() { return surfJogContRunning; }, sharedRunning: function() { return continuousJogRunning; }, mode: function() { return allowContinuousJog; }, mainToggleChecked: function() { return document.getElementById("jogTypeContinuous").checked; }, storedMode: function() { return localStorage.getItem("continuousJog"); }, setGrbl: function(p) { grblParams = p; }, slabPad: surfSlabJogPad, cupPad: surfJogPad };');
  return factory(docStub, jqStub, extMsgs, lsStub);
}
function apSetStatus(conn, run, work, offset) {
  global.laststatus = { comms: { connectionStatus: conn, runStatus: run }, machine: { position: { work: work || { x: 10, y: 20, z: 5 }, offset: offset || { x: 0, y: 0, z: 0 } } } };
}
// Step mode (continuous OFF): a press is the step jog it has
// always been, and a release cancels nothing.
apSetStatus(2, 'Idle');
let tsim = mkTravelSim();
ok(tsim.contOn() === false, 'continuous (default): the wizard opens in step mode, the main window default');
ok(tsim.slabPad().indexOf('surfSlabJogSetStep') >= 0, 'step mode: the pad shows its step sizes');
tsim.press('slab', 'X', 1, null);
ok(tsim.sent.length === 1 && tsim.sent[0].indexOf('$J=G91 G21 X5.000') === 0, 'step mode: a press sends ONE step jog (the 5 mm slab step) -- a click still steps');
tsim.release(null);
ok(tsim.cancels() === 0 && tsim.contRunning() === false, 'step mode: release issues no jog cancel (nothing continuous to cancel)');
// Flip the wizard toggle: the main window own setting moves.
tsim.setContinuous('slab', true);
ok(tsim.mode() === true && tsim.storedMode() === 'true' && tsim.mainToggleChecked() === true, 'continuous: the wizard toggle sets the SHARED mode (global + localStorage + the main window checkbox, in sync)');
ok(tsim.slabPad().indexOf('surfSlabJogSetStep') < 0 && tsim.slabPad().indexOf('Continuous is ON') >= 0, 'continuous: with the mode on, the pad hides the step sizes -- exactly like the main window hides its distance buttons');
// Press-and-hold: the main window continuous start.
tsim.press('slab', 'X', 1, null);
ok(tsim.sent.length === 2 && tsim.sent[1] === '$J=G91 G21 X1000 F4000\n', 'continuous: press-and-hold sends the main window continuous jog ($J, 1000 mm, jogRateX) -- the identical command');
ok(tsim.contRunning() === true && tsim.sharedRunning() === true, 'continuous: the shared continuousJogRunning flag is set, so the main window document mouseup is a second cancel path');
tsim.press('slab', 'X', 1, null);
ok(tsim.sent.length === 2, 'continuous: a second press while travelling starts nothing (already running)');
// Release: the main window own cancel.
tsim.release(null);
ok(tsim.cancels() === 1 && tsim.contRunning() === false && tsim.sharedRunning() === false, 'continuous: release fires cancelJog() -- the main window jog stop -- and clears the flags');
tsim.release(null);
ok(tsim.cancels() === 1, 'continuous: a stray second release (mouseleave after mouseup) does NOT cancel twice');
// Per-axis feeds, and the Cup Setup pad family travels too.
tsim.press('cup', 'Y', -1, null);
ok(tsim.sent[tsim.sent.length - 1] === '$J=G91 G21 Y-1000 F3000\n', 'continuous: the Cup Setup pad travels too, at the axis own feed (jogRateY for Y)');
tsim.release(null);
tsim.press('slab', 'Z', -1, null);
ok(tsim.sent[tsim.sent.length - 1] === '$J=G91 G21 Z-1000 F2000\n', 'continuous: Z travels at jogRateZ');
tsim.release(null);
// Soft limits: the main window clamp, formula for formula.
tsim.setGrbl({ $20: 1, $130: 300, $131: 200, $132: 80 });
apSetStatus(2, 'Idle', { x: -100, y: -50, z: -10 }, { x: 0, y: 0, z: 0 });
let sentN = tsim.sent.length;
tsim.press('slab', 'X', -1, null);
ok(tsim.sent.length === sentN + 1 && tsim.sent[sentN] === '$J=G91 G21 X-199.000 F4000\n', 'continuous (soft limits): a negative travel is clamped to the remaining travel less 1 mm -- the main window formula (300 + -100 - 1 = 199)');
tsim.release(null);
tsim.press('slab', 'X', 1, null);
ok(tsim.sent[tsim.sent.length - 1] === '$J=G91 G21 X99.000 F4000\n', 'continuous (soft limits): a positive travel is clamped the same way (0 - -100 - 1 = 99)');
tsim.release(null);
apSetStatus(2, 'Idle', { x: -299.5, y: -50, z: -10 }, { x: 0, y: 0, z: 0 });
sentN = tsim.sent.length;
tsim.press('slab', 'X', -1, null);
ok(tsim.sent.length === sentN && (tsim.msgs['#surfSlabMsg'] || '').indexOf('soft limit') >= 0, 'continuous (soft limits): a travel that would hit the limit sends nothing and says so');
tsim.setGrbl({});
// The v3.1.6 gates still guard continuous travel, same words.
apSetStatus(0, '');
let tsim2 = mkTravelSim();
tsim2.setContinuous('slab', true);
tsim2.press('slab', 'X', 1, null);
ok(tsim2.sent.length === 0 && (tsim2.msgs['#surfSlabMsg'] || '').indexOf('Not connected') >= 0, 'continuous (disconnected): travel is blocked with the Not connected message -- the v3.1.6 gate, unchanged');
apSetStatus(3, 'Run');
tsim2.press('cup', 'X', 1, null);
ok(tsim2.sent.length === 0 && (tsim2.msgs['#surfMeasureMsg'] || '').indexOf('job is running') >= 0, 'continuous (job running): travel is locked out with the job message on the Cup pad too');
tsim2.release(null);
ok(tsim2.cancels() === 0, 'continuous (blocked press): a release after a blocked press cancels nothing');
delete global.laststatus;

'''

rep("\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_ap + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.7.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V317-OK')
