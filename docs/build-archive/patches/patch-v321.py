#!/usr/bin/env python3
# SBL CONTROL v3.2.1 patch: two small UI items, ordered by Dennis
# Dec 13 2026 (startup jump ~12:59 EST; draggable dialogs ~13:38
# EST; build ordered ~13:39 EST by his tap: "Build both now
# (v3.2.1), hold for my deploy word"). BUILT + HELD locally -- NOT
# deployed; deploy only on Dennis's later word, per the gate.
#
#   ITEM 1 -- Start on the flattening & dimensioning page
#   (feature-backlog.md CANDIDATE, Dec 13 2026 ~12:59 EST): once
#   the program is up, it opens the Surfacing / Flattening Wizard
#   by itself at its normal entry (populateSurfaceToolForm, the
#   ribbon menu's own call -- Stage 1, zero gate on Proceed as
#   always). The startup recovery prompt keeps precedence (Dennis
#   confirmed ~13:00 EST): a banked unfinished job gets its prompt
#   first; the jump waits for the prompt to be shown and closed or
#   dismissed, never fires while a dialog is open or a job is
#   running/paused, and degrades to the plain main screen on any
#   failure.
#
#   ITEM 2 -- Draggable dialog boxes (feature-backlog.md
#   CANDIDATE, Dec 13 2026 ~13:38 EST): every Metro dialog can be
#   pulled aside by its title bar. One delegated pointer handler
#   on the document covers all dialogs centrally; only left/top
#   are rewritten, clamped so the title always stays reachable.
#
#   ITEM 3 -- Put the capture in the review window (Dennis's
#   order, Dec 13 2026 ~13:44 EST, with a photo of the review
#   dialog; root cause in circle-investigation-2026-12-13.md):
#   the REVIEW branch of surfSlabRender() now renders the
#   capture diagram (surfSlabSvgPoints) above the editable
#   grid -- with six points, all six circles green, the
#   X1-X4 / Y1-Y4 boxes outside the outline, no red.
#
#   ITEM 4 -- The same-slab question (Dennis's ruling, Dec 13
#   2026 ~13:45 EST): when a COMPLETE six-point set loads from
#   storage at wizard open, the wizard asks -- in its own
#   style, like "Has the bit been changed?" -- whether this is
#   the SAME SLAB. Yes -> the review (with the diagram, Item
#   3). No -> the set is cleared (persisted) and the flow goes
#   to the capture screen for fresh measuring. A partial set
#   keeps today's behaviour; the question fires once per open.
#
#   ITEM 5 -- Clearly mark the 4 X and Y positions TO SET
#   (Dennis, Dec 13 2026 ~13:45 EST): the corner X/Y labels in
#   the capture diagram read as that corner's SET positions --
#   bold, larger, "X1 set:" / "Y1 set:" -- tied to their corner
#   by name and placement; the quadrilateral's labels grow to
#   match. Layout and the six Z circles are untouched.
#
# This patch produces four files:
#   main-v36.js      -> main-v37.js      (build label + the two
#                                         marked blocks appended;
#                                         nothing else changes)
#   app-index-v52.html -> app-index-v53.html (stamps only)
#   package-v3.2.0.json -> package-v3.2.1.json (version only)
#   surfacing-v32.js -> surfacing-v33.js (Items 3-5, all inside
#                                         the slab dialogue's
#                                         render / diagram code)
# index.js (index-v32), sbl-updater.js and update.html are NOT
# touched. No pass or dimension math changes anywhere: the
# G-code generator is byte-identical (harness-proven).
import pathlib, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

SRC = pathlib.Path.home() / 'workspace' / 'openbuilds' / 'src'
ROOT = pathlib.Path.home() / 'workspace' / 'openbuilds'

def patch(text, old, new, count, label):
    n = text.count(old)
    if n != count:
        print(f'FAIL {label}: expected {count} occurrence(s), found {n}')
        sys.exit(1)
    return text.replace(old, new)

