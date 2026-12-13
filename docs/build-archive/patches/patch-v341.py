#!/usr/bin/env python3
# patch-v341.py -- SBL CONTROL v3.4.1 (Dec 13 2026). THE
# VIDEO FIXES, built on the deployed v3.4.0 sources.
#
# Every item comes from Dennis's first v3.4.0 run, recorded
# 14:54 EST Dec 13 2026 (2026-12-13_14-54-43.mkv; frames in
# ~/workspace/drive-media-analysis/frames-1454/, transcript
# in ~/workspace/drive-media-analysis/transcripts_work/
# obs-1454/). Dennis, ~15:23 EST: "we need to fix these
# issues before capturing more video."
#
#   1. "This Is My Machine" Save feedback (~2:53 in the
#      video: he clicks Save my machine and says "nothing's
#      happening"). The old code called Metro.dialog.close()
#      with no target and set no message -- a good save
#      looked exactly like a dead button. Now a verified
#      save SPEAKS (green "Saved - your machine is on
#      record." on the dialog's message row), then the
#      dialog closes by its own element (the wizard Stage
#      closes' pattern) after a moment so he sees it land.
#      The storage-refused path keeps its red message and
#      stays open. PLUS: when a travel field has nothing on
#      record, it is prefilled from the connected
#      controller's own GRBL settings ($130/$131/$132,
#      already read into grblParams by the status channel),
#      with a note saying where the numbers came from --
#      in the video he had to leave the program and look
#      his X-Carve's travel up.
#   2. Minimizable dialogs (Dennis ~15:20 EST; placement
#      RULED ~15:21 EST: the title bar docks at the BOTTOM
#      of the screen). Every Metro pop-up gets a minimize
#      button on its title bar, centrally (one observer +
#      delegated handlers, like the v3.2.1 drag). Minimized:
#      body hidden, title bar docked on the bottom edge,
#      several side by side without overlap; click the
#      docked bar to restore size, place and contents.
#      The drag handler already refuses title-bar buttons;
#      it also now refuses a minimized dialog outright.
#   3. Capture-screen layout. In the video the two lines
#      under the capture diagram ballooned (they were SVG
#      text, scaling with the picture on his wide screen),
#      ran over the Y4/Y2 set boxes and off the right edge.
#      They now ride under the picture as ordinary HTML --
#      body size, wrapped, clear of the boxes -- and the
#      picture itself is capped at 680px wide so the whole
#      capture dialog (diagram + right rail) fits the
#      viewport at 1920x1080 and 1366x768. The corner set
#      boxes widen 84 -> 104px and the review grid inputs
#      96 -> 104px, so a 7-character value (-19.875)
#      renders in full.
#   4. Edge-walk tidy + safety. (a) While the guided walk
#      runs, the circle-side Z entry no longer floats over
#      the diagram. (b) When an edge is Set and the walk
#      advances, continuous jog is forced OFF (travel
#      stopped, shared mode cleared) -- at ~7:20 in the
#      video continuous travel was still armed while he
#      crept up on an edge: "that was almost bad." He can
#      re-arm it deliberately for the next edge.
#
# OUT of scope, untouched: the X/Y set-label numbering,
# the values the set boxes display (raw machine
# coordinates stay -- see the Dec 13 ~15:25 EST spec
# revision in the manifest), all dimension/compensation
# math, the SBLControl rename. NO cutting math changes:
# the G-code generator and every geometry function are
# byte-identical to v3.4.0, and the harness proves it.
#
# This patch produces four files:
#   main-v40.js         -> main-v41.js
#   app-index-v56.html  -> app-index-v57.html (stamps only)
#   package-v3.4.0.json -> package-v3.4.1.json (version)
#   surfacing-v36.js    -> surfacing-v37.js
#
# DEPLOY: Dennis ordered these fixes before any more
# video (~15:23 EST) under his deploy-on-completion order
# for the video fixes; Control was closed at ~15:10 EST.
# Deploy follows the green harness if the app is still
# not running; the app is NOT relaunched.
import io
import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "src")


def rd(path):
    with io.open(path, "r", encoding="utf-8") as f:
        return f.read()


def wr(path, text):
    with io.open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def rep(text, old, new, count, label):
    found = text.count(old)
    if found != count:
        print("FAIL: %s -- expected %d occurrence(s), found %d" % (label, count, found))
        sys.exit(1)
    print("ok: %s (%d)" % (label, count))
    return text.replace(old, new)


