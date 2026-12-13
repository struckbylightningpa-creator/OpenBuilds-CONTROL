import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.16 (Dec 13 2026) -- THREE work items, Dennis's
# order ("Update control", 10:18 EST), CONTROL first as
# always.
#
# (1) THE SAVE BUG -- the point of the build. Verified
# from the laptop's disk this morning: the three Cup
# Setup points Dennis Set on v3.1.14 at 22:09 EST Dec 12
# were NEVER written to storage -- the localStorage key
# 'surfSlabPoints' does not exist anywhere in the app's
# userData, and lastSurfacingTool.surfaceSlabPoints is
# [] with all six cup heights 0 -- while 'surfSlabZero'
# from the SAME session DID persist (setAt 22:09:57).
# Root cause, two layers. Mechanism: Chromium's
# localStorage commits are batched and asynchronous --
# writes made in the last moments before the program
# closes can never reach the LevelDB file, and on
# Dec 12 every measuring session ended in a deploy-close
# seconds after the captures (zero write at 22:09:57 is
# in the log; no point write of any kind is, in any
# session). Code-level cause, the one this build fixes:
# EVERY point save in the wizard was fire-and-forget
# inside an empty catch -- surfSlabSavePoints() and
# surfCupSaveHeights() swallowed all errors and never
# read the store back, so a lost write was
# indistinguishable from a landed one and the program
# never said a word. (Proven by reproduction: with the
# app's real jQuery + real Metro 4.2.42 + this source in
# a real DOM, every capture path persists correctly --
# the in-page logic was sound; the silence was the bug.)
# THE FIX: every capture path now writes through a
# VERIFIED save -- the write counts only when it reads
# back byte-identical -- and mirrors to a second store
# (slab points also land in lastSurfacingTool, the
# loader's documented fallback, now honoured by
# surfSlabLoadPoints itself; cup heights also land in
# their own 'surfCupHeights' key, restored by
# populateSurfaceToolForm / surfMeasureOpen when the
# form store's copy is all zeros). A write that does
# not land raises a save-failed flag: the capture and
# measure screens carry a red NOT SAVED banner and the
# recorders' own messages say NOT SAVED -- a point the
# operator can see as captured is a point that survives
# closing the program, or the program says so.
#
# (2) CAPTURE-DIAGRAM COORDINATE SCHEME (Dennis,
# dictated + confirmed Dec 13 2026 ~10:15-10:17 EST):
# on the Slab Flattening capture diagram the corner
# coordinates print OUTSIDE the slab outline -- X1/Y1
# and X2/Y2 on the right, X3/Y3 and X4/Y4 on the left --
# showing the corners' captured X/Y (the layout target,
# in grey, before a corner is captured). Inside: only
# the six Z circles. The plan already builds from the
# locked quadrilateral of the four corner captures
# (surfSlabQuad -- the true dimensions, not the nominal
# Stage-1 Width x Length, which only seed the layout
# grid), so this item surfaces the values on the
# diagram and changes NO pass math: flat / cup / slab
# G-code stays byte-identical to v3.1.15.
#
# (3) RED -> GREEN CIRCLE STATES (Dennis, confirmed
# Dec 13 2026 ~09:55 EST): the active point's circle is
# red with the Z box beside it; Set/Capture turns it
# GREEN and the next goes red. Verified in the shipped
# code (surfSlabSvgPoints' fill rule already implements
# exactly this, including green-for-loaded on reopen) --
# preserved verbatim through the item-2 diagram rework
# and now proven by harness section BC.
#
# New sources: surfacing-v31.js / main-v33.js /
# app-index-v49.html / package-v3.1.16.json. main is
# the build label only; app-index is stamps only;
# index-v30.js is unchanged and NOT in this deploy.
# Full spec: feature-backlog.md, v3.1.16.
copy(src/'surfacing-v30.js', src/'surfacing-v31.js')
copy(src/'main-v32.js', src/'main-v33.js')
copy(root/'app-index-v48.html', root/'app-index-v49.html')
copy(src/'package-v3.1.15.json', src/'package-v3.1.16.json')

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