# ---- the two appended blocks for main-v37.js ----
jump_block = '\n'.join([
    '',
    '// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) BEGIN ---',
    "// Dennis (Dec 13 2026 ~12:59 EST): \"when the program starts have",
    '// it jump right to the flattening and dimensioning page." Once',
    '// the program is up -- splash gone, status flowing from the',
    '// server -- the Surfacing / Flattening Wizard opens by itself',
    '// at its normal entry: the same populateSurfaceToolForm() the',
    '// ribbon menu calls (Stage 1; the zero gate follows on Proceed,',
    '// as always). Nothing about the wizard itself changes.',
    '//',
    '// The startup RECOVERY prompt keeps precedence (Dennis',
    '// confirmed ~13:00 EST, "indeed"): if an unfinished job is',
    '// banked, the prompt gets its turn first. The jump waits until',
    '// the prompt has been shown and closed, or dismissed outright;',
    '// while any dialog is open the jump keeps waiting, and if a',
    '// job is running or paused the jump stands down entirely. If',
    '// the prompt never appears (the machine was never connected,',
    '// so it is not due yet), the jump proceeds after a grace',
    '// period -- the prompt machinery (websocket.js) is untouched',
    '// and still fires on connect, over the wizard exactly as it',
    '// would over the main screen. Any failure -- wizard',
    '// unavailable, status never arriving, dialogs that never',
    '// settle -- degrades to the ordinary main screen, exactly as',
    '// before this build. The jump fires at most once per run.',
    'var SBL_START_JUMP_POLL_MS = 400;',
    'var SBL_START_JUMP_DEADLINE_MS = 90000;',
    'var SBL_START_JUMP_PROMPT_GRACE_MS = 12000;',
    "var sblStartJumpState = 'waiting'; // waiting -> fired | down",
    'var sblStartJumpStartedAt = 0;',
    'var sblStartJumpCandidateAt = 0;',
    '',
    'function sblStartJumpSplashGone() {',
    '  var sp = null;',
    '  try {',
    "    sp = document.getElementById('splash');",
    '  } catch (sblJumpSplashErr) {',
    '    return true; // no splash element to wait for',
    '  }',
    '  if (!sp) {',
    '    return true;',
    '  }',
    "  if (sp.style && sp.style.display === 'none') {",
    '    return true;',
    '  }',
    '  try {',
    "    if (typeof window !== 'undefined' && window.getComputedStyle) {",
    "      return window.getComputedStyle(sp).display === 'none';",
    '    }',
    '  } catch (sblJumpCssErr) {}',
    '  return false;',
    '}',
    '',
    'function sblStartJumpDialogOpen() {',
    '  var els = null;',
    '  try {',
    "    els = document.querySelectorAll('.dialog');",
    '  } catch (sblJumpDlgErr) {',
    '    return false;',
    '  }',
    '  if (!els) {',
    '    return false;',
    '  }',
    '  for (var i = 0; i < els.length; i++) {',
    '    var el = els[i];',
    '    if (!el || !el.style) {',
    '      continue;',
    '    }',
    "    if (el.style.display === 'none' || el.style.visibility === 'hidden') {",
    '      continue;',
    '    }',
    '    return true;',
    '  }',
    '  return false;',
    '}',
    '',
    'function sblStartJumpLog(msg) {',
    '  try {',
    "    if (typeof printLog === 'function') {",
    '      printLog("<span class=\'fg-darkGreen\'>[ Start ]</span><span class=\'fg-darkGray\'> " + msg + "</span>");',
    '    }',
    '  } catch (sblJumpLogErr) {}',
    '}',
    '',
    'function sblStartJumpPoll() {',
    "  if (sblStartJumpState !== 'waiting') {",
    '    return;',
    '  }',
    '  var now = Date.now();',
    '  if (!sblStartJumpStartedAt) {',
    '    sblStartJumpStartedAt = now;',
    '  }',
    '  if (now - sblStartJumpStartedAt > SBL_START_JUMP_DEADLINE_MS) {',
    "    sblStartJumpState = 'down';",
    '    return; // never settled: stay on the main screen, as before',
    '  }',
    '  var again = function() {',
    '    setTimeout(sblStartJumpPoll, SBL_START_JUMP_POLL_MS);',
    '  };',
    '  var st = null;',
    '  try {',
    "    st = (typeof laststatus !== 'undefined') ? laststatus : null;",
    '  } catch (sblJumpStatusErr) {',
    '    st = null;',
    '  }',
    '  if (!st || !st.comms) {',
    '    again();',
    '    return; // status has not started flowing yet',
    '  }',
    '  var comms = st.comms;',
    '  if (comms.connectionStatus === 3 || comms.connectionStatus === 4) {',
    '    // A job is running or paused: the wizard is not the front',
    '    // door now. Stand down for this run.',
    "    sblStartJumpState = 'down';",
    '    return;',
    '  }',
    '  if (!sblStartJumpSplashGone()) {',
    '    again();',
    '    return;',
    '  }',
    '  if (sblStartJumpDialogOpen()) {',
    '    again();',
    '    return; // a dialog (the recovery prompt, the resume flow,',
    '    // or anything the operator opened) owns the screen now',
    '  }',
    '  // Recovery precedence: a banked unfinished job means the',
    '  // prompt is due. It counts as settled when it was dismissed,',
    '  // or shown and since closed (the dialog check above has',
    '  // passed), or when it had its grace period to appear and',
    '  // never did.',
    '  var hasCandidate = !!comms.resumeRecovery || !!(comms.resumeRecoveryList && comms.resumeRecoveryList.length);',
    '  if (hasCandidate) {',
    '    if (!sblStartJumpCandidateAt) {',
    '      sblStartJumpCandidateAt = now;',
    '    }',
    '    var dismissed = false;',
    '    var shown = false;',
    '    try {',
    "      dismissed = (typeof resumePromptDismissed !== 'undefined') && !!resumePromptDismissed;",
    "      shown = (typeof resumePromptShown !== 'undefined') && !!resumePromptShown;",
    '    } catch (sblJumpPromptErr) {}',
    '    var settled = dismissed || shown || (now - sblStartJumpCandidateAt > SBL_START_JUMP_PROMPT_GRACE_MS);',
    '    if (!settled) {',
    '      again();',
    '      return;',
    '    }',
    '  }',
    '  sblStartJumpFire();',
    '}',
    '',
    'function sblStartJumpFire() {',
    "  if (sblStartJumpState !== 'waiting') {",
    '    return;',
    '  }',
    "  sblStartJumpState = 'fired';",
    '  try {',
    "    if (typeof populateSurfaceToolForm !== 'function') {",
    "      sblStartJumpLog('The flattening wizard is not available this run -- staying on the main screen.');",
    '      return;',
    '    }',
    '    populateSurfaceToolForm();',
    '  } catch (sblJumpFireErr) {',
    '    // The wizard could not open: stay on the main screen.',
    "    sblStartJumpLog('The flattening wizard could not be opened -- staying on the main screen.');",
    '  }',
    '}',
    '',
    "if (typeof window !== 'undefined' && typeof document !== 'undefined') {",
    '  setTimeout(sblStartJumpPoll, SBL_START_JUMP_POLL_MS);',
    '}',
    '// --- SBL Startup wizard jump (main-v37, v3.2.1, Dec 13 2026) END -----',
])

