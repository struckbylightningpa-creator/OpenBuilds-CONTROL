import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.4 (Dennis, Dec 12 2026 18:27-18:31 EST): ONE upgrade to the
# Slab Flattening wizard shipped in v3.1.3 - surface-aware pass
# generation. Dennis questioned the v3.1.3 assumption "full raster
# per level" and ruled: "Upgrade it: skip the air, cut only where
# wood is." Two more rulings landed in the same minutes:
#   - Corner X/Y lock-in (18:29): the four corner captures define
#     the slab's territory; the two middle captures inform the
#     surface. The pass region hugs the corner shape, not a loose
#     bounding box of all six points.
#   - Tapered slabs (18:30): the slab need not be a true rectangle
#     ("13 inches on one side and 15 inches on the other") - the
#     region is the QUADRILATERAL through the four corners, and
#     every raster line is clipped to the quad at that line's
#     position, so pass width follows the slab's real width.
#   - "roll it out lets get carving" (18:31): deploy when green.
# Everything else from v3.1.3 stays exactly: high/low bounding,
# pass count = ceil((high - floor) / stepdown), final pass exactly
# on the floor (Side 1: lowest point; Side 2: finish height),
# never below the floor, never below wasteboard Z0. The flat and
# U/n cup paths are untouched.
#
# New sources: surfacing-v20.js / main-v20.js (label only) /
# app-index-v36.html (stamps only) / package-v3.1.4.json.
copy(src/'surfacing-v19.js', src/'surfacing-v20.js')
copy(src/'main-v19.js', src/'main-v20.js')
copy(root/'app-index-v35.html', root/'app-index-v36.html')
copy(src/'package-v3.1.3.json', src/'package-v3.1.4.json')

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

def splice(path, start_anchor, end_anchor, new_block):
    # Replace the text from start_anchor up to (not including)
    # end_anchor with new_block. Both anchors must exist exactly
    # once in the file, start before end.
    text = path.read_text(encoding='utf-8')
    if text.count(start_anchor) != 1:
        print(f'FAIL {path.name}: start anchor not unique: {start_anchor[:70]!r}')
        sys.exit(1)
    if text.count(end_anchor) != 1:
        print(f'FAIL {path.name}: end anchor not unique: {end_anchor[:70]!r}')
        sys.exit(1)
    i = text.index(start_anchor)
    j = text.index(end_anchor)
    if j <= i:
        print(f'FAIL {path.name}: end anchor before start anchor')
        sys.exit(1)
    text = text[:i] + new_block + text[j:]
    path.write_text(text, encoding='utf-8')
    print('spliced', path.name)

# =====================================================================
# New pure helpers for surfacing-v20 (inserted inside the
# SBL-SLAB-PURE markers so the harness can extract and run them):
# corner classification, the corner quadrilateral + bit-radius
# inset, the ruled surface model through the six captures, the
# line clip, and the per-line surface trimming.
# =====================================================================