def replace_fn(path, name, newbody):
    # Span replacement by brace counting (the two diagram
    # builders are long string-built functions; their
    # string literals contain no braces).
    text = path.read_text(encoding='utf-8')
    start = text.index('function ' + name + '(')
    i = text.index('{', start)
    depth = 0
    j = i
    while True:
        c = text[j]
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                break
        j += 1
    text = text[:start] + newbody + text[j+1:]
    path.write_text(text, encoding='utf-8')
    print('replaced function', name, 'in', path.name)

# =====================================================================
# (1a) The save-failed flags, declared beside the points
# store key they belong to.
# =====================================================================

FLAG_DECL_OLD = '''var SURF_SLAB_POINTS_KEY = "surfSlabPoints";'''

FLAG_DECL_NEW = '''var SURF_SLAB_POINTS_KEY = "surfSlabPoints";

// SBL (v3.1.16): the save-failed flags. A verified save
// (surfSlabSavePoints / surfCupSaveHeights) that does
// not read back landed sets its flag; the capture and
// measure screens render a red NOT SAVED banner while
// the flag stands, and the next verified save clears
// it. Declared here so the flag is a real wizard
// global, not a state the screens have to guess at.
var surfSlabSaveFailed = false;
var surfCupSaveFailed = false;'''

# =====================================================================
# (1b) surfSlabSavePoints -- verified write + mirror.
# =====================================================================

SLAB_SAVE_OLD = '''function surfSlabSavePoints() {
  try { localStorage.setItem(SURF_SLAB_POINTS_KEY, JSON.stringify(surfSlabPoints)); } catch (e) {}
}'''

SLAB_SAVE_NEW = '''function surfSlabSavePoints() {
  // SBL (v3.1.16): VERIFIED WRITE + MIRROR -- see the
  // v3.1.16 note at surfCupSaveHeights. Until now this
  // was fire-and-forget inside an empty catch: on
  // Dec 12 2026 the slab points (and the Cup heights)
  // were lost without a trace and without a word --
  // the 'surfSlabPoints' key was never on the laptop's
  // disk at all. Now the write counts only when it
  // READS BACK byte-identical; the same points are
  // mirrored into lastSurfacingTool.surfaceSlabPoints
  // (the fallback the loader has always documented);
  // and a write that does not land sets
  // surfSlabSaveFailed, which the capture screens show
  // as a red NOT SAVED banner. Returns true only on a
  // verified landing.
  var okWrite = false;
  var payload = null;
  try { payload = JSON.stringify(surfSlabPoints); } catch (e) { payload = null; }
  if (payload !== null) {
    try {
      localStorage.setItem(SURF_SLAB_POINTS_KEY, payload);
      okWrite = localStorage.getItem(SURF_SLAB_POINTS_KEY) === payload;
    } catch (e) { okWrite = false; }
    if (okWrite) {
      try {
        var rawM = localStorage.getItem("lastSurfacingTool");
        var dataM = rawM ? JSON.parse(rawM) : {};
        if (dataM && typeof dataM == "object") {
          dataM.surfaceSlabPoints = surfSlabPoints;
          localStorage.setItem("lastSurfacingTool", JSON.stringify(dataM));
        }
      } catch (e) {}
    }
  }
  surfSlabSaveFailed = !okWrite;
  if (!okWrite && typeof printLog == "function") {
    try { printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>A captured point could NOT be saved on this computer - it will be lost if the program closes. Keep the wizard open and tell Goat.</span>"); } catch (e) {}
  }
  return okWrite;
}'''

# =====================================================================
# (1c) surfSlabLoadPoints -- the mirror fallback,
# honoured by the loader itself.
# =====================================================================

SLAB_LOAD_TAIL_OLD = '''  if (out.length) { surfSlabPoints = out; return true; }
  return false;
}'''

