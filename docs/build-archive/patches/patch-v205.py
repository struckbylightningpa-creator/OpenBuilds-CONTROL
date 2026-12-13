import pathlib, re, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

copy(src/'viewer-v5.js', src/'viewer-v6.js')
copy(src/'index-v21.js', src/'index-v22.js')
copy(src/'main-v11.js', src/'main-v12.js')
copy(src/'package-v2.4.json', src/'package-v2.5.json')
copy(root/'app-index-v26.html', root/'app-index-v27.html')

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

# ---------------- viewer-v6: the rendering toggle ----------------
toggle_block = r'''// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) BEGIN ---
// Dennis asked for a switch on the Viewer tab itself: "give me an option
// on the 3D view tab to turn off the rendering." The continuous render
// loop is what burdens a weak GPU / software-GL while cutting (see the
// viewer-v2..v5 notes). With rendering OFF, animate() returns before
// scheduling anything: zero requestAnimationFrame callbacks and zero
// renderer.render() calls until he turns it back on. Machine control,
// the DRO and job streaming never pass through the viewer and are
// completely unaffected. The preference persists in localStorage
// ('sbl3dRendering' = 'on'/'off'), the same mechanism this file already
// uses for 'unitsMode'; default is ON.
var viewerRenderingEnabled = true;
var viewerAnimLoopAlive = false;

function viewerRenderingInitFromStorage() {
  var stored = null;
  try {
    stored = localStorage.getItem('sbl3dRendering');
  } catch (viewerPrefErr) {
    stored = null;
  }
  viewerRenderingEnabled = (stored !== 'off');
  return viewerRenderingEnabled;
}

function viewerRenderingApplyUI() {
  var toggle = document.getElementById('sblRenderingToggle');
  if (toggle) {
    toggle.checked = viewerRenderingEnabled;
  }
  var area = document.getElementById('renderArea');
  if (area) {
    area.style.display = viewerRenderingEnabled ? '' : 'none';
  }
  var overlay = document.getElementById('overlayimg');
  if (overlay) {
    overlay.style.display = viewerRenderingEnabled ? '' : 'none';
  }
  var msg = document.getElementById('sblRenderingOffMsg');
  if (msg) {
    msg.style.display = viewerRenderingEnabled ? 'none' : '';
  }
}

function setViewerRendering(enabled) {
  viewerRenderingEnabled = !!enabled;
  try {
    localStorage.setItem('sbl3dRendering', viewerRenderingEnabled ? 'on' : 'off');
  } catch (viewerPrefErr) {}
  viewerRenderingApplyUI();
  if (viewerRenderingEnabled) {
    // Restart cleanly: re-fit first (the pane had zero size while
    // hidden), then re-enter the loop if it had stopped. The loaded
    // model never left the scene, so the view restores as it was --
    // no file reload, no app restart.
    fixRenderSize();
    if (!viewerAnimLoopAlive && typeof renderer !== 'undefined' && renderer && !pauseAnimation) {
      animate();
    }
    printLog("<span class='fg-darkCobalt'>[ 3D Viewer ] </span><span class='fg-green'>Rendering ON</span>")
  } else {
    printLog("<span class='fg-darkCobalt'>[ 3D Viewer ] </span><span class='fg-darkOrange'>Rendering OFF - the 3D view is paused to keep the computer responsive. Machine control and job streaming are unaffected.</span>")
  }
}

$(function() {
  viewerRenderingInitFromStorage();
  viewerRenderingApplyUI();
});
// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) END ---

'''