PURE_ADD = r'''
function surfSlabCorners(points) {
  // Classifies the six captures into Dennis's layout (four corners
  // + the middle of each end) WITHOUT relying on capture order: a
  // corner is the extreme capture in one of the four diagonal
  // directions; the two captures that are never a diagonal extreme
  // are the end middles. Returns { corners, middles } or null when
  // the layout does not classify (callers fall back to the plain
  // bounding-box behaviour of v3.1.3).
  if (!points || points.length != 6) {
    return null;
  }
  var dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  var picked = [];
  for (var d = 0; d < 4; d++) {
    var best = -1, bestVal = -Infinity;
    for (var i = 0; i < points.length; i++) {
      var v = points[i].x * dirs[d][0] + points[i].y * dirs[d][1];
      if (v > bestVal) { bestVal = v; best = i; }
    }
    picked.push(best);
  }
  var seen = {};
  for (var p = 0; p < 4; p++) {
    if (seen[picked[p]]) { return null; }
    seen[picked[p]] = true;
  }
  var corners = [], middles = [];
  for (var j = 0; j < points.length; j++) {
    if (seen[j]) { corners.push(points[j]); } else { middles.push(points[j]); }
  }
  if (corners.length != 4 || middles.length != 2) {
    return null;
  }
  return { corners: corners, middles: middles };
}

function surfSlabOrderQuad(pts) {
  // Orders four corner points counter-clockwise around their
  // centroid (positive signed area), so polygon walks (inset,
  // clip, framing) all agree on the winding.
  var cx = 0, cy = 0, i;
  for (i = 0; i < pts.length; i++) { cx += pts[i].x; cy += pts[i].y; }
  cx /= pts.length; cy /= pts.length;
  var arr = pts.slice();
  arr.sort(function(a, b) {
    return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx);
  });
  var area = 0;
  for (i = 0; i < arr.length; i++) {
    var p = arr[i], q = arr[(i + 1) % arr.length];
    area += p.x * q.y - q.x * p.y;
  }
  if (area < 0) { arr.reverse(); }
  return arr;
}

function surfSlabInsetQuad(quad, r) {
  // Offsets each edge of the (CCW, convex) corner quadrilateral
  // inward by r and intersects neighbouring offset lines: the
  // tool-centre territory, so the bit's edge just reaches the
  // slab's real edges. Returns null when the inset collapses
  // (bit too wide for the slab) - the caller falls back.
  if (!(r > 0)) { return quad.slice(); }
  var lines = [], i;
  for (i = 0; i < 4; i++) {
    var p = quad[i], q = quad[(i + 1) % 4];
    var ex = q.x - p.x, ey = q.y - p.y;
    var el = Math.sqrt(ex * ex + ey * ey);
    if (!(el > 1e-9)) { return null; }
    // CCW polygon: the interior lies left of each edge, so the
    // inward normal is (-ey, ex) / el.
    lines.push({ px: p.x + (-ey / el) * r, py: p.y + (ex / el) * r, dx: ex, dy: ey });
  }
  var verts = [];
  for (i = 0; i < 4; i++) {
    var l1 = lines[(i + 3) % 4], l2 = lines[i];
    var cross = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(cross) < 1e-12) { return null; }
    var t = ((l2.px - l1.px) * l2.dy - (l2.py - l1.py) * l2.dx) / cross;
    verts.push({ x: l1.px + t * l1.dx, y: l1.py + t * l1.dy });
  }
  var area = 0, j, k, e;
  for (j = 0; j < 4; j++) {
    var a = verts[j], b = verts[(j + 1) % 4];
    area += a.x * b.y - b.x * a.y;
  }
  if (!(area > 1e-9)) { return null; }
  for (k = 0; k < 4; k++) {
    for (e = 0; e < 4; e++) {
      var ep = quad[e], eq = quad[(e + 1) % 4];
      var cr = (eq.x - ep.x) * (verts[k].y - ep.y) - (eq.y - ep.y) * (verts[k].x - ep.x);
      if (cr < -1e-9) { return null; }
    }
  }
  return verts;
}

function surfSlabQuad(points, diaMm) {
  // The pass territory (v3.1.4, Dennis 18:29-18:30 EST): the
  // quadrilateral through the four locked corner captures, inset
  // by the bit radius - NOT a bounding box of all six points, so
  // a tapered slab (13 in at one end, 15 in at the other) is
  // followed edge to edge and no pass sweeps air outside the
  // slab's real outline. When the corners cannot be classified
  // or the inset collapses, falls back to the v3.1.3 behaviour:
  // the bounding box of all six captures, inset the same way.
  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, i;
  var cls = surfSlabCorners(points);
  if (cls) {
    var raw = surfSlabOrderQuad(cls.corners);
    var inset = surfSlabInsetQuad(raw, diaMm / 2);
    if (inset) {
      for (i = 0; i < 4; i++) {
        if (inset[i].x < minX) { minX = inset[i].x; }
        if (inset[i].x > maxX) { maxX = inset[i].x; }
        if (inset[i].y < minY) { minY = inset[i].y; }
        if (inset[i].y > maxY) { maxY = inset[i].y; }
      }
      return { verts: inset, raw: raw, fromCorners: true, minX: minX, maxX: maxX, minY: minY, maxY: maxY };
    }
  }
  var rg = surfSlabRegion(points, diaMm);
  var rect = [
    { x: rg.x0, y: rg.y0 }, { x: rg.x1, y: rg.y0 },
    { x: rg.x1, y: rg.y1 }, { x: rg.x0, y: rg.y1 }
  ];
  return { verts: rect, raw: rect, fromCorners: false, minX: rg.x0, maxX: rg.x1, minY: rg.y0, maxY: rg.y1 };
}

function surfSlabProfileZ(nodes, u) {
  // One end's three-point profile (corner - middle - corner,
  // sorted across the width): the height at normalised width u
  // (0..1 across that end's own span), piecewise linear through
  // the three captures.
  var span = nodes[2].v - nodes[0].v;
  var v = nodes[0].v + u * span;
  if (v <= nodes[1].v) {
    var d1 = nodes[1].v - nodes[0].v;
    return d1 > 1e-9 ? nodes[0].z + (nodes[1].z - nodes[0].z) * (v - nodes[0].v) / d1 : nodes[0].z;
  }
  var d2 = nodes[2].v - nodes[1].v;
  return d2 > 1e-9 ? nodes[1].z + (nodes[2].z - nodes[1].z) * (v - nodes[1].v) / d2 : nodes[2].z;
}

function surfSlabSurfaceModel(points) {
  // The slab's surface as a ruled blend of its two end profiles
  // (v3.1.4): each end (its two corners + its middle) is a
  // three-point profile across the slab's width; the surface
  // blends the two profiles along the slab's length. It passes
  // through the captures and can never predict wood above the
  // highest capture or below the lowest, so the trimming stays
  // honest. Returns null when the layout does not classify.
  var cls = surfSlabCorners(points);
  if (!cls) { return null; }
  var hl = surfSlabHighLow(points);
  var endIdx = [], m, c;
  for (m = 0; m < 2; m++) {
    var mid = cls.middles[m];
    var dists = [];
    for (c = 0; c < 4; c++) {
      var dx = cls.corners[c].x - mid.x, dy = cls.corners[c].y - mid.y;
      dists.push({ i: c, d: dx * dx + dy * dy });
    }
    dists.sort(function(a, b) { return a.d - b.d; });
    endIdx.push([dists[0].i, dists[1].i]);
  }
  var claimed = {};
  for (m = 0; m < 2; m++) {
    for (c = 0; c < 2; c++) {
      if (claimed[endIdx[m][c]]) { return null; }
      claimed[endIdx[m][c]] = true;
    }
  }
  function buildEnd(idxs, midPoint) {
    var ptsE = [cls.corners[idxs[0]], cls.corners[idxs[1]], midPoint];
    var cx = (ptsE[0].x + ptsE[1].x + ptsE[2].x) / 3;
    var cy = (ptsE[0].y + ptsE[1].y + ptsE[2].y) / 3;
    return { cx: cx, cy: cy, pts: ptsE };
  }
  var eA = buildEnd(endIdx[0], cls.middles[0]);
  var eB = buildEnd(endIdx[1], cls.middles[1]);
  var lx = eB.cx - eA.cx, ly = eB.cy - eA.cy;
  var len = Math.sqrt(lx * lx + ly * ly);
  if (!(len > 1e-9)) { return null; }
  var ex = lx / len, ey = ly / len;
  var wx = -ey, wy = ex;
  function profileOf(end) {
    var nodes = [];
    for (var i = 0; i < 3; i++) {
      nodes.push({
        v: (end.pts[i].x - end.cx) * wx + (end.pts[i].y - end.cy) * wy,
        z: end.pts[i].z
      });
    }
    nodes.sort(function(a, b) { return a.v - b.v; });
    return nodes;
  }
  var profA = profileOf(eA), profB = profileOf(eB);
  return {
    ax: eA.cx, ay: eA.cy, ex: ex, ey: ey, wx: wx, wy: wy, len: len,
    profA: profA, profB: profB,
    aMin: profA[0].v, aMax: profA[2].v, bMin: profB[0].v, bMax: profB[2].v,
    low: hl.low, high: hl.high
  };
}

function surfSlabSurfaceZ(model, x, y) {
  // The modelled surface height at (x, y): project onto the
  // slab's length axis for the blend factor t, measure the width
  // fraction u against the width span interpolated between the
  // two ends (this is what lets a tapered slab - 13 in at one
  // end, 15 in at the other - read correctly), then blend the
  // two end profiles.
  var rx = x - model.ax, ry = y - model.ay;
  var t = (rx * model.ex + ry * model.ey) / model.len;
  if (t < 0) { t = 0; }
  if (t > 1) { t = 1; }
  var qx = x - (model.ax + t * model.len * model.ex);
  var qy = y - (model.ay + t * model.len * model.ey);
  var v = qx * model.wx + qy * model.wy;
  var vMin = model.aMin + t * (model.bMin - model.aMin);
  var vMax = model.aMax + t * (model.bMax - model.aMax);
  var u = (vMax - vMin) > 1e-9 ? (v - vMin) / (vMax - vMin) : 0.5;
  if (u < 0) { u = 0; }
  if (u > 1) { u = 1; }
  return (1 - t) * surfSlabProfileZ(model.profA, u) + t * surfSlabProfileZ(model.profB, u);
}

function surfSlabClipSpan(verts, s, dirX) {
  // Clips one raster line (at secondary coordinate s) to the
  // inset corner quadrilateral (Cyrus-Beck against the convex
  // quad): returns [a0, a1] in primary coordinates, or null when
  // the line misses the territory entirely. On a tapered slab
  // the span follows the quad's slanted edges - the pass is only
  // as wide as the slab really is at that line.
  var lo = Infinity, hi = -Infinity, i;
  for (i = 0; i < verts.length; i++) {
    var pv = dirX ? verts[i].x : verts[i].y;
    if (pv < lo) { lo = pv; }
    if (pv > hi) { hi = pv; }
  }
  var ax = dirX ? lo : s, ay = dirX ? s : lo;
  var bx = dirX ? hi : s, by = dirX ? s : hi;
  var dx = bx - ax, dy = by - ay;
  var t0 = 0, t1 = 1;
  for (i = 0; i < verts.length; i++) {
    var p = verts[i], q = verts[(i + 1) % verts.length];
    var exx = q.x - p.x, eyy = q.y - p.y;
    var c0 = exx * (ay - p.y) - eyy * (ax - p.x);
    var cd = exx * dy - eyy * dx;
    if (Math.abs(cd) < 1e-12) {
      if (c0 < 0) { return null; }
      continue;
    }
    var t = -c0 / cd;
    if (cd > 0) { if (t > t0) { t0 = t; } } else { if (t < t1) { t1 = t; } }
    if (t0 > t1) { return null; }
  }
  var pa = dirX ? ax : ay, pd = dirX ? dx : dy;
  var a0 = pa + t0 * pd, a1 = pa + t1 * pd;
  if (a1 < a0) { var tmp = a0; a0 = a1; a1 = tmp; }
  return [a0, a1];
}

function surfSlabLineSegments(model, level, a0, a1, s, dirX, diaMm) {
  // The stretches of one raster line where the slab's surface
  // stands ABOVE this pass level - the only places the bit cuts
  // (v3.1.4: "skip the air, cut only where wood is"). Crossings
  // are found by marching the modelled surface along the line
  // and bisecting each crossing. Two safety biases, both erring
  // toward cutting (a missed skim is worse than a short air
  // crossing): segment ends are padded outward by a quarter of
  // the bit diameter, and gaps narrower than half the bit are
  // merged rather than lifted over.
  if (!(a1 > a0)) { return []; }
  // At or below the lowest captured height the surface stands at
  // or above the level everywhere along the line, so the final
  // pass covers the whole line - the face comes out flat.
  if (level <= model.low + 1e-9) { return [[a0, a1]]; }
  function surfAt(a) {
    return dirX ? surfSlabSurfaceZ(model, a, s) : surfSlabSurfaceZ(model, s, a);
  }
  function inside(a) { return surfAt(a) > level; }
  var len = a1 - a0;
  var steps = Math.ceil(len / 1.0);
  if (steps < 16) { steps = 16; }
  if (steps > 512) { steps = 512; }
  var step = len / steps;
  var raw = [];
  var prevIn = inside(a0);
  var segStart = prevIn ? a0 : null;
  for (var i = 1; i <= steps; i++) {
    var a = a0 + step * i;
    var curIn = inside(a);
    if (curIn != prevIn) {
      var blo = a - step, bhi = a;
      for (var it = 0; it < 32; it++) {
        var mid = (blo + bhi) / 2;
        if (inside(mid) == prevIn) { blo = mid; } else { bhi = mid; }
      }
      var cross = (blo + bhi) / 2;
      if (prevIn) { raw.push([segStart, cross]); segStart = null; }
      else { segStart = cross; }
      prevIn = curIn;
    }
  }
  if (segStart !== null) { raw.push([segStart, a1]); }
  var pad = diaMm / 4;
  var merged = [];
  for (var j = 0; j < raw.length; j++) {
    var seg = [Math.max(a0, raw[j][0] - pad), Math.min(a1, raw[j][1] + pad)];
    if (merged.length && seg[0] - merged[merged.length - 1][1] < diaMm / 2) {
      if (seg[1] > merged[merged.length - 1][1]) { merged[merged.length - 1][1] = seg[1]; }
    } else {
      merged.push(seg);
    }
  }
  var out = [];
  for (var k = 0; k < merged.length; k++) {
    if (merged[k][1] - merged[k][0] > 0.25) { out.push(merged[k]); }
  }
  return out;
}
'''

