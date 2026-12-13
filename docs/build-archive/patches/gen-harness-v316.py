import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.5.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v316: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# --- retarget: v3.1.5 -> v3.1.6 sources -------------------------------------
rep("section('Y. v3.1.5 stamps — no stale labels')",
    "section('Y. v3.1.6 stamps — no stale labels')")
rep("'package-v3.1.5.json'", "'package-v3.1.6.json'")
rep("pkg31.version === '3.1.5', 'package-v3.1.5.json reports version 3.1.5'",
    "pkg31.version === '3.1.6', 'package-v3.1.6.json reports version 3.1.6'")
rep("'src', 'main-v22.js'", "'src', 'main-v23.js'")
rep("'app-index-v38.html'", "'app-index-v39.html'")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.5";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.6";')
rep("'main-v22 window label stamped v3.1.5'", "'main-v23 window label stamped v3.1.6'")
rep("ok(html30.indexOf('Struck By Lightning v3.1.5') >= 0 && html30.indexOf('build v3.1.5') >= 0,",
    "ok(html30.indexOf('Struck By Lightning v3.1.6') >= 0 && html30.indexOf('build v3.1.6') >= 0,")
rep("ok(html30.indexOf('Struck By Lightning v3.1.4') < 0 && html30.indexOf('build v3.1.4') < 0 && main15.indexOf('Struck By Lightning v3.1.4') < 0, 'no stale v3.1.4 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.5') < 0 && html30.indexOf('build v3.1.5') < 0 && main15.indexOf('Struck By Lightning v3.1.5') < 0, 'no stale v3.1.5 user-visible labels (the v2.0.3 lesson)');")
rep("'app-index-v38 header/title stamped v3.1.5'", "'app-index-v39 header/title stamped v3.1.6'")
rep("app-index-v38)", "app-index-v39)", count=3)
rep("'main window: app-index-v38 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v39 carries the same two emits -- one shared pause/resume path'")
rep("section('AJ. v3.1.2 + v3.1.5: thunder on the splash intro (main-v22 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2 + v3.1.6: thunder on the splash intro (main-v23 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v22 loads the asset for the splash'",
    "'thunder: main-v23 loads the asset for the splash'")
rep("section('AK. v3.1.3: Slab Flattening wizard (surfacing-v20)')",
    "section('AK. v3.1.3: Slab Flattening wizard (surfacing-v21)')")
rep("'src', 'surfacing-v20.js'", "'src', 'surfacing-v21.js'")
rep("section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v20)')",
    "section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v21)')")
rep("section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v22 / app-index-v39)')",
    "section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v23 / app-index-v39)')")

# --- AJ: the new clip is 6.00 s ----------------------------------------------
rep("thunderDur >= 4.0 && thunderDur <= 5.5, 'thunder: 44.1 kHz, full crack-and-roll duration ('",
    "thunderDur >= 5.75 && thunderDur <= 6.25, 'thunder: 44.1 kHz, full crack-and-crackle duration ('")

# --- AM: retitle + the pick's hash + pairing label ---------------------------
rep("section('AM. v3.1.5: a REAL thunder recording, and the splash lasts as long as the thunder (main-v22 / sbl-thunder.wav)')",
    "section('AM. v3.1.6: Dennis\\'s pick -- the classic tearing crackle -- and the splash lasts as long as the thunder (main-v23 / sbl-thunder.wav)')")
rep("ok(thunderSha315 !== '40da4e6622e4e287cb0df594706f87982c85bc36ce8476d139ef669b998c475d' && thunderBuf.length !== 211724, 'thunder v3.1.5: the shipped WAV is NOT the rejected synthesized strike (hash and size both differ from the gen-thunder.py file)')",
    "ok(thunderSha315 === '03ea5ea76a9dc09fe32f76a907536a03dc05802c1f0690b29b861318974ff19c' && thunderSha315 !== 'e8dbd75964854a80646b38d845ea460b825da70f7d1a55cdc1a19024a3b61fcf', 'thunder v3.1.6: the shipped WAV IS Dennis\\'s pick -- the craigsmith classic clap (Freesound #486275, CC0) -- and NOT the v3.1.5 stephan recording he called lame')")
rep("'splash v3.1.5 PAIRING:", "'splash v3.1.6 PAIRING:")

