import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'
tree = pathlib.Path('/tmp/v206/tree/OpenBuilds-CONTROL/app/js')

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# pristine stock references (never edited again after this)
copy(tree/'macros.js', src/'macros-v1-orig.js')
copy(tree/'keyboard.js', src/'keyboard-v1-orig.js')
# working copies to patch
copy(src/'macros-v1-orig.js', src/'macros-v2.js')
copy(src/'keyboard-v1-orig.js', src/'keyboard-v2.js')
copy(src/'main-v12.js', src/'main-v13.js')
copy(src/'package-v2.5.json', src/'package-v2.6.json')
copy(root/'app-index-v27.html', root/'app-index-v28.html')

def patch(path, subs):
    text = path.read_text(encoding='utf-8')
    for old, new, count in subs:
        n = text.count(old)
        if n != count:
            print(f'FAIL {path.name}: expected {count} occurrence(s) of {old[:70]!r}, found {n}')
            sys.exit(1)
        text = text.replace(old, new)
    path.write_text(text, encoding='utf-8')
    print('patched', path.name)

# ---------------- macros-v2: the confirm-before-run gate ----------------
feature_block = r'''
// --- SBL Macro Run Confirmation (macros-v2, v2.0.6, Dec 11 2026) BEGIN ---
// WHY THIS EXISTS (Dennis's call, Dec 11 2026): before this change, a
// macro ran INSTANTLY on a single click -- no confirmation, and no
// preview of what was about to run. Dennis flagged the Macros tab as
// "kinda dangerous": a stray click, or an unverified macro (worst case
// a JavaScript macro, whose machine moves are not visible at a glance),
// could move the machine unexpectedly. He approved this gate the same
// day, in line with his standing design rule for this build: "the
// program asks; the program remembers." With the setting ON, every
// manual macro run -- a Macros-tab button click AND a macro keyboard
// shortcut (keyboard.js routes through runMacro too) -- first asks
// "Run macro '<name>'?" and NOTHING is sent to the machine until he
// confirms. Cancel sends nothing. The setting persists in localStorage
// ('sblMacroConfirm' = 'on'/'off', the same mechanism viewer.js uses
// for 'sbl3dRendering') and defaults to ON: safety is the point of the
// feature. It can be turned off with the "Confirm before running a
// macro" switch at the bottom of the Macros tab.
// Deliberate exemption: macros flagged "Run on startup" still execute
// automatically at launch. That is an explicit per-macro opt-in made in
// the macro editor, and runMacro still refuses to run such a macro
// manually, exactly as before this change.
var macroConfirmEnabled = true;

function macroConfirmInitFromStorage() {
  var stored = null;
  try {
    stored = localStorage.getItem('sblMacroConfirm');
  } catch (macroConfirmErr) {
    stored = null;
  }
  macroConfirmEnabled = (stored !== 'off');
  return macroConfirmEnabled;
}

function macroConfirmApplyUI() {
  var toggle = document.getElementById('sblMacroConfirmToggle');
  if (toggle) {
    toggle.checked = macroConfirmEnabled;
  }
}

function setMacroConfirm(enabled) {
  macroConfirmEnabled = !!enabled;
  try {
    localStorage.setItem('sblMacroConfirm', macroConfirmEnabled ? 'on' : 'off');
  } catch (macroConfirmErr) {}
  macroConfirmApplyUI();
  if (macroConfirmEnabled) {
    printLog("<span class='fg-darkCobalt'>[ Macros ] </span><span class='fg-green'>Confirm before running a macro: ON - the program will ask before a macro moves the machine.</span>")
  } else {
    printLog("<span class='fg-darkCobalt'>[ Macros ] </span><span class='fg-darkOrange'>Confirm before running a macro: OFF - macros run instantly on click, as they did before v2.0.6.</span>")
  }
}

function confirmRunMacro(macro, runFn) {
  if (!macroConfirmEnabled) {
    runFn();
    return;
  }
  Metro.dialog.create({
    title: "<i class='fas fa-play'></i> Run Macro",
    content: "Run macro '<b>" + macro.title + "</b>'?",
    clsDialog: "dark",
    actions: [{
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          // Cancel means cancel: nothing is sent, nothing executes.
        }
      },
      {
        caption: "Run",
        cls: "js-dialog-close success",
        onclick: function() {
          runFn();
        }
      }
    ]
  });
}

// Single dispatch for EVERY manual macro run: the Macros-tab buttons
// and the keyboard shortcuts in keyboard.js both call runMacro, so the
// confirmation gate cannot be bypassed by choosing a different path.
function runMacro(macro) {
  if (!macro) {
    return;
  }
  if (macro.codetype == "javascript") {
    if (macro.jsrunonstartup) {
      var toast = Metro.toast.create;
      toast("Macro: <b>" + macro.title + "</b> is an autorun macro, it runs when CONTROL starts. You cannot run it using the button. You can edit or delete it using the <i class='fas fa-cogs'></i> Edit Macro tool", null, 3000, "bg-darkRed fg-white")
      return;
    }
    confirmRunMacro(macro, function() {
      executeJS(macro.javascript);
    });
  } else {
    confirmRunMacro(macro, function() {
      sendGcode(macro.gcode);
    });
  }
}

$(function() {
  macroConfirmInitFromStorage();
  macroConfirmApplyUI();
});
// --- SBL Macro Run Confirmation (macros-v2, v2.0.6, Dec 11 2026) END ---
'''

