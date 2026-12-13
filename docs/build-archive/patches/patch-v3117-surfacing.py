import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root / 'src' / 'surfacing-v31.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

def span_replace(start_marker, end_marker, new_block):
    # Replace the text from start_marker up to (not
    # including) end_marker with new_block.
    global text
    a = text.index(start_marker)
    b = text.index(end_marker, a)
    text = text[:a] + new_block + text[b:]

# ------------------------------------------------------------------
# Item 1 (setup): the corner-edits store, declared with the
# points it serves.
rep('var surfSlabPoints = [];',
    'var surfSlabPoints = [];\n'
    '// SBL (v3.1.17, item 1): hand-typed corner targets for\n'
    '// corners not yet captured -- the capture diagram\'s\n'
    '// corner boxes write here (surfSlabEditCorner), and\n'
    '// surfSlabCornerTarget lays them over the layout grid,\n'
    '// so a corner whose true X/Y Dennis types in is the\n'
    '// corner the circle-side Z entry lands on. Session\n'
    '// state only: once a corner is captured, its X/Y live\n'
    '// in surfSlabPoints under the verified save, like\n'
    '// every other point.\n'
    'var surfSlabCornerEdits = {};',
    1)

# ------------------------------------------------------------------
# Item 1 (machinery): surfSlabCornerTarget +
# surfSlabEditCorner, inserted before surfSlabAddCircleZ;
# the circle-side Z entry then lands on the corner
# TARGET (layout + hand edits), not the bare layout.
NEW_FUNCS = r"""function surfSlabCornerTarget(ci) {
  // SBL (v3.1.17, item 1): the corner's current target --
  // its layout position (surfSlabLayoutPoint) with any
  // hand-typed corner-box edit laid over it. This is the
  // position the capture diagram prefills an uncaptured
  // corner's boxes from, and the position the circle-side
  // Z entry captures that corner at.
  var lp = surfSlabLayoutPoint(ci);
  if (!lp) { return null; }
  var ov = surfSlabCornerEdits[ci];
  if (ov) {
    if (isFinite(ov.x)) { lp.x = ov.x; }
    if (isFinite(ov.y)) { lp.y = ov.y; }
  }
  return lp;
}

function surfSlabEditCorner(ci, axis) {
  // SBL (v3.1.17, item 1): a corner box on the capture
  // diagram, typed over by hand. A CAPTURED corner edits
  // the point itself and lands through the v3.1.16
  // VERIFIED save (surfSlabSavePoints -- the write counts
  // only when it reads back byte-identical, and a miss
  // raises the red NOT SAVED banner), exactly as the
  // review rows edit a point. An UNCAPTURED corner has
  // nothing in storage yet: the typed value becomes that
  // corner's target for this session, and the point
  // lands there when its height is captured.
  var cornerIdx = [3, 5, 0, 2];
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  var c = cornerIdx.indexOf(ci);
  if (c < 0) { return; }
  var label = axis == "x" ? cornerNames[c][0] : cornerNames[c][1];
  var v = surfSlabFieldNum("surfSlabCnr" + label);
  if (!isFinite(v)) {
    surfSlabRender();
    surfSlabMsg("Corner " + label + " was NOT changed - it needs a number.");
    return;
  }
  var mm = surfSlabToMm(v);
  if (ci < surfSlabPoints.length) {
    surfSlabPoints[ci][axis] = mm;
    surfSlabSavePoints();
    surfSlabSummaryUpdate();
    surfSlabRender();
    surfSlabMsg("Corner " + label + " updated by hand - point " + (ci + 1) + " now sits at X " + surfSlabFmt(surfSlabPoints[ci].x) + ", Y " + surfSlabFmt(surfSlabPoints[ci].y) + " " + surfSlabUnitWord() + ((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? ". NOT SAVED - see the red warning above." : ". Saved - it survives closing the wizard."));
    return;
  }
  if (!surfSlabCornerEdits[ci]) { surfSlabCornerEdits[ci] = {}; }
  surfSlabCornerEdits[ci][axis] = mm;
  surfSlabRender();
  var tp = surfSlabCornerTarget(ci);
  surfSlabMsg("Corner " + label + " set by hand - point " + (ci + 1) + " will be captured at X " + surfSlabFmt(tp.x) + ", Y " + surfSlabFmt(tp.y) + " " + surfSlabUnitWord() + ". Jog there (or type its height in the little Z box beside its circle) when its turn comes.");
}

"""
rep('function surfSlabAddCircleZ() {',
    NEW_FUNCS + 'function surfSlabAddCircleZ() {',
    1)

