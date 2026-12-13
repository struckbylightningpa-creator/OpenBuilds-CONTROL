#!/usr/bin/env python3
# patch-v355.py -- build the v3.5.5 sources from the v3.5.4 tree.
# Three live-session items from Dennis, Dec 13 2026:
#   (1) THE THREE GATES (~17:54 EST, priority-confirmed ~18:00
#       EST: "the three gates in the very beginning"): before
#       Connect every action control is grayed out; while the
#       v3.1.9 startup lock is engaged the Unlock & Home banner
#       control is the only action live; the whole program
#       enables only after homing completes. Built ON TOP of
#       the v3.1.9 lock (Dennis's Dec 12 ruling: unlock sends
#       $X, $H fires on Idle, lock releases after homing) --
#       the auto-home flow is NOT split. websocket-v23.
#   (2) PER-BOX SET (~17:51 EST): "Each of those boxes need to
#       have its own set." Root cause (code-proven in
#       surfacing-v40): the word "set:" beside every reading
#       box is a static text label; no click handler captures
#       the live coordinate into a box. v41 adds a panel of all
#       14 readings, each with its own Set button
#       (surfSlabBoxSet), plus the startup-lock guard on the
#       walk's own Set. Diagrams and cutting math untouched.
#   (3) DRAG != MINIMIZE (~17:56 EST): a press landing on a
#       dialog's minimize button started no drag and its
#       release click minimized the dialog. main-v47: the
#       minimize button starts a drag like the rest of the
#       title bar, and a capture-phase guard swallows the
#       click of any press that traveled -- a drag can never
#       minimize, close, or restore anything.
#   (4) DRAG != RESIZE (session video 2026-12-13_17-37-50,
#       ~1:02 in): "It's not supposed to resize when I move
#       it" -- the wizard dialog filled the screen by CSS;
#       the drag's first px left/top rewrite collapsed its
#       used size to ~1010 px wide. main-v47: a drag pins
#       the width/height the dialog has at drag start, so
#       position is the only thing a drag can ever change.
# app-index-v63 = v62 + the two version stamps ONLY.
# package-v3.5.5.json = version only. NOTHING is deployed.
import json
import pathlib
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"


def rep(text, old, new, count=1):
    found = text.count(old)
    if found != count:
        raise SystemExit("anchor count %d (expected %d) for: %r" % (found, count, old[:90]))
    return text.replace(old, new)


# ---------------------------------------------------------------- websocket-v23
ws = (SRC / "websocket-v22.js").read_text(encoding="utf-8")

gate_block = """// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) BEGIN ---
// THE THREE GATES -- Dennis's startup ruling (Dec 13 2026
// ~17:54 EST; priority-confirmed ~18:00 EST: the gates are
// step zero, "in the very beginning"): "Nothing should work
// at all until you connect and then clear the alarm and home.
// Those should be the three steps. Everything should be
// grayed out until you connect." He found the quirk live: at
// startup, buttons across the program LOOK live, and clicking
// them before Connect silently does nothing. The gates are
// built ON TOP of the v3.1.9 startup lock, whose behavior is
// unchanged (Dennis's Dec 12 2026 ruling: the banner's
// "Unlock & Home" sends $X, $H fires the moment the alarm
// clears, and the lock releases only after homing completes
// and the controller is back at Idle):
//   Gate 1 -- CONNECT: before a connection exists, every
//     action control in the program is disabled and dimmed.
//   Gate 2 -- UNLOCK & HOME: while the lock is engaged
//     (connecting, in Alarm, unlocking, or homing), the same
//     gray-out holds; the banner's Unlock & Home button is
//     the one action control that stays live, because it is
//     not part of the gated set.
//   Gate 3 -- HOMED: the lock releases after homing, the
//     gate lifts, and the whole program is live.
// NEVER gated, in any state: the Connect and Disconnect
// buttons (the gate must never lock the operator out of
// connecting or disconnecting), the port picker and the
// network scan (they are part of connecting), and the stop
// button -- the stop is never blocked (Dennis's v3.5.2 rule
// for the stop key, applied to its on-screen button too).
// The gate only ever DISABLES: everything it disables
// carries the sbl-gate-off marker, and on release it removes
// exactly its own disables, so the stock bar setters keep
// the last word on every control the gate does not own.
var SBL_GATE_SELECTORS = '.ribbon-button, .ribbon-icon-button, .jogbtn, .macrobtn, #command';

function sblGateState() {
  var st = sblLockMachineState();
  if (st.cs == 0) { return 'preconnect'; }
  if (sblLock.engaged || st.cs == 5) { return 'locked'; }
  return 'free';
}

function sblGateRender() {
  if (typeof $ != 'function') { return; }
  if (sblGateState() == 'free') {
    $('.sbl-gate-off').removeAttr('disabled').removeClass('sbl-gate-off').css('opacity', '');
    return;
  }
  $(SBL_GATE_SELECTORS).attr('disabled', true).addClass('sbl-gate-off').css('opacity', '0.45');
  $('#stopBtn').removeAttr('disabled').css('opacity', '');
}
// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) END -----
"""

