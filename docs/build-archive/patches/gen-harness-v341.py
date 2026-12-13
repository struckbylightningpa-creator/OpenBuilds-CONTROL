#!/usr/bin/env python3
# gen-harness-v341.py -- generate harness-v3.4.1.js from
# harness-v3.4.0.js: blanket-retarget the current-build
# references (main-v40 -> main-v41, app-index-v56 ->
# app-index-v57, package-v3.4.0 -> package-v3.4.1,
# surfacing-v36 -> surfacing-v37), restamp section Y,
# update BH's label join + html equality join, restore
# BK's tool-sheet END marker read (it names the v3.4.0
# block in main, which keeps its historical marker),
# repoint BK's three byte-identity checks at the v36 ->
# v37 delta, update BD's caption check (the captions are
# HTML now) and BJ's two width checks (104px now), and
# append section BL (the v3.4.1 video fixes).
# Historical reads (surfacing-v35/v33, main-v36/v39-era
# markers, index-v32, app-index-v52-era bases) stay.
#
# Run: python3 gen-harness-v341.py   (from ~/workspace/openbuilds)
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


h = rd("harness-v3.4.0.js")

# -- blanket retargets -------------------------------------------------
h = rep(h, "main-v40", "main-v41", 22, "blanket: main-v40 -> main-v41")
h = rep(h, "app-index-v56", "app-index-v57", 18, "blanket: app-index-v56 -> app-index-v57")
h = rep(h, "package-v3.4.0", "package-v3.4.1", 2, "blanket: package-v3.4.0 -> package-v3.4.1")
h = rep(h, "surfacing-v36", "surfacing-v37", 36, "blanket: surfacing-v36 -> surfacing-v37")

# -- section Y restamps --------------------------------------------------
h = rep(h, "section('Y. v3.4.0 stamps — no stale labels');",
        "section('Y. v3.4.1 stamps — no stale labels');", 1, "Y: title")
h = rep(h, "ok(pkg31.version === '3.4.0', 'package-v3.4.1.json reports version 3.4.0');",
        "ok(pkg31.version === '3.4.1', 'package-v3.4.1.json reports version 3.4.1');", 1, "Y: package version")
h = rep(h, "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.4.0\";') >= 0, 'main-v41 window label stamped v3.4.0');",
        "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.4.1\";') >= 0, 'main-v41 window label stamped v3.4.1');", 1, "Y: main label")
h = rep(h, "ok(html30.indexOf('Struck By Lightning v3.4.0') >= 0 && html30.indexOf('build v3.4.0') >= 0, 'app-index-v57 header/title stamped v3.4.0');",
        "ok(html30.indexOf('Struck By Lightning v3.4.1') >= 0 && html30.indexOf('build v3.4.1') >= 0, 'app-index-v57 header/title stamped v3.4.1');", 1, "Y: html stamps")

# -- BH updates ------------------------------------------------------------
h = rep(h, "bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.4.0')",
        "bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.4.1')", 1, "BH: main base label")
h = rep(h, ".split('v3.2.0').join('v3.4.0'), 'v3.2.1 structure: app-index-v57 differs from v52 by the version stamps ONLY",
        ".split('v3.2.0').join('v3.4.1'), 'v3.2.1 structure: app-index-v57 differs from v52 by the version stamps ONLY", 1, "BH: html equality join")

# -- BK: restore the tool-sheet END marker read (the block
#    in main keeps its historical main-v40 marker), and
#    repoint the byte-identity checks at v36 -> v37.
h = rep(h, "(main-v41, v3.4.0, Dec 13 2026) END -----",
        "(main-v40, v3.4.0, Dec 13 2026) END -----", 1, "BK: END marker restored")
