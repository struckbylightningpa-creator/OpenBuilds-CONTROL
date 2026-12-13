#!/usr/bin/env python3
# Generates harness-v3.2.1.js from harness-v3.2.0.js: retargets
# the current-file reads to the v3.2.1 set (main-v37,
# app-index-v53, package-v3.2.1, surfacing-v33), restamps
# section Y, restores the historical reads inside sections BA,
# BF and BG (those sections are the previous builds' own
# records and must keep reading THEIR generations), updates
# the one BA expectation Item 4 deliberately changes (a loaded
# complete set now asks the same-slab question instead of
# going straight to the review -- Dennis's ruling, Dec 13
# 2026), and appends section BH with the v3.2.1 checks.
import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root / 'harness-v3.2.0.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.2.1 file set. index-v32 is NOT
# in this build (the server is untouched), so nothing
# index-related moves.
rep('main-v36', 'main-v37', 15)
rep('app-index-v52', 'app-index-v53', 15)
rep('package-v3.2.0', 'package-v3.2.1', 2)
rep('surfacing-v32', 'surfacing-v33', 23)

# Section Y stamps -> 3.2.1 (same shape as every bump). The
# file reads themselves were retargeted by the blankets.
rep("section('Y. v3.2.0 stamps",
    "section('Y. v3.2.1 stamps", 1)
rep("ok(pkg31.version === '3.2.0', 'package-v3.2.1.json reports version 3.2.0');",
    "ok(pkg31.version === '3.2.1', 'package-v3.2.1.json reports version 3.2.1');", 1)
rep("ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.2.0\";') >= 0, 'main-v37 window label stamped v3.2.0');",
    "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.2.1\";') >= 0, 'main-v37 window label stamped v3.2.1');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.2.0') >= 0 && html30.indexOf('build v3.2.0') >= 0, 'app-index-v53 header/title stamped v3.2.0');",
    "ok(html30.indexOf('Struck By Lightning v3.2.1') >= 0 && html30.indexOf('build v3.2.1') >= 0, 'app-index-v53 header/title stamped v3.2.1');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.18') < 0 && html30.indexOf('build v3.1.18') < 0 && main15.indexOf('Struck By Lightning v3.1.18') < 0, 'no stale v3.1.18 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.2.0') < 0 && html30.indexOf('build v3.2.0') < 0 && main15.indexOf('Struck By Lightning v3.2.0') < 0, 'no stale v3.2.0 user-visible labels (the v2.0.3 lesson)');", 1)

# BG fixups: section BG is the v3.2.0 build's own record -- it
# compares the v3.1.18 and v3.2.0 generations and must keep
# reading THOSE files, not the retargeted current set.
rep("const bgMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v37.js'), 'utf8');",
    "const bgMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8');", 1)
rep("const bgHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v53.html'), 'utf8');",
    "const bgHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v52.html'), 'utf8');", 1)
rep("const bgHtmlStamped = bgHtmlOld.split('app-index-v51').join('app-index-v53').split('main-v35 fires').join('main-v37 fires').split('v3.1.18').join('v3.2.0');",
    "const bgHtmlStamped = bgHtmlOld.split('app-index-v51').join('app-index-v52').split('main-v35 fires').join('main-v36 fires').split('v3.1.18').join('v3.2.0');", 1)
rep("(main-v37 shows it on the server's sblUpdState",
    "(main-v36 shows it on the server's sblUpdState", 1)
rep("ok(!fs.existsSync(path.join(__dirname, 'src', 'surfacing-v33.js')), 'surfacing: no v33 -- the G-code generator is untouched by this build');",
    "ok(fs.existsSync(path.join(__dirname, 'src', 'surfacing-v33.js')), 'surfacing: v33 is the v3.2.1 wizard file (Items 3-5 live there) -- its G-code generator is byte-identical to v32 (BH proves it)');", 1)

# BB fixup: the recenter census. Item 4 adds a sixth slab
# render branch (the same-slab question), and it calls
# surfDialogRecenter exactly like every other branch -- the
# rule the check guards -- so the slab count moves 5 -> 6.
rep("countIn(surf21, 'surfDialogRecenter(\"surfSlabBody\")') === 5",
    "countIn(surf21, 'surfDialogRecenter(\"surfSlabBody\")') === 6", 1)