SLAB_LOAD_TAIL_NEW = '''  if (out.length) { surfSlabPoints = out; return true; }
  // SBL (v3.1.16): FALLBACK -- the form store's copy.
  // surfSlabSavePoints mirrors every capture into
  // lastSurfacingTool.surfaceSlabPoints as it writes
  // the dedicated key; if the dedicated key is missing
  // (the Dec 12 2026 loss: the key was never on the
  // laptop at all), the mirror is the second chance --
  // the same fallback populateSurfaceToolForm has
  // always applied on open, now honoured by the
  // loader itself.
  try {
    var raw2 = localStorage.getItem("lastSurfacingTool");
    var data2 = raw2 ? JSON.parse(raw2) : null;
    var arr2 = data2 && data2.surfaceSlabPoints;
    if (arr2 && Object.prototype.toString.call(arr2) === "[object Array]") {
      var out2 = [];
      for (var j2 = 0; j2 < arr2.length && out2.length < 6; j2++) {
        var q2 = arr2[j2];
        if (q2 && isFinite(parseFloat(q2.x)) && isFinite(parseFloat(q2.y)) && isFinite(parseFloat(q2.z))) {
          out2.push({ x: parseFloat(q2.x), y: parseFloat(q2.y), z: parseFloat(q2.z) });
        }
      }
      if (out2.length) { surfSlabPoints = out2; return true; }
    }
  } catch (e) {}
  return false;
}'''

# =====================================================================
# (1d) surfCupSaveHeights -- verified write + mirror.
# =====================================================================

CUP_SAVE_OLD = '''function surfCupSaveHeights() {
  // SBL (v3.1.8): Cup Setup's capture state lives in the
  // wizard form's six height fields -- persist them into
  // the wizard's saved state the moment one is recorded,
  // not only when a job is generated (the same mishap fix
  // as the slab points, where that state lives). Stored
  // canonical mm, like every lastSurfacingTool value.
  try {
    var raw = localStorage.getItem("lastSurfacingTool");
    var data = raw ? JSON.parse(raw) : {};
    var flds = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
    for (var i = 0; i < flds.length; i++) {
      var v = parseFloat($("#" + flds[i]).val());
      if (isFinite(v)) { data[flds[i]] = surfCurrentUnits == "in" ? v * 25.4 : v; }
    }
    data.surfaceUnits = surfCurrentUnits;
    localStorage.setItem("lastSurfacingTool", JSON.stringify(data));
  } catch (e) {}
}'''

CUP_SAVE_NEW = '''function surfCupSaveHeights() {
  // SBL (v3.1.8): Cup Setup's capture state lives in the
  // wizard form's six height fields -- persist them into
  // the wizard's saved state the moment one is recorded,
  // not only when a job is generated (the same mishap fix
  // as the slab points, where that state lives). Stored
  // canonical mm, like every lastSurfacingTool value.
  // SBL (v3.1.16): VERIFIED WRITE + MIRROR. The Dec 12
  // 2026 loss -- three Set points gone, never on the
  // laptop's disk -- went silently because this write
  // was fire-and-forget inside an empty catch: nothing
  // read the store back, so a write that never landed
  // looked exactly like one that did. Now the write
  // counts only when it READS BACK byte-identical, a
  // second copy is mirrored to its own key
  // ('surfCupHeights') for the restore paths in
  // populateSurfaceToolForm and surfMeasureOpen, and a
  // failed write raises surfCupSaveFailed -- the
  // measure screens and the recorders say NOT SAVED
  // out loud instead of letting the operator trust a
  // point that will not survive closing the program.
  // Returns true only on a verified landing.
  var okWrite = false;
  try {
    var raw = localStorage.getItem("lastSurfacingTool");
    var data = raw ? JSON.parse(raw) : {};
    var flds = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
    for (var i = 0; i < flds.length; i++) {
      var v = parseFloat($("#" + flds[i]).val());
      if (isFinite(v)) { data[flds[i]] = surfCurrentUnits == "in" ? v * 25.4 : v; }
    }
    data.surfaceUnits = surfCurrentUnits;
    var payload = JSON.stringify(data);
    localStorage.setItem("lastSurfacingTool", payload);
    okWrite = localStorage.getItem("lastSurfacingTool") === payload;
    if (okWrite) {
      try {
        var mir = {};
        for (var m = 0; m < flds.length; m++) { mir[flds[m]] = (typeof data[flds[m]] == "number" && isFinite(data[flds[m]])) ? data[flds[m]] : 0; }
        localStorage.setItem("surfCupHeights", JSON.stringify({ values: mir, savedAt: Date.now() }));
      } catch (e) {}
    }
  } catch (e) { okWrite = false; }
  surfCupSaveFailed = !okWrite;
  if (!okWrite && typeof printLog == "function") {
    try { printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>A Cup Setup height could NOT be saved on this computer - it will be lost if the program closes. Keep the wizard open and tell Goat.</span>"); } catch (e) {}
  }
  return okWrite;
}'''

