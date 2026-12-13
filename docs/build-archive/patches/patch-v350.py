# patch-v350.py -- SBL CONTROL v3.5.0 (Dec 13 2026)
# THE UNIFIED LOOP WALK RELEASE (Dennis, dictated Dec 13 2026
# ~15:25-15:36 EST; design LOCKED ~15:47 EST in
# dimensioning-and-machine-design.md):
#   A. the unified loop walk replaces the split edge walk +
#      height capture as the wizard's primary capture path
#   B. corner set labels by Dennis's confirmed map (corner 1
#      front-left X1/Y1, 2 back-left X2/Y2, 3 back-right
#      X3/Y3, 4 front-right X4/Y4); Z4 back-right, Z6
#      front-right (layout end B runs back-to-front)
#   C. the isometric diagram, operator view, profile-shaped
#      surface, fixed point locations
#   D. stored 0,0 at corner 1 -- HARD GATE: not shipped (the
#      harness proves it would change generated jobs; the
#      conflict is recorded in the notes for Dennis's ruling)
#   E. the wood database grows by 20 (Purple Heart, African
#      Bubinga, Mahogany + 17 North American natives), with a
#      seed-merge on load so stored libraries gain them
#   F. "My wood is not listed here" -- a wood-request row in
#      the Tool Setup dialog, opening the fork's issues page
#   G. the startup jump waits for connect + unlock + homing
# Outputs: src/main-v42.js, app-index-v58.html,
# src/package-v3.5.0.json, src/surfacing-v38.js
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
        print("FAIL %s: expected %d occurrence(s), found %d" % (label, count, n))
        sys.exit(1)
    print("ok   %s (%d)" % (label, count))
    return text.replace(old, new)

def splice(text, start_marker, end_marker, new_text, label):
    a = text.index(start_marker)
    b = text.index(end_marker, a)
    print("ok   %s (spliced %d chars)" % (label, b - a))
    return text[:a] + new_text + text[b:]

# ================= surfacing-v37.js -> surfacing-v38.js =================
surf = rd("src/surfacing-v37.js")

# ---- B (layout): end B runs back-to-front, so point 4 is the
# back corner of its end and point 6 the front corner.
surf = rep(surf, r"""  var p = dia / 2 + (i < 3 ? 0 : 1) * (prim - dia);
  var s = dia / 2 + [0, 0.5, 1][i % 3] * (sec - dia);""",
r"""  var p = dia / 2 + (i < 3 ? 0 : 1) * (prim - dia);
  // SBL (v3.5.0, Dec 13 2026): end B runs BACK to FRONT --
  // Dennis's loop order (corner 3, back-right, is point 4;
  // corner 4, front-right, is point 6), so the second
  // end's across-fraction runs 1 -> 0.5 -> 0 where the
  // first end's runs 0 -> 0.5 -> 1. The six physical spots
  // are the same set; points 4 and 6 trade places in the
  // numbering, exactly as the locked spec records.
  var secFrac = [0, 0.5, 1][i % 3];
  if (i >= 3) { secFrac = 1 - secFrac; }
  var s = dia / 2 + secFrac * (sec - dia);""", 1, "B: layout end B back-to-front")

# ---- B (labels): the corner-of-index helper + the point
# target, inserted right after surfSlabCornerTarget.
surf = rep(surf, r"""function surfSlabEditCorner(ci, axis) {""",
r"""function surfSlabCornerOf(ci) {
  // SBL (v3.5.0, Dec 13 2026): which corner of the slab a
  // layout corner index IS, in Dennis's confirmed mapping
  // (dimensioning-and-machine-design.md, LOCKED): corners
  // count around the slab from the front-left -- 1 front-
  // left, 2 back-left, 3 back-right, 4 front-right -- and
  // a corner's X box and Y box share its number. Read off
  // the layout grid in machine space, so it holds for
  // either grain direction. The middle points return 0.
  if (ci != 0 && ci != 2 && ci != 3 && ci != 5) { return 0; }
  var lp = surfSlabLayoutPoint(ci);
  if (!lp) { return 0; }
  var cornerIdxs = [0, 2, 3, 5];
  var mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, j, q;
  for (j = 0; j < cornerIdxs.length; j++) {
    q = surfSlabLayoutPoint(cornerIdxs[j]);
    if (!q) { return 0; }
    if (q.x < mnx) { mnx = q.x; }
    if (q.x > mxx) { mxx = q.x; }
    if (q.y < mny) { mny = q.y; }
    if (q.y > mxy) { mxy = q.y; }
  }
  var leftSide = lp.x <= (mnx + mxx) / 2;
  var frontSide = lp.y <= (mny + mxy) / 2;
  return frontSide ? (leftSide ? 1 : 4) : (leftSide ? 2 : 3);
}

function surfSlabPointTarget(i) {
  // SBL (v3.5.0, Dec 13 2026): where a capture point
  // belongs, from the corner state as it stands -- a
  // corner point at its own corner target; a MIDDLE point
  // at the middle of its own end (the mean of that end's
  // two corner targets). This is where the loop walk's Z
  // sets land, and where the circle-side Z entry lands:
  // one definition, so a point from any path sits where
  // the same point from any other path sits.
  if (i == 1 || i == 4) {
    var endCorners = i == 1 ? [0, 2] : [3, 5];
    var ta = surfSlabCornerTarget(endCorners[0]);
    var tb = surfSlabCornerTarget(endCorners[1]);
    if (ta && tb) { return { x: (ta.x + tb.x) / 2, y: (ta.y + tb.y) / 2 }; }
    return surfSlabLayoutPoint(i);
  }
  return surfSlabCornerTarget(i);
}

function surfSlabEditCorner(ci, axis) {""", 1, "B: corner-of helper + point target")

# ---- B (labels): EditCorner resolves its box label by the
# confirmed map.
surf = rep(surf, r"""  var cornerIdx = [3, 5, 0, 2];
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  var c = cornerIdx.indexOf(ci);
  if (c < 0) { return; }
  var label = axis == "x" ? cornerNames[c][0] : cornerNames[c][1];""",
r"""  // SBL (v3.5.0, Dec 13 2026): the box's label is the
  // corner's own number in Dennis's confirmed mapping --
  // corner 1 front-left X1/Y1, 2 back-left X2/Y2, 3
  // back-right X3/Y3, 4 front-right X4/Y4.
  var cnr = surfSlabCornerOf(ci);
  if (!cnr) { return; }
  var label = (axis == "x" ? "X" : "Y") + cnr;""", 1, "B: EditCorner label by the map")