patch(src/'viewer-v6.js', [
    # insert the toggle block and gate animate()'s head in one replacement
    ("""function animate() {
  if (!pauseAnimation) {""",
     toggle_block + """function animate() {
  // SBL viewer-v6 (v2.0.5): rendering toggled OFF -> the loop stops here.
  // Nothing is rescheduled and nothing renders until setViewerRendering(true)
  // restarts the loop; see the toggle block above.
  if (!viewerRenderingEnabled) {
    viewerAnimLoopAlive = false;
    return;
  }
  viewerAnimLoopAlive = true;
  if (!pauseAnimation) {""", 1),
    # animate()'s tail: record loop death when paused so the toggle can restart it
    ("""    if (viewerTabActive) {
      renderer.render(scene, camera);
    }
  }
}""",
     """    if (viewerTabActive) {
      renderer.render(scene, camera);
    }
  } else {
    viewerAnimLoopAlive = false;
  }
}""", 1),
])

# ---------------- index-v22: tray menu branding ----------------
# Dennis (Dec 11 2026): the tray icon's right-click menu still said "Quit
# OpenBuilds CONTROL" -- "it's not OpenBuilds control anymore... just call
# it SBL control." Scope is the tray surface only: the quit item in the
# tray context menu (and the identical macOS dock entry), plus the tray
# balloon's title/content. Window title, header and log strings are NOT
# part of this rename.
patch(src/'index-v22.js', [
    ("'Quit OpenBuilds CONTROL (Disables all integration until started again)'",
     "'Quit SBL Control (Disables all integration until started again)'", 2),
    ('title: "OpenBuilds CONTROL Started",', 'title: "SBL Control Started",', 1),
    ('content: "OpenBuilds CONTROL has started successfully"',
     'content: "SBL Control has started successfully"', 1),
])

# ---------------- labels / package ----------------
patch(src/'package-v2.5.json', [('"version": "2.0.4"', '"version": "2.0.5"', 1)])
patch(src/'main-v12.js', [('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.4";',
                            'var SBL_BUILD_LABEL = "Struck By Lightning v2.0.5";', 1),
    # v2.0.5 item 3b (Dennis, Dec 11 2026): the splash "was not pausing"
    # on the logo at the end -- the 'ended' handler dismissed it the
    # instant the video finished. Hold the finished logo ~2 s before
    # the fade. Total stays bounded by the 10 s hard timeout
    # (6.08 s video + 2 s hold + 0.5 s fade < 10 s).
    ("    splashVideo.addEventListener('ended', dismissSplash);",
     """    splashVideo.addEventListener('ended', function() {
      // SBL (main-v12, v2.0.5, Dec 11 2026): hold the finished logo
      // ~2 s before fading -- Dennis reported the splash was not
      // pausing on the logo at the end of the animation.
      setTimeout(dismissSplash, 2000);
    });""", 1)])