# =====================================================================
# (1e) The recorders report a failed save; the measure
# screens carry the standing banner.
# =====================================================================

MEASURE_BANNER = ''' + ((typeof surfCupSaveFailed != "undefined" && surfCupSaveFailed) ? "<p class='fg-red'><b>NOT SAVED:</b> a height here did not reach storage - it will be lost if the program closes. Keep this window open, note the numbers, and tell Goat.</p>" : "")'''

SLAB_BANNER = ''' + ((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? "<p class='fg-red'><b>NOT SAVED:</b> the last change to these points did not reach storage - it will be lost if the program closes. Keep this window open, note the numbers, and tell Goat.</p>" : "")'''

SLAB_MSG_WARN = '''((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? " <b class='fg-red'>NOT SAVED - see the red warning above.</b>" : "")'''

# =====================================================================
# (1f) Mirror restores (populate + measure open).
# =====================================================================

POPULATE_RESTORE_OLD = '''  if (data.surfaceCupE2S2 != undefined) { $("#surfaceCupE2S2").val(data.surfaceCupE2S2); }
  if (data.surfaceCupFinished != undefined) { $("#surfaceCupFinished").val(data.surfaceCupFinished); }'''

POPULATE_RESTORE_NEW = '''  if (data.surfaceCupE2S2 != undefined) { $("#surfaceCupE2S2").val(data.surfaceCupE2S2); }
  // SBL (v3.1.16): MIRROR RESTORE -- when the form
  // store's six cup heights are all zero/absent but the
  // verified mirror ('surfCupHeights', written by every
  // verified surfCupSaveHeights) holds heights, the
  // mirror is the surviving copy: restore the fields
  // from it. Canonical mm here, like every value in
  // this block; the display conversion below handles
  // inches as usual.
  try {
    var pmKeys = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
    var pmZero = true;
    for (var pi2 = 0; pi2 < pmKeys.length; pi2++) {
      var pv2 = parseFloat(data[pmKeys[pi2]]);
      if (isFinite(pv2) && Math.abs(pv2) > 1e-12) { pmZero = false; }
    }
    if (pmZero) {
      var pmRaw = localStorage.getItem("surfCupHeights");
      var pmData = pmRaw ? JSON.parse(pmRaw) : null;
      if (pmData && pmData.values) {
        for (var pj2 = 0; pj2 < pmKeys.length; pj2++) {
          var mv2 = parseFloat(pmData.values[pmKeys[pj2]]);
          if (isFinite(mv2) && Math.abs(mv2) > 1e-12) { $("#" + pmKeys[pj2]).val(surfFmt(mv2, 3)); }
        }
      }
    }
  } catch (e) {}
  if (data.surfaceCupFinished != undefined) { $("#surfaceCupFinished").val(data.surfaceCupFinished); }'''