# =====================================================================
# The new generation core for createSlabFlattenGcode: quad-clipped
# lines, surface-trimmed stretches, quad framing pass.
# =====================================================================

GEN_CORE = r'''  var quadInfo = surfSlabQuad(pts, dia);
  var surfModel = surfSlabSurfaceModel(pts);
  var dirX = data.surfaceDirection !== "Y";
  var prim = dirX ? "X" : "Y";
  var sec = dirX ? "Y" : "X";
  var stepoverPct = parseFloat(data.surfaceStepover);
  var lineOver = dia * (stepoverPct / 100);
  if (!isFinite(lineOver) || lineOver <= 0) {
    lineOver = dia * 0.4;
    stepoverPct = 40;
  }
  // Raster lines step across the secondary axis over the inset
  // corner quad's span (v3.1.4): the four corner captures set the
  // territory, inset by the bit radius as before - on a tapered
  // slab each line is clipped to the quad at that line, so the
  // narrow end never sweeps air off the slab's real edges.
  var sMin = dirX ? quadInfo.minY : quadInfo.minX;
  var sMax = dirX ? quadInfo.maxY : quadInfo.maxX;
  var linePositions = [];
  for (var lp = sMin; lp < sMax - 1e-9; lp += lineOver) {
    linePositions.push(lp);
  }
  linePositions.push(sMax);
  var safeZ = hl.high + 10;
  var finalZ = levels[levels.length - 1];

  var gcode =
    "; Surfacing / Flattening Operation - Slab Flattening (SBL v3.1.4)\n" +
    "; Endmill Diameter: " + dia + "mm\n" +
    "; Stepover: " + stepoverPct + "%, Feedrate: " + feed + "mm/min\n" +
    "; Zeroed off the wasteboard. Captured heights (mm): ";
  for (var ci = 0; ci < pts.length; ci++) {
    gcode += (ci ? ", " : "") + pts[ci].z.toFixed(2);
  }
  gcode += "\n; Highest " + hl.high.toFixed(2) + "mm, Lowest " + hl.low.toFixed(2) + "mm" +
    (side2 ? ", Finish height " + finish.toFixed(2) + "mm (Side 2)" : " (Side 1)") +
    "\n; Passes calculated automatically: " + levels.length + " pass(es), final pass exactly on Z " + finalZ.toFixed(2) + "mm - nothing above the highest point, nothing below the target\n" +
    "; Passes are surface-trimmed: the bit cuts only where the slab stands above each pass - no sweeping over the hollow;\n" +
    "; the four corners set the territory, so a tapered slab is followed edge to edge\n" +
    "G54; Work Coordinates\n" +
    "G21; mm-mode\n" +
    "G90; Absolute Positioning\n" +
    "M3 S" + data.surfaceRPM + "; Spindle On\n";
  if (data.surfaceCoolant == "enabled") {
    gcode += "M8 ;  Coolant On\n";
  }
  gcode += "G4 P1.8; Wait for spindle to come up to speed\n" +
    "G0 Z" + safeZ.toFixed(3) + " ; Move to Safe Height\n" +
    "G1 F" + feed + " ; Set feedrate\n";

  for (var k = 0; k < levels.length; k++) {
    var z = levels[k];
    // Surface-aware trimming (v3.1.4, Dennis: "skip the air, cut
    // only where wood is"): each line is clipped to the corner
    // quad, then trimmed to the stretches where the modelled
    // surface stands above this pass. Travel between stretches
    // is a rapid at safe height - never a cutting sweep over
    // the hollow. Without a surface model (unclassifiable
    // captures) each clipped line cuts its full span, as v3.1.3.
    var stretches = 0;
    var passGcode = "";
    var fwd = true;
    for (var j = 0; j < linePositions.length; j++) {
      var sPos = linePositions[j];
      var span = surfSlabClipSpan(quadInfo.verts, sPos, dirX);
      if (!span) { continue; }
      var segs = surfModel ? surfSlabLineSegments(surfModel, z, span[0], span[1], sPos, dirX, dia) : [[span[0], span[1]]];
      for (var si = 0; si < segs.length; si++) {
        var segA = fwd ? segs[si][0] : segs[si][1];
        var segB = fwd ? segs[si][1] : segs[si][0];
        passGcode += "G0 " + prim + segA.toFixed(3) + " " + sec + sPos.toFixed(3) + " Z" + safeZ.toFixed(3) + " ; Move to start of stretch\n";
        passGcode += "G1 " + prim + segA.toFixed(3) + " " + sec + sPos.toFixed(3) + " Z" + z.toFixed(3) + " ; Plunge\n";
        passGcode += "G1 " + prim + segB.toFixed(3) + "\n";
        passGcode += "G0 Z" + safeZ.toFixed(3) + " ; Stretch complete, lifting to safe height\n";
        stretches++;
        fwd = !fwd;
      }
    }
    gcode += "\n; Pass " + (k + 1) + " of " + levels.length + " - Z " + z.toFixed(3) + (surfModel ? " (surface-trimmed: " + stretches + " cutting stretch" + (stretches == 1 ? "" : "es") + ", no sweeping over the hollow)" : "") + "\n";
    gcode += passGcode;
  }

  if (data.surfaceFraming == "enabled") {
    // The framing pass traces the corner territory itself (the
    // inset quad), not a rectangle - a tapered slab gets a frame
    // that follows its real outline.
    gcode += "; Framing pass\n";
    var fv = quadInfo.verts;
    gcode += "G0 X" + fv[0].x.toFixed(3) + " Y" + fv[0].y.toFixed(3) + " Z" + safeZ.toFixed(3) + "\n";
    gcode += "G1 Z" + finalZ.toFixed(3) + "\n";
    for (var fi = 1; fi <= fv.length; fi++) {
      var fp = fv[fi % fv.length];
      gcode += "G1 X" + fp.x.toFixed(3) + " Y" + fp.y.toFixed(3) + " Z" + finalZ.toFixed(3) + "\n";
    }
    gcode += "G0 Z" + safeZ.toFixed(3) + "\n";
  }

'''