# ---- A: the guide state becomes the loop state.
LOOP_STATE = r"""// SBL (v3.5.0, Dec 13 2026): THE UNIFIED LOOP WALK state --
// Dennis's one trip around the slab (dimensioning-and-
// machine-design.md, LOCKED spec): at each stop the user
// sets everything that belongs to that stop, in the order
// the loop meets it. Session state only, exactly like the
// corner edits: X/Y sets write INTO surfSlabCornerEdits and
// Z sets land INTO surfSlabPoints, so the walk produces the
// same corner + point state typed entry produces -- no
// parallel state, and everything downstream (the half-
// cutter compensation, dimension-to, the plan, the stored
// 0,0) works unchanged. surfSlabLoopLanded remembers which
// point indices THIS walk landed, so a later X/Y set in the
// same walk can refit a height set earlier in the loop
// (Z3 is set before its own corner's X2/Y2) onto its corner.
var surfSlabLoopStep = 0; // 0 = not walking, 1..14 = the set being made, 15 = the loop is complete
var surfSlabLoopLanded = {}; // point index -> true, for points this walk landed
var surfSlabLoopSets = [
  null,
  { label: "Y1", kind: "y", corner: 0, point: -1, title: "Corner 1 of 4 - the FRONT-LEFT corner: set Y1, the front edge", body: "Jog to the front-left corner. For Y1, touch the front edge - the edge closest to you: the cutter in front of the slab, the BACK side of the cutter just kissing that edge - then press Set Y1. This edge is Y0." },
  { label: "X1", kind: "x", corner: 0, point: -1, title: "Corner 1 of 4 - the FRONT-LEFT corner: set X1, the left edge", body: "Now the left edge, at the same corner: the cutter left of the slab, the RIGHT side of the cutter just kissing the slab's left edge - then press Set X1." },
  { label: "Z1", kind: "z", corner: 0, point: 0, title: "Corner 1 of 4 - the FRONT-LEFT corner: set Z1, its height", body: "Bring the bit over the front-left corner and lower it to a touch on the top face - then press Set Z1." },
  { label: "Z2", kind: "z", corner: -1, point: 1, title: "Middle of the left end: set Z2", body: "Move along the left end to its middle and lower the bit to a touch - then press Set Z2." },
  { label: "Z3", kind: "z", corner: 2, point: 2, title: "Corner 2 of 4 - the BACK-LEFT corner: set Z3, its height", body: "At the back-left corner, lower the bit to a touch on the top face - then press Set Z3. This corner's X and Y come next; the height you set here is refitted onto them when they land." },
  { label: "X2", kind: "x", corner: 2, point: -1, title: "Corner 2 of 4 - the BACK-LEFT corner: set X2, the left edge", body: "The left edge again, at its back end: the RIGHT side of the cutter just kissing the slab's left edge - then press Set X2." },
  { label: "Y2", kind: "y", corner: 2, point: -1, title: "Corner 2 of 4 - the BACK-LEFT corner: set Y2, the back edge", body: "Now the back edge at this corner: the cutter behind the slab, the FRONT side of the cutter just kissing the back edge - then press Set Y2." },
  { label: "Y3", kind: "y", corner: 5, point: -1, title: "Corner 3 of 4 - the BACK-RIGHT corner: set Y3, the back edge", body: "Across the back to the back-right corner: the FRONT side of the cutter just kissing the back edge - then press Set Y3." },
  { label: "X3", kind: "x", corner: 5, point: -1, title: "Corner 3 of 4 - the BACK-RIGHT corner: set X3, the right edge", body: "Now the right edge at this corner: the LEFT side of the cutter just kissing the slab's right edge - then press Set X3. This edge is where X = 0 comes from." },
  { label: "Z4", kind: "z", corner: 5, point: 3, title: "Corner 3 of 4 - the BACK-RIGHT corner: set Z4, its height", body: "Bring the bit over the back-right corner and lower it to a touch - then press Set Z4." },
  { label: "Z5", kind: "z", corner: -1, point: 4, title: "Middle of the right end: set Z5", body: "Move along the right end to its middle and lower the bit to a touch - then press Set Z5." },
  { label: "X4", kind: "x", corner: 3, point: -1, title: "Corner 4 of 4 - the FRONT-RIGHT corner: set X4, the right edge", body: "Down the right side to the front-right corner: the LEFT side of the cutter just kissing the slab's right edge - then press Set X4." },
  { label: "Y4", kind: "y", corner: 3, point: -1, title: "Corner 4 of 4 - the FRONT-RIGHT corner: set Y4, the front edge", body: "Now the front edge at this corner: the BACK side of the cutter just kissing the front edge - then press Set Y4." },
  { label: "Z6", kind: "z", corner: 3, point: 5, title: "Corner 4 of 4 - the FRONT-RIGHT corner: set Z6, its height", body: "Bring the bit over the front-right corner and lower it to a touch - then press Set Z6. That is the whole loop: four corners, six heights, one trip." }
];
// SBL (v3.5.0, item I, Dennis Dec 13 2026 ~15:58 EST):
// the Mini DRO rides the walk. "When moving to get X1,
// Y1, etc., mini DRO should be displayed" -- in the
// 14:54 video the DRO was hidden during the guided
// measuring. The walk shows it for the whole trip and
// hands it back exactly as it found it: the server
// already speaks openMiniDro / closeMiniDro and reports
// the window's state on every status broadcast
// (laststatus.miniDroOpen, index-v33); the mini DRO is
// its own always-on-top window, so the wizard dialog
// can never cover it. surfSlabLoopDroPrior records the
// state the walk found: true = it was already up (the
// walk leaves it up), false = the walk raised it (the
// walk puts it away at the end), null = no walk.
var surfSlabLoopDroPrior = null;
function surfSlabLoopDroShow() {
  try {
    var st = (typeof laststatus != "undefined") ? laststatus : null;
    surfSlabLoopDroPrior = !!(st && st.miniDroOpen);
    if (!surfSlabLoopDroPrior && (typeof socket != "undefined") && socket) { socket.emit('openMiniDro'); }
  } catch (loopDroErr) {}
}
function surfSlabLoopDroRestore() {
  try {
    if (surfSlabLoopDroPrior === false && (typeof socket != "undefined") && socket) { socket.emit('closeMiniDro'); }
  } catch (loopDroErr2) {}
  surfSlabLoopDroPrior = null;
}
"""
surf = splice(surf,
  "// SBL (v3.3.0, Dec 13 2026): GUIDED EDGE-MEASURING state --",
  "var surfSlabConfirmStep",
  LOOP_STATE, "A: loop walk state replaces guide state")