rep('var lp = surfSlabLayoutPoint(surfSlabPoints.length);',
    'var lp = surfSlabCornerTarget(surfSlabPoints.length);',
    1)

# ------------------------------------------------------------------
# Items 1-3: the capture diagram -- corner INPUT BOXES
# (X on the sides, Y on the top/bottom edges), wrapped
# two-line caption, taller picture to hold them.
SVG_POINTS = r"""function surfSlabSvgPoints() {
  // SBL (v3.1.16): OUTSIDE CORNER LABELS (Dennis,
  // dictated + confirmed Dec 13 2026): the four corners
  // carry their X and Y printed OUTSIDE the slab
  // outline -- the slab's TRUE dimensions, the numbers
  // the locked quadrilateral and the plan are built
  // from. Inside the outline: only the six Z circles,
  // under the traffic-light rule Dennis confirmed the
  // same morning -- captured GREEN, the active point
  // RED with its Z box beside it, the rest grey.
  // SBL (v3.1.17, items 1-3 -- Dennis, Dec 13 2026, on
  // the v3.1.16 live test): the corner coordinates are
  // now EDITABLE INPUT BOXES around the diagram instead
  // of read-only text -- "the position around the
  // edges. Those should be input boxes." His layout:
  // the X boxes stay on the SIDES beside their corners;
  // the Y boxes ride the TOP and BOTTOM edges (top:
  // Y3 left, Y1 right; bottom: Y4 left, Y2 right). A
  // captured corner's boxes show its real captured X/Y
  // (bold); before capture they show the corner's
  // target in grey (layout + any hand edit). Typing in
  // a box edits that corner (surfSlabEditCorner): a
  // captured corner goes through the v3.1.16 verified
  // save, an uncaptured corner's value becomes its
  // target. The plan still builds from the locked
  // quadrilateral (surfSlabCorners) -- the boxes change
  // where points sit, never the pass math. The caption
  // wraps to two centred lines: the one-line original
  // ran off the edge of the 500-wide picture.
  var pos = [[122, 50], [122, 103], [122, 156], [378, 50], [378, 103], [378, 156]];
  var s = "<svg viewBox='0 0 500 240' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='100' y='28' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";
  for (var i = 0; i < pos.length; i++) {
    var fill = i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000" : "#bbbbbb");
    s += "<circle cx='" + pos[i][0] + "' cy='" + pos[i][1] + "' r='13' fill='" + fill + "' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[i][0] - 4) + "' y='" + (pos[i][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (i + 1) + "</text>";
  }
  s += "<text x='250' y='218' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>Six capture points: the corners + the middle of each end</text>" +
    "<text x='250' y='234' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>Corner X/Y (" + surfSlabUnitWord() + ") in the boxes around the outline - type over one to fix it</text></svg>";
  // The corner boxes: HTML over the picture, placed by
  // percentage so they track it at any rendered size --
  // the circle-side Z box's trick, carried outside.
  var cornerIdx = [3, 5, 0, 2];
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  var boxes = "";
  for (var c = 0; c < cornerIdx.length; c++) {
    var ci = cornerIdx[c];
    var captured = ci < surfSlabPoints.length;
    var cp = captured ? surfSlabPoints[ci] : (typeof surfSlabCornerTarget == "function" ? surfSlabCornerTarget(ci) : null);
    var xv = cp ? surfSlabFmt(cp.x) : "-";
    var yv = cp ? surfSlabFmt(cp.y) : "-";
    var inStyle = captured ? "width:60px; font-weight:bold; color:#222222;" : "width:60px; color:#8a8a8a;";
    var xStyle = ci >= 3
      ? "left:81.6%; top:" + (pos[ci][1] / 240 * 100).toFixed(1) + "%; transform:translateY(-50%);"
      : "left:18.4%; top:" + (pos[ci][1] / 240 * 100).toFixed(1) + "%; transform:translate(-100%,-50%);";
    boxes += "<div style='position:absolute; " + xStyle + " font-size:13px; color:#222222; white-space:nowrap;'>" + cornerNames[c][0] + " <input id='surfSlabCnr" + cornerNames[c][0] + "' type='number' style='" + inStyle + "' value='" + xv + "' onchange='surfSlabEditCorner(" + ci + ", \"x\")'></div>";
    var yStyle = ((ci == 0 || ci == 3) ? "top:0.5%;" : "top:79.5%;") + " left:" + (pos[ci][0] / 500 * 100).toFixed(1) + "%; transform:translateX(-50%);";
    boxes += "<div style='position:absolute; " + yStyle + " font-size:13px; color:#222222; white-space:nowrap;'>" + cornerNames[c][1] + " <input id='surfSlabCnr" + cornerNames[c][1] + "' type='number' style='" + inStyle + "' value='" + yv + "' onchange='surfSlabEditCorner(" + ci + ", \"y\")'></div>";
  }
  if (surfSlabPoints.length >= 6) {
    return "<div style='position:relative;'>" + s + boxes + "</div>";
  }
  // SBL (v3.1.14): the circle-side Z box rides beside the
  // ACTIVE point's red circle and moves with it, 1 -> 6.
  // Positions are percentages of the diagram box, so the
  // box tracks its circle at any rendered size; left-end
  // points take the box on their right, right-end points
  // on their left. (v3.1.17: the Y percentages follow the
  // taller viewBox -- the rows sit lower in it now.)
  var ai = surfSlabPoints.length;
  var topPct = (pos[ai][1] / 240 * 100).toFixed(1);
  var sideCss = ai < 3
    ? "left:" + ((pos[ai][0] + 18) / 500 * 100).toFixed(1) + "%; transform:translateY(-50%);"
    : "left:" + ((pos[ai][0] - 18) / 500 * 100).toFixed(1) + "%; transform:translate(-100%,-50%);";
  var box = "<div style='position:absolute; top:" + topPct + "%; " + sideCss + " background:#ffffff; border:1px solid #8a8a8a; border-radius:4px; padding:3px 6px; font-size:13px; color:#222222; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,0.25);'>Z <input id='surfSlabCircleZ' type='number' style='width:64px;'> " + surfSlabUnitWord() + " <button class='button primary small' onclick='surfSlabAddCircleZ()'>Add</button></div>";
  return "<div style='position:relative;'>" + s + boxes + box + "</div>";
}

"""
span_replace('function surfSlabSvgPoints() {', 'function surfSlabSvgQuad() {', SVG_POINTS)