ws = rep(ws, "function sendGcode(gcode) {", gate_block + "\nfunction sendGcode(gcode) {")
ws = rep(ws, """  if (!show) {
    bar.style.display = 'none';
    return;
  }""", """  if (!show) {
    bar.style.display = 'none';
    if (typeof sblGateRender == 'function') { sblGateRender(); } // SBL v3.5.5: the three gates render with the lock
    return;
  }""")
ws = rep(ws, "  $('.macrobtn').addClass('disabled');\n}",
         "  $('.macrobtn').addClass('disabled');\n  if (typeof sblGateRender == 'function') { sblGateRender(); } // SBL v3.5.5: the three gates render with the lock\n}")
(SRC / "websocket-v23.js").write_text(ws, encoding="utf-8")
print("websocket-v23.js written:", len(ws), "bytes")

# ---------------------------------------------------------------- surfacing-v41
sf = (SRC / "surfacing-v40.js").read_text(encoding="utf-8")

sf = rep(sf, "var surfacingWizardTemplate = `",
         "// surfacing-v41.js - SBL Mission Control v3.5.5 (Dec 13 2026).\n// v3.5.5: EVERY reading box gets its own Set (Dennis, Dec 13 2026 ~17:51 EST) -- the marked per-box Set block before surfSlabLoopPanelHtml; the walk's Set also refuses while the startup lock is on. Plus the video fixes (session video 2026-12-13_17-37-50): the two diagram builders' no-layout fallback now mirrors the end-B flip, so Z4/Z6 never draw swapped when Width/Length are blank; the circle-Z button and its message say Set (was Add); the review grid's columns name each point's own readings (X1 - Y1 - Z1). Corner spec and all cutting math are untouched.\nvar surfacingWizardTemplate = `")

sf = rep(sf, """  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg("A job is running - the walk waits until it finishes."); return; }""",
         """  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg("A job is running - the walk waits until it finishes."); return; }
  if ((typeof surfStartupLocked == "function") && surfStartupLocked()) { surfSlabRender(); surfSlabMsg("The machine is locked - clear the alarm and home it first (the red banner at the top of the main window walks you through it), then Set."); return; }""")

sf = rep(sf, """    ((typeof surfSlabLoopPanelHtml == "function") ? surfSlabLoopPanelHtml() : "") +
    surfSlabJogPad() +""",
         """    ((typeof surfSlabLoopPanelHtml == "function") ? surfSlabLoopPanelHtml() : "") +
    ((typeof surfSlabBoxPanelHtml == "function") ? surfSlabBoxPanelHtml() : "") +
    surfSlabJogPad() +""")