# ------------------------------------------------------------------
# 1. main-v41.js -- label, drag guard, machine dialog, minimize block
# ------------------------------------------------------------------
main = rd(os.path.join(SRC, "main-v40.js"))
main = rep(main,
           'var SBL_BUILD_LABEL = "Struck By Lightning v3.4.0";',
           'var SBL_BUILD_LABEL = "Struck By Lightning v3.4.1";',
           1, "main: version label")

# -- Item 2 (drag coexistence): a minimized dialog is not
#    draggable until restored.
main = rep(main,
           """  var dlg = sblDragDialogOf(title);
  if (!dlg || typeof dlg.getBoundingClientRect !== 'function') {
    return;
  }""",
           """  var dlg = sblDragDialogOf(title);
  if (!dlg || typeof dlg.getBoundingClientRect !== 'function') {
    return;
  }
  if (dlg.classList && typeof dlg.classList.contains === 'function' && dlg.classList.contains('sbl-minimized')) {
    return; // SBL (v3.4.1): a docked (minimized) dialog is not draggable -- restore it first.
  }""",
           1, "main: the drag refuses a minimized dialog")

# -- Item 1a: prefill empty travel fields from the
#    controller's own GRBL settings, with the note.
main = rep(main,
           """function sblMachineOpen() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad() || { travelX: 0, travelY: 0, travelZ: 0, cutter: "dewalt-611", drive: "belt" };""",
           """function sblMachineOpen() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad() || { travelX: 0, travelY: 0, travelZ: 0, cutter: "dewalt-611", drive: "belt" };
  // SBL (v3.4.1, Dec 13 2026): Dennis's first-run video --
  // the travel fields opened EMPTY and he had to leave
  // the program and look his machine's travel up. The
  // connected controller already knows its own travels
  // (GRBL $130/$131/$132, read into grblParams by the
  // status channel): when a field has nothing on record,
  // offer the controller's own numbers, plainly labelled
  // as its numbers -- he checks them, then Saves.
  var sblMchFromCtl = [];
  try {
    if (typeof grblParams !== "undefined" && grblParams) {
      var sblCtlMap = [["travelX", "$130"], ["travelY", "$131"], ["travelZ", "$132"]];
      for (var sblCi = 0; sblCi < sblCtlMap.length; sblCi++) {
        var sblKey = sblCtlMap[sblCi][0];
        if (!prof[sblKey]) {
          var sblCv = parseFloat(grblParams[sblCtlMap[sblCi][1]]);
          if (isFinite(sblCv) && sblCv > 0) { prof[sblKey] = sblCv; sblMchFromCtl.push(sblKey); }
        }
      }
    }
  } catch (e) { sblMchFromCtl = []; }""",
           1, "main: machine dialog prefill from the controller")
main = rep(main,
           '''    "<p>Tell the program what your machine is, once. From then on the Tool Setup speaks to THIS machine - its router or spindle, its drive.</p>" +''',
           '''    "<p>Tell the program what your machine is, once. From then on the Tool Setup speaks to THIS machine - its router or spindle, its drive.</p>" +
    (sblMchFromCtl.length ? "<p class='fg-cyan'>The travel numbers below came from your controller's own settings - check them, then Save my machine.</p>" : "") +''',
           1, "main: machine dialog prefill note")

# -- Item 1b: the save speaks, then the dialog closes by
#    its own element.
main = rep(main,
           """  if (!sblMachineSave(prof)) { sblSetHtml("sblMchMsg", "The profile could not be saved - storage refused the write."); return; }
  Metro.dialog.close();
}""",
           """  if (!sblMachineSave(prof)) { sblSetHtml("sblMchMsg", "The profile could not be saved - storage refused the write."); return; }
  // SBL (v3.4.1, Dec 13 2026): the video Dennis sent back
  // showed him clicking Save and saying "nothing's
  // happening" -- the old code called Metro.dialog.close()
  // with no target and set no message, so a good save
  // looked exactly like a dead button. Now the save SPEAKS
  // (a green line on the dialog's own message row), and
  // the dialog closes by its own element -- the pattern
  // the wizard's Stage closes already use -- after a
  // moment, so he sees the confirmation land.
  var sblMchMsgEl = document.getElementById("sblMchMsg");
  if (sblMchMsgEl) { sblMchMsgEl.className = "fg-green"; sblMchMsgEl.innerHTML = "Saved - your machine is on record."; }
  var sblMchClose = function() {
    try {
      var el = document.getElementById("sblMchMsg");
      var d = (el && el.closest) ? el.closest(".dialog") : null;
      if (d && typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.close) { Metro.dialog.close(d); }
    } catch (e) {}
  };
  if (typeof setTimeout === "function") { setTimeout(sblMchClose, 1200); } else { sblMchClose(); }
}""",
           1, "main: machine save feedback + targeted close")