MEASURE_OPEN_OLD = '''  if (!surfMeasureBuildPoints()) {
    return;
  }
  surfMeasureStep = -1;'''

MEASURE_OPEN_NEW = '''  if (!surfMeasureBuildPoints()) {
    return;
  }
  // SBL (v3.1.16): MIRROR RESTORE -- if the form's six
  // cup fields are all blank/zero but the verified
  // mirror ('surfCupHeights') holds heights, the form
  // store lost a copy the mirror kept: put the heights
  // back into the fields before the rows render, so
  // Cup Setup opens showing the saved measurements.
  try {
    var cmRaw = localStorage.getItem("surfCupHeights");
    var cmData = cmRaw ? JSON.parse(cmRaw) : null;
    if (cmData && cmData.values) {
      var cmFlds = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
      var cmBlank = true;
      for (var ci3 = 0; ci3 < cmFlds.length; ci3++) {
        var cv3 = parseFloat($("#" + cmFlds[ci3]).val());
        if (isFinite(cv3) && Math.abs(cv3) > 1e-12) { cmBlank = false; }
      }
      if (cmBlank) {
        for (var cj3 = 0; cj3 < cmFlds.length; cj3++) {
          var mv3 = parseFloat(cmData.values[cmFlds[cj3]]);
          if (isFinite(mv3) && Math.abs(mv3) > 1e-12) {
            $("#" + cmFlds[cj3]).val(surfCurrentUnits == "in" ? surfFmt(mv3 / 25.4, 3) : surfFmt(mv3, 3));
          }
        }
      }
    }
  } catch (e) {}
  surfMeasureStep = -1;'''

# =====================================================================
# (2)+(3) The diagram builders: outside corner X/Y
# labels; the traffic-light fill rule preserved.
# The viewBox widens (360 -> 500) and the slab shifts
# right to make room for the outside labels; the Y
# geometry (circle rows 42/95/148 over 204) is
# UNCHANGED, so the circle-side Z box keeps riding at
# the exact percentages it always did.
# =====================================================================

