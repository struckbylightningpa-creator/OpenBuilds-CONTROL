import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.8.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v319: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# --- retarget: v3.1.8 -> v3.1.9 sources -------------------------------------
rep("section('Y. v3.1.8 stamps — no stale labels')",
    "section('Y. v3.1.9 stamps — no stale labels')")
rep("'package-v3.1.8.json'", "'package-v3.1.9.json'")
rep("pkg31.version === '3.1.8', 'package-v3.1.8.json reports version 3.1.8'",
    "pkg31.version === '3.1.9', 'package-v3.1.9.json reports version 3.1.9'")
rep("'src', 'main-v25.js'", "'src', 'main-v26.js'")
rep("'app-index-v41.html'", "'app-index-v42.html'")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.8";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.9";')
rep("'main-v25 window label stamped v3.1.8'", "'main-v26 window label stamped v3.1.9'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.8') >= 0 && html30.indexOf('build v3.1.8') >= 0,",
    "ok(html30.indexOf('Struck By Lightning v3.1.9') >= 0 && html30.indexOf('build v3.1.9') >= 0,")
rep("'app-index-v41 header/title stamped v3.1.8'", "'app-index-v42 header/title stamped v3.1.9'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.7') < 0 && html30.indexOf('build v3.1.7') < 0 && main15.indexOf('Struck By Lightning v3.1.7') < 0, 'no stale v3.1.7 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.8') < 0 && html30.indexOf('build v3.1.8') < 0 && main15.indexOf('Struck By Lightning v3.1.8') < 0, 'no stale v3.1.8 user-visible labels (the v2.0.3 lesson)');")
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v41)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v4 / app-index-v42)')")
rep("'src', 'jog-v3.js'", "'src', 'jog-v4.js'")
rep("jog-v3: the frontend reports", "jog-v4: the frontend reports")
rep("jog-v3: mmMode", "jog-v4: mmMode")
rep("'main window: app-index-v41 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v42 carries the same two emits -- one shared pause/resume path'")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v41)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v42)')")
rep("section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v25 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v26 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v25 loads the asset for the splash'",
    "'thunder: main-v26 loads the asset for the splash'")
rep("'src', 'surfacing-v23.js'", "'src', 'surfacing-v24.js'")
rep("(surfacing-v23)", "(surfacing-v24)", count=6)
rep("surfacing-v23.js against simulated broadcast states.",
    "surfacing-v24.js against simulated broadcast states.")
rep("functions extracted from surfacing-v23.js.",
    "functions extracted from surfacing-v24.js.")
rep("the splash lasts as long as the thunder (main-v25 / sbl-thunder.wav)",
    "the splash lasts as long as the thunder (main-v26 / sbl-thunder.wav)")
rep("(main-v25 / app-index-v41)", "(main-v26 / app-index-v42)")
rep("'src', 'websocket-v20.js'", "'src', 'websocket-v21.js'")
rep("(index-v23 / websocket-v20)", "(index-v23 / websocket-v21)", count=3)

# --- AO/AP/AR: the wizard sims now need the startup-lock gate ---------------
rep("'surfSlabSummaryUpdate', 'surfSlabSavePoints'];",
    "'surfSlabSummaryUpdate', 'surfSlabSavePoints', 'surfStartupLocked'];")
rep("'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfSlabJogPad'];",
    "'surfJogModeRow', 'surfJogBtn', 'surfJogPad', 'surfSlabJogPad', 'surfStartupLocked'];")
rep("'surfJog', 'surfSlabJog', 'surfJogStepVal', 'surfSlabJogStepVal'];",
    "'surfJog', 'surfSlabJog', 'surfJogStepVal', 'surfSlabJogStepVal', 'surfStartupLocked'];")

# --- AD/AE: the coffee flow changed in v3.1.9 (dialog first) -----------------
rep("ok(bmcAt >= 0, 'coffee: a main-bar button emits buymeacoffee');",
    "ok(bmcAt >= 0, 'coffee: the dialog coffee button emits buymeacoffee (v3.1.9: the ribbon button opens the support dialog first)');")