h = rep(
    h,
    r"""ok(bkSurf36.indexOf(bkSurf35.replace(/\n+$/, '')) === 0, 'additive only: surfacing-v37 begins with surfacing-v35 entire (the tool-sheet block is appended, nothing upstream moved)');""",
    r"""const bkSurf36Base = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v36.js'), 'utf8');
ok(bkFnSrc(bkSurf36, 'surfSlabTruePoints') === bkFnSrc(bkSurf36Base, 'surfSlabTruePoints') && bkFnSrc(bkSurf36, 'surfSlabDatumFrame') === bkFnSrc(bkSurf36Base, 'surfSlabDatumFrame'), 'byte-identity (v3.4.1): the compensation + datum math is byte-identical v36 -> v37 -- v3.4.1 touches presentation and the walk only');""",
    1,
    "BK: additive-only check becomes the v36 -> v37 math identity",
)
h = rep(
    h,
    r"""ok(bkFnSrc(bkSurf36, 'createSurfaceGcode') === bkFnSrc(bkSurf35, 'createSurfaceGcode') && bkFnSrc(bkSurf36, 'createSurfaceGcode').length > 1000, 'byte-identity: createSurfaceGcode is byte-identical v35 -> v36 (the G-code generator is untouched)');""",
    r"""ok(bkFnSrc(bkSurf36, 'createSurfaceGcode') === bkFnSrc(bkSurf36Base, 'createSurfaceGcode') && bkFnSrc(bkSurf36, 'createSurfaceGcode').length > 1000, 'byte-identity: createSurfaceGcode is byte-identical v36 -> v37 (the G-code generator is untouched)');""",
    1,
    "BK: generator identity v36 -> v37",
)
h = rep(
    h,
    r"""ok(bkFnSrc(bkSurf36, 'surfSlabTargetRect') === bkFnSrc(bkSurf35, 'surfSlabTargetRect'), 'byte-identity: the dimension-to geometry is byte-identical v35 -> v36');""",
    r"""ok(bkFnSrc(bkSurf36, 'surfSlabTargetRect') === bkFnSrc(bkSurf36Base, 'surfSlabTargetRect'), 'byte-identity: the dimension-to geometry is byte-identical v36 -> v37');""",
    1,
    "BK: dimension-to identity v36 -> v37",
)

# -- BD: the captions are HTML now -----------------------------------------
h = rep(
    h,
    r"""ok(bdSvgSrc.indexOf('Six capture points: the corners + the middle of each end</text>') >= 0 && bdSvgSrc.indexOf('type over one to fix it</text>') >= 0, 'captions: the capture caption wraps to two centred lines inside the 500-wide picture');""",
    r"""ok(bdSvgSrc.indexOf('Six capture points: the corners + the middle of each end</p>') >= 0 && bdSvgSrc.indexOf('type over one to fix it</p>') >= 0 && bdSvgSrc.indexOf('Six capture points: the corners + the middle of each end</text>') < 0, 'captions (v3.4.1): the caption lines ride UNDER the picture as ordinary HTML -- body size, wrapped, clear of the set boxes (inside the SVG they scaled with the picture and ballooned over the boxes)');""",
    1,
    "BD: caption check (HTML captions)",
)

# -- BJ: the 104px widths ----------------------------------------------------
h = rep(
    h,
    r"""ok((bjRows.split('width:96px').length - 1) === 18, 'video item 2: every review grid input is widened to 96px so values cannot clip (was 62px -- the video showed 19. cut off from 19.9)');""",
    r"""ok((bjRows.split('width:104px').length - 1) === 18, 'video item 2 (v3.4.1): every review grid input is widened to 104px so a 7-character value renders in full (was 96px -- the v3.4.0 video still clipped 19.875 / 16.982)');""",
    1,
    "BJ: review grid width 104px",
)
h = rep(
    h,
    r"""ok(bjSurf35.indexOf('width:84px') >= 0 && bjSurf35.indexOf('width:60px') < 0, 'video item 2: the diagram corner set boxes are widened too (84px, was 60px)');""",
    r"""ok(bjSurf35.indexOf('width:104px; font-size:13px; font-weight:bold') >= 0 && bjSurf35.indexOf('width:84px; font-weight:bold') < 0, 'video item 2 (v3.4.1): the diagram corner set boxes are widened too (104px, was 84px) -- 7-character values in full');""",
    1,
    "BJ: corner set box width 104px",
)