# ---- A: the guide functions become the loop functions.
LOOP_FUNCS = r"""// SBL (v3.5.0, Dec 13 2026): THE UNIFIED LOOP WALK -- the
// wizard's primary capture is ONE walk around the slab
// (Dennis, dictated Dec 13 2026 ~15:34 EST; the locked
// spec in dimensioning-and-machine-design.md). At each
// stop the user sets everything that belongs to that
// stop, in the order the loop meets it: corner 1 (front-
// left) Y1, X1, Z1; middle left Z2; corner 2 (back-left)
// Z3, X2, Y2; corner 3 (back-right) Y3, X3, Z4; middle
// right Z5; corner 4 (front-right) X4, Y4, Z6. (The
// front-right order is the one piece Dennis did not
// dictate -- it follows the loop's travel: the right edge
// is met first coming down the right side, then the front
// edge, then the height.) Every Set reads the machine
// position exactly like a capture does, under the same
// guards; X/Y sets write the corner edits typed entry
// writes, Z sets land points through the same stores --
// so the walked set IS the typed set, and review,
// dimension-to and generation downstream are untouched.
function surfSlabLoopStart() {
  surfSlabLoopStep = 1;
  surfSlabLoopDroShow();
  surfSlabRender();
}
function surfSlabLoopStop() {
  surfSlabLoopStep = 0;
  surfSlabLoopDroRestore();
  surfSlabRender();
}
function surfSlabLoopBack() {
  if (surfSlabLoopStep >= 2 && surfSlabLoopStep <= 15) { surfSlabLoopStep = surfSlabLoopStep - 1; }
  surfSlabRender();
}
function surfSlabLoopPointTarget(pi) {
  // Where a WALK point belongs: a corner height follows
  // ITS corner's edits slot, which the sets table names
  // (Z4 is point 3 but follows corner 3's slot -- the
  // back-right corner whose X3/Y3 sets the walk takes
  // under slot 5; Z6 is point 5 following slot 3). A
  // middle height follows its end's middle, as
  // surfSlabPointTarget already derives it.
  for (var k = 1; k < surfSlabLoopSets.length; k++) {
    var e = surfSlabLoopSets[k];
    if (e && e.kind == "z" && e.point == pi && e.corner >= 0) {
      return surfSlabCornerTarget(e.corner);
    }
  }
  return surfSlabPointTarget(pi);
}
function surfSlabLoopRefit() {
  // A corner's X or Y just landed: any point THIS walk
  // already set that depends on that corner (its own
  // corner's height -- Z3 is set before X2/Y2 -- and its
  // end's middle height) is refitted onto the corner
  // state as it now stands: its X/Y follow the
  // measurements, its height is untouched. Points from
  // any other path are never refitted -- their X/Y are
  // the machine positions they were captured at.
  var changed = false;
  for (var piKey in surfSlabLoopLanded) {
    var idx = parseInt(piKey, 10);
    var pt = surfSlabPoints[idx];
    if (!pt) { continue; }
    var t = surfSlabLoopPointTarget(idx);
    if (t && (Math.abs(t.x - pt.x) > 1e-9 || Math.abs(t.y - pt.y) > 1e-9)) {
      pt.x = t.x; pt.y = t.y; changed = true;
    }
  }
  if (changed) { surfSlabSavePoints(); surfSlabSummaryUpdate(); }
}
function surfSlabLoopLandZ(pi, zMm) {
  // A Z set in the walk: the point lands at its target
  // (its corner's target, or its end's middle) with the
  // height read off the machine, through the same push a
  // capture uses. A point already landed (a resumed walk,
  // or Back + Set again) is updated in place -- the walk
  // never makes a seventh point.
  var t = surfSlabLoopPointTarget(pi);
  if (!t) { return false; }
  if (pi < surfSlabPoints.length) {
    surfSlabPoints[pi] = { x: t.x, y: t.y, z: zMm };
    surfSlabLoopLanded[pi] = true;
    surfSlabRestoredSet = false;
    if (surfSlabPoints.length >= 6) { surfSlabConfirmStep = true; }
    surfSlabSavePoints();
    surfSlabSummaryUpdate();
    return true;
  }
  if (pi == surfSlabPoints.length && surfSlabPoints.length < 6) {
    surfSlabLoopLanded[pi] = true;
    surfSlabPushPoint({ x: t.x, y: t.y, z: zMm });
    return true;
  }
  return false;
}
function surfSlabLoopSet() {
  if (surfSlabLoopStep < 1 || surfSlabLoopStep > 14) { return; }
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg("Machine is not connected - connect before setting."); return; }
  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg("A job is running - the walk waits until it finishes."); return; }
  var st = surfStatus();
  if (!st || !st.machine || !st.machine.position || !st.machine.position.work) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
  var def = surfSlabLoopSets[surfSlabLoopStep];
  var w = st.machine.position.work;
  if (def.kind == "z") {
    if (typeof w.z != "number" || !isFinite(w.z)) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
    if (!surfSlabLoopLandZ(def.point, w.z)) { surfSlabRender(); surfSlabMsg("That height has nowhere to land - the corner state is not ready for it."); return; }
  } else {
    var val = w[def.kind];
    if (typeof val != "number" || !isFinite(val)) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
    if (!surfSlabCornerEdits[def.corner]) { surfSlabCornerEdits[def.corner] = {}; }
    surfSlabCornerEdits[def.corner][def.kind] = val;
    surfSlabLoopRefit();
  }
  var done = surfSlabLoopStep >= 14;
  surfSlabLoopStep = done ? 15 : surfSlabLoopStep + 1;
  if (done) { surfSlabLoopDroRestore(); }
  // SBL (v3.4.1, carried into the loop): a Set lands --
  // continuous jog goes OFF before the next set. In
  // Dennis's video (~7:20) continuous travel was still
  // armed while he crept up on an edge: "that was almost
  // bad." Any travel still running stops, the shared mode
  // flag clears (the wizard pad re-renders unchecked), and
  // he re-arms it deliberately if he wants it for the next
  // leg of the loop.
  if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
    if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
    if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
  }
  surfSlabRender();
  if (done) { surfSlabMsg("The loop is walked - all four corners and all six heights are in, from one trip around the slab."); }
}
function surfSlabLoopPanelHtml() {
  var step = (typeof surfSlabLoopStep != "undefined") ? surfSlabLoopStep : 0;
  if (step >= 1 && step <= 14 && typeof surfSlabLoopSets != "undefined" && surfSlabLoopSets[step]) {
    var def = surfSlabLoopSets[step];
    var marks = "";
    for (var k = 1; k < surfSlabLoopSets.length; k++) {
      marks += (k > 1 ? " &middot; " : "") + (k < step ? "<b class='fg-green'>" + surfSlabLoopSets[k].label + " set</b>" : (k == step ? "<b>" + surfSlabLoopSets[k].label + "</b>" : surfSlabLoopSets[k].label));
    }
    return "<div style='border:2px solid #d40000; padding:8px; margin-bottom:8px;'>" +
      "<b>Walking the slab - " + def.title + "</b>" +
      "<p>" + def.body + "</p>" +
      "<p style='font-size:0.9em;'>" + marks + "</p>" +
      "<p><button class='button success' onclick='surfSlabLoopSet()'>Set " + def.label + "</button> " +
      (step > 1 ? "<button class='button' onclick='surfSlabLoopBack()'>Back</button> " : "") +
      "<button class='button' onclick='surfSlabLoopStop()'>Stop the walk</button></p></div>";
  }
  if (step == 15) {
    return "<div style='border:2px solid #2e9e4f; padding:8px; margin-bottom:8px;'><b>The loop is walked.</b> All four corners and all six heights came in on one trip around the slab. <button class='button small' onclick='surfSlabLoopStart()'>Walk it again</button></div>";
  }
  if (typeof surfSlabPoints != "undefined" && surfSlabPoints.length < 6) {
    return "<div style='border:2px solid #2e9e4f; padding:8px; margin-bottom:8px;'><b>Measure the slab in one walk:</b> the wizard walks you once around the slab - at each stop you set the corner positions and the height that belong there, in the order you meet them. No guessing where 0,0 is, ever. <button class='button success' onclick='surfSlabLoopStart()'>Walk me around the slab</button><p style='font-size:0.9em;'>Or type the corners below, the way it has always worked.</p></div>";
  }
  return "";
}
"""
surf = splice(surf,
  "// SBL (v3.3.0, Dec 13 2026): GUIDED EDGE-MEASURING -- the",
  "// SBL (v3.3.0, Dec 13 2026): the Tool Setup pick on Stage 1 --",
  LOOP_FUNCS, "A: loop functions replace guide functions")

# ---- A: the circle-side Z entry lands on the point target
# (the same definition the walk's Z sets use).
surf = rep(surf, r"""  var lp = (typeof surfSlabGuideTarget == "function") ? surfSlabGuideTarget(surfSlabPoints.length) : null;
  if (!lp) { lp = surfSlabCornerTarget(surfSlabPoints.length); }""",
r"""  var lp = surfSlabPointTarget(surfSlabPoints.length);""", 1, "A: circle-Z lands on the point target")

# ---- A: wizard open resets the loop, not the old guide.
surf = rep(surf, r"""  surfSlabGuideStep = 0;
  surfSlabGuideEdges = { xMax: null, xMin: null, yMin: null, yMax: null };""",
r"""  surfSlabLoopStep = 0;
  surfSlabLoopLanded = {};""", 1, "A: open resets the loop")

# ---- A: the capture screen renders the loop panel, and the
# walk owns the screen while it runs (1..14).
surf = rep(surf, r"""    ((typeof surfSlabGuidePanelHtml == "function") ? surfSlabGuidePanelHtml() : "") +""",
r"""    ((typeof surfSlabLoopPanelHtml == "function") ? surfSlabLoopPanelHtml() : "") +""", 1, "A: render shows the loop panel")
surf = rep(surf, r"""    ((typeof surfSlabGuideStep != "undefined" && surfSlabGuideStep >= 1 && surfSlabGuideStep <= 4) ? "" : ("<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +""",
r"""    ((typeof surfSlabLoopStep != "undefined" && surfSlabLoopStep >= 1 && surfSlabLoopStep <= 14) ? "" : ("<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +""", 1, "A: the walk owns the capture screen")

# ---- A: a deliberate Clear also puts the walk away.
surf = rep(surf, r"""  surfSlabPoints = [];
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg("All captured points cleared - and the clear is saved, so a reopen starts empty too.");""",
r"""  surfSlabPoints = [];
  surfSlabLoopStep = 0;
  surfSlabLoopLanded = {};
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg("All captured points cleared - and the clear is saved, so a reopen starts empty too.");""", 1, "A: clear resets the loop")

# ---- B (cup sync): end 2's cup fields take the points by
# their physical spots after the renumbering.
surf = rep(surf, r"""  var ids = ["#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2"];
  for (var i = 0; i < 6; i++) {
    var p = surfSlabPoints[i];""",
r"""  var ids = ["#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2"];
  // SBL (v3.5.0, Dec 13 2026): end 2's fields take the
  // points by their PHYSICAL spots -- since the loop
  // renumbering, end 2 runs back-to-front in the array
  // (point 4 is its back corner, point 6 its front
  // corner), so its side-1 field takes point 6 and its
  // side-2 field point 4. The cup fields keep meaning
  // what they always meant: end 1 side 1 / middle /
  // side 2, end 2 side 1 / middle / side 2.
  var physOrder = [0, 1, 2, 5, 4, 3];
  for (var i = 0; i < 6; i++) {
    var p = surfSlabPoints[physOrder[i]];""", 1, "B: cup sync by physical spot")