# BE fixup: the linger growth window measures the CURRENT
# main against the v3.1.16 generation -- a v3.1.17 record
# that only holds while the current main IS that build's
# descendant by the splash change alone. Pin it to its own
# generation (main-v36); v3.2.1's growth is BH's to judge.
rep("ok(main15.length > main33be.length && main15.length - main33be.length < 2500, 'linger: main-v37 grew by the splash change only');",
    "ok(fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8').length > main33be.length && fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8').length - main33be.length < 2500, 'linger: main-v36 (the v3.1.17 generation) grew by the splash change only -- BE reads its own generation');", 1)

# BA fixup: the loaded-set expectation Item 4 replaces. The
# v3.1.14 rule (a loaded set goes straight to the review) is
# superseded for a COMPLETE set by Dennis's Dec 13 2026
# ruling: it asks the same-slab question first.
rep("ok(baL.slabBody().indexOf('All six heights captured') >= 0 && baL.slabBody().indexOf('Check the corners') < 0, 'corners confirm: a loaded set goes straight to the review -- the gate fires on a landing, not on a load');",
    "ok(baL.slabBody().indexOf('Is this the same slab?') >= 0 && baL.slabBody().indexOf('All six heights captured') < 0, 'same slab (v3.2.1 Item 4): a loaded COMPLETE set asks before the review -- Dennis\\'s ruling supersedes the v3.1.14 straight-to-review load');", 1)