box_block = r"""// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) BEGIN ---
// EVERY BOX ITS OWN SET -- Dennis, at the machine on v3.5.4
// (Dec 13 2026 ~17:51 EST): "The word set is actually there.
// It's just I can't click on it and it'll actually set that
// location" -- on ANY point. His ruling: "Each of those boxes
// need to have its own set." He was right, and the code shows
// why: the word "set:" beside every reading box on the
// capture diagram (surfSlabSvgPoints) is a STATIC TEXT LABEL,
// and the box beside it takes typed numbers only -- no
// element next to any reading has a click handler that
// captures the live coordinate into that box. The only live
// capture on the screen was the walk panel's single step Set,
// which fills only the step the walk is standing on. Below:
// a panel listing all fourteen readings (the walk's own set
// order), each showing what it holds now and carrying its OWN
// Set button. A box Set captures the live machine coordinate
// for that box's axis into that box ONLY, through the very
// stores the walk itself writes (corner edits for X/Y, the
// landed point for Z), so a set made here and the same set
// made by the walk produce the same job. It never advances
// the walk, it forces continuous jog off like every Set, and
// every refusal (not connected, job running, startup lock on,
// no live reading, a height with no point to land on yet) is
// SAID on the wizard, never silent.
function surfSlabBoxSet(label) {
  if (typeof surfSlabLoopSets == "undefined") { return; }
  var def = null, i;
  for (i = 1; i < surfSlabLoopSets.length; i++) { if (surfSlabLoopSets[i] && surfSlabLoopSets[i].label == label) { def = surfSlabLoopSets[i]; break; } }
  if (!def) { return; }
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg(label + " was NOT set - not connected to the machine. Connect first, then Set."); return; }
  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg(label + " was NOT set - a job is running. Sets wait until the job is finished or stopped."); return; }
  if ((typeof surfStartupLocked == "function") && surfStartupLocked()) { surfSlabRender(); surfSlabMsg(label + " was NOT set - the machine is locked. Clear the alarm and home it first (the red banner at the top of the main window walks you through it), then Set."); return; }
  var st = surfStatus();
  var w = (st && st.machine && st.machine.position) ? st.machine.position.work : null;
  if (!w) { surfSlabRender(); surfSlabMsg(label + " was NOT set - no live position reading from the machine yet. Give it a moment, then Set again."); return; }
  // The walk's own continuous-jog force-off, mirrored
  // exactly (v3.4.1, carried into the loop): a Set lands,
  // continuous jog goes OFF before the next set.
  function boxForceJogOff() {
    if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
      if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
      if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
    }
  }
  if (def.kind == "z") {
    if (typeof w.z != "number" || !isFinite(w.z)) { surfSlabRender(); surfSlabMsg(label + " was NOT set - no live position reading from the machine yet. Give it a moment, then Set again."); return; }
    if (!surfSlabLoopLandZ(def.point, w.z)) { surfSlabRender(); surfSlabMsg(label + " was NOT set - that height has nowhere to land yet. Set this point's corner readings first (its X and Y boxes are in this same list), then Set its height."); return; }
    boxForceJogOff();
    surfSlabRender();
    surfSlabMsg(label + " set - this point's height is now " + surfSlabFmt(w.z) + " " + surfSlabUnitWord() + " (the live reading). Nothing else changed.");
    return;
  }
  var val = w[def.kind];
  if (typeof val != "number" || !isFinite(val)) { surfSlabRender(); surfSlabMsg(label + " was NOT set - no live position reading from the machine yet. Give it a moment, then Set again."); return; }
  if (!surfSlabCornerEdits[def.corner]) { surfSlabCornerEdits[def.corner] = {}; }
  surfSlabCornerEdits[def.corner][def.kind] = val;
  surfSlabLoopRefit();
  boxForceJogOff();
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg(label + " set - its reading is now " + surfSlabFmt(val) + " " + surfSlabUnitWord() + " (the live reading). Nothing else changed.");
}

function surfSlabBoxValue(def) {
  if (typeof surfSlabCornerEdits == "undefined") { return null; }
  if (def.kind == "z") {
    if (def.point >= 0 && def.point < surfSlabPoints.length) { return surfSlabPoints[def.point].z; }
    return null;
  }
  var ed = surfSlabCornerEdits[def.corner] || {};
  var v = ed[def.kind];
  return (typeof v == "number") ? v : null;
}

function surfSlabBoxPanelHtml() {
  if (typeof surfSlabLoopSets == "undefined") { return ""; }
  var rows = "";
  for (var i = 1; i < surfSlabLoopSets.length; i++) {
    var def = surfSlabLoopSets[i];
    if (!def) { continue; }
    var v = surfSlabBoxValue(def);
    rows += "<p style='margin:2px 0;'><b>" + def.label + "</b> " +
      ((v === null) ? "<span class='fg-gray'>not set</span>" : surfSlabFmt(v) + " " + surfSlabUnitWord()) +
      " <button class='button small success' onclick='surfSlabBoxSet(\"" + def.label + "\")'>Set " + def.label + "</button></p>";
  }
  return "<div style='border:1px solid #888; border-radius:6px; padding:8px; margin:0 0 10px;'>" +
    "<p style='margin:0 0 4px;'><b>Set any reading on its own</b></p>" +
    "<p style='margin:0 0 6px;'>Jog to the spot, then press that reading's own Set button - it takes the machine's live reading (in " + surfSlabUnitWord() + ") into that box only. The walk above is untouched: it keeps its own place.</p>" +
    rows + "</div>";
}

function surfSlabPointNames(h) {
  // SBL v3.5.5 VIDEO FIX (session video 2026-12-13_17-37-50,
  // ~6:15 in): after Capture height landed point 1, Dennis
  // read the review grid and said the captured X "should
  // say x one and y one, but it's not" -- the column was
  // headed only "Z1". A corner point's column now names
  // all three of its readings (X1 · Y1 · Z1); the two
  // middle points have no X/Y names of their own and keep
  // their Z name alone. The names come from
  // surfSlabCornerOf -- the same corner mapping the
  // diagrams draw by -- so they cannot drift from it.
  var cn = (typeof surfSlabCornerOf == "function") ? surfSlabCornerOf(h) : null;
  return cn ? ("X" + cn + " · Y" + cn + " · Z" + (h + 1)) : ("Z" + (h + 1));
}
// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) END -----

"""
sf = rep(sf, "function surfSlabLoopPanelHtml() {", box_block + "function surfSlabLoopPanelHtml() {")