MAIN_BLOCK = r'''
// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---
// MINIMIZABLE DIALOGS (Dennis, Dec 13 2026 ~15:20 EST: "I'd
// like to be able to minimize those dialog boxes" -- and
// ~15:21 EST, the placement ruled by him: the title bar
// DOCKS AT THE BOTTOM OF THE SCREEN). In his v3.4.0 video
// the wizard dialog covered the DRO while he set an edge
// and there was no way to tuck it aside. Now every Metro
// pop-up carries a minimize button on its title bar.
// Minimized: the dialog's body (content + actions) hides,
// its width narrows to a dock strip, and the title bar sits
// on the bottom edge of the screen -- several minimized
// dialogs line up side by side, none over another. Click
// the docked title bar (or its button again) and the dialog
// comes back at the size and place it left, with everything
// typed into it untouched: minimizing hides, it never
// closes. Central, like the v3.2.1 drag: one observer +
// one delegated click handler cover every dialog, created
// now or later, from any part of the program. The drag
// handler already refuses presses on title-bar buttons, so
// the minimize button never starts a drag, and a minimized
// dialog is not draggable (the drag handler checks the
// sbl-minimized class) until it is restored. Per-open state
// only: a reopened dialog starts unminimized, as before.
var sblDockedDialogs = []; // minimized dialogs, in dock order

function sblMinHasClass(el, cls) {
  return !!(el && el.classList && typeof el.classList.contains === 'function' && el.classList.contains(cls));
}

function sblMinTitleOf(dlg) {
  if (!dlg || !dlg.children) { return null; }
  for (var i = 0; i < dlg.children.length; i++) {
    if (sblMinHasClass(dlg.children[i], 'dialog-title')) { return dlg.children[i]; }
  }
  return null;
}

function sblMinDialogOf(node) {
  var n = node;
  while (n && n !== document) {
    if (sblMinHasClass(n, 'dialog')) { return n; }
    n = n.parentNode;
  }
  return null;
}

function sblMinLayoutDock() {
  var x = 8;
  for (var i = 0; i < sblDockedDialogs.length; i++) {
    var el = sblDockedDialogs[i];
    el.style.left = x + 'px';
    el.style.top = 'auto';
    el.style.bottom = '0px';
    x += (el.offsetWidth || 264) + 8;
  }
}

function sblMinHideOverlay(dlg, hide) {
  // Metro parks the dialog's overlay right before it in
  // the DOM. While the dialog is docked the overlay goes
  // too -- a dimmed, blocked screen behind a tucked-away
  // title bar would defeat the whole point (Dennis needs
  // the DRO and the machine controls back). Best-effort:
  // only a sibling that is plainly an overlay is touched.
  try {
    var sib = dlg.previousElementSibling;
    if (sib && String(sib.className || '').indexOf('overlay') >= 0) {
      if (hide) {
        if (typeof sib.__sblMinDisplay === 'undefined') { sib.__sblMinDisplay = sib.style.display || ''; }
        sib.style.display = 'none';
      } else if (typeof sib.__sblMinDisplay !== 'undefined') {
        sib.style.display = sib.__sblMinDisplay;
        delete sib.__sblMinDisplay;
      }
    }
  } catch (e) {}
}

function sblMinSet(dlg, minimize) {
  if (!dlg) { return; }
  var isMin = sblMinHasClass(dlg, 'sbl-minimized');
  if (minimize === isMin) { return; }
  var i;
  if (minimize) {
    var st = {
      left: dlg.style.left || '', top: dlg.style.top || '', bottom: dlg.style.bottom || '',
      width: dlg.style.width || '', hidden: []
    };
    for (i = 0; i < dlg.children.length; i++) {
      var ch = dlg.children[i];
      if (!sblMinHasClass(ch, 'dialog-title')) {
        st.hidden.push({ el: ch, display: ch.style.display || '' });
        ch.style.display = 'none';
      }
    }
    dlg.__sblMinState = st;
    if (dlg.classList && typeof dlg.classList.add === 'function') { dlg.classList.add('sbl-minimized'); }
    dlg.style.position = 'fixed';
    dlg.style.width = '264px';
    sblDockedDialogs.push(dlg);
    sblMinHideOverlay(dlg, true);
    sblMinLayoutDock();
  } else {
    var idx = sblDockedDialogs.indexOf(dlg);
    if (idx >= 0) { sblDockedDialogs.splice(idx, 1); }
    var st2 = dlg.__sblMinState || { left: '', top: '', bottom: '', width: '', hidden: [] };
    for (i = 0; i < st2.hidden.length; i++) { st2.hidden[i].el.style.display = st2.hidden[i].display; }
    dlg.style.left = st2.left;
    dlg.style.top = st2.top;
    dlg.style.bottom = st2.bottom;
    dlg.style.width = st2.width;
    if (dlg.classList && typeof dlg.classList.remove === 'function') { dlg.classList.remove('sbl-minimized'); }
    delete dlg.__sblMinState;
    sblMinHideOverlay(dlg, false);
    sblMinLayoutDock();
  }
  var btn = dlg.__sblMinBtn;
  if (btn) { btn.textContent = minimize ? '+' : '\u2013'; btn.title = minimize ? 'Restore this dialog' : 'Minimize this dialog'; }
}

function sblMinToggle(dlg) { sblMinSet(dlg, !sblMinHasClass(dlg, 'sbl-minimized')); }

function sblMinDecorate(dlg) {
  if (!dlg || dlg.__sblMinDecorated) { return; }
  var title = sblMinTitleOf(dlg);
  if (!title || typeof document === 'undefined' || typeof document.createElement !== 'function') { return; }
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'button square sbl-dialog-min-btn';
  btn.textContent = '\u2013';
  btn.title = 'Minimize this dialog';
  btn.style.cssText = 'margin-right:4px; min-width:26px;';
  btn.addEventListener('click', function(ev) {
    if (ev && ev.stopPropagation) { ev.stopPropagation(); }
    sblMinToggle(dlg);
  });
  // Ride at the front of the title bar's own controls: just
  // before the closer when there is one, else at its end.
  var closer = null;
  for (var i = 0; i < title.children.length; i++) {
    if (sblMinHasClass(title.children[i], 'closer')) { closer = title.children[i]; break; }
  }
  if (closer && title.insertBefore) { title.insertBefore(btn, closer); } else { title.appendChild(btn); }
  dlg.__sblMinDecorated = true;
  dlg.__sblMinBtn = btn;
}

function sblMinDecorateAll(root) {
  var scope = root || document;
  if (!scope || typeof scope.querySelectorAll !== 'function') { return; }
  var list = scope.querySelectorAll('.dialog');
  for (var i = 0; i < list.length; i++) { sblMinDecorate(list[i]); }
}

function sblMinOnClick(e) {
  // A click anywhere on a DOCKED title bar restores its
  // dialog (the button toggles too, through its own
  // handler, which stops this one from also firing).
  if (!e || !e.target) { return; }
  var dlg = sblMinDialogOf(e.target);
  if (!dlg || !sblMinHasClass(dlg, 'sbl-minimized')) { return; }
  var title = sblMinTitleOf(dlg);
  var n = e.target, onTitle = false;
  while (n && n !== dlg) { if (n === title) { onTitle = true; break; } n = n.parentNode; }
  if (onTitle) { sblMinSet(dlg, false); }
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('click', sblMinOnClick);
  try {
    var sblMinStyle = document.createElement('style');
    sblMinStyle.textContent = '.dialog.sbl-minimized { z-index: 1050 !important; } .dialog.sbl-minimized .dialog-title { cursor: pointer; }';
    (document.head || document.documentElement).appendChild(sblMinStyle);
  } catch (sblMinStyleErr) {}
  sblMinDecorateAll(document);
  if (typeof MutationObserver !== 'undefined' && document.body) {
    var sblMinObserver = new MutationObserver(function(muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes || [];
        for (var j = 0; j < added.length; j++) {
          var node = added[j];
          if (!node || node.nodeType !== 1) { continue; }
          if (sblMinHasClass(node, 'dialog')) { sblMinDecorate(node); }
          else { sblMinDecorateAll(node); }
        }
      }
    });
    sblMinObserver.observe(document.body, { childList: true, subtree: true });
  }
}
// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) END -----
'''