# --- AM: replace the stephan rumble-body block with crackle checks -----------
start = h.index('// The rumble body:')
endmark = h.index('ok(early315')
end = h.index(');', endmark) + 2
new_block = '''// The crackle body: Dennis's pick is a vintage clap -- an
// abrupt crack at ~270 ms tearing into SECONDS of sustained
// crackle. The failure of the 1-second snare-drum synth was a
// sound that was over before it started; this file must still
// be working at 4 s. Measured on the shipped samples.
function rmsBetween316(fromSamp, toSamp) {
  let sq = 0, n = 0;
  for (let ti = 44 + fromSamp * 2; ti + 1 < thunderBuf.length && (ti - 44) / 2 < toSamp; ti += 2) { const tv = thunderBuf.readInt16LE(ti); sq += tv * tv; n++; }
  return n ? Math.sqrt(sq / n) : 0;
}
const bodyRms316 = rmsBetween316(44100, 176400);
ok(bodyRms316 >= 4000, 'thunder v3.1.6: the crackle body (1-4 s) is SUSTAINED (RMS ' + bodyRms316.toFixed(0) + ' of 32767 -- seconds of tearing crackle, not a 1 s snap)');
const lateRms316 = rmsBetween316(176400, 238140);
ok(lateRms316 >= 2500, 'thunder v3.1.6: still crackling past 4 s (RMS ' + lateRms316.toFixed(0) + ' in 4.0-5.4 s, before the tail fade)');
let crackIdx316 = -1;
for (let ti = 44; ti + 1 < thunderBuf.length; ti += 2) { if (Math.abs(thunderBuf.readInt16LE(ti)) >= 0.5 * thunderPeak) { crackIdx316 = (ti - 44) / 2; break; } }
const crackMs316 = crackIdx316 >= 0 ? crackIdx316 / 44.1 : -1;
ok(crackMs316 >= 150 && crackMs316 <= 400, 'thunder v3.1.6: the crack lands up front, after a breath of quiet (' + crackMs316.toFixed(0) + ' ms -- the vintage clap leading edge, exactly as Dennis auditioned it)');'''
h = h[:start] + new_block + h[end:]