# SBL v3.5.5 VIDEO FIX (Dec 13 2026, session video 2026-12-13_17-37-50):
# the no-layout fallback in BOTH diagram builders (surfSlabSvgPoints and
# surfSlabSvgQuad) ran the second end's spots front-to-back, so with the
# Width/Length boxes not filled in, Z4 drew at the FRONT-right and Z6 at
# the BACK-right -- the reverse of the locked corner map the walk speaks.
# The fallback now mirrors surfSlabLayoutPoint's end-B flip. The normal
# (form-filled) path is byte-identical; only the degraded state changes.
sf = rep(sf, "    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : [0, 0.5, 1][i2 % 3];",
         "    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : (i2 < 3 ? [0, 0.5, 1][i2 % 3] : [1, 0.5, 0][i2 % 3]); // SBL v3.5.5 video fix: fallback mirrors the end-B flip -- Z4 back-right, Z6 front-right, always",
         count=2)

# SBL v3.5.5 VIDEO FIXES (same video): the circle-Z button said
# "Add" -- Dennis, ~5:42 in: "It says add that should say set."
# The button and its own guard message now say Set. (The manual
# block's "Add point N by hand" is a different control and is
# NOT touched.) And the review grid's column header names the
# point's own readings via surfSlabPointNames (in the per-box
# block above) -- Dennis, ~6:15 in: the captured X "should say
# x one and y one, but it's not".
sf = rep(sf, "onclick='surfSlabAddCircleZ()'>Add</button>",
         "onclick='surfSlabAddCircleZ()'>Set</button>")
sf = rep(sf, "in the little Z box beside its red circle, then Add.",
         "in the little Z box beside its red circle, then Set.")
sf = rep(sf, """    rows += "<td style='padding:1px 3px; text-align:center;'><b>Z" + (h + 1) + "</b></td>";""",
         """    rows += "<td style='padding:1px 3px; text-align:center;'><b>" + ((typeof surfSlabPointNames == "function") ? surfSlabPointNames(h) : ("Z" + (h + 1))) + "</b></td>"; // SBL v3.5.5 video fix: the column names the readings of the point (X1 - Y1 - Z1)""")
(SRC / "surfacing-v41.js").write_text(sf, encoding="utf-8")
print("surfacing-v41.js written:", len(sf), "bytes")

# ---------------------------------------------------------------- main-v47
mn = (SRC / "main-v46.js").read_text(encoding="utf-8")
mn = rep(mn, 'var SBL_BUILD_LABEL = "SBL Mission Control v3.5.4";',
         'var SBL_BUILD_LABEL = "SBL Mission Control v3.5.5";')

mn = rep(mn, """function sblDragInteractive(node, title) {
  // A press that lands on a control inside the title (a link,
  // a button, a form field) belongs to that control, not to
  // the drag.
  var n = node;
  while (n && n !== title) {
    var tag = (n.tagName || '').toUpperCase();
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || sblDragHasClass(n, 'closer')) {
      return true;
    }
    n = n.parentNode;
  }
  return false;
}""", """function sblDragInteractive(node, title, dlg) {
  // A press that lands on a control inside the title (a link,
  // a button, a form field) belongs to that control, not to
  // the drag. ONE exception (v3.5.5): the dialog's minimize
  // button. Dennis (Dec 13 2026 ~17:56 EST): "When I tried to
  // drag one of the dialogue windows it would auto minimize
  // the program" -- a press landing on the minimize button
  // started no drag (a button is a control), the pull moved
  // nothing, and the release click minimized the dialog out
  // from under him. Now a press on the minimize button starts
  // the drag like any other title press; an UNMOVED press
  // still clicks through and minimizes (the drag leaves its
  // click alive below), and a MOVED press has its click
  // swallowed by the capture guard further down, so a drag
  // can never minimize anything.
  var n = node;
  while (n && n !== title) {
    if (dlg && dlg.__sblMinBtn && n === dlg.__sblMinBtn) {
      return false;
    }
    var tag = (n.tagName || '').toUpperCase();
    if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || sblDragHasClass(n, 'closer')) {
      return true;
    }
    n = n.parentNode;
  }
  return false;
}""")