drag_block = '\n'.join([
    '',
    '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----',
    '// Dennis (Dec 13 2026 ~13:38 EST): "The dialog boxes that pop',
    '// up i would like to be able to move." Every Metro dialog in',
    '// the program -- wizard dialogues, prompts, confirms -- can',
    '// now be pulled aside by its title bar, so the DRO, the slab',
    '// diagram, or the machine view behind it can be seen. One',
    '// delegated pointer handler set on the document covers every',
    '// dialog, created now or later, from any part of the program:',
    '// there are no per-dialog hooks to keep up.',
    '//',
    '// The drag only ever rewrites the dialog left/top. Its width',
    '// and the fit-content sizing (the v3.1.14 sbl-dialog-fit',
    '// class), its buttons and inputs are never touched, and the',
    '// drop position is clamped so the dialog can never be lost',
    '// off-screen: the top can never go above the top edge, and at',
    '// least SBL_DRAG_KEEP_PX of the dialog always stays inside',
    '// the viewport on the other three sides, so the title bar',
    '// always keeps a grabbable strip on screen. Position is',
    '// per-open: Metro re-centres each dialog as it opens, exactly',
    '// as before.',
    'var SBL_DRAG_KEEP_PX = 64;',
    'var sblDrag = null; // {el, dx, dy, w, h} while a drag is live',
    '',
    'function sblDragClamp(left, top, w, h, vw, vh) {',
    '  var minLeft = -(w - SBL_DRAG_KEEP_PX);',
    '  var maxLeft = vw - SBL_DRAG_KEEP_PX;',
    '  var maxTop = vh - SBL_DRAG_KEEP_PX;',
    '  if (maxLeft < minLeft) {',
    '    maxLeft = minLeft;',
    '  }',
    '  if (maxTop < 0) {',
    '    maxTop = 0;',
    '  }',
    '  if (left < minLeft) {',
    '    left = minLeft;',
    '  }',
    '  if (left > maxLeft) {',
    '    left = maxLeft;',
    '  }',
    '  if (top < 0) {',
    '    top = 0;',
    '  }',
    '  if (top > maxTop) {',
    '    top = maxTop;',
    '  }',
    '  return { left: left, top: top };',
    '}',
    '',
    'function sblDragHasClass(el, cls) {',
    "  return !!(el && el.classList && typeof el.classList.contains === 'function' && el.classList.contains(cls));",
    '}',
    '',
    'function sblDragTitleOf(node) {',
    '  var n = node;',
    '  while (n && n !== document) {',
    "    if (sblDragHasClass(n, 'dialog-title')) {",
    '      return n;',
    '    }',
    "    if (sblDragHasClass(n, 'dialog')) {",
    '      return null; // inside a dialog, but not on its title',
    '    }',
    '    n = n.parentNode;',
    '  }',
    '  return null;',
    '}',
    '',
    'function sblDragDialogOf(title) {',
    '  var n = title;',
    '  while (n && n !== document) {',
    "    if (sblDragHasClass(n, 'dialog')) {",
    '      return n;',
    '    }',
    '    n = n.parentNode;',
    '  }',
    '  return null;',
    '}',
    '',
    'function sblDragInteractive(node, title) {',
    '  // A press that lands on a control inside the title (a link,',
    '  // a button, a form field) belongs to that control, not to',
    '  // the drag.',
    '  var n = node;',
    '  while (n && n !== title) {',
    "    var tag = (n.tagName || '').toUpperCase();",
    "    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || sblDragHasClass(n, 'closer')) {",
    '      return true;',
    '    }',
    '    n = n.parentNode;',
    '  }',
    '  return false;',
    '}',
    '',
    'function sblDragOnDown(e) {',
    '  if (sblDrag) {',
    '    return;',
    '  }',
    "  if (!e || (typeof e.button === 'number' && e.button !== 0)) {",
    '    return; // primary button / touch contact only',
    '  }',
    '  var title = sblDragTitleOf(e.target);',
    '  if (!title) {',
    '    return;',
    '  }',
    '  if (sblDragInteractive(e.target, title)) {',
    '    return;',
    '  }',
    '  var dlg = sblDragDialogOf(title);',
    "  if (!dlg || typeof dlg.getBoundingClientRect !== 'function') {",
    '    return;',
    '  }',
    '  var rect = dlg.getBoundingClientRect();',
    '  sblDrag = {',
    '    el: dlg,',
    '    dx: e.clientX - rect.left,',
    '    dy: e.clientY - rect.top,',
    '    w: dlg.offsetWidth || rect.width || 0,',
    '    h: dlg.offsetHeight || rect.height || 0',
    '  };',
    "  dlg.style.left = rect.left + 'px';",
    "  dlg.style.top = rect.top + 'px';",
    "  if (typeof e.preventDefault === 'function') {",
    '    e.preventDefault();',
    '  }',
    '}',
    '',
    'function sblDragOnMove(e) {',
    '  if (!sblDrag || !e) {',
    '    return;',
    '  }',
    "  var vw = (typeof window !== 'undefined' && window.innerWidth) || 1024;",
    "  var vh = (typeof window !== 'undefined' && window.innerHeight) || 768;",
    '  var pos = sblDragClamp(e.clientX - sblDrag.dx, e.clientY - sblDrag.dy, sblDrag.w, sblDrag.h, vw, vh);',
    "  sblDrag.el.style.left = pos.left + 'px';",
    "  sblDrag.el.style.top = pos.top + 'px';",
    "  if (typeof e.preventDefault === 'function') {",
    '    e.preventDefault();',
    '  }',
    '}',
    '',
    'function sblDragOnUp() {',
    '  sblDrag = null;',
    '}',
    '',
    "if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {",
    "  document.addEventListener('pointerdown', sblDragOnDown);",
    "  document.addEventListener('pointermove', sblDragOnMove);",
    "  document.addEventListener('pointerup', sblDragOnUp);",
    "  document.addEventListener('pointercancel', sblDragOnUp);",
    '  try {',
    "    var sblDragStyle = document.createElement('style');",
    "    sblDragStyle.textContent = '.dialog .dialog-title { cursor: move; touch-action: none; }';",
    '    (document.head || document.documentElement).appendChild(sblDragStyle);',
    '  } catch (sblDragStyleErr) {}',
    '}',
    '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------',
])