# ---------------------------------------------------------------- BH
BH = r'''
// ---------------------------------------------------------------- BH
section('BH. v3.2.1: STARTUP WIZARD JUMP + DRAGGABLE DIALOGS (main-v37) -- REVIEW DIAGRAM, SAME-SLAB QUESTION, SET-POSITION LABELS (surfacing-v33)');
const bhMain36 = fs.readFileSync(path.join(__dirname, 'src', 'main-v36.js'), 'utf8');
const bhSurf33 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v33.js'), 'utf8');
const bhSurf32 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v32.js'), 'utf8');
function bhFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
function bhCount(hay, needle) { return hay.split(needle).length - 1; }
// -- structure: main-v37 is main-v36 (label swapped) + the two
// appended blocks; app-index-v53 is v52 with stamps only; the
// server file is byte-identical to the deployed v3.2.0 one.
const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.2.1');
ok(main15.indexOf(bhMainBase) === 0, 'v3.2.1 structure: main-v37 is main-v36 with the v3.2.1 label, plus additions at the end only');
const bhMainTail = main15.substring(bhMainBase.length);
const BH_JB = '// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) BEGIN ---';
const BH_JE = '// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) END -----';
const BH_DB = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----';
const BH_DE = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------';
ok(bhMainTail.indexOf(BH_JB) >= 0 && bhMainTail.indexOf(BH_JE) > bhMainTail.indexOf(BH_JB), 'startup jump: its marked block is in the appended tail');
ok(bhMainTail.indexOf(BH_DB) >= 0 && bhMainTail.indexOf(BH_DE) > bhMainTail.indexOf(BH_DB), 'draggable dialogs: its marked block is in the appended tail');
const bhJumpBlock = bhMainTail.substring(bhMainTail.indexOf(BH_JB), bhMainTail.indexOf(BH_JE) + BH_JE.length);
const bhDragBlock = bhMainTail.substring(bhMainTail.indexOf(BH_DB), bhMainTail.indexOf(BH_DE) + BH_DE.length);
ok(bhJumpBlock.indexOf('populateSurfaceToolForm') >= 0 && bhJumpBlock.indexOf('resumePromptDismissed') >= 0 && bhJumpBlock.indexOf('resumePromptShown') >= 0 && bhJumpBlock.indexOf('connectionStatus') >= 0, 'startup jump: fires the normal wizard entry, defers to the recovery-prompt state, and watches the job state');
ok(bhDragBlock.indexOf('dialog-title') >= 0 && bhDragBlock.indexOf('sblDragClamp') >= 0 && bhDragBlock.indexOf('addEventListener') >= 0 && bhDragBlock.indexOf('surfacingDialog') < 0, 'draggable dialogs: one central delegated title-bar handler with clamping -- no per-dialog hacks');
const bhHtml52 = fs.readFileSync(path.join(__dirname, 'app-index-v52.html'), 'utf8');
ok(html30 === bhHtml52.split('app-index-v52').join('app-index-v53').split('main-v36 fires').join('main-v37 fires').split('v3.2.0').join('v3.2.1'), 'v3.2.1 structure: app-index-v53 differs from v52 by the version stamps ONLY');
ok(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'))).digest('hex').indexOf('f6f6db49') === 0, 'v3.2.1 structure: index-v32.js is byte-identical to the deployed v3.2.0 server -- untouched by this build');
// -- surfacing-v33 statics: the generator and the territory /
// dimension math are byte-identical to v32; Items 3-5 are
// present in the render / diagram code only.
ok(bhFnSrc(bhSurf33, 'createSurfaceGcode') === bhFnSrc(bhSurf32, 'createSurfaceGcode'), 'surfacing-v33: the G-code generator function is BYTE-IDENTICAL to v32 -- no pass math changed');
ok(bhFnSrc(bhSurf33, 'surfSlabQuad') === bhFnSrc(bhSurf32, 'surfSlabQuad') && bhFnSrc(bhSurf33, 'surfSlabCorners') === bhFnSrc(bhSurf32, 'surfSlabCorners') && bhFnSrc(bhSurf33, 'surfSlabRegion') === bhFnSrc(bhSurf32, 'surfSlabRegion') && bhFnSrc(bhSurf33, 'surfSlabInsetQuad') === bhFnSrc(bhSurf32, 'surfSlabInsetQuad'), 'surfacing-v33: the territory / dimension math (quad, corners, region, inset) is byte-identical to v32');
const bhRender33 = bhFnSrc(bhSurf33, 'surfSlabRender');
const bhRevAt = bhRender33.indexOf('All six heights captured');
const bhRevSeg = bhRender33.substring(bhRevAt, bhRender33.indexOf('surfSlabRows()', bhRevAt));
ok(bhRevSeg.indexOf('surfSlabSvgPoints()') >= 0, 'item 3: the REVIEW branch renders the capture diagram above the editable grid');
ok(bhSurf33.indexOf('Is this the same slab?') >= 0 && bhSurf33.indexOf('function surfSlabSameSlab(') >= 0 && bhSurf33.indexOf('function surfSlabDifferentSlab(') >= 0, 'item 4: the same-slab question and both of its answers exist');
ok(bhFnSrc(bhSurf33, 'surfSlabOpen').indexOf('surfSlabRestoredSet = surfSlabPoints.length >= 6') >= 0, 'item 4: wizard open arms the question only for a COMPLETE restored set');
const bhSvg33 = bhFnSrc(bhSurf33, 'surfSlabSvgPoints');
ok(bhSvg33.indexOf('</b> set: <input') >= 0 && bhSvg33.indexOf('Corner X/Y set positions') >= 0, 'item 5: the corner boxes read as SET positions in the capture diagram');
ok(bhFnSrc(bhSurf33, 'surfSlabSvgQuad').indexOf("font-size='15' font-weight='bold'") >= 0, 'item 5: the quadrilateral outside labels are enlarged to match');

// -- Item 1 functional: the jump block, driven against stub
// worlds (splash element, dialog list, status, prompt flags).
function bhJumpWorld(o) {
  const doc = {
    getElementById: function(id) { return id === 'splash' ? o.splash : null; },
    querySelectorAll: function(sel) { return sel === '.dialog' ? o.dialogs : []; }
  };
  const timers = [];
  global.laststatus = o.status;
  global.resumePromptShown = !!o.shown;
  global.resumePromptDismissed = !!o.dismissed;
  if (o.wizard === 'missing') { delete global.populateSurfaceToolForm; }
  else { global.populateSurfaceToolForm = o.wizard; }
  global.printLog = function() {};
  const factory = new Function('document', 'window', 'setTimeout',
    bhJumpBlock + '\nreturn { poll: sblStartJumpPoll, state: function() { return sblStartJumpState; } };');
  return factory(doc, {}, function(fn, ms) { timers.push(fn); return timers.length; });
}
function bhCounter() { let n = 0; return { fn: function() { n++; }, n: function() { return n; } }; }
const bhRealNow = Date.now;
let bhNow = 1700000000000;
Date.now = function() { return bhNow; };
try {
  const bhCleanStatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] } };
  const cA = bhCounter();
  const wA = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: bhCleanStatus, wizard: cA.fn });
  wA.poll();
  ok(cA.n() === 1 && wA.state() === 'fired', 'jump (a): a clean start fires the wizard entry exactly once');
  wA.poll();
  ok(cA.n() === 1, 'jump (a): later polls never fire it again');
  const cB = bhCounter();
  const splashB = { style: { display: '' } };
  const wB = bhJumpWorld({ splash: splashB, dialogs: [], status: bhCleanStatus, wizard: cB.fn });
  wB.poll();
  ok(cB.n() === 0, 'jump (b): while the splash is up, no jump');
  splashB.style.display = 'none';
  wB.poll();
  ok(cB.n() === 1, 'jump (b): once the splash is gone, the jump fires');
  const candStatus = { comms: { connectionStatus: 2, resumeRecovery: { fileName: 'banked.gcode' }, resumeRecoveryList: [{ fileName: 'banked.gcode' }] } };
  const cC = bhCounter();
  const dlgC = [{ style: {} }];
  const wC = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: dlgC, status: candStatus, shown: true, wizard: cC.fn });
  wC.poll();
  ok(cC.n() === 0, 'jump (c): the recovery prompt on screen pre-empts the jump');
  dlgC.length = 0;
  wC.poll();
  ok(cC.n() === 1, 'jump (c): after the prompt is handled (Keep it), the jump lands in the wizard');
  const cD = bhCounter();
  const wD = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: candStatus, shown: true, dismissed: true, wizard: cD.fn });
  wD.poll();
  ok(cD.n() === 1, 'jump (d): a dismissed recovery prompt lets the jump fire');
  const cE = bhCounter();
  const wE = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: candStatus, wizard: cE.fn });
  wE.poll();
  ok(cE.n() === 0, 'jump (e): a due-but-unshown recovery prompt holds the jump');
  bhNow += 13000;
  wE.poll();
  ok(cE.n() === 1, 'jump (e): after the grace period the jump proceeds -- the prompt machinery itself is untouched');
  bhNow = 1700000000000;
  const cF = bhCounter();
  const jobStatus = { comms: { connectionStatus: 3, resumeRecovery: null, resumeRecoveryList: [] } };
  const wF = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: jobStatus, wizard: cF.fn });
  wF.poll();
  ok(cF.n() === 0 && wF.state() === 'down', 'jump (f): a job running stands the jump down for this run');
  jobStatus.comms.connectionStatus = 2;
  wF.poll();
  ok(cF.n() === 0, 'jump (f): the stand-down is permanent -- no late jump after the job');
  const cG = bhCounter();
  const wG = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: { comms: { connectionStatus: 4, resumeRecovery: null, resumeRecoveryList: [] } }, wizard: cG.fn });
  wG.poll();
  ok(cG.n() === 0 && wG.state() === 'down', 'jump (g): a paused job stands the jump down too');
  let bhThrew = false;
  const wH = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: bhCleanStatus, wizard: 'missing' });
  try { wH.poll(); } catch (bhErrH) { bhThrew = true; }
  ok(!bhThrew && wH.state() === 'fired', 'jump (h): wizard entry unavailable -- no crash, the main screen stands (graceful fallback)');
  bhThrew = false;
  const wI = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: bhCleanStatus, wizard: function() { throw new Error('boom'); } });
  try { wI.poll(); } catch (bhErrI) { bhThrew = true; }
  ok(!bhThrew && wI.state() === 'fired', 'jump (i): a wizard entry that throws is caught -- the main screen stands');
  const cJ = bhCounter();
  const wJ = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: undefined, wizard: cJ.fn });
  wJ.poll();
  ok(cJ.n() === 0 && wJ.state() === 'waiting', 'jump (j): no status yet -- the jump waits');
  global.laststatus = bhCleanStatus;
  wJ.poll();
  ok(cJ.n() === 1, 'jump (j): once status flows, the jump fires');
  const cK = bhCounter();
  const dlgK = [{ style: {} }];
  const wK = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: dlgK, status: bhCleanStatus, wizard: cK.fn });
  wK.poll();
  ok(cK.n() === 0, 'jump (k): any open dialog holds the jump');
  dlgK.length = 0;
  wK.poll();
  ok(cK.n() === 1, 'jump (k): once the screen is clear, the jump fires');
} finally {
  Date.now = bhRealNow;
}
delete global.laststatus;
delete global.populateSurfaceToolForm;
delete global.resumePromptShown;
delete global.resumePromptDismissed;
delete global.printLog;

// -- Item 2 functional: the drag block against stub elements.
function bhEl(classes, tag, parent, rect) {
  return {
    classList: { contains: function(c) { return classes.indexOf(c) >= 0; } },
    tagName: tag || 'DIV',
    parentNode: parent || null,
    style: {},
    offsetWidth: rect ? rect.w : 0,
    offsetHeight: rect ? rect.h : 0,
    getBoundingClientRect: rect ? function() { return { left: rect.l, top: rect.t, width: rect.w, height: rect.h }; } : undefined
  };
}
const bhListeners = {};
const bhDragDoc = {
  addEventListener: function(t, fn) { bhListeners[t] = fn; },
  createElement: function() { return { textContent: '' }; },
  head: { appendChild: function() {} },
  documentElement: { appendChild: function() {} }
};
const bhDragFactory = new Function('document', 'window', bhDragBlock + '\nreturn { clamp: sblDragClamp, titleOf: sblDragTitleOf, drag: function() { return sblDrag; } };');
const bhDrag = bhDragFactory(bhDragDoc, { innerWidth: 1920, innerHeight: 1080 });
const bhDlg = bhEl(['dialog'], 'DIV', null, { l: 100, t: 50, w: 480, h: 300 });
const bhTitle = bhEl(['dialog-title'], 'DIV', bhDlg);
const bhTitleKid = bhEl([], 'SPAN', bhTitle);
const bhContent = bhEl(['dialog-content'], 'DIV', bhDlg);
ok(bhDrag.titleOf(bhTitleKid) === bhTitle, 'drag: a press on the title (or its contents) finds the title bar');
ok(bhDrag.titleOf(bhContent) === null, 'drag: a press in the dialog content is not a title press');
const bhC1 = bhDrag.clamp(100, 100, 480, 300, 1920, 1080);
ok(bhC1.left === 100 && bhC1.top === 100, 'drag clamp: an in-viewport position passes through unchanged');
ok(bhDrag.clamp(5000, 100, 480, 300, 1920, 1080).left === 1856, 'drag clamp: the right edge keeps 64px on screen');
ok(bhDrag.clamp(-5000, 100, 480, 300, 1920, 1080).left === -416, 'drag clamp: the left edge keeps 64px on screen');
ok(bhDrag.clamp(100, -50, 480, 300, 1920, 1080).top === 0, 'drag clamp: the title can never go above the top edge');
ok(bhDrag.clamp(100, 5000, 480, 300, 1920, 1080).top === 1016, 'drag clamp: the bottom keeps 64px on screen');
function bhEv(x, y, target, btn) { return { target: target, clientX: x, clientY: y, button: btn || 0, preventDefault: function() {} }; }
bhListeners.pointerdown(bhEv(150, 75, bhTitleKid));
ok(bhDlg.style.left === '100px' && bhDlg.style.top === '50px', 'drag: the press pins the dialog at its current position');
bhListeners.pointermove(bhEv(400, 300, bhTitleKid));
ok(bhDlg.style.left === '350px' && bhDlg.style.top === '275px', 'drag: the dialog follows the pointer by the grab offset');
bhListeners.pointermove(bhEv(5000, 5000, bhTitleKid));
ok(bhDlg.style.left === '1856px' && bhDlg.style.top === '1016px', 'drag: a fling to the corner clamps at the viewport edges');
ok(!('width' in bhDlg.style) && !('height' in bhDlg.style), 'drag: width/height are never written -- the fit-content sizing is untouched');
bhListeners.pointerup(bhEv(5000, 5000, bhTitleKid));
bhListeners.pointermove(bhEv(600, 600, bhTitleKid));
ok(bhDlg.style.left === '1856px' && bhDlg.style.top === '1016px', 'drag: after release the dialog stays where it was dropped');
const bhDlg2 = bhEl(['dialog'], 'DIV', null, { l: 10, t: 10, w: 300, h: 200 });
const bhTitle2 = bhEl(['dialog-title'], 'DIV', bhDlg2);
const bhContent2 = bhEl(['dialog-content'], 'DIV', bhDlg2);
bhListeners.pointerdown(bhEv(20, 20, bhContent2));
ok(bhDrag.drag() === null, 'drag: a press in the dialog content starts no drag (controls keep their presses)');
bhListeners.pointerdown(bhEv(20, 20, bhEl([], 'BUTTON', bhTitle2)));
ok(bhDrag.drag() === null, 'drag: a press on a control inside the title starts no drag');
bhListeners.pointerdown(bhEv(20, 20, bhTitle2, 2));
ok(bhDrag.drag() === null, 'drag: a right-button press starts no drag');

// -- Items 3-5 functional: the wizard sim (BC's world, with
// the Item 4 state declared and the two answers exposed).
function mkBhSim(srcText, store, dropWrites) {
  const fields = {
    '#surfaceUnits': 'mm', '#surfaceDiameter': '12.7', '#surfaceStepover': '40', '#surfaceFeedrate': '2500',
    '#surfaceRPM': '18000', '#surfaceX': '610', '#surfaceY': '610', '#surfaceDirection': 'y',
    '#surfaceDepth': '2', '#surfaceFinalDepth': '4', '#surfaceCupMode': 'flat', '#surfaceCupSide': '1',
    '#surfaceCupE1S1': '', '#surfaceCupE1M': '', '#surfaceCupE1S2': '', '#surfaceCupE2S1': '', '#surfaceCupE2M': '', '#surfaceCupE2S2': '',
    '#surfaceCupFinished': '0', '#surfaceSlabSide': '1', '#surfaceSlabFinish': '0', '#surfaceCoolant': 'enabled', '#surfaceFraming': 'enabled',
    '#surfStage2CupFinish': ''
  };
  const inputs = {};
  const htmls = {};
  const dialogs = [];
  const sent = [];
  let edVal = null;
  const editor = { session: { setValue: function(v) { edVal = v; } }, getValue: function() { return edVal; } };
  function jqObj(sel) {
    return {
      val: function(v) {
        if (typeof v === 'undefined') { return Object.prototype.hasOwnProperty.call(fields, sel) ? fields[sel] : ''; }
        fields[sel] = String(v); return this;
      },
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
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { if (dropWrites && (k === 'surfSlabPoints' || k === 'lastSurfacingTool' || k === 'surfCupHeights')) { return; } store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const statusObj = { comms: { connectionStatus: 2, runStatus: 'Idle' }, machine: { position: { work: { x: 0, y: 0, z: 0 }, offset: { x: 0, y: 0, z: 0 } } }, overrides: {} };
  const prelude = [
    'var surfMeasurePoints = []; var surfMeasureStep = -1;',
    'var surfSlabPoints = []; var surfSlabZeroed = false;',
    'var surfSlabCornerEdits = {};',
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
  const bhNames = bbNames.concat(['surfSlabSameSlab', 'surfSlabDifferentSlab', 'surfSlabZeroUseStored']).filter(function(n, i, a) { return a.indexOf(n) === i; });
  const body = bhNames.map(function(n) { return bcFnSrc(srcText, n); }).join('\n');
  const factory = new Function('$', 'document', 'localStorage', 'Metro', 'editor', 'printLog', 'parseGcodeInWebWorker', 'sendGcode', 'status', 'surfacingWizardTemplate',
    prelude + body + '\nreturn { populate: populateSurfaceToolForm, openSlab: surfSlabOpen, zeroUseStored: surfSlabZeroUseStored, sameSlab: surfSlabSameSlab, differentSlab: surfSlabDifferentSlab, svgPoints: surfSlabSvgPoints, svgQuad: surfSlabSvgQuad, points: function() { return surfSlabPoints; }, setUnits: function(u) { surfCurrentUnits = u; } };');
  const api = factory($, docStub, lsStub, metroStub, editor, function() {}, function() {}, function(g) { sent.push(g); }, statusObj, '');
  return { api: api, fields: fields, sent: sent,
    slabBody: function() { return htmls['#surfSlabBody'] || ''; } };
}
const bhPts6 = [[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; });
const bhStoreQ = { surfSlabPoints: JSON.stringify(bhPts6), surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) };
const bhQ = mkBhSim(bhSurf33, bhStoreQ, false);
bhQ.api.populate();
bhQ.api.openSlab();
ok(bhQ.slabBody().indexOf('Has the bit been changed?') >= 0, 'item 4: the bit question still comes first on a stored-zero open');
bhQ.api.zeroUseStored();
ok(bhQ.slabBody().indexOf('Is this the same slab?') >= 0 && bhQ.slabBody().indexOf('All six heights captured') < 0, 'item 4: a complete restored set asks SAME SLAB before the review');
bhQ.api.sameSlab();
const bhRev = bhQ.slabBody();
ok(bhRev.indexOf('All six heights captured') >= 0 && bhRev.indexOf('Is this the same slab?') < 0, 'item 4: YES proceeds to the review -- and the question does not repeat');
ok(bhCount(bhRev, "fill='#2e9e4f'") === 6 && bhCount(bhRev, "fill='#d40000'") === 0, 'item 3: the review diagram shows all six circles GREEN and no red');
ok(bhRev.indexOf("id='surfSlabCnrX1'") >= 0 && bhRev.indexOf("id='surfSlabPt0X'") >= 0 && bhRev.indexOf("id='surfSlabCnrX1'") < bhRev.indexOf("id='surfSlabPt0X'"), 'item 3: the capture diagram sits ABOVE the editable grid on the review');
ok(bhRev.indexOf('</b> set:') >= 0, 'item 5: the review diagram carries the SET-position labels too');
bhQ.api.openSlab();
ok(bhQ.slabBody().indexOf('Has the bit been changed?') >= 0, 'item 4: a fresh open replays the zero gate as always');
bhQ.api.zeroUseStored();
ok(bhQ.slabBody().indexOf('Is this the same slab?') >= 0, 'item 4: the question fires once per wizard open -- a reopen asks again');
const bhStoreD = { surfSlabPoints: JSON.stringify(bhPts6), surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) };
const bhD = mkBhSim(bhSurf33, bhStoreD, false);
bhD.api.populate();
bhD.api.openSlab();
bhD.api.zeroUseStored();
bhD.api.differentSlab();
ok(bhD.api.points().length === 0 && bhStoreD['surfSlabPoints'] === '[]', 'item 4: NO clears the restored set -- and the clear is saved');
const bhCap = bhD.slabBody();
ok(bhCap.indexOf('Point <b>1 of 6</b>') >= 0 && bhCount(bhCap, "fill='#d40000'") === 1, 'item 4: NO lands on the capture screen with point 1 standing RED');
const bhStoreP = { surfSlabPoints: JSON.stringify(bhPts6.slice(0, 3)), surfSlabZero: JSON.stringify({ setAt: 1700000000000 }) };
const bhP = mkBhSim(bhSurf33, bhStoreP, false);
bhP.api.populate();
bhP.api.openSlab();
bhP.api.zeroUseStored();
ok(bhP.slabBody().indexOf('Is this the same slab?') < 0 && bhP.slabBody().indexOf('Point <b>4 of 6</b>') >= 0, 'item 4: a PARTIAL restored set asks nothing -- it resumes at the first missing point');
const bhSvgP = bhP.api.svgPoints();
['X1', 'X2', 'X3', 'X4', 'Y1', 'Y2', 'Y3', 'Y4'].forEach(function(nm) {
  ok(bhSvgP.indexOf('>' + nm + '</b> set:') >= 0, 'item 5: the capture diagram marks ' + nm + ' as that corner\'s SET position, in bold');
});
const bhQuad6 = bhQ.api.svgQuad();
['X1', 'X2', 'X3', 'X4', 'Y1', 'Y2', 'Y3', 'Y4'].forEach(function(nm) {
  ok(bhQuad6.indexOf('>' + nm + ' ') >= 0, 'item 5: the quadrilateral renders ' + nm + ' as a visible text element');
});
delete global.laststatus;
'''

tail_marker = '\nsetTimeout(function() {'
idx = text.rfind(tail_marker)
if idx < 0:
    print('FAIL: final setTimeout block not found')
    sys.exit(1)
text = text[:idx] + BH + text[idx:]

out = root / 'harness-v3.2.1.js'
out.write_text(text, encoding='utf-8')
print('wrote', out, len(text), 'bytes')