# ---- B (labels): CornerOf falls back to the index's own
# grid fractions when the form cannot produce a layout, so
# the boxes never lose their corners.
surf = rep(surf, r"""  if (ci != 0 && ci != 2 && ci != 3 && ci != 5) { return 0; }
  var lp = surfSlabLayoutPoint(ci);
  if (!lp) { return 0; }
  var cornerIdxs = [0, 2, 3, 5];
  var mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, j, q;
  for (j = 0; j < cornerIdxs.length; j++) {
    q = surfSlabLayoutPoint(cornerIdxs[j]);
    if (!q) { return 0; }""",
r"""  if (ci != 0 && ci != 2 && ci != 3 && ci != 5) { return 0; }
  function posOf(j) {
    var p = surfSlabLayoutPoint(j);
    if (p) { return p; }
    // No layout (the form cannot say): fall back to the
    // index's own grid fractions, in machine space.
    var dirX = true;
    try { dirX = $("#surfaceDirection").val() === "X"; } catch (eDir) {}
    var prim = j < 3 ? 0 : 1;
    var sec = [0, 0.5, 1][j % 3];
    if (j >= 3) { sec = 1 - sec; }
    return dirX ? { x: prim, y: sec } : { x: sec, y: prim };
  }
  var lp = posOf(ci);
  var cornerIdxs = [0, 2, 3, 5];
  var mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, j, q;
  for (j = 0; j < cornerIdxs.length; j++) {
    q = posOf(cornerIdxs[j]);""", 1, "B: CornerOf layout fallback")

# ---- C: the isometric capture diagram.
ISO_POINTS = r"""function surfSlabSvgPoints() {
  // SBL (v3.5.0, Dec 13 2026): THE ISOMETRIC DIAGRAM --
  // Dennis's ruling (~15:33-15:36 EST; locked spec): the
  // capture diagram is a proper isometric rendering of
  // the slab in OPERATOR VIEW (the front edge toward the
  // operator), drawn with the SELECTED PROFILE's shape --
  // a cupped slab shows the cup, with the points riding
  // on that shaped surface (flat draws flat, high-middle
  // draws its hump). A point's location on the drawing
  // NEVER changes: the spots are a fixed function of each
  // point's place on the layout grid -- profile and state
  // change the surface and the colors, never where a
  // point sits. Inside the outline: the six Z circles
  // under the traffic-light rule (captured GREEN, the
  // active point RED with its Z box beside it, the rest
  // grey). Outside it: the four corners' X and Y SET
  // positions as editable input boxes, labelled by
  // Dennis's confirmed mapping -- corner 1 front-left
  // X1/Y1, corner 2 back-left X2/Y2, corner 3 back-right
  // X3/Y3, corner 4 front-right X4/Y4 (the names table
  // below is indexed by the corner's number, read off
  // surfSlabCornerOf). A captured corner's boxes show its
  // real captured X/Y (bold) -- with the set complete, its
  // TRUE positions, the half-cutter taken out; before
  // capture they show the corner's target in grey.
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  // The drawing's fixed geometry: the top face is the
  // parallelogram FL -> FR -> BR -> BL (the front edge at
  // the bottom, toward the operator), standing on a front
  // face and a right face TH tall.
  var FL = [96, 196], FR = [356, 196], BR = [404, 108], BL = [144, 108], TH = 20;
  var lpAll = [], mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, i, lp;
  for (i = 0; i < 6; i++) {
    lp = (typeof surfSlabLayoutPoint == "function") ? surfSlabLayoutPoint(i) : null;
    lpAll.push(lp);
    if (lp) {
      if (lp.x < mnx) { mnx = lp.x; }
      if (lp.x > mxx) { mxx = lp.x; }
      if (lp.y < mny) { mny = lp.y; }
      if (lp.y > mxy) { mxy = lp.y; }
    }
  }
  function spot(i2) {
    var p = lpAll[i2];
    var u = p ? ((mxx > mnx) ? (p.x - mnx) / (mxx - mnx) : 0) : (i2 < 3 ? 0 : 1);
    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : [0, 0.5, 1][i2 % 3];
    var uu = 0.08 + 0.84 * u, vv = 0.10 + 0.80 * v;
    return [FL[0] + uu * (FR[0] - FL[0]) + vv * (BL[0] - FL[0]), FL[1] + uu * (FR[1] - FL[1]) + vv * (BL[1] - FL[1])];
  }
  var pos = [];
  for (i = 0; i < 6; i++) { pos.push(spot(i)); }
  // The selected profile bows the surface: flat 0, U
  // (low middle) sags down-screen, n (high middle) humps.
  var prof = "slab";
  try { prof = $("#surfaceCupMode").val(); } catch (eProf) {}
  var bow = prof == "U" ? 13 : (prof == "n" ? -13 : 0);
  function qPt(a, b, off) { return [Math.round(((a[0] + b[0]) / 2) * 10) / 10, Math.round(((a[1] + b[1]) / 2 + off) * 10) / 10]; }
  var topPath = "M" + FL[0] + "," + FL[1] +
    " Q" + qPt(FL, FR, bow * 2)[0] + "," + qPt(FL, FR, bow * 2)[1] + " " + FR[0] + "," + FR[1] +
    " L" + BR[0] + "," + BR[1] +
    " Q" + qPt(BL, BR, bow * 2)[0] + "," + qPt(BL, BR, bow * 2)[1] + " " + BL[0] + "," + BL[1] + " Z";
  var s = "<svg viewBox='0 0 500 300' style='width:100%; max-width:680px; background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<polygon points='" + FR[0] + "," + FR[1] + " " + BR[0] + "," + BR[1] + " " + BR[0] + "," + (BR[1] + TH) + " " + FR[0] + "," + (FR[1] + TH) + "' fill='#c9a35f' stroke='#7a5518'/>" +
    "<polygon points='" + FL[0] + "," + FL[1] + " " + FR[0] + "," + FR[1] + " " + FR[0] + "," + (FR[1] + TH) + " " + FL[0] + "," + (FL[1] + TH) + "' fill='#dcb877' stroke='#7a5518'/>" +
    "<path d='" + topPath + "' fill='#f0cd8d' stroke='#7a5518'/>";
  // The profile line across the surface, through the two
  // middle points -- the cup (or the hump) they ride on.
  if (bow !== 0) {
    s += "<path d='M" + pos[1][0] + "," + pos[1][1] + " Q" + qPt(pos[1], pos[4], bow * 2)[0] + "," + qPt(pos[1], pos[4], bow * 2)[1] + " " + pos[4][0] + "," + pos[4][1] + "' fill='none' stroke='#b98d4f' stroke-width='2'/>";
  }
  // The loop walk marks the corner being set: its two
  // top-face edges light up; a corner whose sets are both
  // in keeps a quieter mark. (Neither colour is the
  // traffic-light green or red -- those belong to the
  // points alone.)
  var loopStep = (typeof surfSlabLoopStep != "undefined") ? surfSlabLoopStep : 0;
  if (loopStep >= 1 && loopStep <= 14 && typeof surfSlabLoopSets != "undefined" && surfSlabLoopSets[loopStep]) {
    var cornerEdges = { 1: [[FL, FR], [FL, BL]], 2: [[FL, BL], [BL, BR]], 3: [[BL, BR], [FR, BR]], 4: [[FR, BR], [FL, FR]] };
    var doneAxes = {}, k2, d2;
    for (k2 = 1; k2 < loopStep; k2++) {
      d2 = surfSlabLoopSets[k2];
      if (d2 && d2.corner >= 0 && d2.kind != "z") {
        if (!doneAxes[d2.corner]) { doneAxes[d2.corner] = {}; }
        doneAxes[d2.corner][d2.kind] = true;
      }
    }
    for (var cn2 in doneAxes) {
      var ciDone = parseInt(cn2, 10);
      if (doneAxes[ciDone].x && doneAxes[ciDone].y) {
        var numDone = surfSlabCornerOf(ciDone);
        if (numDone && cornerEdges[numDone]) {
          for (var e2 = 0; e2 < 2; e2++) {
            s += "<line x1='" + cornerEdges[numDone][e2][0][0] + "' y1='" + cornerEdges[numDone][e2][0][1] + "' x2='" + cornerEdges[numDone][e2][1][0] + "' y2='" + cornerEdges[numDone][e2][1][1] + "' stroke='#66bb6a' stroke-width='4' data-loop-set='" + cornerNames[numDone - 1][0] + "'/>";
          }
        }
      }
    }
    var actDef = surfSlabLoopSets[loopStep];
    if (actDef && actDef.corner >= 0) {
      var numAct = surfSlabCornerOf(actDef.corner);
      if (numAct && cornerEdges[numAct]) {
        for (var e3 = 0; e3 < 2; e3++) {
          s += "<line x1='" + cornerEdges[numAct][e3][0][0] + "' y1='" + cornerEdges[numAct][e3][0][1] + "' x2='" + cornerEdges[numAct][e3][1][0] + "' y2='" + cornerEdges[numAct][e3][1][1] + "' stroke='#ff7043' stroke-width='5' data-loop-active='" + actDef.label + "'/>";
        }
      }
    }
  }
  for (i = 0; i < pos.length; i++) {
    var fill = i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000" : "#bbbbbb");
    s += "<circle cx='" + pos[i][0] + "' cy='" + pos[i][1] + "' r='13' fill='" + fill + "' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[i][0] - 8) + "' y='" + (pos[i][1] + 4) + "' font-family='sans-serif' font-size='11' fill='#ffffff'>" + "Z" + (i + 1) + "</text>";
  }
  s += "</svg>";
  // The corner boxes: HTML over the picture, at fixed
  // places beside their corners of the drawing -- the X
  // boxes outside the left and right edges, the Y boxes
  // above the back corners and below the front ones.
  var boxPos = {
    1: { x: "left:17.6%; top:65.3%; transform:translate(-100%,-50%);", y: "left:19.2%; top:74.0%; transform:translateX(-50%);" },
    2: { x: "left:27.2%; top:36.0%; transform:translate(-100%,-50%);", y: "left:28.8%; top:22.0%; transform:translateX(-50%);" },
    3: { x: "left:82.4%; top:36.0%; transform:translateY(-50%);", y: "left:80.8%; top:22.0%; transform:translateX(-50%);" },
    4: { x: "left:72.8%; top:65.3%; transform:translateY(-50%);", y: "left:71.2%; top:74.0%; transform:translateX(-50%);" }
  };
  var boxes = "";
  var truePtsSvg = surfSlabPoints.length >= 6 ? surfSlabTruePoints(surfSlabPoints, surfSlabFormDiaMm()) : null;
  var cornerIdxs = [0, 2, 3, 5];
  for (var c = 0; c < cornerIdxs.length; c++) {
    var ci = cornerIdxs[c];
    var cn = surfSlabCornerOf(ci);
    if (!cn) { continue; }
    var captured = ci < surfSlabPoints.length;
    var cp = captured ? (truePtsSvg ? truePtsSvg[ci] : surfSlabPoints[ci]) : (typeof surfSlabCornerTarget == "function" ? surfSlabCornerTarget(ci) : null);
    var xv = cp ? surfSlabFmt(cp.x) : "-";
    var yv = cp ? surfSlabFmt(cp.y) : "-";
    var inStyle = captured ? "width:104px; font-size:13px; font-weight:bold; color:#222222;" : "width:104px; font-size:13px; color:#8a8a8a;";
    boxes += "<div style='position:absolute; " + boxPos[cn].x + " font-size:13px; color:#222222; white-space:nowrap;'>" + "<b style='font-size:15px;'>" + cornerNames[cn - 1][0] + "</b> set: <input id='surfSlabCnr" + cornerNames[cn - 1][0] + "' type='number' style='" + inStyle + "' value='" + xv + "' onchange='surfSlabEditCorner(" + ci + ", \"x\")'></div>";
    boxes += "<div style='position:absolute; " + boxPos[cn].y + " font-size:13px; color:#222222; white-space:nowrap;'>" + "<b style='font-size:15px;'>" + cornerNames[cn - 1][1] + "</b> set: <input id='surfSlabCnr" + cornerNames[cn - 1][1] + "' type='number' style='" + inStyle + "' value='" + yv + "' onchange='surfSlabEditCorner(" + ci + ", \"y\")'></div>";
  }
  // SBL (v3.4.1): the two caption lines ride UNDER the
  // picture as ordinary HTML -- body size, wrapped, clear
  // of the boxes.
  var capHtml = "<p style='font-size:13px; color:#222222; text-align:center; margin:4px 0 0 0;'>Six capture points: the corners + the middle of each end</p>" +
    "<p style='font-size:13px; color:#222222; text-align:center; margin:2px 0 0 0;'>Corner X/Y set positions (" + surfSlabUnitWord() + ") in the boxes around the outline - type over one to fix it</p>";
  if (surfSlabPoints.length >= 6) {
    return "<div style='position:relative;'>" + s + boxes + "</div>" + capHtml;
  }
  // The circle-side Z box rides beside the ACTIVE point's
  // red circle and moves with it, 1 -> 6.
  var ai = surfSlabPoints.length;
  var topPct = (pos[ai][1] / 300 * 100).toFixed(1);
  var sideCss = ai < 3
    ? "left:" + ((pos[ai][0] + 18) / 500 * 100).toFixed(1) + "%; transform:translateY(-50%);"
    : "left:" + ((pos[ai][0] - 18) / 500 * 100).toFixed(1) + "%; transform:translate(-100%,-50%);";
  var box = "<div style='position:absolute; top:" + topPct + "%; " + sideCss + " background:#ffffff; border:1px solid #8a8a8a; border-radius:4px; padding:3px 6px; font-size:13px; color:#222222; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,0.25);'>Z <input id='surfSlabCircleZ' type='number' style='width:64px;'> " + surfSlabUnitWord() + " <button class='button primary small' onclick='surfSlabAddCircleZ()'>Add</button></div>";
  if (loopStep >= 1 && loopStep <= 14) {
    // While the loop walk runs, the circle-side Z entry
    // stays CLOSED -- the walk owns the screen; the Z box
    // returns when the walk stops or completes.
    return "<div style='position:relative;'>" + s + boxes + "</div>" + capHtml;
  }
  return "<div style='position:relative;'>" + s + boxes + box + "</div>" + capHtml;
}

"""
surf = splice(surf, "function surfSlabSvgPoints() {", "function surfSlabSvgQuad() {", ISO_POINTS, "C: isometric capture diagram")