# ------------------------------------------------------------------
# Items 2-3: the corners-confirm quadrilateral -- the
# same layout (X on the sides, Y on the top/bottom
# edges) in read-only text, caption wrapped.
SVG_QUAD = r"""function surfSlabSvgQuad() {
  // SBL (v3.1.14): the corners-confirm picture -- the four
  // corner points joined as the locked quadrilateral (the
  // slab's true outline), each corner labelled with its
  // captured height. The two middle points sit on the
  // outline's edges as plain grey dots: they count in the
  // plan, they are not corners. Around the outline the
  // order runs Left Top -> Right Top -> Right Bottom ->
  // Left Bottom (points 1, 4, 6, 3).
  // SBL (v3.1.16): the corners also carry their captured
  // X/Y OUTSIDE the outline -- the true dimensions this
  // outline was locked from, on the screen where Dennis
  // verifies them before Confirm.
  // SBL (v3.1.17, items 2-3): the same layout the capture
  // diagram's boxes use -- X beside the corners on the
  // SIDES, Y on the TOP and BOTTOM edges (top: Y3 left,
  // Y1 right; bottom: Y4 left, Y2 right) -- and the
  // caption wraps to two centred lines instead of
  // running off the picture's edge. Read-only here: this
  // is the verify-and-Confirm picture; the boxes on the
  // capture diagram (and Back) are where corners change.
  var pos = [[122, 50], [122, 103], [122, 156], [378, 50], [378, 103], [378, 156]];
  var corners = [0, 3, 5, 2];
  var s = "<svg viewBox='0 0 500 240' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='100' y='28' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>" +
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
    s += "<text x='" + tx + "' y='" + (pos[qi][1] + 5) + "' text-anchor='" + anch2 + "' font-family='sans-serif' font-size='13' font-weight='bold' fill='#222222'>" + cornerNames[c][0] + " " + surfSlabFmt(qp.x) + "</text>";
    var ty = (qi == 0 || qi == 3) ? 18 : 196;
    s += "<text x='" + pos[qi][0] + "' y='" + ty + "' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='bold' fill='#222222'>" + cornerNames[c][1] + " " + surfSlabFmt(qp.y) + "</text>";
  }
  s += "<text x='250' y='218' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>The locked outline: corner to corner,</text>" +
    "<text x='250' y='234' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>with each corner's height</text></svg>";
  return s;
}

"""
span_replace('function surfSlabSvgQuad() {', 'function surfSlabConfirmCorners() {', SVG_QUAD)