# =====================================================================
# surfacing-v20.js -- the v3.1.4 changes (slab profile only)
# =====================================================================

patch(src/'surfacing-v20.js', [
    # 1. The slab block header carries the new version.
    ('// SBL (surfacing-v19, v3.1.3, Dec 12 2026): SLAB FLATTENING profile.',
     '// SBL (surfacing-v20, v3.1.4, Dec 12 2026): SLAB FLATTENING profile.', 1),
    # 2. The block header gains the v3.1.4 paragraph.
    ("""//     lowest - and never below wasteboard zero.""",
     """//     lowest - and never below wasteboard zero.
//   - v3.1.4 (Dennis, 18:27-18:30 EST): the passes are SURFACE-
//     AWARE. The wizard shapes the slab's surface from the six
//     captures (each end's corner-middle-corner profile, blended
//     along the length) and trims every pass to the stretches
//     where wood actually stands above that pass - "skip the
//     air, cut only where wood is". The four CORNER captures lock
//     in the territory: the region is the quadrilateral through
//     them (inset by the bit radius), so a tapered slab - 13 in
//     at one end, 15 in at the other - is followed edge to edge
//     instead of being swept as a bounding box.""", 1),
    # 3. The plan preview states the trimming honestly.
    ('"). No pass starts above the highest point - no air carving.";',
     '"). No pass starts above the highest point, and every pass is trimmed to the wood - the bit cuts only where the slab stands above that pass, never sweeping over the hollow. The four corners set the territory, so a tapered slab does not sweep air off its edges either.";', 1),
    # 4. The wizard's own help text says the same.
    ('the final pass exactly on the lowest point - nothing above the highest point, so no pass cuts air.',
     'the final pass exactly on the lowest point - nothing above the highest point, and every pass trimmed to the wood itself: the wizard shapes the surface from your six heights and cuts only where the slab stands above that pass, never sweeping over the hollow. The four corners lock in the slab\u2019s territory, so a tapered slab - narrower at one end - does not sweep air off its edges.', 1),
    # 5. The completion log line matches.
    ('mm) - no air carving. GCODE Loaded',
     'mm) - passes trimmed to the wood, no air carving. GCODE Loaded', 1),
    # 6. The new pure helpers, inside the pure markers.
    ('// SBL-SLAB-PURE-END',
     PURE_ADD + '\n// SBL-SLAB-PURE-END', 1),
])

# 7. The generation core: full raster -> quad-clipped,
#    surface-trimmed stretches.
splice(src/'surfacing-v20.js',
       '  var region = surfSlabRegion(pts, dia);',
       '  gcode += "M5 S0\\n";',
       GEN_CORE)

# =====================================================================
# main-v20.js -- build label only
# =====================================================================

patch(src/'main-v20.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.3";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.4";', 1),
])

# =====================================================================
# app-index-v36.html -- version stamps only
# =====================================================================

patch(root/'app-index-v36.html', [
    ('title="Struck By Lightning build v3.1.3 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.4 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.3</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.4</span>', 1),
])

# =====================================================================
# package-v3.1.4.json -- version only
# =====================================================================

patch(src/'package-v3.1.4.json', [
    ('"version": "3.1.3"', '"version": "3.1.4"', 1),
])

print('PATCH-V314-OK')