anchor_main = "// --- SBL Tool Sheet (main-v40, v3.4.0, Dec 13 2026) END -----"
main = rep(main, anchor_main, anchor_main + "\n" + MAIN_BLOCK, 1, "main: the Minimizable dialogs block")
wr(os.path.join(SRC, "main-v41.js"), main)
print("wrote src/main-v41.js")

# ------------------------------------------------------------------
# 2. app-index-v57.html -- stamps only (same treatment as
#    v3.4.0: the tool-sheet menu markers keep their name)
# ------------------------------------------------------------------
html = rd(os.path.join(BASE, "app-index-v56.html"))
html = rep(html, "app-index-v56", "app-index-v57", 3, "html: self stamp")
html = rep(html, "main-v40 fires", "main-v41 fires", 1, "html: main stamp")
html = rep(html, "SBL v3.4.0 tool sheet item", "SBL @@TS@@ tool sheet item", 2, "html: protect v3.4.0 markers")
html = rep(html, "v3.4.0", "v3.4.1", 6, "html: version stamps")
html = rep(html, "SBL @@TS@@ tool sheet item", "SBL v3.4.0 tool sheet item", 2, "html: restore v3.4.0 markers")
wr(os.path.join(BASE, "app-index-v57.html"), html)
print("wrote app-index-v57.html")