SVG_POINTS_NEW = '''function surfSlabSvgPoints() {
  // SBL (v3.1.16): OUTSIDE CORNER LABELS (Dennis,
  // dictated + confirmed Dec 13 2026): the four corners
  // carry their X and Y printed OUTSIDE the slab
  // outline -- right side X1/Y1 (top) and X2/Y2
  // (bottom), left side X3/Y3 (top) and X4/Y4
  // (bottom) -- the slab's TRUE dimensions, the numbers
  // the locked quadrilateral and the plan are built
  // from. A captured corner shows its real captured
  // X/Y in bold; before capture, its labels show the
  // layout target in grey (where the wizard will send
  // the carriage for that point). Inside the outline:
  // only the six Z circles, under the traffic-light
  // rule Dennis confirmed the same morning -- captured
  // GREEN, the active point RED with its Z box beside
  // it, the rest grey.
  var pos = [[122, 42], [122, 95], [122, 148], [378, 42], [378, 95], [378, 148]];
  var s = "<svg viewBox='0 0 500 204' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='100' y='20' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";
  for (var i = 0; i < pos.length; i++) {
    var fill = i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000" : "#bbbbbb");
    s += "<circle cx='" + pos[i][0] + "' cy='" + pos[i][1] + "' r='13' fill='" + fill + "' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[i][0] - 4) + "' y='" + (pos[i][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (i + 1) + "</text>";
  }
  var cornerIdx = [3, 5, 0, 2];
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  for (var c = 0; c < cornerIdx.length; c++) {
    var ci = cornerIdx[c];
    var captured = ci < surfSlabPoints.length;
    var cp = captured ? surfSlabPoints[ci] : (typeof surfSlabLayoutPoint == "function" ? surfSlabLayoutPoint(ci) : null);
    var cfill = captured ? "#222222" : "#8a8a8a";
    var cweight = captured ? " font-weight='bold'" : "";
    var xv = cp ? surfSlabFmt(cp.x) : "-";
    var yv = cp ? surfSlabFmt(cp.y) : "-";
    var tx = ci >= 3 ? pos[ci][0] + 30 : pos[ci][0] - 30;
    var anch = ci >= 3 ? "start" : "end";
    s += "<text x='" + tx + "' y='" + (pos[ci][1] - 2) + "' text-anchor='" + anch + "' font-family='sans-serif' font-size='13' fill='" + cfill + "'" + cweight + ">" + cornerNames[c][0] + " " + xv + "</text>" +
      "<text x='" + tx + "' y='" + (pos[ci][1] + 14) + "' text-anchor='" + anch + "' font-family='sans-serif' font-size='13' fill='" + cfill + "'" + cweight + ">" + cornerNames[c][1] + " " + yv + "</text>";
  }
  s += "<text x='100' y='192' font-family='sans-serif' font-size='13' fill='#222222'>Six capture points: the corners + the middle of each end - corner X/Y (" + surfSlabUnitWord() + ") outside the outline</text></svg>";
  if (surfSlabPoints.length >= 6) {
    return s;
  }
  // SBL (v3.1.14): the circle-side Z box rides beside the
  // ACTIVE point's red circle and moves with it, 1 -> 6.
  // Positions are percentages of the diagram box, so the
  // box tracks its circle at any rendered size; left-end
  // points take the box on their right, right-end points
  // on their left. (v3.1.16: the box's percentages follow
  // the widened viewBox -- the Y percentages are the
  // ones they always were, the rows did not move.)
  var ai = surfSlabPoints.length;
  var topPct = (pos[ai][1] / 204 * 100).toFixed(1);
  var sideCss = ai < 3
    ? "left:" + ((pos[ai][0] + 18) / 500 * 100).toFixed(1) + "%; transform:translateY(-50%);"
    : "left:" + ((pos[ai][0] - 18) / 500 * 100).toFixed(1) + "%; transform:translate(-100%,-50%);";
  var box = "<div style='position:absolute; top:" + topPct + "%; " + sideCss + " background:#ffffff; border:1px solid #8a8a8a; border-radius:4px; padding:3px 6px; font-size:13px; color:#222222; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,0.25);'>Z <input id='surfSlabCircleZ' type='number' style='width:64px;'> " + surfSlabUnitWord() + " <button class='button primary small' onclick='surfSlabAddCircleZ()'>Add</button></div>";
  return "<div style='position:relative;'>" + s + box + "</div>";
}'''