# --- AO: the connection regression suite --------------------------------------
section_ao = r'''
// ---------------------------------------------------------------- AO
section('AO. v3.1.6 REGRESSION: the wizard reads the SAME connection state as the main window (surfacing-v21)');
// The bug Dennis hit live (Dec 12 2026, 19:08 EST): connected on
// COM3, main-window jogging fine, but every wizard jog said "not
// connected" -- surfMeasureConnected demanded connectionStatus
// == 3, which is PLAYING; a connected, idle machine reports 2.
// These checks exercise the REAL gate functions extracted from
// surfacing-v21.js against simulated broadcast states.
ok(surf19.indexOf('st.comms.connectionStatus > 0') >= 0, 'wizard fix: the connection gate follows the main window rule (connected = connectionStatus > 0; ui.js setJogPanel disables jog only at 0)');
ok(surf19.indexOf('connectionStatus == 3') < 0, 'wizard fix: the == 3 (PLAYING) demand is GONE from the wizard source');
function surfFnSrc(name) {
  const start = surf19.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0, i = surf19.indexOf('{', start);
  for (; i < surf19.length; i++) {
    if (surf19[i] === '{') { depth++; }
    else if (surf19[i] === '}') { depth--; if (depth === 0) { return surf19.substring(start, i + 1); } }
  }
  return '';
}
const aoNames = ['surfStatus', 'surfMeasureConnected', 'surfJobRunning', 'surfMeasureMsg', 'surfSlabMsg', 'surfFmt', 'surfJogStepVal', 'surfJog', 'surfMeasureSetZero', 'surfMeasureZeroDone', 'surfMeasureMove', 'surfSlabJogStepVal', 'surfSlabJog', 'surfSlabSetZero', 'surfSlabCapture', 'surfSlabHighLow', 'surfSlabUnitWord', 'surfSlabFmt', 'surfSlabSummaryUpdate'];
const aoSrc = aoNames.map(surfFnSrc).join('\n');
ok(aoNames.every(function(n) { return aoSrc.indexOf('function ' + n + '(') >= 0; }), 'wizard regression: all gate functions extracted from the real wizard source');
function mkSurfSim() {
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = 0;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfCurrentUnits = "mm";',
    'var surfJogStepIn = 0.01; var surfJogStepMm = 0.25;',
    'var surfSlabJogStepIn = 0.1; var surfSlabJogStepMm = 5;',
    'var jogRateX = 4000; var jogRateZ = 2000;',
    'var __sent = [];',
    'var sendGcode = function(g) { __sent.push(g); };',
    'function surfSlabRender() {}',
    'function surfMeasureRender() {}'
  ].join('\n');
  const extMsgs = {};
  const docStub = { getElementById: function(id) { return (id === 'surfSlabMsg' || id === 'surfMeasureMsg') ? {} : null; } };
  const jqStub = function(sel) { return { html: function(t) { if (typeof t !== "undefined") { extMsgs[sel] = t; } }, val: function() { return ""; } }; };
  const factory = new Function('document', '$', '__msgsBox', prelude + '\n' + aoSrc + '\nreturn { connected: surfMeasureConnected, jobRunning: surfJobRunning, jog: surfJog, slabJog: surfSlabJog, measureZero: surfMeasureSetZero, measureMove: surfMeasureMove, slabZero: surfSlabSetZero, slabCapture: surfSlabCapture, sent: __sent, msgs: __msgsBox, slabPoints: function() { return surfSlabPoints; }, slabZeroed: function() { return surfSlabZeroed; }, setMeasurePoints: function(p) { surfMeasurePoints = p; surfMeasureStep = 0; } };');
  return factory(docStub, jqStub, extMsgs);
}
function aoSetStatus(conn, run) {
  global.laststatus = { comms: { connectionStatus: conn, runStatus: run }, machine: { position: { work: { x: 10, y: 20, z: 5 } } } };
}
// Scenario 1: connected and idle -- Dennis at the machine.
aoSetStatus(2, 'Idle');
let sim = mkSurfSim();
sim.setMeasurePoints([{ field: '#x', label: 'P1', x: 10, y: 20 }]);
ok(sim.connected() === true, 'wizard regression (connected, idle): the gate reads CONNECTED at connectionStatus 2 -- the state Dennis was in');
sim.slabJog('X', 1);
ok(sim.sent.length === 1 && sim.sent[0].indexOf('$J=G91 G21 X') === 0, 'wizard regression (connected, idle): the SLAB jog pad sends its $J jog -- the exact press that failed live');
sim.jog('Y', -1);
ok(sim.sent.length === 2 && sim.sent[1].indexOf('$J=G91 G21 Y') === 0, 'wizard regression (connected, idle): the Cup Setup jog pad sends too (same helper, same fix)');
sim.slabZero();
ok(sim.sent.some(function(g) { return g.indexOf('G10 P0 L20 Z0') >= 0; }) && sim.slabZeroed() === true, 'wizard regression (connected, idle): slab Set Z zero sends G10 P0 L20 Z0 off the wasteboard');
const sentBeforeZero = sim.sent.length;
sim.measureZero();
ok(sim.sent.length > sentBeforeZero && sim.sent.some(function(g) { return g.indexOf('G10 P0 L20 Z0') >= 0; }), 'wizard regression (connected, idle): Cup Setup Set Zero sends G10 too');
sim.slabCapture();
ok(sim.slabPoints().length === 1 && sim.slabPoints()[0].z === 5, 'wizard regression (connected, idle): Capture reads the live position from the broadcast (z = 5)');
const sentBeforeMove = sim.sent.length;
sim.measureMove();
ok(sim.sent.length > sentBeforeMove, 'wizard regression (connected, idle): Cup Setup Move sends its G0 move');
// Scenario 2: genuinely disconnected -- the message, and only then.
aoSetStatus(0, '');
sim = mkSurfSim();
ok(sim.connected() === false, 'wizard regression (disconnected): the gate reads NOT connected at connectionStatus 0');
sim.slabJog('X', 1);
ok(sim.sent.length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('Not connected') >= 0, 'wizard regression (disconnected): slab jog is blocked and says "Not connected" -- only in this state');
sim.jog('X', 1);
ok(sim.sent.length === 0 && (sim.msgs['#surfMeasureMsg'] || '').indexOf('Not connected') >= 0, 'wizard regression (disconnected): Cup Setup jog is blocked with the same message');
sim.slabZero();
sim.slabCapture();
ok(sim.sent.length === 0 && sim.slabPoints().length === 0 && sim.slabZeroed() === false, 'wizard regression (disconnected): zero and capture are blocked too -- nothing is sent, nothing is recorded');
// Scenario 3: connected but a job is PLAYING (connectionStatus 3) --
// the lockout fires with its OWN message, never "not connected".
aoSetStatus(3, 'Run');
sim = mkSurfSim();
ok(sim.connected() === true && sim.jobRunning() === true, 'wizard regression (job playing): connected AND job-running are both true -- separate questions, separate answers');
sim.slabJog('X', 1);
ok(sim.sent.length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('job is running') >= 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('Not connected') < 0, 'wizard regression (job playing): jog is locked out with the JOB message -- the "not connected" message does not fire');
sim.slabCapture();
ok(sim.slabPoints().length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('job is running') >= 0, 'wizard regression (job playing): capture is locked out with the job message too');
// Scenario 4: connected, job on HOLD -- still the job message.
aoSetStatus(2, 'Hold:0');
sim = mkSurfSim();
sim.slabJog('Z', -1);
ok(sim.sent.length === 0 && (sim.msgs['#surfSlabMsg'] || '').indexOf('job is running') >= 0, 'wizard regression (job on hold): jog is locked out with the job message');
delete global.laststatus;

'''

rep("\nsetTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_ao + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.6.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V316-OK')