# ---- C: the corners-confirm picture in the same view.
ISO_QUAD = r"""function surfSlabSvgQuad() {
  // SBL (v3.5.0, Dec 13 2026): the corners-confirm
  // picture in the same isometric operator view as the
  // capture diagram -- the four corner points joined as
  // the locked quadrilateral over the profile-shaped top
  // face, each corner labelled with its captured height
  // inside and its TRUE X/Y outside, in Dennis's
  // confirmed corner numbering (the names table is
  // indexed by the corner's number, read off
  // surfSlabCornerOf). The two middle points ride the
  // outline's end edges as plain grey dots: they count in
  // the plan, they are not corners. Read-only here: this
  // is the verify-and-Confirm picture; the boxes on the
  // capture diagram (and Back) are where corners change.
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  var FL = [96, 196], FR = [356, 196], BR = [404, 108], BL = [144, 108], TH = 20;
  var lpAll = [], mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, i, lp;
  for (i = 0; i < 6; i++) {
    lp = (typeof surfSlabLayoutPoint == "function") ? surfSlabLayoutPoint(i) : null;
    lpAll.push(lp);
    if (lp) {
      if (lp.x < mnx) { mnx = lp.x; }
      if (lp.x > mxx) { mxx = lp.x; }
      if (lp.y < mny) { mny = lp.y; }
      if (lp.y > mxy) { mxy = lp.y; }
    }
  }
  function spot(i2) {
    var p = lpAll[i2];
    var u = p ? ((mxx > mnx) ? (p.x - mnx) / (mxx - mnx) : 0) : (i2 < 3 ? 0 : 1);
    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : [0, 0.5, 1][i2 % 3];
    var uu = 0.08 + 0.84 * u, vv = 0.10 + 0.80 * v;
    return [FL[0] + uu * (FR[0] - FL[0]) + vv * (BL[0] - FL[0]), FL[1] + uu * (FR[1] - FL[1]) + vv * (BL[1] - FL[1])];
  }
  var pos = [];
  for (i = 0; i < 6; i++) { pos.push(spot(i)); }
  var prof = "slab";
  try { prof = $("#surfaceCupMode").val(); } catch (eProf) {}
  var bow = prof == "U" ? 13 : (prof == "n" ? -13 : 0);
  function qPt(a, b, off) { return [Math.round(((a[0] + b[0]) / 2) * 10) / 10, Math.round(((a[1] + b[1]) / 2 + off) * 10) / 10]; }
  var topPath = "M" + FL[0] + "," + FL[1] +
    " Q" + qPt(FL, FR, bow * 2)[0] + "," + qPt(FL, FR, bow * 2)[1] + " " + FR[0] + "," + FR[1] +
    " L" + BR[0] + "," + BR[1] +
    " Q" + qPt(BL, BR, bow * 2)[0] + "," + qPt(BL, BR, bow * 2)[1] + " " + BL[0] + "," + BL[1] + " Z";
  // The locked outline, corner to corner in operator
  // order: front-left -> front-right -> back-right ->
  // back-left.
  var cornerIdxs = [0, 2, 3, 5];
  var byPos = {};
  cornerIdxs.forEach(function(ci) {
    var p = lpAll[ci];
    var u = p ? ((mxx > mnx) ? (p.x - mnx) / (mxx - mnx) : 0) : 0;
    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : 0;
    byPos[(v < 0.5 ? "F" : "B") + (u < 0.5 ? "L" : "R")] = ci;
  });
  var order = [byPos.FL, byPos.FR, byPos.BR, byPos.BL];
  var s = "<svg viewBox='0 0 500 300' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<polygon points='" + FR[0] + "," + FR[1] + " " + BR[0] + "," + BR[1] + " " + BR[0] + "," + (BR[1] + TH) + " " + FR[0] + "," + (FR[1] + TH) + "' fill='#c9a35f' stroke='#7a5518'/>" +
    "<polygon points='" + FL[0] + "," + FL[1] + " " + FR[0] + "," + FR[1] + " " + FR[0] + "," + (FR[1] + TH) + " " + FL[0] + "," + (FL[1] + TH) + "' fill='#dcb877' stroke='#7a5518'/>" +
    "<path d='" + topPath + "' fill='#f0cd8d' stroke='#7a5518'/>" +
    "<polygon points='" + order.map(function(ci) { return pos[ci][0] + "," + pos[ci][1]; }).join(" ") + "' fill='none' stroke='#0066cc' stroke-width='2.5'/>";
  [1, 4].forEach(function(mi) {
    s += "<circle cx='" + pos[mi][0] + "' cy='" + pos[mi][1] + "' r='6' fill='#bbbbbb' stroke='#ffffff' stroke-width='1.2'/>";
  });
  order.forEach(function(ci) {
    var leftHalf = pos[ci][0] < 250;
    var lx = leftHalf ? pos[ci][0] + 18 : pos[ci][0] - 18;
    var anch = leftHalf ? "start" : "end";
    s += "<circle cx='" + pos[ci][0] + "' cy='" + pos[ci][1] + "' r='13' fill='#2e9e4f' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[ci][0] - 8) + "' y='" + (pos[ci][1] + 4) + "' font-family='sans-serif' font-size='11' fill='#ffffff'>" + "Z" + (ci + 1) + "</text>" +
      "<text x='" + lx + "' y='" + (pos[ci][1] + 5) + "' text-anchor='" + anch + "' font-family='sans-serif' font-size='14' font-weight='bold' fill='#222222'>" + surfSlabFmt(surfSlabPoints[ci].z) + " " + surfSlabUnitWord() + "</text>";
  });
  // The outside labels print the TRUE corner coordinates
  // -- the half-cutter taken out (v3.2.2, carried over).
  var truePtsQuad = surfSlabTruePoints(surfSlabPoints, surfSlabFormDiaMm());
  cornerIdxs.forEach(function(ci) {
    var cn = surfSlabCornerOf(ci);
    if (!cn) { return; }
    var qp = truePtsQuad[ci];
    var leftHalf = pos[ci][0] < 250;
    var tx = leftHalf ? pos[ci][0] - 14 : pos[ci][0] + 14;
    var anch2 = leftHalf ? "end" : "start";
    s += "<text x='" + tx + "' y='" + (pos[ci][1] + 5) + "' text-anchor='" + anch2 + "' font-family='sans-serif' font-size='15' font-weight='bold' fill='#222222'>" + cornerNames[cn - 1][0] + " " + surfSlabFmt(qp.x) + "</text>";
    var ty = (cn == 1 || cn == 4) ? pos[ci][1] + 40 : pos[ci][1] - 14;
    s += "<text x='" + pos[ci][0] + "' y='" + ty + "' text-anchor='middle' font-family='sans-serif' font-size='15' font-weight='bold' fill='#222222'>" + cornerNames[cn - 1][1] + " " + surfSlabFmt(qp.y) + "</text>";
  });
  s += "<text x='250' y='262' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>The locked outline: corner to corner,</text>" +
    "<text x='250' y='278' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>with each corner's height</text></svg>";
  return s;
}

"""
surf = splice(surf, "function surfSlabSvgQuad() {", "function surfSlabConfirmCorners() {", ISO_QUAD, "C: isometric corners-confirm picture")
# ---- C (robustness): if the form cannot classify the
# corners geometrically (a degenerate layout -- every
# layout point the same), the locked outline falls back
# to the drawing grid spot() itself uses, so the
# corners-confirm picture can never come up empty.
surf = rep(surf, r"""  var order = [byPos.FL, byPos.FR, byPos.BR, byPos.BL];""",
r"""  var order = [byPos.FL, byPos.FR, byPos.BR, byPos.BL];
  if (order.some(function(ci) { return typeof ci != "number"; })) {
    // The layout could not tell the corners apart (a
    // degenerate form): use the drawing grid, the same
    // fallback spot() uses -- end A on the left of the
    // drawing, its points running front to back.
    order = [0, 3, 5, 2];
  }""", 1, "C: quad order fallback for a degenerate layout")
