# gen-harness-v352.py -- generate harness-v3.5.2.js from
# harness-v3.5.1.js: retarget the v3.5.2 sources
# (main-v44 / app-index-v60 / package-v3.5.2 /
# keyboard-v3), refresh the stamp checks, teach BH
# about the two deliberate app-index-v60 differences
# (the Keyboard Shortcuts menu rename and the
# Dimension Wizard ribbon button, stripped for the
# structure comparison), and append section BO: the
# v3.5.2 hotkeys -- factory defaults complete, the
# typing guard driven with fake events (typing in a
# box fires NOTHING; the editor's own key boxes are
# the one exception; machine actions blocked while
# disconnected; the stop key never blocked), stored
# maps gaining the new actions, conflicts refused in
# plain words, hotkeys calling the very handlers the
# buttons call, and the Dimension Wizard's own
# ribbon button wired to the same handler as the
# menu route (which still works).
import io, os, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))

def rd(p):
    with io.open(os.path.join(HERE, p), "r", encoding="utf-8", newline="") as f:
        return f.read()

def wr(p, t):
    with io.open(os.path.join(HERE, p), "w", encoding="utf-8", newline="") as f:
        f.write(t)

def rep(text, old, new, count, label):
    n = text.count(old)
    if n != count:
        print("FAIL %s: expected %d, found %d" % (label, count, n))
        sys.exit(1)
    print("ok   %s (%d)" % (label, count))
    return text.replace(old, new)

t = rd("harness-v3.5.1.js")

# ---- blanket source retargets
t = rep(t, "main-v43", "main-v44", 8, "retarget main-v44")
t = rep(t, "app-index-v59", "app-index-v60", 9, "retarget app-index-v60")
t = rep(t, "package-v3.5.1", "package-v3.5.2", 5, "retarget package-v3.5.2")
t = rep(t, "keyboard-v2", "keyboard-v3", 4, "retarget keyboard-v3")

# ---- Y stamps: the three SBL Mission Control v3.5.1
# strings (window label check, html check, BH base
# join) move to v3.5.2 together
t = rep(t, "SBL Mission Control v3.5.1", "SBL Mission Control v3.5.2", 4, "Y+BH+BM: build label strings to v3.5.2")
t = rep(t, "pkg31.version === '3.5.1'", "pkg31.version === '3.5.2'", 1, "Y: package version check")
t = rep(t, "reports version 3.5.1", "reports version 3.5.2", 1, "Y: package version label")
t = rep(t, "window label stamped v3.5.1", "window label stamped v3.5.2", 1, "Y: main label text")
t = rep(t, "header/title stamped v3.5.1", "header/title stamped v3.5.2", 1, "Y: html label text")
t = rep(t, "'build v3.5.1'", "'build v3.5.2'", 1, "Y: html build stamp check")

# ---- BH: strip the v3.5.2 Dimension Wizard button
# for the structure comparison, and map the two
# deliberate v60 differences (stamps + menu rename)
# down to the v52-derived expectation
t = rep(t, r"""const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '').replace(/\n[ ]*<!-- SBL v3\.4\.0 tool sheet item BEGIN -->[\s\S]*?<!-- SBL v3\.4\.0 tool sheet item END -->/, '');""",
r"""const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '').replace(/\n[ ]*<!-- SBL v3\.4\.0 tool sheet item BEGIN -->[\s\S]*?<!-- SBL v3\.4\.0 tool sheet item END -->/, '').replace(/\n[ ]*<!-- SBL v3\.5\.2 \(Dec 13 2026\): the Dimension[\s\S]*?<\/button>\n/, '');""", 1, "BH: strip the v3.5.2 Dimension Wizard button for comparison")
t = rep(t, r"""bhHtml55NoTools.split('v3.4.1').join('v3.5.0').split('v3.5.1').join('v3.5.0')""",
r"""bhHtml55NoTools.split('v3.4.1').join('v3.5.0').split('v3.5.1').join('v3.5.0').split('v3.5.2').join('v3.5.0').split('> Keyboard Shortcuts</a>').join('> Customize Keyboard Shortcuts</a>')""", 1, "BH: map the v60 stamps + menu rename down for comparison")
t = rep(t, r"""'v3.5.1 structure: app-index-v60 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v59 itself is v58 with the two v3.5.1 stamps) -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison'""",
r"""'v3.5.2 structure: app-index-v60 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v60 = v59 with the two v3.5.2 stamps, the Keyboard Shortcuts menu rename and the Dimension Wizard ribbon button -- the rename mapped and the button stripped for this comparison) -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison'""", 1, "BH: structure label tells the v3.5.2 truth")