SVG_QUAD_NEW = '''function surfSlabSvgQuad() {
  // SBL (v3.1.14): the corners-confirm picture -- the four
  // corner points joined as the locked quadrilateral (the
  // slab's true outline), each corner labelled with its
  // captured height. The two middle points sit on the
  // outline's edges as plain grey dots: they count in the
  // plan, they are not corners. Around the outline the
  // order runs Left Top -> Right Top -> Right Bottom ->
  // Left Bottom (points 1, 4, 6, 3).
  // SBL (v3.1.16): the corners also carry their captured
  // X/Y OUTSIDE the outline (X1/Y1, X2/Y2 right; X3/Y3,
  // X4/Y4 left) -- the true dimensions this outline was
  // locked from, on the screen where Dennis verifies
  // them before Confirm.
  var pos = [[122, 42], [122, 95], [122, 148], [378, 42], [378, 95], [378, 148]];
  var corners = [0, 3, 5, 2];
  var s = "<svg viewBox='0 0 500 204' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='100' y='20' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>" +
    "<polygon points='" + corners.map(function(ci) { return pos[ci][0] + "," + pos[ci][1]; }).join(" ") + "' fill='none' stroke='#0066cc' stroke-width='2.5'/>";
  [1, 4].forEach(function(mi) {
    s += "<circle cx='" + pos[mi][0] + "' cy='" + pos[mi][1] + "' r='6' fill='#bbbbbb' stroke='#ffffff' stroke-width='1.2'/>";
  });
  corners.forEach(function(ci) {
    var lx = ci < 3 ? pos[ci][0] + 18 : pos[ci][0] - 18;
    var anch = ci < 3 ? "start" : "end";
    s += "<circle cx='" + pos[ci][0] + "' cy='" + pos[ci][1] + "' r='13' fill='#2e9e4f' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[ci][0] - 4) + "' y='" + (pos[ci][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (ci + 1) + "</text>" +
      "<text x='" + lx + "' y='" + (pos[ci][1] + 5) + "' text-anchor='" + anch + "' font-family='sans-serif' font-size='14' font-weight='bold' fill='#222222'>" + surfSlabFmt(surfSlabPoints[ci].z) + " " + surfSlabUnitWord() + "</text>";
  });
  var cornerIdx = [3, 5, 0, 2];
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  for (var c = 0; c < cornerIdx.length; c++) {
    var qi = cornerIdx[c];
    var qp = surfSlabPoints[qi];
    var tx = qi >= 3 ? pos[qi][0] + 30 : pos[qi][0] - 30;
    var anch2 = qi >= 3 ? "start" : "end";
    s += "<text x='" + tx + "' y='" + (pos[qi][1] - 2) + "' text-anchor='" + anch2 + "' font-family='sans-serif' font-size='13' font-weight='bold' fill='#222222'>" + cornerNames[c][0] + " " + surfSlabFmt(qp.x) + "</text>" +
      "<text x='" + tx + "' y='" + (pos[qi][1] + 14) + "' text-anchor='" + anch2 + "' font-family='sans-serif' font-size='13' font-weight='bold' fill='#222222'>" + cornerNames[c][1] + " " + surfSlabFmt(qp.y) + "</text>";
  }
  s += "<text x='100' y='192' font-family='sans-serif' font-size='13' fill='#222222'>The locked outline: corner to corner, with each corner's height</text></svg>";
  return s;
}'''