# -- section BL -----------------------------------------------------------
BL_JS = r'''
// ---------------------------------------------------------------- BL
section('BL. v3.4.1: THE VIDEO FIXES -- machine Save feedback + controller prefill, minimizable dialogs docked at the bottom (main-v41); capture layout, edge-walk tidy + continuous-jog safety (surfacing-v37)');
const blMain41 = fs.readFileSync(path.join(__dirname, 'src', 'main-v41.js'), 'utf8');
const blSurf37 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v37.js'), 'utf8');
const blSurf36 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v36.js'), 'utf8');
function blFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// ---- no cutting math moved ---------------------------------------------
ok(blFnSrc(blSurf37, 'createSurfaceGcode') === blFnSrc(blSurf36, 'createSurfaceGcode') && blFnSrc(blSurf37, 'createSurfaceGcode').length > 1000, 'no cutting math: createSurfaceGcode is byte-identical v36 -> v37');
ok(blFnSrc(blSurf37, 'createSlabFlattenGcode') === blFnSrc(blSurf36, 'createSlabFlattenGcode') && blFnSrc(blSurf37, 'createSlabFlattenGcode').length > 100, 'no cutting math: createSlabFlattenGcode is byte-identical v36 -> v37');
ok(['surfSlabTruePoints', 'surfSlabCorners', 'surfSlabOrderQuad', 'surfSlabInsetQuad', 'surfSlabDatumFrame', 'surfSlabTargetRect', 'surfSlabPlan', 'surfSlabQuad', 'surfSlabRegion'].every(function(n) { const a = blFnSrc(blSurf37, n), b = blFnSrc(blSurf36, n); return a.length > 0 && a === b; }), 'no cutting math: the compensation / dimension / plan functions are byte-identical v36 -> v37');
// ---- Item 1 statics -------------------------------------------------------
const blSaveSrc = blFnSrc(blMain41, 'sblMachineSaveFromDialog');
ok(blSaveSrc.indexOf('Saved - your machine is on record.') >= 0 && blSaveSrc.indexOf('closest(".dialog")') >= 0 && blSaveSrc.indexOf('Metro.dialog.close();') < 0, 'machine save: a verified save SPEAKS (the green Saved line) and closes THAT dialog by its own element -- the untargeted close is gone');
ok(blSaveSrc.indexOf('storage refused the write') >= 0, 'machine save: the storage-refused path keeps its red message (and no close is scheduled on it)');
const blOpenSrc = blFnSrc(blMain41, 'sblMachineOpen');
ok(blOpenSrc.indexOf('grblParams') >= 0 && blOpenSrc.indexOf('"$130"') >= 0 && blOpenSrc.indexOf('"$131"') >= 0 && blOpenSrc.indexOf('"$132"') >= 0 && blOpenSrc.indexOf("came from your controller's own settings") >= 0, 'machine prefill: empty travel fields are offered from the controller GRBL settings ($130/$131/$132), with the note saying where they came from');
// ---- Item 2 statics -------------------------------------------------------
ok(blMain41.indexOf('// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---') >= 0 && blFnSrc(blMain41, 'sblMinSet').length > 0 && blFnSrc(blMain41, 'sblMinDecorate').length > 0 && blFnSrc(blMain41, 'sblMinLayoutDock').length > 0, 'minimize: the central block and its machinery are present in main-v41');
ok(blFnSrc(blMain41, 'sblDragOnDown').indexOf('sbl-minimized') >= 0, 'minimize + drag: the drag handler refuses a minimized dialog (it is not draggable until restored)');
// ---- Item 2 functional: a fake-DOM world for the drag + minimize blocks ---
const blDragB = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----';
const blDragE = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------';
const blMinB = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---';
const blMinE = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) END -----';
const blDragBlock = blMain41.substring(blMain41.indexOf(blDragB), blMain41.indexOf(blDragE) + blDragE.length);
const blMinBlock = blMain41.substring(blMain41.indexOf(blMinB), blMain41.indexOf(blMinE) + blMinE.length);
ok(blDragBlock.length > 500 && blMinBlock.length > 500, 'minimize: both central blocks extracted for the sim');
function blMakeEl(tag, classes) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), children: [], parentNode: null, style: {}, __handlers: {},
    className: (classes || []).join(' '), textContent: '', title: '', value: '',
    appendChild: function(ch) { ch.parentNode = el; el.children.push(ch); return ch; },
    insertBefore: function(ch, ref) { ch.parentNode = el; const i = el.children.indexOf(ref); if (i < 0) { el.children.push(ch); } else { el.children.splice(i, 0, ch); } return ch; },
    addEventListener: function(t, fn) { (el.__handlers[t] = el.__handlers[t] || []).push(fn); },
    getBoundingClientRect: function() { return { left: parseFloat(el.style.left) || 100, top: parseFloat(el.style.top) || 80, width: el.offsetWidth, height: 200 }; }
  };
  el.classList = {
    contains: function(c) { return el.className.split(' ').indexOf(c) >= 0; },
    add: function(c) { if (!el.classList.contains(c)) { el.className = (el.className + ' ' + c).trim(); } },
    remove: function(c) { el.className = el.className.split(' ').filter(function(x) { return x && x !== c; }).join(' '); }
  };
  Object.defineProperty(el, 'offsetWidth', { get: function() { const w = parseInt(el.style.width, 10); return isNaN(w) ? 300 : w; } });
  return el;
}
function blMinWorld() {
  const listeners = {};
  const doc = {
    __dialogs: [],
    addEventListener: function(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    createElement: function(tag) { return blMakeEl(tag, []); },
    head: blMakeEl('head', []),
    documentElement: blMakeEl('html', []),
    body: blMakeEl('body', []),
    querySelectorAll: function(sel) { return sel === '.dialog' ? doc.__dialogs.slice() : []; },
    getElementById: function() { return null; }
  };
  const factory = new Function('document', 'window',
    blDragBlock + '\n' + blMinBlock + '\nreturn { dragDown: sblDragOnDown, dragState: function() { return sblDrag; }, minSet: sblMinSet, onClick: sblMinOnClick, decorate: sblMinDecorate, docked: function() { return sblDockedDialogs.slice(); } };');
  const api = factory(doc, { innerWidth: 1920, innerHeight: 1080 });
  return { api: api, doc: doc };
}
function blMakeDialog(w, titleText) {
  const dlg = blMakeEl('div', ['dialog', 'dark']);
  dlg.style.left = '120px'; dlg.style.top = '90px'; dlg.style.width = '560px';
  const title = blMakeEl('div', ['dialog-title']); title.textContent = titleText;
  const closer = blMakeEl('button', ['closer']);
  title.appendChild(closer);
  const content = blMakeEl('div', ['dialog-content']);
  const input = blMakeEl('input', []); input.value = '24'; content.appendChild(input);
  const actions = blMakeEl('div', ['dialog-actions']);
  dlg.appendChild(title); dlg.appendChild(content); dlg.appendChild(actions);
  w.doc.__dialogs.push(dlg);
  return { dlg: dlg, title: title, content: content, actions: actions, input: input };
}
const blW = blMinWorld();
const blA = blMakeDialog(blW, 'Wizard');
blW.api.decorate(blA.dlg);
ok(blA.title.children.length === 2 && !!blA.dlg.__sblMinBtn && blA.dlg.__sblMinBtn.textContent === '\u2013', 'minimize: decorating a dialog adds its button to the title bar, ahead of the closer');
blW.api.minSet(blA.dlg, true);
ok(blA.dlg.classList.contains('sbl-minimized') && blA.content.style.display === 'none' && blA.actions.style.display === 'none' && blA.title.style.display !== 'none', 'minimize: the dialog body hides -- the title bar stays');
ok(blA.dlg.style.bottom === '0px' && blA.dlg.style.top === 'auto' && blA.dlg.style.left === '8px' && blA.dlg.style.width === '264px', 'minimize: the title bar DOCKS at the bottom of the screen (Dennis\'s placement ruling)');
const blB = blMakeDialog(blW, 'Tools');
blW.api.decorate(blB.dlg);
blW.api.minSet(blB.dlg, true);
ok(blB.dlg.style.left === '280px' && blW.api.docked().length === 2, 'minimize: a second docked dialog sits beside the first -- no overlap');
blW.api.dragDown({ target: blA.title, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
ok(blW.api.dragState() === null, 'minimize + drag: a press on a DOCKED title bar starts no drag');
blW.api.onClick({ target: blA.title });
ok(!blA.dlg.classList.contains('sbl-minimized') && blA.dlg.style.left === '120px' && blA.dlg.style.top === '90px' && blA.dlg.style.width === '560px' && blA.content.style.display === '' && blA.input.value === '24', 'restore: clicking the docked title bar brings the dialog back at its place and size -- everything entered is untouched');
ok(blB.dlg.style.left === '8px' && blW.api.docked().length === 1, 'restore: the remaining docked dialog slides over to close the gap');
const blBtnA = blA.dlg.__sblMinBtn;
blBtnA.__handlers.click[0]({ stopPropagation: function() {} });
ok(blA.dlg.classList.contains('sbl-minimized'), 'minimize: the title-bar button minimizes');
blBtnA.__handlers.click[0]({ stopPropagation: function() {} });
ok(!blA.dlg.classList.contains('sbl-minimized'), 'restore: the button on the docked bar restores');
blW.api.dragDown({ target: blBtnA, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
ok(blW.api.dragState() === null, 'minimize + drag: a press on the minimize button never starts a drag');
blW.api.dragDown({ target: blA.title, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
ok(blW.api.dragState() !== null && blW.api.dragState().el === blA.dlg, 'drag: a plain title press still drags -- the v3.2.1 behavior is intact');
// ---- Item 1 functional: the machine dialog worlds -------------------------
const blMachB = '// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---';
const blMachE = '// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----';
const blMachBlock = blMain41.substring(blMain41.indexOf(blMachB), blMain41.indexOf(blMachE));
ok(blMachBlock.length > 1000, 'machine sim: the profile block extracted');
function blMachineWorld(store, grbl, corruptKey) {
  const fields = {};
  const doc = { getElementById: function(id) { if (!fields[id]) { fields[id] = { value: '', style: {}, innerHTML: '', className: '' }; } return fields[id]; }, activeElement: null };
  const dialogs = []; const timers = [];
  const metro = { dialog: { create: function(o) { dialogs.push(o); }, close: function(el) { metro.__closed = el; } } };
  const ls = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = (k === corruptKey) ? String(v) + 'X' : String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const factory = new Function('localStorage', 'document', 'Metro', 'grblParams', 'setTimeout',
    blMachBlock + '\nreturn { open: sblMachineOpen, saveDlg: sblMachineSaveFromDialog, load: sblMachineLoad };');
  const api = factory(ls, doc, metro, grbl, function(fn, ms) { timers.push({ fn: fn, ms: ms }); return timers.length; });
  return { api: api, fields: fields, doc: doc, dialogs: dialogs, timers: timers, metro: metro, store: store };
}
const blCtl = blMachineWorld({}, { $130: '800', $131: '750', $132: '150' }, null);
blCtl.api.open();
ok(blCtl.dialogs.length === 1 && blCtl.dialogs[0].content.indexOf("came from your controller's own settings") >= 0, 'prefill: with a controller connected and nothing on record, the dialog says the travels came from the controller');
ok(blCtl.dialogs[0].content.indexOf("id='sblMchTravelX' value='31.5'") >= 0 && blCtl.dialogs[0].content.indexOf("id='sblMchTravelY' value='29.53'") >= 0 && blCtl.dialogs[0].content.indexOf("id='sblMchTravelZ' value='5.91'") >= 0, 'prefill: $130/$131/$132 (800/750/150 mm) arrive as inches (31.5 / 29.53 / 5.91)');
const blNoCtl = blMachineWorld({}, undefined, null);
blNoCtl.api.open();
ok(blNoCtl.dialogs[0].content.indexOf("came from your controller") < 0 && blNoCtl.dialogs[0].content.indexOf("id='sblMchTravelX' value=''") >= 0, 'prefill: no controller settings on hand -- the fields open empty, as before, and no note is claimed');
const blHaveProf = blMachineWorld({ sblMachineProfile: JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' }) }, { $130: '800', $131: '750', $132: '150' }, null);
blHaveProf.api.open();
ok(blHaveProf.dialogs[0].content.indexOf("id='sblMchTravelX' value='24'") >= 0 && blHaveProf.dialogs[0].content.indexOf("came from your controller") < 0, 'prefill: a profile on record wins -- the controller numbers never overwrite his saved travels');
const blSaveW = blMachineWorld({}, undefined, null);
blSaveW.api.open();
blSaveW.doc.getElementById('sblMchTravelX').value = '24'; blSaveW.doc.getElementById('sblMchTravelY').value = '36'; blSaveW.doc.getElementById('sblMchTravelZ').value = '5';
blSaveW.doc.getElementById('sblMchCutter').value = 'dewalt-611'; blSaveW.doc.getElementById('sblMchDrive').value = 'belt';
const blFakeDlg = { iam: 'the machine dialog' };
blSaveW.doc.getElementById('sblMchMsg').closest = function() { return blFakeDlg; };
blSaveW.api.saveDlg();
ok(blSaveW.fields['sblMchMsg'].innerHTML.indexOf('Saved - your machine is on record.') >= 0 && blSaveW.fields['sblMchMsg'].className === 'fg-green', 'save feedback: a verified save shows the green Saved line on the dialog itself');
const blSavedProf = blSaveW.api.load();
ok(!!blSavedProf && Math.abs(blSavedProf.travelX - 609.6) < 0.001 && blSaveW.timers.length === 1 && blSaveW.timers[0].ms === 1200, 'save feedback: the profile is stored and the close is scheduled a moment later (so the confirmation is seen)');
blSaveW.timers[0].fn();
ok(blSaveW.metro.__closed === blFakeDlg, 'save feedback: the close targets THAT dialog, by its own element');
const blFailW = blMachineWorld({}, undefined, 'sblMachineProfile');
blFailW.api.open();
blFailW.doc.getElementById('sblMchTravelX').value = '24'; blFailW.doc.getElementById('sblMchTravelY').value = '36'; blFailW.doc.getElementById('sblMchTravelZ').value = '5';
blFailW.doc.getElementById('sblMchCutter').value = 'dewalt-611'; blFailW.doc.getElementById('sblMchDrive').value = 'belt';
blFailW.api.saveDlg();
ok(blFailW.fields['sblMchMsg'].innerHTML.indexOf('could not be saved') >= 0 && blFailW.fields['sblMchMsg'].className !== 'fg-green' && blFailW.timers.length === 0, 'save feedback: storage refused -- the red message stays, the dialog stays open, no close is scheduled');
// ---- Item 4 functional: an edge Set forces continuous jog off --------------
const blGuideBody = ['surfSlabGuideSet', 'surfJogContinuousOn', 'surfJogSetContinuous', 'surfJogTravelStop'].map(function(n) { return blFnSrc(blSurf37, n); }).join('\n');
const blStepsAt = blSurf37.indexOf('var surfSlabGuideSteps = [');
const blStepsSrc = blSurf37.substring(blStepsAt, blSurf37.indexOf('];', blStepsAt) + 2);
ok(blGuideBody.length > 500 && blStepsSrc.indexOf('surfSlabGuideSteps') >= 0, 'walk sim: the guide + jog functions extracted');
function blGuideWorld() {
  const store = {};
  const mainToggle = { checked: true };
  const doc = { getElementById: function(id) { return id === 'jogTypeContinuous' ? mainToggle : {}; }, activeElement: null };
  const ls = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  let cancels = 0;
  const factory = new Function('document', 'localStorage', 'surfMeasureConnected', 'surfJobRunning', 'surfStatus', 'surfSlabRender', 'surfSlabMsg', 'cancelJog',
    'var surfSlabGuideStep = 1; var surfSlabGuideEdges = { xMax: null, xMin: null, yMin: null, yMax: null }; var surfSlabCornerEdits = {}; var allowContinuousJog = true; var surfJogContRunning = true; var continuousJogRunning = true; var surfJogHoldTimer = null;\n' +
    blStepsSrc + '\n' + blGuideBody +
    '\nreturn { set: surfSlabGuideSet, step: function() { return surfSlabGuideStep; }, contOn: function() { return allowContinuousJog; }, contRunning: function() { return surfJogContRunning; }, edges: function() { return surfSlabGuideEdges; } };');
  const api = factory(doc, ls,
    function() { return true; }, function() { return false; },
    function() { return { machine: { position: { work: { x: 520.7, y: 200, z: 30 } } } }; },
    function() {}, function() {}, function() { cancels++; });
  return { api: api, store: store, mainToggle: mainToggle, cancels: function() { return cancels; } };
}
const blG = blGuideWorld();
blG.api.set();
ok(blG.api.step() === 2 && blG.api.edges().xMax === 520.7, 'walk: the Set still lands the reading and advances to the next edge');
ok(blG.api.contOn() === false && blG.mainToggle.checked === false && blG.store['continuousJog'] === 'false', 'walk safety: the Set forced continuous jog OFF -- the mode flag, the main toggle and the stored mode all clear');
ok(blG.cancels() === 1 && blG.api.contRunning() === false, 'walk safety: any continuous travel still running was stopped (the jog cancel fired)');
ok(blFnSrc(blSurf37, 'surfSlabGuideSet').indexOf('surfJogSetContinuous("slab", false)') >= 0, 'walk safety: the force-off rides in the Set itself');
// ---- Items 3 + 4a functional: the wizard sim (mkBjSim from section BJ) -----
const blS = mkBjSim(blSurf37, {}, false);
bjSetupGuide(blS);
const blSvg0 = blS.api.svgPoints();
ok(blSvg0.indexOf("id='surfSlabCircleZ'") >= 0, 'capture: before the walk, the circle-side Z entry rides beside the active point');
ok(blSvg0.indexOf('Six capture points: the corners + the middle of each end</p>') >= 0 && blSvg0.indexOf('Six capture points: the corners + the middle of each end</text>') < 0, 'layout: the caption lines are HTML under the picture -- body size, wrapped, clear of the set boxes');
ok(blSvg0.indexOf('max-width:680px') >= 0, 'layout: the capture picture is capped at 680px wide -- diagram + right rail fit the viewport at 1920x1080 and 1366x768');
ok(blSvg0.indexOf('width:104px') >= 0, 'layout: the corner set boxes render at 104px');
blS.api.guideStart();
const blSvgW = blS.api.svgPoints();
ok(blSvgW.indexOf("id='surfSlabCircleZ'") < 0 && blSvgW.indexOf("data-guide-active='xMax'") >= 0, 'walk tidy: while the walk runs, the Z entry is closed -- the diagram belongs to the walk');
blS.api.setPoints([{ x: 505.46, y: -12.7, z: 25 }, { x: 254, y: -12.7, z: 20 }, { x: -12.7, y: -12.7, z: 25 }, { x: 508, y: 330.2, z: 25 }, { x: 254, y: 330.2, z: 20 }, { x: -12.7, y: 330.2, z: 25 }]);
blS.api.setUnits('in');
const blRows = blS.api.rows();
ok((blRows.split('width:104px').length - 1) === 18 && blRows.indexOf("value='19.9'") >= 0, 'layout: the review grid inputs are 104px too -- and 19.9 renders in full');
delete global.laststatus;
'''

anchor = "\ndelete global.laststatus;\n\nsetTimeout(function() {"
idx = h.rfind(anchor)
if idx < 0:
    print("FAIL: tail anchor not found")
    sys.exit(1)
h = h[:idx] + "\n" + BL_JS + h[idx:]
print("ok: section BL inserted before the final tail")

wr("harness-v3.4.1.js", h)
print("wrote harness-v3.4.1.js")