wr("src/surfacing-v38.js", surf)
print("wrote src/surfacing-v38.js", len(surf))

# ================= main-v41.js -> main-v42.js =================
main = rd("src/main-v41.js")

main = rep(main, r"""var SBL_BUILD_LABEL = "Struck By Lightning v3.4.1";""",
r"""var SBL_BUILD_LABEL = "Struck By Lightning v3.5.0";""", 1, "main: build label")

# ---- E: twenty woods join the seed (Purple Heart, African
# Bubinga, Mahogany + the North American native set).
main = rep(main, r"""    { id: "white-pine", name: "Eastern White Pine", janka: 380 }
  ];""",
r"""    { id: "white-pine", name: "Eastern White Pine", janka: 380 },
    // SBL (v3.5.0, Dec 13 2026): twenty more woods (Dennis) --
    // Purple Heart, African Bubinga and Mahogany, then a
    // North American native set. Published Janka side
    // hardness at 12% moisture, under the hood like every
    // other wood. Tulipwood at 540 is deliberate: North
    // American tulipwood is tulip poplar, the same
    // published value as the Poplar entry above -- both
    // stay in the list.
    { id: "purple-heart", name: "Purple Heart", janka: 2520 },
    { id: "african-bubinga", name: "African Bubinga", janka: 1980 },
    { id: "mahogany", name: "Mahogany", janka: 800 },
    { id: "osage-orange", name: "Osage Orange", janka: 2620 },
    { id: "honey-mesquite", name: "Honey Mesquite", janka: 2340 },
    { id: "american-persimmon", name: "American Persimmon", janka: 2300 },
    { id: "shagbark-hickory", name: "Shagbark Hickory", janka: 1820 },
    { id: "black-locust", name: "Black Locust", janka: 1700 },
    { id: "honey-locust", name: "Honey Locust", janka: 1580 },
    { id: "white-ash", name: "White Ash", janka: 1320 },
    { id: "hackberry", name: "Hackberry", janka: 880 },
    { id: "sweetgum", name: "Sweetgum", janka: 850 },
    { id: "american-elm", name: "American Elm", janka: 830 },
    { id: "sycamore", name: "Sycamore", janka: 770 },
    { id: "douglas-fir", name: "Douglas-Fir", janka: 660 },
    { id: "sassafras", name: "Sassafras", janka: 630 },
    { id: "tulipwood", name: "Tulipwood", janka: 540 },
    { id: "butternut", name: "Butternut", janka: 490 },
    { id: "basswood", name: "Basswood", janka: 410 },
    { id: "western-red-cedar", name: "Western Red Cedar", janka: 350 }
  ];""", 1, "E: twenty woods in the seed")