# ---- section BO
BO = r"""
// ---------------------------------------------------------------- BO
section('BO. v3.5.2: HOTKEYS TO DENNIS STANDARD (keyboard-v3) -- the factory map complete (feed Q/A, spindle W/S ship assigned; F opens the Dimension Wizard; one-axis zeros offered), THE TYPING GUARD driven with fake events (typing in a box fires NOTHING; the editor key boxes are the one exception; machine actions blocked while disconnected; the stop key never blocked), stored maps gaining the new actions, conflicts refused in plain words, hotkeys firing the very handlers the buttons fire -- and the DIMENSION WIZARD BUTTON on the ribbon (app-index-v60), same handler as the menu route, which still works');
const boKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v3.js'), 'utf8');
const boKbPrev = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v2.js'), 'utf8');
function boFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function boVarSrc(text, name) {
  const start = text.indexOf('var ' + name);
  if (start < 0) { return ''; }
  const end = text.indexOf('};', start);
  return text.substring(start, end + 2);
}
// -- the factory map
const boDefaults = new Function(boFnSrc(boKb, 'sblHotkeyDefaults') + '\nreturn sblHotkeyDefaults();')();
ok(boDefaults.xP === 'right' && boDefaults.xM === 'left' && boDefaults.yP === 'up' && boDefaults.yM === 'down' && boDefaults.zP === 'pageup' && boDefaults.zM === 'pagedown', 'BO defaults: jog keys are the arrow keys, PgUp/PgDn for Z -- the safe heritage defaults');
ok(boDefaults.playpause === 'space' && boDefaults.estop === 'esc' && boDefaults.home === 'home' && boDefaults.unlockAlarm === 'end' && boDefaults.setzeroxyz === 'insert' && boDefaults.gotozeroxyz === 'del', 'BO defaults: Space = run/pause/resume, Esc = stop, Home = home, End = unlock, Insert = set zero XYZ, Del = go to zero');
ok(boDefaults.froInc === 'q' && boDefaults.froDec === 'a' && boDefaults.toInc === 'w' && boDefaults.toDec === 's', 'BO defaults: feed override Q/A and spindle override W/S ship ASSIGNED -- v3.5.2 completes the defaults that shipped blank');
ok(boDefaults.openFlattener === 'f' && boDefaults.zeroX === '' && boDefaults.zeroY === '' && boDefaults.zeroZ === '', 'BO defaults: F opens the Dimension Wizard; the one-axis zero keys ship unassigned and are offered in the panel');
// -- the combo builder (the naming the map is stored in)
const boCombo = new Function(boFnSrc(boKb, 'sblHotkeyCombo') + '\nreturn sblHotkeyCombo;')();
function boEvt(key, opts, target) {
  opts = opts || {};
  return { key: key, keyCode: opts.keyCode || 0, altKey: !!opts.alt, ctrlKey: !!opts.ctrl, shiftKey: !!opts.shift, target: target };
}
ok(boCombo(boEvt('ArrowRight')) === 'right' && boCombo(boEvt('ArrowUp')) === 'up' && boCombo(boEvt('q')) === 'q' && boCombo(boEvt('q', { ctrl: true })) === 'ctrl+q' && boCombo(boEvt('Q', { shift: true })) === 'shift+q' && boCombo(boEvt(' ', { keyCode: 32 })) === 'space' && boCombo(boEvt('Escape')) === 'esc' && boCombo(boEvt('Delete')) === 'del' && boCombo(boEvt('PageUp')) === 'pageup', 'BO combo: event naming matches the stored-map naming (arrows, letters, ctrl/shift combos, space, esc, del, pageup)');
ok(boCombo(boEvt('Control', { ctrl: true })) === '' && boCombo(boEvt('Alt', { alt: true })) === '' && boCombo(boEvt('Shift', { shift: true })) === '', 'BO combo: a bare modifier press names no key -- the editor can never assign a bare Ctrl');
// -- THE GUARD, driven with fake events and targets
const boGuardFn = new Function('keyboardShortcuts', 'buttonsarray', 'laststatus',
  boFnSrc(boKb, 'sblHotkeyCombo') + '\n' + boVarSrc(boKb, 'sblHotkeyMachineActions') + '\n' + boFnSrc(boKb, 'sblHotkeyGuard') + '\nreturn sblHotkeyGuard;');
const boOff = { comms: { connectionStatus: 0 } };
const boOn = { comms: { connectionStatus: 2 } };
const boBody = { tagName: 'BODY', classList: { contains: function() { return false; } } };
const boInput = { tagName: 'INPUT', classList: { contains: function() { return false; } } };
const boArea = { tagName: 'TEXTAREA', classList: { contains: function() { return false; } } };
const boSelect = { tagName: 'SELECT', classList: { contains: function() { return false; } } };
const boEditDiv = { tagName: 'DIV', isContentEditable: true, classList: { contains: function() { return false; } } };
const boKeyBox = { tagName: 'INPUT', classList: { contains: function(c) { return c === 'keyboardshortcutinput'; } } };
const boGuardOn = boGuardFn(boDefaults, [], boOn);
const boGuardOff = boGuardFn(boDefaults, [], boOff);
ok(boGuardOn(boEvt('q', {}, boInput)) === 'block-typing', 'BO guard ABSOLUTE RULE: Q typed in a text box is TEXT -- the feed-rate shortcut cannot fire');
ok(boGuardOn(boEvt(' ', { keyCode: 32 }, boArea)) === 'block-typing', 'BO guard ABSOLUTE RULE: Space typed in a textarea cannot run or pause a job');
ok(boGuardOn(boEvt('ArrowLeft', {}, boEditDiv)) === 'block-typing', 'BO guard ABSOLUTE RULE: an arrow key inside the G-code editor (contentEditable) cannot jog the machine');
ok(boGuardOn(boEvt('f', {}, boSelect)) === 'block-typing', 'BO guard ABSOLUTE RULE: F chosen in a dropdown cannot open the Dimension Wizard');
ok(boGuardOn(boEvt('ArrowRight', {}, boBody)) === 'allow' && boGuardOn(boEvt('q', {}, boBody)) === 'allow' && boGuardOn(boEvt('f', {}, boBody)) === 'allow', 'BO guard: on the main screen the same keys are commands again (jog, feed override, wizard)');
ok(boGuardOff(boEvt('ArrowRight', {}, boBody)) === 'block-offline' && boGuardOff(boEvt('Home', {}, boBody)) === 'block-offline' && boGuardOff(boEvt(' ', { keyCode: 32 }, boBody)) === 'block-offline', 'BO guard offline: jog, home and run/pause do not fire while no machine is connected');
ok(boGuardOff(boEvt('Escape', {}, boBody)) === 'allow', 'BO guard: the STOP key is never blocked -- connected or not, Esc stops');
ok(boGuardOff(boEvt('q', {}, boKeyBox)) === 'allow' && boGuardOn(boEvt('ArrowLeft', {}, boKeyBox)) === 'allow', 'BO guard: the shortcut editor own key boxes always accept a press -- that is how a key gets ASSIGNED -- even while disconnected');
ok(boGuardOn(boEvt('z', { ctrl: true, alt: true }, boBody)) === 'allow', 'BO guard: an unmapped combination is not the guard business');
const boGuardMacro = boGuardFn(boDefaults, [{ macrokeyboardshortcut: 'ctrl+m', title: 'Test Macro' }], boOn);
ok(boGuardMacro(boEvt('m', { ctrl: true }, boInput)) === 'block-typing' && boGuardMacro(boEvt('m', { ctrl: true }, boBody)) === 'allow', 'BO guard: a macro key is text while typing and a command on the main screen');
ok(boKb.indexOf("document.addEventListener('keydown', sblGuardListener, true)") >= 0 && boKb.indexOf("document.addEventListener('keyup', sblGuardListener, true)") >= 0 && boKb.indexOf('sblHotkeyGuardBound') >= 0, 'BO guard: one capture-phase listener covers keydown AND keyup, registered once inside bindKeys (re-binding never stacks it)');
// -- persistence: the stored map wins; new actions are gained, clears survive
ok(boKb.indexOf('keyboardShortcuts = sblHotkeyDefaults();') >= 0, 'BO persistence: a fresh install starts from the one factory map');
ok(boKb.indexOf('keyboardShortcuts.openFlattener === undefined') >= 0 && boKb.indexOf('keyboardShortcuts.zeroX === undefined') >= 0 && boKb.indexOf('keyboardShortcuts.zeroY === undefined') >= 0 && boKb.indexOf('keyboardShortcuts.zeroZ === undefined') >= 0, 'BO persistence: a stored custom map gains the v3.5.2 actions only when truly absent -- stored keys win and a deliberate clear survives restarts and updates');
ok(boKb.indexOf("localStorage.setItem('keyboardShortcuts', JSON.stringify(keyboardShortcuts))") >= 0, 'BO persistence: the map still saves to localStorage on every bind');
// -- the panel: plain language, reset, conflicts refused
ok(boKb.indexOf('Put the keys back how they shipped') >= 0, 'BO panel: reset-to-defaults is one tap in the editor');
ok(boKb.indexOf('except while you are typing in a box') >= 0 && boKb.indexOf('no key here can move the machine') >= 0, 'BO panel: the typing rule is stated in plain words at the top');
ok(boKb.indexOf('Two actions cannot share a key') >= 0 && boKb.indexOf('will not steal it') >= 0, 'BO panel: the no-sharing rule is stated in plain words');
ok(boFnSrc(boKb, 'keyInUse') === boFnSrc(boKbPrev, 'keyInUse'), 'BO panel: keyInUse -- the conflict referee -- is byte-identical to v2; v3.5.2 only translates its answer into plain words');
ok(boKb.indexOf('is already the key for') >= 0 && boKb.indexOf('sblHotkeyLabels') >= 0, 'BO panel: a refused rebind names the action that owns the key, in its plain name');
// -- same handlers as the buttons (no parallel logic)
ok(boKb.indexOf("sendGcode('G10 P0 L20 X0')") >= 0 && boKb.indexOf("sendGcode('G10 P0 L20 Y0')") >= 0 && boKb.indexOf("sendGcode('G10 P0 L20 Z0')") >= 0, 'BO same-handler: the one-axis zero keys send the very G-code the DRO setzero buttons send (G10 P0 L20 X0 / Y0 / Z0)');
ok(boKb.indexOf('populateSurfaceToolForm();') >= 0, 'BO same-handler: the Dimension Wizard key calls populateSurfaceToolForm() -- the ribbon button and menu handler');
// -- the index: the wizard button, the menu route, the renamed item
ok(html30.indexOf('<button class="ribbon-button" onclick="populateSurfaceToolForm();">') >= 0 && html30.indexOf('Dimension<br>Wizard') >= 0, 'BO index: the Dimension Wizard has its own labeled ribbon button (Dennis, ~16:47 EST), wired to populateSurfaceToolForm()');
ok(html30.split('populateSurfaceToolForm();').length - 1 >= 2, 'BO index: the wizard handler is referenced by BOTH the new button and the Wizards & Tools menu item -- the menu route still works');
ok(html30.indexOf('Keyboard Shortcuts</a>') >= 0 && html30.indexOf('Customize Keyboard Shortcuts') < 0, 'BO index: the Wizards & Tools menu item takes the panel name -- Keyboard Shortcuts');
"""

t = rep(t, r"""
setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),""",
BO + r"""
setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),""", 1, "append section BO")

wr("harness-v3.5.2.js", t)
print("WROTE harness-v3.5.2.js", len(t))