mn = rep(mn, """  var title = sblDragTitleOf(e.target);
  if (!title) {
    return;
  }
  if (sblDragInteractive(e.target, title)) {
    return;
  }
  var dlg = sblDragDialogOf(title);
  if (!dlg || typeof dlg.getBoundingClientRect !== 'function') {
    return;
  }""", """  var title = sblDragTitleOf(e.target);
  if (!title) {
    return;
  }
  var dlg = sblDragDialogOf(title);
  if (!dlg || typeof dlg.getBoundingClientRect !== 'function') {
    return;
  }
  if (sblDragInteractive(e.target, title, dlg)) {
    return;
  }
  var onMinBtn = false;
  if (dlg.__sblMinBtn) {
    var nb = e.target;
    while (nb && nb !== title) {
      if (nb === dlg.__sblMinBtn) { onMinBtn = true; break; }
      nb = nb.parentNode;
    }
  }""")

mn = rep(mn, """  if (typeof e.preventDefault === 'function') {
    e.preventDefault();
  }
}

function sblDragOnMove(e) {""", """  if (!onMinBtn && typeof e.preventDefault === 'function') {
    e.preventDefault();
  }
}

function sblDragOnMove(e) {""")

mn = rep(mn, """// The drag only ever rewrites the dialog left/top. Its width
// and the fit-content sizing (the v3.1.14 sbl-dialog-fit
// class), its buttons and inputs are never touched, and the""", """// The drag rewrites the dialog left/top -- and, since
// v3.5.5, pins its width/height ONCE at drag start to the
// size it already has, so the drag itself can never resize
// it (the video fix in sblDragOnDown below). The fit-content
// sizing (the v3.1.14 sbl-dialog-fit class), its buttons and
// inputs are never touched, and the""")

mn = rep(mn, """  dlg.style.left = rect.left + 'px';
  dlg.style.top = rect.top + 'px';""", """  dlg.style.left = rect.left + 'px';
  dlg.style.top = rect.top + 'px';
  // SBL v3.5.5 VIDEO FIX (session video 2026-12-13_17-37-50,
  // ~1:02 in): "It's not supposed to resize when I move it."
  // The wizard dialog's size was CSS-driven (it filled the
  // screen); the moment a drag rewrote left/top in px, its
  // used size collapsed to the content width (~1010 px in
  // the video). Pin the size the dialog has at drag start,
  // so a drag changes its place and NOTHING else. The
  // minimize save/restore already carries the inline width,
  // so a later minimize/restore round-trips the pinned size.
  dlg.style.width = (sblDrag.w || rect.width || 0) + 'px';
  dlg.style.height = (sblDrag.h || rect.height || 0) + 'px';""")

mn = rep(mn, """if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('pointerdown', sblDragOnDown);
  document.addEventListener('pointermove', sblDragOnMove);
  document.addEventListener('pointerup', sblDragOnUp);
  document.addEventListener('pointercancel', sblDragOnUp);""", """// SBL v3.5.5: the click-after-drag guard. A press that
// TRAVELS is a drag, not a click -- whatever it lands on.
// These capture-phase listeners watch every press in the
// program: if the pointer moved more than a few pixels
// between press and release, the click the browser fires on
// release is swallowed at the capture phase, before any
// control's own click handler (the minimize button, the
// closer, a docked title bar) can act on it. A dialog drag
// is thereby structurally unable to minimize, close, or
// restore anything; only a press that stays put clicks.
var sblPressTrack = null; // {x, y} of the press in progress
var sblSwallowClickUntil = 0; // swallow clicks until this time

function sblDragPressDown(e) {
  if (e && typeof e.clientX == 'number' && typeof e.clientY == 'number') {
    sblPressTrack = { x: e.clientX, y: e.clientY };
  }
}

function sblDragPressUp(e) {
  if (sblPressTrack && e && typeof e.clientX == 'number' && typeof e.clientY == 'number') {
    var dx = e.clientX - sblPressTrack.x;
    var dy = e.clientY - sblPressTrack.y;
    if ((dx * dx) + (dy * dy) > 36) {
      sblSwallowClickUntil = Date.now() + 1000;
    }
  }
  sblPressTrack = null;
}

function sblDragSwallowClick(e) {
  if (Date.now() <= sblSwallowClickUntil) {
    sblSwallowClickUntil = 0;
    if (e) {
      if (typeof e.stopPropagation == 'function') { e.stopPropagation(); }
      if (typeof e.stopImmediatePropagation == 'function') { e.stopImmediatePropagation(); }
      if (typeof e.preventDefault == 'function') { e.preventDefault(); }
    }
    return false;
  }
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('pointerdown', sblDragPressDown, true);
  document.addEventListener('pointerup', sblDragPressUp, true);
  document.addEventListener('click', sblDragSwallowClick, true);
  document.addEventListener('pointerdown', sblDragOnDown);
  document.addEventListener('pointermove', sblDragOnMove);
  document.addEventListener('pointerup', sblDragOnUp);
  document.addEventListener('pointercancel', sblDragOnUp);""")