# ------------------------------------------------------------------
# 3. package-v3.4.1.json -- version only
# ------------------------------------------------------------------
pkg = rd(os.path.join(SRC, "package-v3.4.0.json"))
pkg = rep(pkg, '"version": "3.4.0"', '"version": "3.4.1"', 1, "package: version")
wr(os.path.join(SRC, "package-v3.4.1.json"), pkg)
print("wrote src/package-v3.4.1.json")

# ------------------------------------------------------------------
# 4. surfacing-v37.js -- Items 3 + 4. Presentation and the
#    walk only: the generator and every geometry function
#    stay byte-identical (the harness proves it).
# ------------------------------------------------------------------
surf = rd(os.path.join(SRC, "surfacing-v36.js"))

# -- Item 3a: the capture picture stops ballooning -- its
#    width is capped, so its text stays near body size and
#    the dialog (picture + right rail) fits the viewport.
surf = rep(surf,
           """  var s = "<svg viewBox='0 0 500 240' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='100' y='28' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";
  if (typeof surfSlabGuideSvgEdges == "function") { s += surfSlabGuideSvgEdges(); }""",
           """  var s = "<svg viewBox='0 0 500 240' style='width:100%; max-width:680px; background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='100' y='28' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";
  if (typeof surfSlabGuideSvgEdges == "function") { s += surfSlabGuideSvgEdges(); }""",
           1, "surf: capture picture capped at 680px wide")

# -- Item 3b: the two caption lines leave the SVG (where
#    they scaled with the picture, ballooned over the
#    Y4/Y2 set boxes and ran off the right edge) and ride
#    under it as ordinary HTML.
surf = rep(surf,
           """  s += "<text x='250' y='218' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>Six capture points: the corners + the middle of each end</text>" +
    "<text x='250' y='234' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>Corner X/Y set positions (" + surfSlabUnitWord() + ") in the boxes around the outline - type over one to fix it</text></svg>";""",
           """  s += "</svg>"; // SBL (v3.4.1): the caption lines live under the picture as HTML now (see capHtml below)""",
           1, "surf: captions leave the SVG")
surf = rep(surf,
           """  if (surfSlabPoints.length >= 6) {
    return "<div style='position:relative;'>" + s + boxes + "</div>";
  }""",
           """  // SBL (v3.4.1, Dec 13 2026): the two caption lines ride
  // UNDER the picture as ordinary HTML. Inside the SVG they
  // scaled with the picture -- on Dennis's wide screen they
  // ballooned, ran over the Y4/Y2 set boxes and off the
  // right edge (his v3.4.0 video). As HTML they stay body
  // size, wrap, and sit clear of the boxes.
  var capHtml = "<p style='font-size:13px; color:#222222; text-align:center; margin:4px 0 0 0;'>Six capture points: the corners + the middle of each end</p>" +
    "<p style='font-size:13px; color:#222222; text-align:center; margin:2px 0 0 0;'>Corner X/Y set positions (" + surfSlabUnitWord() + ") in the boxes around the outline - type over one to fix it</p>";
  if (surfSlabPoints.length >= 6) {
    return "<div style='position:relative;'>" + s + boxes + "</div>" + capHtml;
  }""",
           1, "surf: captions as HTML under the picture")