# ---- main-v36.js -> main-v37.js (label + two appended blocks) ----
m = (SRC / 'main-v36.js').read_text(encoding='utf-8')
m = patch(m,
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.2.0";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.2.1";',
    1, 'build label')
if not m.endswith('\n'):
    m += '\n'
m = m + jump_block + '\n' + drag_block + '\n'
(SRC / 'main-v37.js').write_text(m, encoding='utf-8')
print('main-v37.js written')

# ---- app-index-v52.html -> app-index-v53.html (stamps only) ----
h = (ROOT / 'app-index-v52.html').read_text(encoding='utf-8')
h = patch(h, 'app-index-v52', 'app-index-v53', 3, 'index self label')
h = patch(h, 'main-v36 fires', 'main-v37 fires', 1, 'index main ref')
h = patch(h, 'v3.2.0', 'v3.2.1', 6, 'index version stamps')
(ROOT / 'app-index-v53.html').write_text(h, encoding='utf-8')
print('app-index-v53.html written')

# ---- package-v3.2.0.json -> package-v3.2.1.json ----
p = (SRC / 'package-v3.2.0.json').read_text(encoding='utf-8')
p = patch(p, '"version": "3.2.0"', '"version": "3.2.1"', 1, 'package version')
(SRC / 'package-v3.2.1.json').write_text(p, encoding='utf-8')
print('package-v3.2.1.json written')