(SRC / "main-v47.js").write_text(mn, encoding="utf-8")
print("main-v47.js written:", len(mn), "bytes")

# ---------------------------------------------------------------- keyboard-v4
# SBL v3.5.5 VIDEO FIX (session video 2026-12-13_17-37-50, ~1:37 in
# and again ~3:30 in): Dennis could DELETE in the surfacing form
# but could not TYPE -- "I can delete it, but I can't do nothing
# here... It's not letting me input anything." Root cause: the
# v3.5.2 typing guard's capture-phase listener called
# preventDefault() on EVERY blocked press. Digits 0, 1, 2 and "."
# are shortcut keys (jogSpeedM "0", aM "1", aP "2", jogSpeedP
# "."), so in any text box those keydowns were classified
# block-typing and preventDefault ate the characters themselves:
# "20400" landed as "4" (visible in the video at ~3:50). The
# guard's VERDICTS are unchanged; the listener now splits its
# handling -- block-typing stops propagation ONLY (the shortcut
# bindings never see the press, and the character lands as text,
# which was the guard's whole point); block-offline keeps
# preventDefault as well.
kb = (SRC / "keyboard-v3.js").read_text(encoding="utf-8")
kb = rep(kb, "var keyboardShortcuts = false;",
         "// keyboard-v4.js - SBL Mission Control v3.5.5 (Dec 13 2026).\n// v3.5.5 VIDEO FIX: the typing guard's listener no longer preventDefaults a press blocked for typing -- a shortcut key typed in a box is TEXT again (in v3.5.2/v3.5.4, typing 20400 into a box landed as \"4\"). Guard verdicts unchanged; only the listener's handling split.\nvar keyboardShortcuts = false;")
kb = rep(kb, """    var sblGuardListener = function(evt) {
      if (sblHotkeyGuard(evt) !== "allow") {
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        evt.preventDefault();
      }
    };""",
         """    var sblGuardListener = function(evt) {
      var sblVerdict = sblHotkeyGuard(evt);
      if (sblVerdict === "block-typing") {
        // A key being typed is TEXT: stop the shortcut
        // bindings from seeing the press, and NOTHING
        // more. preventDefault here eats the character
        // itself -- digits 0, 1, 2 and "." are shortcut
        // keys, so "20400" used to land as "4" (v3.5.5
        // video fix, session video 2026-12-13_17-37-50).
        evt.stopPropagation();
        evt.stopImmediatePropagation();
      } else if (sblVerdict === "block-offline") {
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        evt.preventDefault();
      }
    };""")
(SRC / "keyboard-v4.js").write_text(kb, encoding="utf-8")
print("keyboard-v4.js written:", len(kb), "bytes")

# ---------------------------------------------------------------- app-index-v63
html = (ROOT / "app-index-v62.html").read_text(encoding="utf-8")
html = rep(html, "SBL Mission Control v3.5.4", "SBL Mission Control v3.5.5")
html = rep(html, "SBL Mission Control build v3.5.4", "SBL Mission Control build v3.5.5")
(ROOT / "app-index-v63.html").write_text(html, encoding="utf-8")
print("app-index-v63.html written:", len(html), "bytes")

# ---------------------------------------------------------------- package
pkg = json.loads((SRC / "package-v3.5.4.json").read_text(encoding="utf-8"))
pkg["version"] = "3.5.5"
(SRC / "package-v3.5.5.json").write_text(json.dumps(pkg, indent=2) + "\n", encoding="utf-8")
print("package-v3.5.5.json written")
print("PATCH-V355-OK")