# ---------------- app-index-v27: stamps + Viewer-pane toggle UI ----------------
patch(root/'app-index-v27.html', [
    ('title="Struck By Lightning build v2.0.4 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v2.0.5 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('>Struck By Lightning v2.0.4</span>', '>Struck By Lightning v2.0.5</span>', 1),
    ('                    <div id="renderArea"></div>',
     '''                    <div id="renderArea"></div>
                    <div id="sblRenderingOffMsg" style="display: none; padding: 20px;" class="fg-darkCobalt">3D Rendering is OFF - the view is paused to keep the computer responsive during a carve. Machine control and job streaming are unaffected. Turn it back on with the <b>3D Rendering</b> switch below.</div>''', 1),
    ('                      <button class="button dark" onclick="simSpeed();">',
     '''                      <span class="button dark" style="cursor: default;" title="Turn the 3D viewer rendering on or off. OFF stops the render loop completely, which keeps the computer responsive during a carve. Machine control is not affected."><input type="checkbox" id="sblRenderingToggle" checked onchange="setViewerRendering(this.checked);" style="vertical-align: middle;" /> <label for="sblRenderingToggle" style="vertical-align: middle; cursor: pointer;">3D Rendering</label></span>&nbsp;
                      <button class="button dark" onclick="simSpeed();">''', 1),
])

# ---------------- harness-v2.4.js: v2.3 + section R ----------------
harness = (root/'harness-v2.3.js').read_text(encoding='utf-8')
harness = harness.replace(
    "// harness-v2.3.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)",
    "// harness-v2.4.js — Restart Redesign (v2.0) + Duplicate-Job Guard (v2.0.1)\n// + R: 3D rendering toggle assertions (viewer-v6 / app-index-v27 / v2.0.5).", 1)
harness = harness.replace("// + Q: frontend dialog-scroll fix assertions (app-index-v25.html).",
    "// + Q: frontend dialog-scroll fix assertions (app-index-v25.html).\n// + R: frontend 3D rendering toggle (viewer-v6.js) exercised with stubbed\n//      browser globals, plus v2.0.5 stamp checks.", 1)
# v2.4 harness exercises the CURRENT backend source (index-v22), whose
# Restart-Redesign / coalescing / v2.0.2 blocks are byte-identical to v20's;
# v21 only appended the manual-resume block (covered by test-manual-v204.js)
# and v22 only renames tray strings outside those blocks.
harness = harness.replace("const SRC = path.join(__dirname, 'src', 'index-v20.js');",
    "const SRC = path.join(__dirname, 'src', 'index-v22.js');", 1)

r_section = r'''
// ---------------------------------------------------------------- R
section('R. 3D rendering toggle (viewer-v6 / app-index-v27, v2.0.5)');
const viewer6 = fs.readFileSync(path.join(__dirname, 'src', 'viewer-v6.js'), 'utf8');
const html27 = fs.readFileSync(path.join(__dirname, 'app-index-v27.html'), 'utf8');
const pkg25 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v2.5.json'), 'utf8'));
const main12 = fs.readFileSync(path.join(__dirname, 'src', 'main-v12.js'), 'utf8');
const index22 = fs.readFileSync(path.join(__dirname, 'src', 'index-v22.js'), 'utf8');

ok(index22.split('Quit SBL Control').length - 1 === 2, 'tray quit item renamed to "Quit SBL Control" (tray menu + dock menu)');
ok(index22.indexOf('Quit OpenBuilds CONTROL') < 0, 'no "Quit OpenBuilds CONTROL" remains in index-v22');
ok(index22.indexOf('title: "SBL Control Started"') >= 0 && index22.indexOf('content: "SBL Control has started successfully"') >= 0, 'tray balloon aligned to SBL Control');

ok(pkg25.version === '2.0.5', 'package-v2.5.json reports version 2.0.5');
ok(html27.indexOf('Struck By Lightning v2.0.5') >= 0 && html27.indexOf('build v2.0.5') >= 0, 'app-index-v27 header/title stamped v2.0.5');
ok(main12.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v2.0.5";') >= 0, 'main-v12 window-title label stamped v2.0.5');
ok(html27.indexOf('id="sblRenderingToggle"') >= 0, 'Viewer pane carries the rendering toggle control');
ok(html27.indexOf('onchange="setViewerRendering(this.checked);"') >= 0, 'toggle is wired to setViewerRendering');
ok(html27.indexOf('>3D Rendering</label>') >= 0, 'toggle is labelled "3D Rendering"');
ok(html27.indexOf('id="sblRenderingOffMsg"') >= 0, 'Viewer pane carries the rendering-off placeholder');
ok(html27.indexOf('id="sblRenderingToggle"') > html27.indexOf('id="tab-three"'), 'toggle lives inside the Viewer (tab-three) pane');

const TB = '// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) BEGIN ---';
const TE = '// --- SBL 3D Rendering Toggle (viewer-v6, v2.0.5, Dec 11 2026) END ---';
const tbIdx = viewer6.indexOf(TB), teIdx = viewer6.indexOf(TE);
ok(tbIdx >= 0 && teIdx > tbIdx, 'toggle block markers present in viewer-v6');
const toggleBlock = viewer6.substring(tbIdx, teIdx + TE.length);

const animIdx = viewer6.indexOf('function animate() {');
const gateIdx = viewer6.indexOf('if (!viewerRenderingEnabled)', animIdx);
const renderIdx = viewer6.indexOf('renderer.render(scene, camera)', animIdx);
ok(animIdx >= 0 && gateIdx > animIdx && renderIdx > gateIdx, 'animate() checks the toggle before any renderer.render() call');
ok(viewer6.indexOf('if (viewerTabActive)') >= 0, 'v4/v5 tab gating retained alongside the toggle');
ok(viewer6.indexOf("localStorage.getItem('sbl3dRendering')") >= 0, 'toggle preference is read from localStorage');

function makeToggleWorld(storedPref) {
  const store = {};
  if (storedPref !== undefined) { store.sbl3dRendering = storedPref; }
  const localStorageStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); }
  };
  function makeEl() { return { checked: false, style: {} }; }
  const els = {
    sblRenderingToggle: makeEl(),
    renderArea: makeEl(),
    overlayimg: makeEl(),
    sblRenderingOffMsg: makeEl()
  };
  const documentStub = { getElementById: function(id) { return els[id] || null; } };
  const calls = { fix: 0, animate: 0, log: 0 };
  const dollarStub = function(fn) { if (typeof fn === 'function') { fn(); } };
  const toggleFactory = new Function('localStorage', 'document', '$', 'printLog', 'fixRenderSize', 'animate', 'renderer', 'pauseAnimation',
    toggleBlock + '\nreturn { setViewerRendering: setViewerRendering, viewerRenderingInitFromStorage: viewerRenderingInitFromStorage, isEnabled: function() { return viewerRenderingEnabled; }, isLoopAlive: function() { return viewerAnimLoopAlive; } };');
  const api = toggleFactory(localStorageStub, documentStub, dollarStub,
    function() { calls.log++; },
    function() { calls.fix++; },
    function() { calls.animate++; },
    {}, false);
  return { api: api, els: els, store: store, calls: calls };
}

const w = makeToggleWorld(undefined);
ok(w.api.isEnabled() === true, 'default (no stored pref): rendering ON');
ok(w.els.sblRenderingToggle.checked === true, 'default: toggle shows ON');
ok(w.els.renderArea.style.display === '' && w.els.sblRenderingOffMsg.style.display === 'none', 'default: canvas visible, placeholder hidden');
w.api.setViewerRendering(false);
ok(w.api.isEnabled() === false && w.store.sbl3dRendering === 'off', 'OFF persists to localStorage');
ok(w.els.sblRenderingToggle.checked === false && w.els.renderArea.style.display === 'none' && w.els.sblRenderingOffMsg.style.display === '', 'OFF hides the canvas and shows the placeholder');
w.api.setViewerRendering(true);
ok(w.api.isEnabled() === true && w.store.sbl3dRendering === 'on', 'ON persists to localStorage');
ok(w.els.renderArea.style.display === '' && w.els.sblRenderingOffMsg.style.display === 'none', 'ON restores the canvas and hides the placeholder');
ok(w.calls.fix >= 1 && w.calls.animate >= 1, 'ON re-fits the renderer and restarts the render loop');

const w2 = makeToggleWorld('off');
ok(w2.api.isEnabled() === false, 'stored pref OFF: rendering starts OFF after relaunch');
ok(w2.els.renderArea.style.display === 'none' && w2.els.sblRenderingOffMsg.style.display === '', 'stored pref OFF: canvas starts hidden, placeholder shown');

'''

anchor = "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),"
if harness.count(anchor) != 1:
    print('FAIL harness: final setTimeout anchor not found exactly once')
    sys.exit(1)
harness = harness.replace(anchor, r_section + anchor)
(root/'harness-v2.4.js').write_text(harness, encoding='utf-8')
print('generated harness-v2.4.js')
print('ALL PATCHES APPLIED')