rep("ok(bmcBlock.indexOf('ribbon-button') >= 0, 'coffee: the button carries the ribbon-button style of its neighbours');",
    "ok(bmcBlock.indexOf('button primary') >= 0 && bmcBlock.indexOf('js-dialog-close') >= 0, 'coffee: the dialog coffee button is prominent (primary) and closes the dialog as it emits (v3.1.9)');")
rep("ok(fbAt > bmcAt && bmcAt >= 0, 'feedback: the button sits right after the Buy Me a Coffee button');",
    "ok(fbAt > html30.indexOf(\"Metro.dialog.open('#sblCoffeeDialog')\") && html30.indexOf(\"Metro.dialog.open('#sblCoffeeDialog')\") >= 0, 'feedback: the button sits right after the Buy Me a Coffee ribbon button');")

# --- sections AS + AT, inserted before the closing async block --------------
AS_AT_JS = r'''
// ---------------------------------------------------------------- AS
section('AS. v3.1.9: STARTUP ALARM LOCK -- locked + blinking on every connect; Unlock & Home homes the machine (websocket-v21 / app-index-v42 / jog-v4)');
// Dennis's orders (voice call, Dec 12 2026, 20:12-20:17 EST):
// "Every startup of the program make sure that alarm is
// blinking so that it has to be unlocked" -- because "sometimes
// when I start the program, the alarm is not blinking" (GRBL's
// boot state is inconsistent), and "when I unlock the alarm
// button the machine automatically homes". These checks run
// the REAL lock functions extracted from websocket-v21.js
// against simulated status broadcasts.
const ws21 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v21.js'), 'utf8');
ok(ws21.indexOf('function sblLockOnStatus(') >= 0 && ws21.indexOf('function sblStartupLockActive(') >= 0 && ws21.indexOf('function sblLockUnlock(') >= 0, 'lock: the state machine, the gate probe and the unlock action exist in websocket-v21');
ok(ws21.indexOf('sblLockOnStatus(status);') >= 0, 'lock: every status broadcast runs the lock hook (after the stock bar setters)');
ok(ws21.indexOf("sendGcode('$X')") >= 0, 'lock: unlock sends $X -- the same $X the ribbon Unlock button sends');
const sblBlockAt = ws21.indexOf('var sblLock = {');
const sblBlock = sblBlockAt >= 0 ? ws21.substring(sblBlockAt, ws21.indexOf('function sendGcode', sblBlockAt)) : '';
ok(sblBlock.length > 0 && sblBlock.indexOf("emit('clearAlarm'") < 0 && sblBlock.indexOf('0x18') < 0, 'lock: the lock code NEVER sends the ctrl-x soft reset (clearAlarm 2) -- $X and $H only, no reset of any kind');
ok(html30.indexOf('id="sblLockBar"') >= 0 && html30.indexOf('@keyframes sblLockBlinkAnim') >= 0 && html30.indexOf('onclick="sblLockUnlock()"') >= 0 && html30.indexOf('Unlock &amp; Home') >= 0, 'lock: the blinking banner with its Unlock & Home button is in the main window');
const jog4 = fs.readFileSync(path.join(__dirname, 'src', 'jog-v4.js'), 'utf8');
ok((jog4.match(/sblStartupLockActive\(\)/g) || []).length >= 10, 'lock: jog-v4 guards all eight axis handlers plus jog() and jogXY()');
const jogHomeAt = jog4.indexOf('function home()');
const jogHomeSrc = jogHomeAt >= 0 ? jog4.substring(jogHomeAt, jog4.indexOf('\n}', jogHomeAt)) : '';
ok(jogHomeSrc.length > 0 && jogHomeSrc.indexOf('sblStartupLockActive') < 0, 'lock: home() itself stays unguarded -- the automatic homing calls it (the Home BUTTON is disabled by the banner while locked)');
function wsFnSrc(name) {
  const start = ws21.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0, i = ws21.indexOf('{', start);
  for (; i < ws21.length; i++) {
    if (ws21[i] === '{') { depth++; }
    else if (ws21[i] === '}') { depth--; if (depth === 0) { return ws21.substring(start, i + 1); } }
  }
  return '';
}
const asNames = ['sblLockMachineState', 'sblStartupLockActive', 'sblLockEngage', 'sblLockUnlock', 'sblLockStartHoming', 'sblLockRelease', 'sblLockFail', 'sblLockOnStatus', 'sblLockRender'];
const asStateSrc = ws21.substring(sblBlockAt, ws21.indexOf('};', sblBlockAt) + 2);
const asSrc = asStateSrc + '\n' + ['var SBL_LOCK_UNLOCK_TIMEOUT_MS = 4000;', 'var SBL_LOCK_HOMING_TIMEOUT_MS = 180000;', 'var SBL_LOCK_NOHOME_GRACE_MS = 6000;'].join('\n') + '\n' + asNames.map(wsFnSrc).join('\n');
ok(asStateSrc.indexOf('var sblLock = {') >= 0 && asNames.every(function(n) { return asSrc.indexOf('function ' + n + '(') >= 0; }), 'lock: state + all lock functions extracted from the real websocket-v21 source');
function mkLockSim() {
  const sent = [];
  const homes = { n: 0 };
  const els = {};
  const docStub = { getElementById: function(id) { if (!els[id]) { els[id] = { style: {}, textContent: '', disabled: false, className: '' }; } return els[id]; } };
  const attrs = {};
  const jqStub = function(sel) {
    return {
      attr: function(k, v) { if (typeof v !== 'undefined') { (attrs[sel] = attrs[sel] || {})[k] = v; } },
      addClass: function() {}, removeClass: function() {}
    };
  };
  let fakeNow = 1000000;
  const dateStub = { now: function() { return fakeNow; } };
  const factory = new Function('document', '$', 'sendGcode', 'home', 'Date',
    asSrc + '\nreturn { onStatus: sblLockOnStatus, unlock: sblLockUnlock, active: sblStartupLockActive, lock: function() { return sblLock; } };');
  const api = factory(docStub, jqStub, function(g) { sent.push(g); }, function() { homes.n++; }, dateStub);
  return { api: api, sent: sent, homes: homes, els: els, attrs: attrs, advance: function(ms) { fakeNow += ms; } };
}
function lockTick(L, prevCs, cs, run) {
  // Mirrors the real handler order: the hook runs BEFORE
  // laststatus is overwritten, so laststatus = previous tick.
  global.laststatus = (prevCs === null) ? undefined : { comms: { connectionStatus: prevCs, runStatus: '' } };
  L.api.onStatus({ comms: { connectionStatus: cs, runStatus: run } });
}
// Scenario 1: connect with the controller in Alarm.
let L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
ok(L.api.lock().engaged === true && L.api.active() === true, 'lock (connect in Alarm): the program lock engages');
ok(L.els.sblLockBar.style.display === 'block' && L.els.sblLockBar.className.indexOf('sbl-lock-blink') >= 0, 'lock (connect in Alarm): the banner shows and BLINKS');
ok(L.attrs['.jogbtn'] && L.attrs['.jogbtn'].disabled === true && L.attrs['#runBtn'] && L.attrs['#runBtn'].disabled === true, 'lock (connect in Alarm): jog and run controls are forced off');
ok((L.els.sblLockTitle.textContent || '').indexOf('ALARM') >= 0, 'lock (connect in Alarm): the banner reads ALARM');
// Scenario 2: connect with the controller IDLE -- the case
// Dennis reported ("sometimes the alarm is not blinking").
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
ok(L.api.lock().engaged === true && L.api.active() === true && L.els.sblLockBar.style.display === 'block' && L.els.sblLockBar.className.indexOf('sbl-lock-blink') >= 0, 'lock (connect IDLE): locked + blinking + gated exactly like connect-in-alarm -- the program applies the lock, not GRBL');
ok((L.els.sblLockTitle.textContent || '').indexOf('LOCKED at startup') >= 0, 'lock (connect IDLE): the banner honestly reads LOCKED, not Alarmed');
// Scenario 3: the full sequence from Alarm -- $X, then $H on
// its own, gated throughout, free only after Home -> Idle.
L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
L.api.unlock();
ok(L.sent.length === 1 && L.sent[0] === '$X', 'unlock: one click sends $X first -- and nothing else yet');
lockTick(L, 5, 5, 'Alarm');
ok(L.homes.n === 0 && L.api.active() === true, 'unlock: while the controller is still in Alarm there is no homing and no freedom');
lockTick(L, 5, 2, 'Idle');
ok(L.homes.n === 1 && L.api.lock().phase === 'homing', 'unlock: the moment the alarm clears, $H goes out AUTOMATICALLY (home() called exactly once)');
ok(L.api.active() === true && (L.els.sblLockTitle.textContent || '').indexOf('HOMING') >= 0, 'homing: motion stays gated and the banner honestly reads HOMING');
lockTick(L, 2, 2, 'Home');
ok(L.api.active() === true && L.api.lock().engaged === true, 'homing: still gated mid-cycle (Home seen, not yet back at Idle)');
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false && L.api.active() === false && L.els.sblLockBar.style.display === 'none', 'homing complete: Home seen then Idle -> the lock releases and the blinking stops');
// Scenario 4: the full sequence from an Idle connect.
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
L.api.unlock();
ok(L.sent.length === 1 && L.sent[0] === '$X', 'unlock (idle connect): $X still goes out first -- harmless when already unlocked');
lockTick(L, 2, 2, 'Idle');
ok(L.homes.n === 1 && L.api.lock().phase === 'homing', 'unlock (idle connect): homing follows automatically');
lockTick(L, 2, 2, 'Home');
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false && L.api.active() === false, 'unlock (idle connect): homed -> free');
// Scenario 5: failed unlock -- the controller stays in Alarm.
L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
L.api.unlock();
L.advance(5000);
lockTick(L, 5, 5, 'Alarm');
ok(L.api.lock().engaged === true && L.api.lock().phase === 'locked' && L.homes.n === 0, 'failed unlock: still locked, and homing NEVER started');
ok((L.api.lock().reason || '').indexOf('STILL in Alarm') >= 0 && L.els.sblLockBar.style.display === 'block', 'failed unlock: the reason shows on the still-blinking banner');
// Scenario 6: homing fails -- Alarm again mid-cycle.
L = mkLockSim();
lockTick(L, null, 5, 'Alarm');
L.api.unlock();
lockTick(L, 5, 2, 'Idle');
ok(L.api.lock().phase === 'homing', 'homing failure (setup): homing under way');
lockTick(L, 2, 5, 'Alarm');
ok(L.api.lock().engaged === true && L.api.lock().phase === 'locked' && (L.api.lock().reason || '').indexOf('Homing FAILED') >= 0 && L.api.active() === true, 'homing failure: the lock and the blinking return, gated, with the reason');
// Scenario 7: homing disabled ($22=0) -- no Home state ever.
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
L.api.unlock();
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().phase === 'homing' && L.api.active() === true, 'no-home grace: right after $H the lock does NOT release on the first Idle tick (no cycle seen yet)');
L.advance(7000);
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false, 'no-home grace: with homing disabled no Home state ever comes -- after the grace the lock releases instead of trapping the operator');
// Scenario 8: disconnected -- no lock, no banner.
L = mkLockSim();
lockTick(L, null, 0, '');
ok(L.api.lock().engaged === false && L.els.sblLockBar.style.display === 'none', 'lock: no connect, no lock -- the banner stays hidden while disconnected');
// Scenario 9: a reconnect re-locks -- every startup, every connect.
L = mkLockSim();
lockTick(L, null, 2, 'Idle');
L.api.unlock();
lockTick(L, 2, 2, 'Idle');
lockTick(L, 2, 2, 'Home');
lockTick(L, 2, 2, 'Idle');
ok(L.api.lock().engaged === false, 'reconnect (setup): freed after the first homing');
lockTick(L, 2, 0, '');
lockTick(L, 0, 2, 'Idle');
ok(L.api.lock().engaged === true && L.api.active() === true, 'reconnect: a fresh connect re-engages the lock');
delete global.laststatus;

// ---------------------------------------------------------------- AT
section('AT. v3.1.9: the Slab Flattening wizard opens in INCHES every time + honors the startup lock (surfacing-v24)');
ok(surf19.indexOf("$('#surfaceUnits').val(\"in\");\n  surfUnitsChanged();") >= 0, 'inches: populateSurfaceToolForm forces inches on EVERY open');
ok(surf19.indexOf('data.surfaceUnits == "in"') < 0, 'inches: the last-used unit is no longer restored on open');
ok(countIn(surf19, 'surfStartupLocked()') >= 5, 'wizard lock: the gate helper plus all four motion entry points (Cup jog, continuous travel, Cup auto-move, slab jog) check the startup lock');
// The open sequence itself, run against the real unit code:
// set the select to inches (exactly what populate does), then
// surfUnitsChanged() converts the displayed values.
const surfLenAt = surf19.indexOf('var surfLengthFields');
const surfLenSrc = surf19.substring(surfLenAt, surf19.indexOf('];', surfLenAt) + 2);
const atUnitSrc = ['surfFmt', 'surfSetUnitLabels', 'surfUnitsChanged'].map(surfFnSrc).join('\n');
function mkUnitSim() {
  const fields = { '#surfaceUnits': 'mm', '#surfaceDiameter': '22', '#surfaceX': '100', '#surfaceY': '50', '#surfaceDepth': '3', '#surfaceFinalDepth': '1', '#surfaceFeedrate': '800', '#surfaceCupMode': 'slab', '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '', '#surfaceCupFinished': '', '#surfaceSlabFinish': '' };
  const jq = function(sel) {
    return {
      val: function(v) { if (typeof v === 'undefined') { return fields[sel]; } fields[sel] = v; },
      text: function() {}
    };
  };
  const factory = new Function('$', 'var surfCurrentUnits = "mm";\n' + surfLenSrc + '\n' + atUnitSrc + '\nfunction surfSlabSummaryUpdate() {}\nreturn { changed: surfUnitsChanged, units: function() { return surfCurrentUnits; } };');
  return { api: factory(jq), fields: fields };
}
let U = mkUnitSim();
U.fields['#surfaceUnits'] = 'in';
U.api.changed();
ok(U.api.units() === 'in', 'inches: after the open sequence the wizard is working in inches');
ok(Math.abs(parseFloat(U.fields['#surfaceX']) - 100 / 25.4) < 0.001, 'inches: displayed values convert mm -> in on open (100 mm shows as 3.937)');
U.fields['#surfaceUnits'] = 'mm';
U.api.changed();
ok(U.api.units() === 'mm' && Math.abs(parseFloat(U.fields['#surfaceX']) - 100) < 0.01, 'inches: switching to mm inside the wizard still works (values convert back)');
// The wizard pads under the startup lock, with the real gate
// + jog functions (the AO sim pattern): locked refuses with
// the message; unlocked jogs as before. (Typed inch values
// converting into the plan math are proven in section AQ.)
const atNames = ['surfStatus', 'surfMeasureConnected', 'surfJobRunning', 'surfStartupLocked', 'surfMeasureMsg', 'surfSlabMsg', 'surfFmt', 'surfJogStepVal', 'surfJog', 'surfSlabJogStepVal', 'surfSlabJog'];
const atSrc = atNames.map(surfFnSrc).join('\n');
ok(atNames.every(function(n) { return atSrc.indexOf('function ' + n + '(') >= 0; }), 'wizard lock: gate + jog functions extracted from the real wizard source');
const wizLockFlag = { v: true };
global.sblStartupLockActive = function() { return wizLockFlag.v; };
function mkWizSim() {
  const prelude = [
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var jogRateX = 4000; var jogRateZ = 2000;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };'
  ].join('\n');
  const extMsgs = {};
  const docStub = { getElementById: function(id) { return (id === 'surfSlabMsg' || id === 'surfMeasureMsg') ? {} : null; } };
  const jqStub = function(sel) { return { html: function(t) { if (typeof t !== 'undefined') { extMsgs[sel] = t; } }, val: function() { return ''; } }; };
  const factory = new Function('document', '$', '__msgsBox', prelude + '\n' + atSrc + '\nreturn { jog: surfJog, slabJog: surfSlabJog, sent: __sent, msgs: __msgsBox };');
  return factory(docStub, jqStub, extMsgs);
}
global.laststatus = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 10, y: 20, z: 5 } } } };
let W = mkWizSim();
W.slabJog('X', 1);
ok(W.sent.length === 0 && (W.msgs['#surfSlabMsg'] || '').indexOf('locked') >= 0, 'wizard lock: slab jog refuses while the startup lock is active, and says why');
W.jog('Y', 1);
ok(W.sent.length === 0 && (W.msgs['#surfMeasureMsg'] || '').indexOf('locked') >= 0, 'wizard lock: Cup Setup jog refuses too');
wizLockFlag.v = false;
let W2 = mkWizSim();
W2.slabJog('X', 1);
ok(W2.sent.length === 1 && W2.sent[0].indexOf('$J=G91 G21 X') === 0, 'wizard lock: once unlocked, the same press jogs exactly as before');
delete global.sblStartupLockActive;
delete global.laststatus;

// ---------------------------------------------------------------- AU
section('AU. v3.1.9: Buy Me a Coffee opens a snazzed support dialog first (app-index-v42)');
// Dennis's design (voice call, Dec 12 2026, 20:23 EST): the
// ribbon button used to go straight to the website; now it
// opens this dialog with his message on it, and "snazz it up
// a little bit" -- the build's lightning character.
const coffeeDlgAt = html30.indexOf('id="sblCoffeeDialog"');
ok(coffeeDlgAt >= 0 && html30.indexOf('class="dialog dark" id="sblCoffeeDialog"') >= 0, 'coffee dialog: the support dialog exists, in the app dark-dialog style');
const coffeeOpenAt = html30.indexOf("Metro.dialog.open('#sblCoffeeDialog')");
ok(coffeeOpenAt >= 0 && coffeeOpenAt < coffeeDlgAt, 'coffee dialog: the ribbon button opens the dialog -- it does NOT go straight to the website');
ok(countIn(html30, "Metro.dialog.open('#sblCoffeeDialog')") === 1, 'coffee dialog: exactly one opener exists (the ribbon click) -- it shows ONLY when clicked, no nag mechanics');
const coffeeRibbonBlock = coffeeOpenAt >= 0 ? html30.substring(html30.lastIndexOf('<button', coffeeOpenAt), html30.indexOf('</button>', coffeeOpenAt)) : '';
ok(coffeeRibbonBlock.indexOf('buymeacoffee') < 0 && coffeeRibbonBlock.indexOf('Buy Me a') >= 0, 'coffee dialog: the ribbon button itself carries no direct website emit anymore');
const coffeeDlgEnd = html30.indexOf('<!-- end Buy Me a Coffee dialog -->', coffeeDlgAt);
const coffeeDlg = (coffeeDlgAt >= 0 && coffeeDlgEnd > coffeeDlgAt) ? html30.substring(coffeeDlgAt, coffeeDlgEnd) : '';
ok(coffeeDlg.indexOf("Hey — if you're enjoying this program and you like the features, maybe consider buying me a coffee.") >= 0, 'coffee dialog: Dennis\'s message is on the page, in his own words');
ok(coffeeDlg.indexOf("socket.emit('buymeacoffee', true)") >= 0, 'coffee dialog: its coffee button carries the buymeacoffee emit (the server opens the exact URL -- section AD)');
ok((coffeeDlg.match(/js-dialog-close/g) || []).length >= 2 && coffeeDlg.indexOf('No thanks') >= 0, 'coffee dialog: No thanks dismisses it, and the coffee button closes it too');
ok(coffeeDlg.indexOf('fa-bolt') >= 0 && coffeeDlg.indexOf('fa-coffee') >= 0 && coffeeDlg.indexOf('Enjoying SBL Control?') >= 0, 'coffee dialog: snazzed -- lightning bolt + coffee cup + a warm headline');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)",
    AS_AT_JS + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9)")

(root/'harness-v3.1.9.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V319-OK')