# ---- E: the seed-merge on load -- a stored library gains
# any seeded entry it is missing; stored entries and the
# user's edits always win.
main = rep(main, r"""function sblLibLoad() {
  var lib = sblStoreLoad(SBL_LIBRARY_KEY);
  if (!lib || !lib.routers || !lib.bits || !lib.woods || !lib.driveCaps) {
    lib = sblLibSeed();
    sblStoreSave(SBL_LIBRARY_KEY, lib);
  }
  return lib;
}""",
r"""function sblLibLoad() {
  var lib = sblStoreLoad(SBL_LIBRARY_KEY);
  if (!lib || !lib.routers || !lib.bits || !lib.woods || !lib.driveCaps) {
    lib = sblLibSeed();
    sblStoreSave(SBL_LIBRARY_KEY, lib);
    return lib;
  }
  // SBL (v3.5.0, Dec 13 2026): SEED-MERGE -- routers, bits
  // and woods added to the seed in later builds (the
  // v3.5.0 twenty woods first among them) reach installs
  // that already hold a library: any seeded entry whose
  // id is missing from the stored library is appended to
  // it, and the merged library is saved back. Stored
  // entries and the user's own edits always win -- nothing
  // stored is overwritten or reordered.
  var seedLib = sblLibSeed();
  var mergedAny = false;
  [["routers", seedLib.routers], ["bits", seedLib.bits], ["woods", seedLib.woods]].forEach(function(pair) {
    var have = {};
    lib[pair[0]].forEach(function(e) { have[e.id] = true; });
    pair[1].forEach(function(e) {
      if (!have[e.id]) { lib[pair[0]].push(e); mergedAny = true; }
    });
  });
  if (mergedAny) { sblStoreSave(SBL_LIBRARY_KEY, lib); }
  return lib;
}""", 1, "E: seed-merge on load")

# ---- F: the wood-request row, under Add a wood in the
# Tool Setup dialog.
main = rep(main, r"""onclick='sblLibraryAddWood()'>Add wood</button></div></div>" +""",
r"""onclick='sblLibraryAddWood()'>Add wood</button></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>My wood is not listed here</label><div class='cell-sm-6'><input type='text' id='sblLibWoodReqName' placeholder='Name of the wood'> <button class='button small' onclick='sblLibraryRequestWood()'>Ask for it to be added</button></div></div>" +""", 1, "F: wood-request row in the dialog")

# ---- F: the request itself -- the same destination the
# Feedback button uses (the fork's issues/new page),
# pre-filled. Inserted before the library block's END mark
# so the dialog block extraction carries it.
main = rep(main, r"""// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----""",
r"""function sblLibraryRequestWood() {
  // SBL (v3.5.0, Dec 13 2026): "My wood is not listed
  // here" (Dennis, ~15:45 EST) -- the request goes to the
  // same place the program's Feedback button goes: the
  // fork's GitHub issues page, pre-filled with the wood's
  // name. The user is never asked for a Janka value --
  // Dennis adds the wood with its published number in a
  // later build, and the seed-merge in sblLibLoad is what
  // delivers it to installs. An empty name opens nothing:
  // the dialog asks for the name instead.
  var name = sblFieldStr("sblLibWoodReqName");
  if (!name) { sblSetHtml("sblLibMsg", "Type the name of the wood first - then Ask, and the request goes out with its name on it."); return; }
  var url = "https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new?title=" + encodeURIComponent("Wood request: " + name) + "&body=" + encodeURIComponent("Please add this wood to the Tool Setup wood database.\n\nWood: " + name + "\n\nRequested from the Tool Setup dialog in SBL Control. The published Janka hardness is filled in with the build that adds the wood - the requester is never asked for it.");
  try { window.open(url, "_blank"); } catch (eReq) {}
  sblSetHtml("sblLibMsg", "");
}
// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----""", 1, "F: sblLibraryRequestWood")

# ---- G: the startup jump waits for the machine -- the
# deadline guards only "status never arrived"; the gate
# itself sits after the recovery-precedence block.
main = rep(main, r"""  var now = Date.now();
  if (!sblStartJumpStartedAt) {
    sblStartJumpStartedAt = now;
  }
  if (now - sblStartJumpStartedAt > SBL_START_JUMP_DEADLINE_MS) {
    sblStartJumpState = 'down';
    return; // never settled: stay on the main screen, as before
  }""",
r"""  var now = Date.now();
  if (!sblStartJumpStartedAt) {
    sblStartJumpStartedAt = now;
  }""", 1, "G: deadline leaves the poll head")
main = rep(main, r"""  if (!st || !st.comms) {
    again();
    return; // status has not started flowing yet
  }""",
r"""  if (!st || !st.comms) {
    // SBL (v3.5.0, Dec 13 2026): the 90-second deadline now
    // guards ONLY this -- status never arriving at all.
    // Once status flows, the poll waits on the machine
    // gate below for as long as the session runs (Dennis's
    // rule, Item G: after unlock and home, THEN the
    // flattener opens -- and if he never homes, it never
    // auto-opens).
    if (now - sblStartJumpStartedAt > SBL_START_JUMP_DEADLINE_MS) {
      sblStartJumpState = 'down';
      return; // status never arrived: stay on the main screen, as before
    }
    again();
    return; // status has not started flowing yet
  }""", 1, "G: deadline guards no-status only")
main = rep(main, r"""  sblStartJumpFire();
}

function sblStartJumpFire() {""",
r"""  // SBL (v3.5.0, Dec 13 2026, Item G -- Dennis, ~15:48 EST,
  // on his 14:54 video: the wizard was already open at 0:40
  // with "Port: Not Connected", before he had connected,
  // unlocked, or homed): "After unlock and home, then slab
  // flattener opens." The jump waits for the machine
  // itself, on the signals the app already tracks -- no
  // new state channel: the controller CONNECTED and out of
  // Alarm (connectionStatus 2 is connected-and-idle; 5 is
  // Alarm) AND a homing cycle run this session -- the
  // server's own homedRecently flag, the same
  // laststatus.machine.modals.homedRecently the G53 tip
  // reads (set when $H goes out, cleared on disconnect).
  // If he never homes in a session, the wizard never
  // auto-opens; Wizards & Tools opens it by hand, as
  // always. The recovery prompt above keeps its
  // precedence: it settles first, this gate after.
  var machineReady = false;
  try {
    machineReady = comms.connectionStatus === 2 && !!st.machine && !!st.machine.modals && st.machine.modals.homedRecently === true;
  } catch (sblJumpGateErr) { machineReady = false; }
  if (!machineReady) {
    again();
    return;
  }
  sblStartJumpFire();
}

function sblStartJumpFire() {""", 1, "G: the machine gate before the fire")

# ---- H: THE RENAME (Dennis, Dec 13 2026 ~15:54 EST):
# "No more Control-Test. It's SBL Mission Control" --
# and ~15:56: "Headers etc have SBL Mission Control."
# Every user-facing program-name position in main takes
# the new name: the build label (which is the window
# title's program-name position), the Tool Sheet's
# document header and print-window title, the wood-
# request body text, the devtools banner. Business
# attribution (SBL Designs, Buy Me a Coffee) and the
# GitHub repo name (an external identifier) stay.
main = rep(main, r"""var SBL_BUILD_LABEL = "Struck By Lightning v3.5.0";""",
r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.0";""", 1, "H: build label / window title name")
main = rep(main, r"""console.log('%cOpenBuilds CONTROL Devtools'""",
r"""console.log('%cSBL Mission Control Devtools'""", 1, "H: devtools banner")
main = rep(main, r"""<title>SBL Control - Tool Sheet</title>""",
r"""<title>SBL Mission Control - Tool Sheet</title>""", 1, "H: tool sheet print title")
main = rep(main, r"""L.push("SBL CONTROL - TOOL SHEET");""",
r"""L.push("SBL MISSION CONTROL - TOOL SHEET");""", 1, "H: tool sheet document header")
main = rep(main, r"""Requested from the Tool Setup dialog in SBL Control.""",
r"""Requested from the Tool Setup dialog in SBL Mission Control.""", 1, "H: wood-request body names the program")
wr("src/main-v42.js", main)
print("wrote src/main-v42.js", len(main))