# -- Item 3c: the corner set boxes widen so a 7-character
#    value renders in full.
surf = rep(surf,
           """    var inStyle = captured ? "width:84px; font-weight:bold; color:#222222;" : "width:84px; color:#8a8a8a;";""",
           """    var inStyle = captured ? "width:104px; font-size:13px; font-weight:bold; color:#222222;" : "width:104px; font-size:13px; color:#8a8a8a;"; // SBL (v3.4.1): 104px -- a 7-character value (-19.875) renders in full; the video showed 19.875 / 16.982 / 14.875 clipped at 84px""",
           1, "surf: corner set boxes 84 -> 104px")

# -- Item 4a: while the edge walk runs, the circle-side Z
#    entry stays closed.
surf = rep(surf,
           """  var box = "<div style='position:absolute; top:" + topPct + "%; " + sideCss + " background:#ffffff; border:1px solid #8a8a8a; border-radius:4px; padding:3px 6px; font-size:13px; color:#222222; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,0.25);'>Z <input id='surfSlabCircleZ' type='number' style='width:64px;'> " + surfSlabUnitWord() + " <button class='button primary small' onclick='surfSlabAddCircleZ()'>Add</button></div>";
  return "<div style='position:relative;'>" + s + boxes + box + "</div>";
}""",
           """  var box = "<div style='position:absolute; top:" + topPct + "%; " + sideCss + " background:#ffffff; border:1px solid #8a8a8a; border-radius:4px; padding:3px 6px; font-size:13px; color:#222222; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,0.25);'>Z <input id='surfSlabCircleZ' type='number' style='width:64px;'> " + surfSlabUnitWord() + " <button class='button primary small' onclick='surfSlabAddCircleZ()'>Add</button></div>";
  if (typeof surfSlabGuideStep != "undefined" && surfSlabGuideStep >= 1 && surfSlabGuideStep <= 4) {
    // SBL (v3.4.1, Dec 13 2026): while the guided edge walk
    // is running, the circle-side Z entry stays CLOSED --
    // in Dennis's video it floated over the diagram through
    // the whole walk. The walk owns the screen; the Z box
    // returns when the walk stops or completes.
    return "<div style='position:relative;'>" + s + boxes + "</div>" + capHtml;
  }
  return "<div style='position:relative;'>" + s + boxes + box + "</div>" + capHtml;
}""",
           1, "surf: Z entry closed during the walk + captions on the capture return")

# -- Item 3d: the review grid inputs widen to match.
surf = rep(surf,
           """      rows += "<td style='padding:1px 3px;'><input id='surfSlabPt" + i + axes[a][0] + "' type='number' style='width:96px;' value='" + surfSlabFmt(val) + "' onchange='surfSlabEditPoint(" + i + ")'></td>";""",
           """      rows += "<td style='padding:1px 3px;'><input id='surfSlabPt" + i + axes[a][0] + "' type='number' style='width:104px;' value='" + surfSlabFmt(val) + "' onchange='surfSlabEditPoint(" + i + ")'></td>"; // SBL (v3.4.1): 104px, matching the diagram set boxes -- 7-character values in full""",
           1, "surf: review grid inputs 96 -> 104px")

# -- Item 4b: an edge Set forces continuous jog OFF before
#    the next edge.
surf = rep(surf,
           """  var done = surfSlabGuideStep >= 4;
  surfSlabGuideStep = done ? 5 : surfSlabGuideStep + 1;
  surfSlabRender();""",
           """  var done = surfSlabGuideStep >= 4;
  surfSlabGuideStep = done ? 5 : surfSlabGuideStep + 1;
  // SBL (v3.4.1, Dec 13 2026): an edge is SET -- continuous
  // jog goes OFF before the next edge. In Dennis's video
  // (~7:20) continuous travel was still armed while he
  // crept up on an edge: "that was almost bad." Any travel
  // still running stops, the shared mode flag clears (the
  // wizard pad re-renders unchecked), and he re-arms it
  // deliberately if he wants it for the next edge.
  if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
    if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
    if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
  }
  surfSlabRender();""",
           1, "surf: edge Set forces continuous jog off")

wr(os.path.join(SRC, "surfacing-v37.js"), surf)
print("wrote src/surfacing-v37.js")

print("patch-v341 complete")