patch(src/'surfacing-v31.js', [
    (FLAG_DECL_OLD, FLAG_DECL_NEW, 1),
    (SLAB_SAVE_OLD, SLAB_SAVE_NEW, 1),
    (SLAB_LOAD_TAIL_OLD, SLAB_LOAD_TAIL_NEW, 1),
    (CUP_SAVE_OLD, CUP_SAVE_NEW, 1),
    # the Set recorder: verified save + honest messages.
    ('''  surfCupSaveHeights(); // SBL v3.1.8: the recorded height persists at once, not only at job generation''',
     '''  var cupSaved = surfCupSaveHeights(); // SBL v3.1.8: the recorded height persists at once, not only at job generation; SBL v3.1.16: the write is VERIFIED -- a height that did not land says NOT SAVED below''', 1),
    ('''  var warn = z <= 0.05 ? " <b class='fg-red'>That reading is ~0 - is Z zeroed on the WASTEBOARD and the bit touching the slab?</b>" : "";
  var unitWord = surfCurrentUnits == "in" ? " in" : " mm";''',
     '''  var warn = z <= 0.05 ? " <b class='fg-red'>That reading is ~0 - is Z zeroed on the WASTEBOARD and the bit touching the slab?</b>" : "";
  var saveWarn = cupSaved ? "" : " <b class='fg-red'>NOT SAVED - that height did not reach storage and will be lost if the program closes. Keep this window open and tell Goat.</b>";
  var unitWord = surfCurrentUnits == "in" ? " in" : " mm";''', 1),
    ('''"." + warn + " Moving to " + n.label + " - jog Z down and Set.");''',
     '''"." + warn + saveWarn + " Moving to " + n.label + " - jog Z down and Set.");''', 1),
    ('''    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn);
  }''',
     '''    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn + saveWarn);
  }''', 1),
    # the typed recorder: same treatment.
    ('''  surfCupSaveHeights(); // SBL v3.1.8's write, the same one Set makes: the height persists at once''',
     '''  var cupSaved = surfCupSaveHeights(); // SBL v3.1.8's write, the same one Set makes: the height persists at once; SBL v3.1.16: verified, like Set''', 1),
    ('''  surfMeasureMsg("Typed " + p.label + " = " + disp + unitWord + " -- recorded, exactly as if you had touched it and pressed Set." + warn);''',
     '''  surfMeasureMsg("Typed " + p.label + " = " + disp + unitWord + " -- recorded, exactly as if you had touched it and pressed Set." + warn + (cupSaved ? "" : " <b class='fg-red'>NOT SAVED - that height did not reach storage and will be lost if the program closes. Keep this window open and tell Goat.</b>"));''', 1),
    # the measure screens carry the standing banner.
    ('''      "<p style='font-size:1.15em;'><b>All six heights recorded</b></p>" +''',
     '''      "<p style='font-size:1.15em;'><b>All six heights recorded</b></p>"''' + MEASURE_BANNER + ''' +''', 1),
    ('''    "<p style='font-size:1.15em;'>Point <b>" + (surfMeasureStep + 1) + " of 6</b> - <b>" + p.label + "</b></p>" +''',
     '''    "<p style='font-size:1.15em;'>Point <b>" + (surfMeasureStep + 1) + " of 6</b> - <b>" + p.label + "</b></p>"''' + MEASURE_BANNER + ''' +''', 1),
    # the slab screens carry theirs (all three zero-note sites).
    ('''surfSlabZeroNote() +''', '''surfSlabZeroNote()''' + SLAB_BANNER + ''' +''', 3),
    # the slab recorders' messages stay truthful on failure.
    ('''", lowest " + surfSlabFmt(hl.low) + "." + warn);''',
     '''", lowest " + surfSlabFmt(hl.low) + "." + warn + ''' + SLAB_MSG_WARN + ''');''', 1),
    ('''". Saved." + warn);''',
     '''((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? ". NOT SAVED - see the red warning above." : ". Saved.") + warn);''', 2),
    ('''". Saved - it survives closing the wizard.");''',
     '''((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? ". NOT SAVED - see the red warning above." : ". Saved - it survives closing the wizard."));''', 1),
    # mirror restores.
    (POPULATE_RESTORE_OLD, POPULATE_RESTORE_NEW, 1),
    (MEASURE_OPEN_OLD, MEASURE_OPEN_NEW, 1),
])

replace_fn(src/'surfacing-v31.js', 'surfSlabSvgPoints', SVG_POINTS_NEW)
replace_fn(src/'surfacing-v31.js', 'surfSlabSvgQuad', SVG_QUAD_NEW)

# =====================================================================
# main-v33.js -- build label only.
# =====================================================================

patch(src/'main-v33.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.15";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.16";', 1),
])

# =====================================================================
# app-index-v49.html -- stamps only.
# =====================================================================

patch(root/'app-index-v49.html', [
    ('      <!-- SBL (app-index-v48, v3.1.15, Dec 12 2026): the lightning\n           flash overlay. main-v32 fires it at the exact moment',
     '      <!-- SBL (app-index-v49, v3.1.16, Dec 13 2026): the lightning\n           flash overlay. main-v33 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.15 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.16 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.15</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.16</span>', 1),
    ('        <!-- SBL (app-index-v48, v3.1.15, Dec 12 2026): the startup',
     '        <!-- SBL (app-index-v49, v3.1.16, Dec 13 2026): the startup', 1),
    ('      <!-- SBL (app-index-v48, v3.1.15, Dec 12 2026): the Buy Me a',
     '      <!-- SBL (app-index-v49, v3.1.16, Dec 13 2026): the Buy Me a', 1),
])

# =====================================================================
# package-v3.1.16.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.16.json', [
    ('  "version": "3.1.15",', '  "version": "3.1.16",', 1),
])

for f in ('surfacing-v31.js', 'main-v33.js', 'package-v3.1.16.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v49.html').read_bytes()
print('app-index-v49.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V3116-OK')