patch(src/'macros-v2.js', [
    # 1. feature block right after the globals at the top of the file
    ('var macroCodeType = "gcode"\n',
     'var macroCodeType = "gcode"\n' + feature_block, 1),
    # 2. G-code macro button: route through the gate instead of sending directly
    (r'''onclick="sendGcode('` + buttonsarray[i].gcode.replace(/(\r\n|\n|\r)/gm, "\\n") + `');"''',
     r'''onclick="runMacro(buttonsarray[` + i + `]);"''', 1),
    # 3. JavaScript macro button: same gate
    ("""onclick="runJsMacro('` + i + `');" """.strip(),
     """onclick="runMacro(buttonsarray[` + i + `]);" """.strip(), 1),
    # 4. Macros-tab footer: the setting switch (mirrors the v2.0.5 Viewer toggle pattern)
    ('<small><i class="fas fa-info-circle"></i>  Right click your Macro buttons to edit/sort/delete/export</small>',
     '''<small><i class="fas fa-info-circle"></i>  Right click your Macro buttons to edit/sort/delete/export</small>

  <hr>

  <span class="button dark" style="cursor: default;" title="When ON, running a macro (button click or keyboard shortcut) asks 'Run macro ...?' first and nothing is sent to the machine until you confirm. Turn OFF only if you want macros to run instantly on click, as they did before v2.0.6."><input type="checkbox" id="sblMacroConfirmToggle" checked onchange="setMacroConfirm(this.checked);" style="vertical-align: middle;" /> <label for="sblMacroConfirmToggle" style="vertical-align: middle; cursor: pointer;">Confirm before running a macro</label></span>''', 1),
    # 5. keep the switch in sync whenever the buttons re-render
    ("""  localStorage.setItem('macroButtons', JSON.stringify(buttonsarray));
}""",
     """  localStorage.setItem('macroButtons', JSON.stringify(buttonsarray));
  macroConfirmApplyUI();
}""", 1),
    # 6. runJsMacro becomes a thin wrapper over the gated dispatch
    ("""function runJsMacro(i) {
  console.log("Running: ", buttonsarray[i].javascript)
  if (!buttonsarray[i].jsrunonstartup) {
    executeJS(buttonsarray[i].javascript)
  } else {
    var toast = Metro.toast.create;
    toast("Macro: <b>" + buttonsarray[i].title + "</b> is an autorun macro, it runs when CONTROL starts. You cannot run it using the button. You can edit or delete it using the <i class='fas fa-cogs'></i> Edit Macro tool", null, 3000, "bg-darkRed fg-white")
  }
}""",
     """function runJsMacro(i) {
  // SBL (macros-v2, v2.0.6, Dec 11 2026): kept as a thin wrapper so any
  // existing caller still works -- it now routes through the same
  // confirm-before-run gate as every other run path. See the WHY
  // comment in the feature block at the top of this file.
  runMacro(buttonsarray[i]);
}""", 1),
])