# ================= app-index-v57.html -> app-index-v58.html =================
idx = rd("app-index-v57.html")
idx = rep(idx, "app-index-v57", "app-index-v58", 3, "index: self stamps")
idx = rep(idx, r"""<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.4.1</span>""",
r"""<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.5.0</span>""", 1, "index: window title")
idx = rep(idx, r"""<!-- v3.4.1 (Dec 13 2026): the in-program updater.""",
r"""<!-- v3.5.0 (Dec 13 2026): the in-program updater.""", 1, "index: updater comment stamp")
idx = rep(idx, r"""flash overlay. main-v41 fires it at the exact moment""",
r"""flash overlay. main-v42 fires it at the exact moment""", 1, "index: splash comment names the current main")

# ---- H: the page title (the window title's source),
# the title-bar span, the logo tooltip and the support
# dialog heading take the new name.
idx = rep(idx, r"""<title>Struck By Lightning CONTROL</title>""",
r"""<title>SBL Mission Control</title>""", 1, "H: page title")
idx = rep(idx, r"""<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.5.0</span>""",
r"""<span class="title" id="windowtitle" style="padding-left: 10px;">SBL Mission Control v3.5.0</span>""", 1, "H: title-bar span")
idx = rep(idx, r"""title="Struck By Lightning build v3.4.1 - based on OpenBuilds CONTROL v1.0.390" """,
r"""title="SBL Mission Control build v3.5.0" """, 1, "H: logo tooltip (was still stamped v3.4.1)")
idx = rep(idx, r"""<h3 style="margin: 14px 0 8px 0;">Enjoying SBL Control?</h3>""",
r"""<h3 style="margin: 14px 0 8px 0;">Enjoying SBL Mission Control?</h3>""", 1, "H: support dialog heading")
wr("app-index-v58.html", idx)
print("wrote app-index-v58.html", len(idx))

# ================= package =================
pkg = rd("src/package-v3.4.1.json")
pkg = rep(pkg, '"version": "3.4.1"', '"version": "3.5.0"', 1, "package: version")

# ---- H: package product naming. "name" deliberately
# does NOT change: Electron keys the AppData userData
# folder off it, and the rename leaves user data
# untouched (Dennis's scope point 5).
pkg = rep(pkg, r"""  "description": "OpenBuildsCONTROL CNC Machine Host Software",""",
r"""  "description": "SBL Mission Control CNC Machine Host Software",""", 1, "H: package description")
pkg = rep(pkg, r"""    "productName": "OpenBuildsCONTROL",""",
r"""    "productName": "SBL Mission Control",""", 1, "H: package productName")
wr("src/package-v3.5.0.json", pkg)
print("wrote src/package-v3.5.0.json", len(pkg))

# ================= index-v32.js -> index-v33.js =================
# H: the server's user-facing program-name strings (the
# startup log line, the activation response, the GPU
# report dialog title, the three webhook responses, the
# tray Quit label x2, the tray title) + item I's one
# line: every status broadcast carries the Mini DRO
# window's state, so the loop walk can show the DRO for
# the trip and hand it back as it found it. Nothing
# else changes -- the diff is name strings + that line.
srv = rd("src/index-v32.js")
srv = rep(srv, r"""debug_log("Starting OpenBuilds CONTROL v" + require('./package').version)""",
r"""debug_log("Starting SBL Mission Control v" + require('./package').version)""", 1, "H: server startup line")
srv = rep(srv, r"""res.send('Host: ' + req.hostname + ' asked to activate OpenBuilds CONTROL v' + require('./package').version);""",
r"""res.send('Host: ' + req.hostname + ' asked to activate SBL Mission Control v' + require('./package').version);""", 1, "H: activation response")
srv = rep(srv, """title: "OpenBuilds CONTROL: Chromium's GPU Report",""",
"""title: "SBL Mission Control: Chromium's GPU Report",""", 1, "H: GPU report dialog title")
srv = rep(srv, r"""'response': "OpenBuilds CONTROL received a FEEDHOLD notification""",
r"""'response': "SBL Mission Control received a FEEDHOLD notification""", 1, "H: webhook FEEDHOLD response")
srv = rep(srv, r"""'response': "OpenBuilds CONTROL received a RESET/ABORT notification""",
r"""'response': "SBL Mission Control received a RESET/ABORT notification""", 1, "H: webhook RESET response")
srv = rep(srv, r"""'response': "OpenBuilds CONTROL received a CYCLESTART/RESUME notification""",
r"""'response': "SBL Mission Control received a CYCLESTART/RESUME notification""", 1, "H: webhook CYCLESTART response")
srv = rep(srv, r"""label: 'Quit SBL Control (Disables all integration until started again)'""",
r"""label: 'Quit SBL Mission Control (Disables all integration until started again)'""", 2, "H: tray Quit label (both tray menus)")
srv = rep(srv, r"""title: "OpenBuilds CONTROL ",""",
r"""title: "SBL Mission Control ",""", 1, "H: tray title")
srv = rep(srv, r"""    resumeRestoreAvailability();
    sblRefreshJobProgress();
    io.sockets.emit("status", status);""",
r"""    resumeRestoreAvailability();
    sblRefreshJobProgress();
    // SBL (index-v33, v3.5.0, Dec 13 2026): the status
    // broadcast carries the Mini DRO window's state --
    // the slab loop walk (item I) reads laststatus.
    // miniDroOpen to show the DRO for the whole walk
    // and hand it back exactly as it found it.
    status.miniDroOpen = !!(miniDroWindow && !miniDroWindow.isDestroyed() && miniDroWindow.isVisible());
    io.sockets.emit("status", status);""", 1, "I: status carries the Mini DRO state")
wr("src/index-v33.js", srv)
print("wrote src/index-v33.js", len(srv))

# ================= sbl-updater-v1.js -> sbl-updater-v2.js =================
upd = rd("src/sbl-updater-v1.js")
upd = rep(upd, r"""title: 'SBL Control Update'""",
r"""title: 'SBL Mission Control Update'""", 1, "H: updater window title")
upd = rep(upd, r"""'SBL Control is up to date (v' + up.currentVersion + ').'""",
r"""'SBL Mission Control is up to date (v' + up.currentVersion + ').'""", 1, "H: updater up-to-date line")
upd = rep(upd, r"""' installed -- restart SBL Control to run it.'""",
r"""' installed -- restart SBL Mission Control to run it.'""", 1, "H: updater installed line")
upd = rep(upd, r"""' installed. Restart SBL Control to run it.'""",
r"""' installed. Restart SBL Mission Control to run it.'""", 1, "H: updater installed log line")
wr("src/sbl-updater-v2.js", upd)
print("wrote src/sbl-updater-v2.js", len(upd))

# ================= update-v1.html -> update-v2.html =================
upg = rd("src/update-v1.html")
upg = rep(upg, r"""<title>SBL Control Update</title>""",
r"""<title>SBL Mission Control Update</title>""", 1, "H: update page title")
upg = rep(upg, r"""<div id="head">SBL Control Update</div>""",
r"""<div id="head">SBL Mission Control Update</div>""", 1, "H: update page heading")
upg = rep(upg, r"""'SBL Control v' + st.currentVersion""",
r"""'SBL Mission Control v' + st.currentVersion""", 1, "H: update page version line")
wr("src/update-v2.html", upg)
print("wrote src/update-v2.html", len(upg))

# ================= websocket-v21.js -> websocket-v22.js =================
wsx = rd("src/websocket-v21.js")
wsx = rep(wsx, r"""Disconnected.  OpenBuilds CONTROL probably quit or crashed""",
r"""Disconnected.  SBL Mission Control probably quit or crashed""", 1, "H: disconnect message")
wr("src/websocket-v22.js", wsx)
print("wrote src/websocket-v22.js", len(wsx))
print("PATCH-V350 DONE")