# ------------------------------------------------------------------
# Item 3: the flip illustration -- its bottom caption
# ran off the 360-wide picture ("Flat face down, on the
# wa..."); centre it across the picture, and centre the
# Side 2 title over its half (it clipped too).
rep('"<text x=\'216\' y=\'30\' font-family=\'sans-serif\' font-size=\'13\' fill=\'#222222\'>Side 2: to finish height</text>"',
    '"<text x=\'279\' y=\'30\' text-anchor=\'middle\' font-family=\'sans-serif\' font-size=\'13\' fill=\'#222222\'>Side 2: to finish height</text>"',
    1)
rep('"<text x=\'216\' y=\'160\' font-family=\'sans-serif\' font-size=\'13\' fill=\'#222222\'>Flat face down, on the wasteboard</text>"',
    '"<text x=\'180\' y=\'160\' text-anchor=\'middle\' font-family=\'sans-serif\' font-size=\'13\' fill=\'#222222\'>Flat face down, on the wasteboard</text>"',
    1)

# ------------------------------------------------------------------
# Item 4: the captured-points review -- ONE compact
# grid (X on one line, Y on the next, heights on the
# third) instead of six stacked rows that scrolled.
ROWS = r"""function surfSlabRows() {
  // SBL (v3.1.8): every captured point is shown as EDITABLE
  // fields -- X, Y and height -- so a dimension can be
  // re-typed by hand if a capture is lost, wrong, or the
  // session was interrupted. Editing feeds the same plan
  // math as capturing (surfSlabEditPoint).
  // SBL (v3.1.17, item 4 -- Dennis, Dec 13 2026: "I would
  // like that like X, one X two, X three on one line. Y
  // you know what I'm saying?"): the review no longer
  // stacks six tall X/Y/height rows that made him scroll
  // -- it is ONE compact grid: a column per point, the X
  // values on one line, the Y values on the next, the
  // heights on the third, all six points on screen at
  // once. Same fields, same ids, same editor -- only the
  // arrangement changed.
  if (!surfSlabPoints.length) { return ""; }
  var rows = "<table style='border-collapse:collapse; font-size:13px;'><tr><td style='padding:1px 4px;'></td>";
  for (var h = 0; h < surfSlabPoints.length; h++) {
    rows += "<td style='padding:1px 3px; text-align:center;'><b>" + (h + 1) + "</b></td>";
  }
  rows += "</tr>";
  var axes = [["X", "X"], ["Y", "Y"], ["Z", "Height (" + surfSlabUnitWord() + ")"]];
  for (var a = 0; a < axes.length; a++) {
    rows += "<tr><td style='padding:1px 4px;'><b>" + axes[a][1] + "</b></td>";
    for (var i = 0; i < surfSlabPoints.length; i++) {
      var p = surfSlabPoints[i];
      var val = axes[a][0] == "X" ? p.x : (axes[a][0] == "Y" ? p.y : p.z);
      rows += "<td style='padding:1px 3px;'><input id='surfSlabPt" + i + axes[a][0] + "' type='number' style='width:62px;' value='" + surfSlabFmt(val) + "' onchange='surfSlabEditPoint(" + i + ")'></td>";
    }
    rows += "</tr>";
  }
  rows += "</table>";
  return rows;
}

"""
span_replace('function surfSlabRows() {', 'function surfSlabOpen() {', ROWS)

out = root / 'src' / 'surfacing-v32.js'
out.write_text(text, encoding='utf-8')
print('wrote', out, len(text), 'bytes')