# ---------------- keyboard-v2: shortcuts go through the same gate ----------------
patch(src/'keyboard-v2.js', [
    ("""          if (macro && macro.codetype == "gcode") {
            sendGcode(macro.gcode); // TODO change to runMacro with JS
          } else if (macro && macro.codetype == "javascript") {
            if (!macro.jsrunonstartup) {
              executeJS(macro.javascript)
            } else {
              var toast = Metro.toast.create;
              toast("Macro: <b>" + macro.title + "</b> is an autorun macro, it runs when CONTROL starts. You cannot run it using the button. You can edit or delete it using the <i class='fas fa-cogs'></i> Edit Macro tool", null, 3000, "bg-darkRed fg-white")
            }
          } else {""",
     """          if (macro) {
            // SBL (keyboard-v2, v2.0.6, Dec 11 2026): keyboard shortcuts
            // route through runMacro (macros.js) -- the same
            // confirm-before-run gate as the Macros-tab buttons. See
            // the WHY comment at the top of macros.js: before this, a
            // shortcut executed the macro instantly, so the gate could
            // have been bypassed by pressing a key instead of clicking.
            runMacro(macro);
          } else {""", 1),
])

# ---------------- stamps ----------------
patch(src/'main-v13.js', [('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.5";',
                            'var SBL_BUILD_LABEL = "Struck By Lightning v2.0.6";', 1)])