# ---- surfacing-v32.js -> surfacing-v33.js (Items 3-5) ----
s = (SRC / 'surfacing-v32.js').read_text(encoding='utf-8')

# Item 4 state: declared beside the corners-confirm flag.
s = patch(s,
    'var surfSlabConfirmStep = false; // SBL (v3.1.14): the corners confirm gate -- armed by the push that lands the sixth point, cleared by Confirm / Back',
    '\n'.join([
        'var surfSlabConfirmStep = false; // SBL (v3.1.14): the corners confirm gate -- armed by the push that lands the sixth point, cleared by Confirm / Back',
        '// SBL (v3.2.1, Item 4 -- Dennis\'s ruling, Dec 13 2026): a',
        '// COMPLETE set restored from storage at open is re-confirmed',
        '// before it is used -- "Is this the same slab?"',
        '// surfSlabRestoredSet marks that the six on screen came from',
        '// storage on this open (not from captures landed this',
        '// session); surfSlabSlabAsked marks that the question has',
        '// been answered on this open, so it fires once per open.',
        'var surfSlabRestoredSet = false;',
        'var surfSlabSlabAsked = false;',
    ]),
    1, 'item4 state vars')

# Item 4: surfSlabOpen arms the question for a complete load.
s = patch(s,
    '\n'.join([
        '  surfSlabLoadPoints(); // SBL v3.1.8: pick up the saved captures - the flow resumes at the first missing point',
        '  surfSlabLoadZero(); // SBL v3.1.10: a stored wasteboard zero changes the first screen -- the wizard asks about the bit',
    ]),
    '\n'.join([
        '  surfSlabLoadPoints(); // SBL v3.1.8: pick up the saved captures - the flow resumes at the first missing point',
        '  surfSlabLoadZero(); // SBL v3.1.10: a stored wasteboard zero changes the first screen -- the wizard asks about the bit',
        '  // SBL (v3.2.1, Item 4): a complete set just loaded from',
        '  // storage is re-confirmed on this open (the same-slab',
        '  // question in surfSlabRender); a partial set resumes at',
        '  // the first missing point, as always, with no question.',
        '  surfSlabRestoredSet = surfSlabPoints.length >= 6;',
        '  surfSlabSlabAsked = false;',
    ]),
    1, 'item4 open arming')