patch(src/'package-v2.6.json', [('"version": "2.0.5"', '"version": "2.0.6"', 1)])
patch(root/'app-index-v28.html', [
    ('title="Struck By Lightning build v2.0.5 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v2.0.6 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('>Struck By Lightning v2.0.5</span>', '>Struck By Lightning v2.0.6</span>', 1),
])

# ---------------- harness-v2.5.js: v2.4 + section S ----------------
harness = (root/'harness-v2.4.js').read_text(encoding='utf-8')
harness = harness.replace(
    "// harness-v2.4.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)",
    "// harness-v2.5.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)\n// + S: macro run-confirmation assertions (macros-v2 / keyboard-v2 / v2.0.6).", 1)
harness = harness.replace("// + R: 3D rendering toggle assertions (viewer-v6 / app-index-v27 / v2.0.5).",
    "// + R: 3D rendering toggle assertions (viewer-v6 / app-index-v27 / v2.0.5).\n// + S: macro confirm-before-run gate (macros-v2.js / keyboard-v2.js)\n//      exercised with stubbed browser globals, plus v2.0.6 stamp checks.", 1)

s_section = r'''
// ---------------------------------------------------------------- S
section('S. Macro run confirmation (macros-v2 / keyboard-v2, v2.0.6)');
const macros2 = fs.readFileSync(path.join(__dirname, 'src', 'macros-v2.js'), 'utf8');
const keyboard2 = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v2.js'), 'utf8');
const pkg26 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v2.6.json'), 'utf8'));
const main13 = fs.readFileSync(path.join(__dirname, 'src', 'main-v13.js'), 'utf8');
const html28 = fs.readFileSync(path.join(__dirname, 'app-index-v28.html'), 'utf8');

ok(pkg26.version === '2.0.6', 'package-v2.6.json reports version 2.0.6');
ok(main13.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.6";') >= 0, 'main-v13 window-title label stamped v2.0.6');
ok(html28.indexOf('Struck By Lightning v2.0.6') >= 0 && html28.indexOf('build v2.0.6') >= 0, 'app-index-v28 header/title stamped v2.0.6');
ok(html28.indexOf('Struck By Lightning v2.0.5') < 0 && html28.indexOf('build v2.0.5') < 0, 'no stale v2.0.5 user-visible labels in app-index-v28');

ok(macros2.split('onclick="runMacro(buttonsarray[').length - 1 === 2, 'both macro button types route through runMacro');
ok(macros2.indexOf('onclick="sendGcode(') < 0, 'no macro button sends G-code directly anymore');
ok(macros2.indexOf('onclick="runJsMacro(') < 0, 'no macro button calls the old ungated runJsMacro path');
ok(macros2.indexOf('WHY THIS EXISTS') >= 0 && macros2.indexOf('kinda dangerous') >= 0, 'macros-v2 carries the WHY annotation (Dennis, Dec 11 2026)');
ok(macros2.indexOf('id="sblMacroConfirmToggle"') >= 0 && macros2.indexOf('onchange="setMacroConfirm(this.checked);"') >= 0, 'Macros tab carries the confirm setting switch wired to setMacroConfirm');
ok(macros2.indexOf('>Confirm before running a macro</label>') >= 0, 'setting switch is labelled "Confirm before running a macro"');
ok(keyboard2.indexOf('runMacro(macro);') >= 0, 'keyboard shortcuts route through runMacro');
ok(keyboard2.indexOf('sendGcode(macro.gcode)') < 0 && keyboard2.indexOf('executeJS(macro.javascript)') < 0, 'keyboard.js no longer executes macros directly');

const MB = '// --- SBL Macro Run Confirmation (macros-v2, v2.0.6, Dec 11 2026) BEGIN ---';
const ME = '// --- SBL Macro Run Confirmation (macros-v2, v2.0.6, Dec 11 2026) END ---';
const mbIdx = macros2.indexOf(MB), meIdx = macros2.indexOf(ME);
ok(mbIdx >= 0 && meIdx > mbIdx, 'macro-confirm block markers present in macros-v2');
const macroBlock = macros2.substring(mbIdx, meIdx + ME.length);

function makeMacroWorld(storedPref) {
  const store = {};
  if (storedPref !== undefined) { store.sblMacroConfirm = storedPref; }
  const localStorageStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); }
  };
  const toggleEl = { checked: false };
  const documentStub = { getElementById: function(id) { return id === 'sblMacroConfirmToggle' ? toggleEl : null; } };
  const calls = { sent: [], js: [], dialogs: [], toasts: 0, logs: 0 };
  const MetroStub = {
    dialog: { create: function(cfg) { calls.dialogs.push(cfg); } },
    toast: { create: function() { calls.toasts++; } }
  };
  const dollarStub = function(fn) { if (typeof fn === 'function') { fn(); } };
  const factory = new Function('localStorage', 'document', 'Metro', '$', 'printLog', 'sendGcode', 'executeJS',
    macroBlock + '\nreturn { runMacro: runMacro, setMacroConfirm: setMacroConfirm, isEnabled: function() { return macroConfirmEnabled; } };');
  const api = factory(localStorageStub, documentStub, MetroStub, dollarStub,
    function() { calls.logs++; },
    function(g) { calls.sent.push(g); },
    function(j) { calls.js.push(j); });
  return { api: api, calls: calls, store: store, toggleEl: toggleEl };
}
function dialogRun(cfg) { cfg.actions[1].onclick(); }
function dialogCancel(cfg) { cfg.actions[0].onclick(); }

const gMacro = { title: 'Park Position', codetype: 'gcode', gcode: 'G0 Z10\nG0 X0 Y0' };
const jMacro = { title: 'Probe Z', codetype: 'javascript', javascript: 'sendGcode("G38.2 Z-10");' };
const aMacro = { title: 'Boot Helper', codetype: 'javascript', javascript: 'var x = 1;', jsrunonstartup: true };

const mw = makeMacroWorld(undefined);
ok(mw.api.isEnabled() === true, 'macro confirm defaults ON (no stored pref)');
ok(mw.toggleEl.checked === true, 'default: Macros-tab switch shows ON');

mw.api.runMacro(gMacro);
ok(mw.calls.dialogs.length === 1 && mw.calls.sent.length === 0, 'gcode macro: confirmation dialog shown first, nothing sent');
ok(mw.calls.dialogs[0].content.indexOf("Run macro '") >= 0 && mw.calls.dialogs[0].content.indexOf('Park Position') >= 0, 'dialog asks "Run macro \'Park Position\'?"');
ok(mw.calls.dialogs[0].actions[0].caption === 'Cancel' && mw.calls.dialogs[0].actions[1].caption === 'Run', 'dialog offers Cancel / Run');
dialogCancel(mw.calls.dialogs[0]);
ok(mw.calls.sent.length === 0, 'Cancel: nothing is sent to the machine');
mw.api.runMacro(gMacro);
dialogRun(mw.calls.dialogs[1]);
ok(mw.calls.sent.length === 1 && mw.calls.sent[0] === gMacro.gcode, 'Run: the macro G-code is sent');

const mw2 = makeMacroWorld(undefined);
mw2.api.runMacro(jMacro);
ok(mw2.calls.dialogs.length === 1 && mw2.calls.js.length === 0, 'javascript macro: confirmation dialog shown first, nothing executed');
dialogCancel(mw2.calls.dialogs[0]);
ok(mw2.calls.js.length === 0, 'Cancel: javascript macro does not execute');
mw2.api.runMacro(jMacro);
dialogRun(mw2.calls.dialogs[1]);
ok(mw2.calls.js.length === 1 && mw2.calls.js[0] === jMacro.javascript, 'Run: the macro JavaScript executes');
mw2.api.runMacro(aMacro);
ok(mw2.calls.dialogs.length === 2 && mw2.calls.js.length === 1 && mw2.calls.toasts === 1, 'autorun macro: refused with toast, no dialog, no execution (behavior unchanged)');

const mw3 = makeMacroWorld(undefined);
mw3.api.setMacroConfirm(false);
ok(mw3.api.isEnabled() === false && mw3.store.sblMacroConfirm === 'off', 'turning the setting OFF persists to localStorage');
ok(mw3.toggleEl.checked === false, 'setting OFF: Macros-tab switch shows OFF');
mw3.api.runMacro(gMacro);
ok(mw3.calls.dialogs.length === 0 && mw3.calls.sent.length === 1, 'setting OFF: gcode macro runs immediately, no dialog');
mw3.api.runMacro(jMacro);
ok(mw3.calls.dialogs.length === 0 && mw3.calls.js.length === 1, 'setting OFF: javascript macro runs immediately, no dialog');
mw3.api.setMacroConfirm(true);
ok(mw3.api.isEnabled() === true && mw3.store.sblMacroConfirm === 'on', 'turning the setting back ON persists');

const mw4 = makeMacroWorld('off');
ok(mw4.api.isEnabled() === false && mw4.toggleEl.checked === false, 'stored pref OFF: gate starts OFF after relaunch');
mw4.api.runMacro(gMacro);
ok(mw4.calls.dialogs.length === 0 && mw4.calls.sent.length === 1, 'stored pref OFF: macros run immediately after relaunch');

'''

anchor = "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),"
if harness.count(anchor) != 1:
    print('FAIL harness: final setTimeout anchor not found exactly once')
    sys.exit(1)
harness = harness.replace(anchor, s_section + anchor)
(root/'harness-v2.5.js').write_text(harness, encoding='utf-8')
print('generated harness-v2.5.js')
print('ALL PATCHES APPLIED')