# Item 4: a point landing this session ends the restored state.
s = patch(s,
    '\n'.join([
        '  surfSlabPoints.push(pt);',
        '  if (surfSlabPoints.length >= 6) {',
    ]),
    '\n'.join([
        '  surfSlabPoints.push(pt);',
        '  surfSlabRestoredSet = false; // SBL (v3.2.1, Item 4): a point landed this session -- the set on screen is no longer the restored one',
        '  if (surfSlabPoints.length >= 6) {',
    ]),
    1, 'item4 push clears restored')

# Item 4: the question branch, ahead of the corners-confirm
# and review branches (the zero question and zero step keep
# their places in front of it).
s = patch(s,
    '  if (surfSlabPoints.length >= 6 && surfSlabConfirmStep) {',
    '\n'.join([
        '  if (surfSlabPoints.length >= 6 && surfSlabRestoredSet && !surfSlabSlabAsked) {',
        '    // SBL (v3.2.1, Item 4 -- Dennis\'s ruling, Dec 13',
        '    // 2026): THE SAME-SLAB QUESTION. A complete set was',
        '    // restored from storage at open: before those heights',
        '    // are used, the wizard asks -- in the same style as',
        '    // the bit question above -- whether this is the same',
        '    // slab they were captured on. Same slab -> the review',
        '    // (with the capture diagram, Item 3). Different slab',
        '    // -> the set is cleared (the clear is saved, like',
        '    // every clear) and the flow goes to the capture',
        '    // screen for fresh measuring. A partial restored set',
        '    // never sees this screen: it resumes at the first',
        '    // missing point, as always.',
        '    $("#surfSlabBody").html(',
        '      "<p style=\'font-size:1.15em;\'><b>" + (side2 ? "Side 2 - the slab is flipped" : "Side 1 - flatten the first face") + "</b></p>" +',
        '      "<p style=\'font-size:1.15em;\'><b>Is this the same slab?</b></p>" +',
        '      "<p>All six heights from an earlier measuring session are on record. If the slab on the wasteboard is the one those heights were captured on, they stand and you go straight to the review. If a different slab is on the wasteboard now, the old heights do not belong to it - clear them and measure fresh.</p>" +',
        '      "<p id=\'surfSlabMsg\' class=\'fg-cyan\'></p>" +',
        '      "<p><button class=\'button primary\' onclick=\'surfSlabSameSlab()\'>Yes - same slab, use these heights</button> " +',
        '      "<button class=\'button\' onclick=\'surfSlabDifferentSlab()\'>No - different slab, measure fresh</button></p>"',
        '    );',
        '    surfDialogRecenter("surfSlabBody");',
        '    return;',
        '  }',
        '  if (surfSlabPoints.length >= 6 && surfSlabConfirmStep) {',
    ]),
    1, 'item4 question branch')

# Item 4: the two answers, ahead of the cup sync.
s = patch(s,
    'function surfSlabSyncCupFromPoints() {',
    '\n'.join([
        'function surfSlabSameSlab() {',
        '  // SBL (v3.2.1, Item 4): the YES answer -- the six',
        '  // restored heights belong to the slab on the',
        '  // wasteboard. The question is spent for this open;',
        '  // the flow proceeds to the review, which now',
        '  // carries the capture diagram (Item 3), exactly as',
        '  // a set captured this session does after Confirm.',
        '  surfSlabSlabAsked = true;',
        '  surfSlabRestoredSet = false;',
        '  surfSlabRender();',
        '  surfSlabMsg("Same slab - the six heights on record stand. The diagram and every number are on the review.");',
        '}',
        '',
        'function surfSlabDifferentSlab() {',
        '  // SBL (v3.2.1, Item 4): the NO answer -- a different',
        '  // slab is on the wasteboard, so the restored heights',
        '  // are not its heights. The set is cleared and the',
        '  // clear is persisted through the same verified save',
        '  // every clear uses, so a reopen starts empty too;',
        '  // the flow falls through to the capture screen',
        '  // (point 1 stands red) for fresh measuring.',
        '  surfSlabSlabAsked = true;',
        '  surfSlabRestoredSet = false;',
        '  surfSlabConfirmStep = false;',
        '  surfSlabPoints = [];',
        '  surfSlabSavePoints();',
        '  surfSlabSummaryUpdate();',
        '  surfSlabRender();',
        '  surfSlabMsg("Different slab - the old heights are cleared and the clear is saved. Measure the six heights fresh, starting at point 1.");',
        '}',
        '',
        'function surfSlabSyncCupFromPoints() {',
    ]),
    1, 'item4 answer handlers')

# Item 3: the review branch carries the diagram.
s = patch(s,
    '\n'.join([
        '  if (surfSlabPoints.length >= 6) {',
        '    var sideBlock = side2',
    ]),
    '\n'.join([
        '  // SBL (v3.2.1, Item 3 -- Dennis\'s order, Dec 13 2026,',
        '  // "Put the capture in this window"): the REVIEW below',
        '  // carries the capture diagram above the grid -- with',
        '  // six points surfSlabSvgPoints renders all six circles',
        '  // green, the X1-X4 / Y1-Y4 set boxes outside the',
        '  // outline, no red, no Z box. The capture screen itself',
        '  // is unchanged.',
        '  if (surfSlabPoints.length >= 6) {',
        '    var sideBlock = side2',
    ]),
    1, 'item3 review comment')
s = patch(s,
    '\n'.join([
        '      "<p>Every number below is editable - type over any of them and the plan is reworked from what you typed.</p>" +',
        '      "<p>" + surfSlabRows() + "</p>" +',
    ]),
    '\n'.join([
        '      "<center>" + surfSlabSvgPoints() + "</center>" +',
        '      "<p>Every number below is editable - type over any of them and the plan is reworked from what you typed.</p>" +',
        '      "<p>" + surfSlabRows() + "</p>" +',
    ]),
    1, 'item3 review diagram')

# Item 5: the corner boxes in the capture diagram read as
# SET positions -- bold, larger labels, "X1 set:" / "Y1 set:".
s = patch(s,
    '\n'.join([
        '  var cornerIdx = [3, 5, 0, 2];',
        '  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];',
        '  var boxes = "";',
    ]),
    '\n'.join([
        '  // SBL (v3.2.1, Item 5 -- Dennis, Dec 13 2026: "Clearly',
        '  // mark the 4 x and y positions - to set"): each corner',
        '  // box label below reads as that corner\'s SET position',
        '  // -- the name in bold at a larger size, followed by',
        '  // "set:" -- so which value belongs to which corner, and',
        '  // that it is the position to set, is plain at a glance.',
        '  // The layout (X on the sides, Y on the top/bottom) and',
        '  // the six Z circles are untouched.',
        '  var cornerIdx = [3, 5, 0, 2];',
        '  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];',
        '  var boxes = "";',
    ]),
    1, 'item5 boxes comment')
s = patch(s,
    "+ cornerNames[c][0] + \" <input id='surfSlabCnr\"",
    "+ \"<b style='font-size:15px;'>\" + cornerNames[c][0] + \"</b> set: <input id='surfSlabCnr\"",
    1, 'item5 X labels')
s = patch(s,
    "+ cornerNames[c][1] + \" <input id='surfSlabCnr\"",
    "+ \"<b style='font-size:15px;'>\" + cornerNames[c][1] + \"</b> set: <input id='surfSlabCnr\"",
    1, 'item5 Y labels')
s = patch(s,
    'Corner X/Y (" + surfSlabUnitWord() + ") in the boxes',
    'Corner X/Y set positions (" + surfSlabUnitWord() + ") in the boxes',
    1, 'item5 caption')

# Item 5: the quadrilateral's outside labels grow to match
# (bold 13 -> 15; the label + value wording is unchanged).
s = patch(s,
    "font-size='13' font-weight='bold' fill='#222222'",
    "font-size='15' font-weight='bold' fill='#222222'",
    2, 'item5 quad label size')

(SRC / 'surfacing-v33.js').write_text(s, encoding='utf-8')
print('surfacing-v33.js written')
print('PATCH-V321-OK')
