#!/usr/bin/env python3
# SBL CONTROL v3.2.2 patch: v3.2.1 (held) PLUS Dennis's
# half-cutter compensation ruling, the dimension-to item with
# its counter-offer refusal, and the stored dimensioned 0,0.
# All Dennis, Dec 13 2026:
#   ~13:47-13:54 EST: the touched-edge principle and the
#     RULING (tapped): "Yes -- take the half-cutter out of the
#     corner readings." Each edge is set by touching the
#     cutter's FLANK to the slab's edge, so every recorded
#     spindle-center reading sits half a bit diameter OUTSIDE
#     the true edge; true width/length = spindle-to-spindle
#     distance MINUS one full bit diameter; only then is the
#     slab's true 0,0 defined.
#   ~13:55-13:59 EST: "dimension to" a target finished size
#     ANCHORED at the true 0,0 corner (both axes -- "And then
#     parallel for y height"), validated against the ACTUAL
#     locked quadrilateral (trapezoid included), never a
#     bounding box. Governing principle: "Everything based
#     off initial coordinates set." Refusal principle: "And
#     if the set points don't give the user may not get what
#     he wants" -- no invented material, no shifted anchor,
#     no quiet shrinking.
#   ~14:00 EST: the trapezoid sketch supersedes the earlier
#     figures as the worked example: ends 12 in and 10 in,
#     sides 24 in and 22 in, a true general quadrilateral.
#   ~14:02 EST: refusal = COUNTER-OFFER: "Then the program
#     would say, your dimensions what you require will not
#     be sufficient for this piece. The best we can make this
#     piece is xx wide and yy long." -- state the best pair
#     (keeping the requested LENGTH first, maximising width;
#     say which was kept) and let the user accept it in one
#     action.
#   ~14:05 EST: "when the piece is dimensional to user spec
#     say 15 x 20 rectangle, 0,0 is now recalculate and
#     stored." The dimensioned 0,0 is recalculated from the
#     initial compensated coordinates set at the anchor
#     corner and STORED with the slab/job state (persisted
#     the way the points are), so the plan, the reported
#     dimensions, and any reopen or resume work from it. It
#     is a recorded derivation, not a second origin.
#
# Implementation: ONE compensation point,
# surfSlabTruePoints(), derives the true set from the
# readings; everything downstream (locked quad, printed set
# positions, dimensions, the dimension-to rectangle, the
# plan, the stored dimensioned 0,0) derives from that set
# and nothing else. The pass generation's own radius inset
# (surfSlabInsetQuad etc.) is untouched and operates on the
# now-true outline as designed -- no double compensation.
# Z math and the stored-zero / wasteboard handling are
# untouched (heights are captured with the bit OVER the
# point; no flank offset).
#
# BUILT LOCALLY ONLY -- NOT deployed. Hold for Dennis's
# deploy word.
#
# This patch produces four files:
#   main-v37.js        -> main-v38.js        (label only)
#   app-index-v53.html -> app-index-v54.html (stamps only)
#   package-v3.2.1.json -> package-v3.2.2.json (version only)
#   surfacing-v33.js   -> surfacing-v34.js   (the real work)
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

# ---- main-v37.js -> main-v38.js (label only) ----
m = (SRC / 'main-v37.js').read_text(encoding='utf-8')
m = patch(m,
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.2.1";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.2.2";',
    1, 'build label')
(SRC / 'main-v38.js').write_text(m, encoding='utf-8')
print('main-v38.js written')

# ---- app-index-v53.html -> app-index-v54.html (stamps only) ----
h = (ROOT / 'app-index-v53.html').read_text(encoding='utf-8')
h = patch(h, 'app-index-v53', 'app-index-v54', 3, 'index self label')
h = patch(h, 'main-v37 fires', 'main-v38 fires', 1, 'index main ref')
h = patch(h, 'v3.2.1', 'v3.2.2', 6, 'index version stamps')
(ROOT / 'app-index-v54.html').write_text(h, encoding='utf-8')
print('app-index-v54.html written')

# ---- package-v3.2.1.json -> package-v3.2.2.json ----
p = (SRC / 'package-v3.2.1.json').read_text(encoding='utf-8')
p = patch(p, '"version": "3.2.1"', '"version": "3.2.2"', 1, 'package version')
(SRC / 'package-v3.2.2.json').write_text(p, encoding='utf-8')
print('package-v3.2.2.json written')

# ---- surfacing-v33.js -> surfacing-v34.js ----
s = (SRC / 'surfacing-v33.js').read_text(encoding='utf-8')

# (1) Hidden holders: the dimension-to targets and the
# stored dimensioned 0,0 ride with the other holders.
s = patch(s,
    '            <input type="hidden" id="surfaceSlabFinish" value="0">',
    '\n'.join([
        '            <input type="hidden" id="surfaceSlabFinish" value="0">',
        '            <input type="hidden" id="surfaceSlabTargetX" value="0">',
        '            <input type="hidden" id="surfaceSlabTargetY" value="0">',
        '            <input type="hidden" id="surfaceSlabOriginX" value="0">',
        '            <input type="hidden" id="surfaceSlabOriginY" value="0">',
    ]),
    1, 'dimension holders')

# (2) The new holders are length fields: unit switching
# converts them like every other length.
s = patch(s,
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];',
    'var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish", "#surfaceSlabTargetX", "#surfaceSlabTargetY", "#surfaceSlabOriginX", "#surfaceSlabOriginY"];',
    1, 'length fields')

# (3) Defaults for a fresh store.
s = patch(s,
    '\n'.join([
        '      surfaceSlabFinish: 0,',
        '      surfaceSlabPoints: []',
    ]),
    '\n'.join([
        '      surfaceSlabFinish: 0,',
        '      surfaceSlabTargetX: 0,',
        '      surfaceSlabTargetY: 0,',
        '      surfaceSlabOriginX: 0,',
        '      surfaceSlabOriginY: 0,',
        '      surfaceSlabPoints: []',
    ]),
    1, 'defaults')

# (4) Restore on open, guarded like the finish height.
s = patch(s,
    '  if (data.surfaceSlabFinish != undefined) { $("#surfaceSlabFinish").val(data.surfaceSlabFinish); }',
    '\n'.join([
        '  if (data.surfaceSlabFinish != undefined) { $("#surfaceSlabFinish").val(data.surfaceSlabFinish); }',
        '  if (data.surfaceSlabTargetX != undefined) { $("#surfaceSlabTargetX").val(data.surfaceSlabTargetX); }',
        '  if (data.surfaceSlabTargetY != undefined) { $("#surfaceSlabTargetY").val(data.surfaceSlabTargetY); }',
        '  if (data.surfaceSlabOriginX != undefined) { $("#surfaceSlabOriginX").val(data.surfaceSlabOriginX); }',
        '  if (data.surfaceSlabOriginY != undefined) { $("#surfaceSlabOriginY").val(data.surfaceSlabOriginY); }',
    ]),
    1, 'populate restore')

# (5) Save-as-you-go picks the new holders up INSIDE
# surfFormSaveNow (no new write site).
s = patch(s,
    '    putNum("surfaceSlabFinish", parseFloat($(\'#surfaceSlabFinish\').val()), false);',
    '\n'.join([
        '    putNum("surfaceSlabFinish", parseFloat($(\'#surfaceSlabFinish\').val()), false);',
        '    putNum("surfaceSlabTargetX", parseFloat($(\'#surfaceSlabTargetX\').val()), false);',
        '    putNum("surfaceSlabTargetY", parseFloat($(\'#surfaceSlabTargetY\').val()), false);',
        '    putNum("surfaceSlabOriginX", parseFloat($(\'#surfaceSlabOriginX\').val()), false);',
        '    putNum("surfaceSlabOriginY", parseFloat($(\'#surfaceSlabOriginY\').val()), false);',
    ]),
    1, 'form save putNum')

# (6) The bind list follows.
s = patch(s,
    '      "#surfaceSlabSide", "#surfaceSlabFinish", "#surfaceCoolant", "#surfaceFraming"];',
    '      "#surfaceSlabSide", "#surfaceSlabFinish", "#surfaceSlabTargetX", "#surfaceSlabTargetY", "#surfaceSlabOriginX", "#surfaceSlabOriginY", "#surfaceCoolant", "#surfaceFraming"];',
    1, 'bind save ids')

# (7) The new function block: compensation, the datum
# frame, dimension-to, the counter-offer, and the stored
# dimensioned 0,0. Inserted ahead of surfSlabEditPoint
# (surfSlabFieldNum / surfSlabToDisp / surfSlabToMm live
# just above it; the pure quad helpers it calls are
# hoisted function declarations).
new_block = '\n'.join([
    '// --- SBL (v3.2.2, Dec 13 2026): HALF-CUTTER COMPENSATION,',
    '// DIMENSION-TO, AND THE STORED DIMENSIONED 0,0 ---------',
    '// Dennis\'s principle, dictated Dec 13 2026 ~13:47-13:53',
    '// EST: the user sets each edge by touching the cutter\'s',
    '// FLANK to the slab\'s edge -- left flank to the slab\'s',
    '// right side, right flank to the left side, the back',
    '// flank to the operator-side front edge (Y0), the front',
    '// flank to the back edge. Every recorded spindle-center',
    '// reading therefore sits half a bit diameter OUTSIDE the',
    '// true edge, and the true width / length is the',
    '// spindle-to-spindle distance MINUS one full bit',
    '// diameter. His ruling (~13:54 EST, tapped): "Yes --',
    '// take the half-cutter out of the corner readings."',
    '// Only after that compensation is the slab\'s true 0,0',
    '// defined -- "No guessing where 0,0 would ever be again',
    '// for those without a probe."',
    '//',
    '// Governing principle (Dennis, ~13:56 EST): "Everything',
    '// based off initial coordinates set." surfSlabTruePoints',
    '// is the ONE compensation point: it derives the true',
    '// set from the readings, and everything downstream --',
    '// the locked quadrilateral, the printed set positions,',
    '// the dimensions, the dimension-to rectangle, the plan,',
    '// and the stored dimensioned 0,0 -- derives from that',
    '// set and nothing else. No second origin is ever',
    '// established. The pass generation\'s own radius inset',
    '// (surfSlabInsetQuad) is NOT touched: it operates on',
    '// the now-true outline as designed, so the bit\'s edge',
    '// just reaches the slab\'s real edges -- the cutter is',
    '// compensated exactly once, here. Z is untouched:',
    '// heights are captured with the bit over the point, no',
    '// flank offset.',
    'function surfSlabFormDiaMm() {',
    '  var d = parseFloat($("#surfaceDiameter").val());',
    '  return surfCurrentUnits == "in" ? d * 25.4 : d;',
    '}',
    '',
    'function surfSlabTruePoints(points, diaMm) {',
    '  // The compensated ("true") set for a set of readings.',
    '  // Corners take their vertices from the readings\'',
    '  // quadrilateral inset by the bit radius -- exact for a',
    '  // skewed quad, where a per-axis shift would misplace a',
    '  // slanted edge\'s corner. Each end middle shifts by the',
    '  // mean of its own end\'s two corner shifts (its end is',
    '  // its two nearest corners, the surface model\'s own',
    '  // rule). When the layout does not classify, or the',
    '  // inset collapses, the fallback is per-axis extremes:',
    '  // a reading on an axis extreme moves in by the radius,',
    '  // an interior reading stands. Z is copied unchanged.',
    '  if (!points || !points.length) { return []; }',
    '  var out = [];',
    '  for (var i = 0; i < points.length; i++) {',
    '    out.push({ x: points[i].x, y: points[i].y, z: points[i].z });',
    '  }',
    '  var r = diaMm / 2;',
    '  if (!isFinite(r) || r <= 0) { return out; }',
    '  if (points.length == 6) {',
    '    var cls = surfSlabCorners(points);',
    '    if (cls) {',
    '      var rawQuad = surfSlabOrderQuad(cls.corners);',
    '      var trueQuad = surfSlabInsetQuad(rawQuad, r);',
    '      if (trueQuad) {',
    '        // Snap the compensated coordinates to 1e-6 mm:',
    '        // the inset intersections carry floating-point',
    '        // noise at the 1e-13 level, and the surface',
    '        // model downstream is threshold-sensitive at',
    '        // its boundary lines -- a nanometre snap keeps',
    '        // the true set clean without moving anything a',
    '        // machine could feel.',
    '        var r6 = function(v) { return Math.round(v * 1e6) / 1e6; };',
    '        var shifts = [];',
    '        for (var c = 0; c < 4; c++) {',
    '          var cnr = cls.corners[c];',
    '          var pos = rawQuad.indexOf(cnr);',
    '          var ci2 = points.indexOf(cnr);',
    '          out[ci2].x = r6(trueQuad[pos].x);',
    '          out[ci2].y = r6(trueQuad[pos].y);',
    '          shifts.push({ x: out[ci2].x - cnr.x, y: out[ci2].y - cnr.y });',
    '        }',
    '        for (var mIdx = 0; mIdx < cls.middles.length; mIdx++) {',
    '          var mp = cls.middles[mIdx];',
    '          var dists = [];',
    '          for (var c3 = 0; c3 < 4; c3++) {',
    '            var ddx = cls.corners[c3].x - mp.x, ddy = cls.corners[c3].y - mp.y;',
    '            dists.push({ i: c3, d: ddx * ddx + ddy * ddy });',
    '          }',
    '          dists.sort(function(aa, bb) { return aa.d - bb.d; });',
    '          var sh1 = shifts[dists[0].i], sh2 = shifts[dists[1].i];',
    '          var mi2 = points.indexOf(mp);',
    '          out[mi2].x = r6(mp.x + (sh1.x + sh2.x) / 2);',
    '          out[mi2].y = r6(mp.y + (sh1.y + sh2.y) / 2);',
    '        }',
    '        return out;',
    '      }',
    '    }',
    '  }',
    '  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, j;',
    '  for (j = 0; j < points.length; j++) {',
    '    if (points[j].x < minX) { minX = points[j].x; }',
    '    if (points[j].x > maxX) { maxX = points[j].x; }',
    '    if (points[j].y < minY) { minY = points[j].y; }',
    '    if (points[j].y > maxY) { maxY = points[j].y; }',
    '  }',
    '  var tol = Math.max(1, r);',
    '  for (j = 0; j < out.length; j++) {',
    '    if (Math.abs(out[j].x - minX) <= tol) { out[j].x += r; }',
    '    else if (Math.abs(out[j].x - maxX) <= tol) { out[j].x -= r; }',
    '    if (Math.abs(out[j].y - minY) <= tol) { out[j].y += r; }',
    '    else if (Math.abs(out[j].y - maxY) <= tol) { out[j].y -= r; }',
    '  }',
    '  return out;',
    '}',
    '',
    'function surfSlabDatumFrame(truePts) {',
    '  // The datum frame of the true set: the front edge is',
    '  // the locked quadrilateral\'s edge with the lowest',
    '  // midpoint Y (the operator side -- Y0, touched by the',
    '  // cutter\'s back flank); TRUE 0,0 is that edge\'s',
    '  // max-X endpoint (the slab\'s right side, touched by',
    '  // the cutter\'s left flank -- the first X edge touched',
    '  // is the X datum). uW runs from 0,0 along the front',
    '  // edge; uL runs from 0,0 along the other edge there.',
    '  // measW / measL are the measured extents of the true',
    '  // quad along those axes. Null when the corners do not',
    '  // classify.',
    '  var cls = surfSlabCorners(truePts);',
    '  if (!cls) { return null; }',
    '  var quad = surfSlabOrderQuad(cls.corners);',
    '  var bestEdge = -1, bestMid = Infinity, i;',
    '  for (i = 0; i < 4; i++) {',
    '    var midY = (quad[i].y + quad[(i + 1) % 4].y) / 2;',
    '    if (midY < bestMid) { bestMid = midY; bestEdge = i; }',
    '  }',
    '  var ea = quad[bestEdge], eb = quad[(bestEdge + 1) % 4];',
    '  var origin = ea.x >= eb.x ? ea : eb;',
    '  var other = origin === ea ? eb : ea;',
    '  var wLen = Math.sqrt((other.x - origin.x) * (other.x - origin.x) + (other.y - origin.y) * (other.y - origin.y));',
    '  if (!(wLen > 1e-9)) { return null; }',
    '  var uW = { x: (other.x - origin.x) / wLen, y: (other.y - origin.y) / wLen };',
    '  var lPt = origin === ea ? quad[(bestEdge + 3) % 4] : quad[(bestEdge + 2) % 4];',
    '  var lLen = Math.sqrt((lPt.x - origin.x) * (lPt.x - origin.x) + (lPt.y - origin.y) * (lPt.y - origin.y));',
    '  if (!(lLen > 1e-9)) { return null; }',
    '  var uL = { x: (lPt.x - origin.x) / lLen, y: (lPt.y - origin.y) / lLen };',
    '  var measW = 0, measL = 0;',
    '  for (i = 0; i < 4; i++) {',
    '    var dw = (quad[i].x - origin.x) * uW.x + (quad[i].y - origin.y) * uW.y;',
    '    var dl = (quad[i].x - origin.x) * uL.x + (quad[i].y - origin.y) * uL.y;',
    '    if (dw > measW) { measW = dw; }',
    '    if (dl > measL) { measL = dl; }',
    '  }',
    '  return { quad: quad, origin: { x: origin.x, y: origin.y }, uW: uW, uL: uL, measW: measW, measL: measL };',
    '}',
    '',
    'function surfSlabPointInQuad(pt, quad) {',
    '  // Inside-or-on test against the ACTUAL locked',
    '  // quadrilateral (CCW): the point must sit on the',
    '  // interior side of every edge. A general quad -- a',
    '  // trapezoid included -- never a bounding box.',
    '  for (var i = 0; i < 4; i++) {',
    '    var p = quad[i], q = quad[(i + 1) % 4];',
    '    var cr = (q.x - p.x) * (pt.y - p.y) - (q.y - p.y) * (pt.x - p.x);',
    '    if (cr < -1e-6) { return false; }',
    '  }',
    '  return true;',
    '}',
    '',
    'function surfSlabMaxT(origin, dir, quad) {',
    '  // How far a ray from an inside point can travel along',
    '  // dir before it leaves the convex locked quad',
    '  // (Cyrus-Beck against the four edges).',
    '  var tMax = Infinity;',
    '  for (var i = 0; i < 4; i++) {',
    '    var p = quad[i], q = quad[(i + 1) % 4];',
    '    var ex = q.x - p.x, ey = q.y - p.y;',
    '    var c0 = ex * (origin.y - p.y) - ey * (origin.x - p.x);',
    '    var cd = ex * dir.y - ey * dir.x;',
    '    if (Math.abs(cd) < 1e-12) {',
    '      if (c0 < -1e-9) { return 0; }',
    '      continue;',
    '    }',
    '    var t = -c0 / cd;',
    '    if (cd < 0 && t < tMax) { tMax = t; }',
    '  }',
    '  return isFinite(tMax) ? Math.max(tMax, 0) : 0;',
    '}',
    '',
    'function surfSlabTargetRect(truePts, wMm, lMm, diaMm) {',
    '  // DIMENSION-TO (Dennis, Dec 13 2026 ~13:55-13:59 EST):',
    '  // the finished rectangle, anchored at true 0,0 on BOTH',
    '  // axes -- width along the front (Y0) edge, length from',
    '  // Y0 along the datum side edge ("And then parallel',
    '  // for y height"). An axis with no target takes its',
    '  // measured extent. The rectangle must FIT inside the',
    '  // actual locked quadrilateral as anchored: the set',
    '  // points are the truth, and when they do not contain',
    '  // the requested size the answer is a refusal with a',
    '  // counter-offer -- never invented material, never a',
    '  // shifted anchor, never a quietly shrunk request.',
    '  var fr = surfSlabDatumFrame(truePts);',
    '  if (!fr) { return { refusal: true, best: null, origin: null, askedW: wMm, askedL: lMm }; }',
    '  var W = (isFinite(wMm) && wMm > 0) ? wMm : fr.measW;',
    '  var L = (isFinite(lMm) && lMm > 0) ? lMm : fr.measL;',
    '  var O = fr.origin;',
    '  function ptAt(w, l) { return { x: O.x + w * fr.uW.x + l * fr.uL.x, y: O.y + w * fr.uW.y + l * fr.uL.y }; }',
    '  // CCW order (the inset machinery walks CCW quads):',
    '  // from 0,0 up the datum side first, then across.',
    '  var rect = [ptAt(0, 0), ptAt(0, L), ptAt(W, L), ptAt(W, 0)];',
    '  var fits = true, i;',
    '  for (i = 0; i < 4; i++) {',
    '    if (!surfSlabPointInQuad(rect[i], fr.quad)) { fits = false; }',
    '  }',
    '  if (fits) {',
    '    var terr = surfSlabInsetQuad(rect, diaMm / 2);',
    '    if (!terr) {',
    '      return { refusal: true, best: null, origin: { x: O.x, y: O.y }, askedW: W, askedL: L, bitTooWide: true };',
    '    }',
    '    return { rect: rect, territory: terr, origin: { x: O.x, y: O.y }, w: W, l: L };',
    '  }',
    '  // The counter-offer (Dennis, ~14:02 EST): "The best we',
    '  // can make this piece is xx wide and yy long." Width',
    '  // and length trade off in a trapezoid, so the best',
    '  // pair is computed honestly from the quad: prefer',
    '  // keeping the requested LENGTH and maximising width;',
    '  // when the length itself cannot stand as anchored,',
    '  // keep the width and maximise length; when neither',
    '  // stands alone, take the full length the datum edge',
    '  // gives and the width that stands at that length.',
    '  var best = null;',
    '  var pL = ptAt(0, L), pW = ptAt(W, 0);',
    '  if (surfSlabPointInQuad(pL, fr.quad)) {',
    '    best = { w: Math.min(W, surfSlabMaxT(O, fr.uW, fr.quad), surfSlabMaxT(pL, fr.uW, fr.quad)), l: L, kept: "length" };',
    '  } else if (surfSlabPointInQuad(pW, fr.quad)) {',
    '    best = { w: W, l: Math.min(L, surfSlabMaxT(O, fr.uL, fr.quad), surfSlabMaxT(pW, fr.uL, fr.quad)), kept: "width" };',
    '  } else {',
    '    var l0 = surfSlabMaxT(O, fr.uL, fr.quad);',
    '    var pL0 = ptAt(0, l0);',
    '    best = { w: Math.min(surfSlabMaxT(O, fr.uW, fr.quad), surfSlabMaxT(pL0, fr.uW, fr.quad)), l: l0, kept: "neither" };',
    '  }',
    '  if (best && (!(best.w > 0.01) || !(best.l > 0.01))) { best = null; }',
    '  return { refusal: true, askedW: W, askedL: L, best: best, origin: { x: O.x, y: O.y } };',
    '}',
    '',
    'function surfSlabTargetsMm() {',
    '  var x = parseFloat($("#surfaceSlabTargetX").val());',
    '  var y = parseFloat($("#surfaceSlabTargetY").val());',
    '  return {',
    '    x: isFinite(x) ? surfSlabToMm(x) : 0,',
    '    y: isFinite(y) ? surfSlabToMm(y) : 0',
    '  };',
    '}',
    '',
    'function surfSlabTargetDisp(sel) {',
    '  var v = parseFloat($(sel).val());',
    '  return (isFinite(v) && v > 0) ? $(sel).val() : "";',
    '}',
    '',
    'function surfSlabStoredOriginMm() {',
    '  // The stored dimensioned 0,0 (Dennis, ~14:05 EST:',
    '  // "when the piece is dimensional to user spec say 15',
    '  // x 20 rectangle, 0,0 is now recalculate and',
    '  // stored"). It is a recorded derivation from the',
    '  // initial compensated coordinates set -- persisted in',
    '  // the form store the way the points are, read back on',
    '  // every reopen -- never a second origin.',
    '  var x = parseFloat($("#surfaceSlabOriginX").val());',
    '  var y = parseFloat($("#surfaceSlabOriginY").val());',
    '  if (!isFinite(x) || !isFinite(y)) { return null; }',
    '  return { x: surfSlabToMm(x), y: surfSlabToMm(y) };',
    '}',
    '',
    'function surfSlabUpdateStoredOrigin() {',
    '  // Recalculate the dimensioned 0,0 from the initial',
    '  // compensated coordinates set and store it. With a',
    '  // dimension-to target it is the target rectangle\'s',
    '  // anchor corner; without one it is the true datum',
    '  // corner itself. Returns the origin (mm) or null.',
    '  if (!surfSlabPoints || surfSlabPoints.length != 6) { return null; }',
    '  var dia = surfSlabFormDiaMm();',
    '  if (!isFinite(dia) || dia <= 0) { return null; }',
    '  var truePts = surfSlabTruePoints(surfSlabPoints, dia);',
    '  var tg = surfSlabTargetsMm();',
    '  var origin = null;',
    '  if (tg && (tg.x > 0 || tg.y > 0)) {',
    '    var tr = surfSlabTargetRect(truePts, tg.x, tg.y, dia);',
    '    if (tr && tr.origin) { origin = tr.origin; }',
    '  } else {',
    '    var fr = surfSlabDatumFrame(truePts);',
    '    if (fr) { origin = fr.origin; }',
    '  }',
    '  if (!origin) { return null; }',
    '  $("#surfaceSlabOriginX").val(surfFmt(surfSlabToDisp(origin.x), 3));',
    '  $("#surfaceSlabOriginY").val(surfFmt(surfSlabToDisp(origin.y), 3));',
    '  surfFormSaveNow();',
    '  return origin;',
    '}',
    '',
    'function surfSlabTargetTyped() {',
    '  // The review\'s dimension-to inputs, mirroring',
    '  // surfSlabFinishTyped: the typed values land in the',
    '  // hidden holders, the form saves, the dimensioned 0,0',
    '  // is recalculated and stored, and the plan reworks.',
    '  var x = surfSlabFieldNum("surfSlabTargetXIn");',
    '  var y = surfSlabFieldNum("surfSlabTargetYIn");',
    '  $("#surfaceSlabTargetX").val(isFinite(x) ? surfFmt(x, 3) : "0");',
    '  $("#surfaceSlabTargetY").val(isFinite(y) ? surfFmt(y, 3) : "0");',
    '  surfFormSaveNow();',
    '  surfSlabUpdateStoredOrigin();',
    '  surfSlabPlanUpdate();',
    '  surfSlabSummaryUpdate();',
    '}',
    '',
    'function surfSlabTargetAccept() {',
    '  // The counter-offer\'s one action: take the best size',
    '  // the set points give, in place of retyping. The best',
    '  // numbers land in the holders, the form saves, the',
    '  // dimensioned 0,0 is recalculated and stored, and the',
    '  // review reworks at the accepted size.',
    '  var dia = surfSlabFormDiaMm();',
    '  if (!isFinite(dia) || dia <= 0) { return; }',
    '  var truePts = surfSlabTruePoints(surfSlabPoints, dia);',
    '  var tg = surfSlabTargetsMm();',
    '  var tr = surfSlabTargetRect(truePts, tg.x, tg.y, dia);',
    '  if (tr && tr.refusal && tr.best) {',
    '    // The accepted numbers are floored to the displayed',
    '    // precision, never rounded up: an accept must never',
    '    // store a size a hair ABOVE what the set points',
    '    // give, or the reworked plan would refuse its own',
    '    // counter-offer.',
    '    var flr = function(mmV) { var d = surfSlabToDisp(mmV); return surfFmt(Math.floor(d * 1000) / 1000, 3); };',
    '    $("#surfaceSlabTargetX").val(flr(tr.best.w));',
    '    $("#surfaceSlabTargetY").val(flr(tr.best.l));',
    '    surfFormSaveNow();',
    '    surfSlabUpdateStoredOrigin();',
    '    surfSlabRender();',
    '    surfSlabMsg("Best size set - " + surfSlabFmt(tr.best.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(tr.best.l) + " " + surfSlabUnitWord() + " deep, anchored at true 0,0. The plan above is reworked at that size.");',
    '    return;',
    '  }',
    '  if (tr && !tr.refusal) {',
    '    surfSlabUpdateStoredOrigin();',
    '    surfSlabRender();',
    '  }',
    '}',
    '// --- SBL (v3.2.2) compensation / dimension-to END ------',
    '',
])
s = patch(s,
    'function surfSlabEditPoint(i) {',
    new_block + 'function surfSlabEditPoint(i) {',
    1, 'new function block')

# (8) Corner-box edits on a COMPLETE set are typed in
# TRUE space: convert back to a reading before storing.
s = patch(s,
    '\n'.join([
        '  var mm = surfSlabToMm(v);',
        '  if (ci < surfSlabPoints.length) {',
        '    surfSlabPoints[ci][axis] = mm;',
    ]),
    '\n'.join([
        '  var mm = surfSlabToMm(v);',
        '  if (ci < surfSlabPoints.length && surfSlabPoints.length >= 6) {',
        '    // SBL (v3.2.2): on a complete set the corner boxes',
        '    // show TRUE positions (the half-cutter taken out),',
        '    // so a typed value is a true position too: put the',
        '    // half-cutter back before it is stored as a',
        '    // reading -- a max-side reading sits a radius',
        '    // beyond its true edge, a min-side reading a',
        '    // radius before it.',
        '    var diaEc = surfSlabFormDiaMm();',
        '    if (isFinite(diaEc) && diaEc > 0) {',
        '      var tpEc = surfSlabTruePoints(surfSlabPoints, diaEc);',
        '      var mnEc = Infinity, mxEc = -Infinity;',
        '      for (var ei = 0; ei < tpEc.length; ei++) {',
        '        var ev = axis == "x" ? tpEc[ei].x : tpEc[ei].y;',
        '        if (ev < mnEc) { mnEc = ev; }',
        '        if (ev > mxEc) { mxEc = ev; }',
        '      }',
        '      var tvEc = axis == "x" ? tpEc[ci].x : tpEc[ci].y;',
        '      mm = (tvEc >= (mnEc + mxEc) / 2) ? mm + diaEc / 2 : mm - diaEc / 2;',
        '    }',
        '  }',
        '  if (ci < surfSlabPoints.length) {',
        '    surfSlabPoints[ci][axis] = mm;',
    ]),
    1, 'edit corner true space')

# (9) The capture diagram's corner boxes show TRUE values
# on a complete set.
s = patch(s,
    '\n'.join([
        '  var cornerIdx = [3, 5, 0, 2];',
        '  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];',
        '  var boxes = "";',
    ]),
    '\n'.join([
        '  var cornerIdx = [3, 5, 0, 2];',
        '  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];',
        '  var boxes = "";',
        '  // SBL (v3.2.2): with the set complete, the corner',
        '  // boxes print the TRUE positions -- the half-cutter',
        '  // taken out of the readings. A partial set keeps',
        '  // printing readings / targets, exactly as before:',
        '  // there is no locked outline to compensate against',
        '  // yet.',
        '  var truePtsSvg = surfSlabPoints.length >= 6 ? surfSlabTruePoints(surfSlabPoints, surfSlabFormDiaMm()) : null;',
    ]),
    1, 'svg points true set')
s = patch(s,
    '    var cp = captured ? surfSlabPoints[ci] : (typeof surfSlabCornerTarget == "function" ? surfSlabCornerTarget(ci) : null);',
    '    var cp = captured ? (truePtsSvg ? truePtsSvg[ci] : surfSlabPoints[ci]) : (typeof surfSlabCornerTarget == "function" ? surfSlabCornerTarget(ci) : null);',
    1, 'svg points true values')

# (10) The corners-confirm quadrilateral prints TRUE
# coordinates (its Z labels keep the raw heights -- the
# true points carry the same z).
s = patch(s,
    '\n'.join([
        '  var cornerIdx = [3, 5, 0, 2];',
        '  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];',
        '  for (var c = 0; c < cornerIdx.length; c++) {',
        '    var qi = cornerIdx[c];',
    ]),
    '\n'.join([
        '  var cornerIdx = [3, 5, 0, 2];',
        '  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];',
        '  // SBL (v3.2.2): the outside labels print the TRUE',
        '  // corner coordinates -- the half-cutter taken out.',
        '  var truePtsQuad = surfSlabTruePoints(surfSlabPoints, surfSlabFormDiaMm());',
        '  for (var c = 0; c < cornerIdx.length; c++) {',
        '    var qi = cornerIdx[c];',
    ]),
    1, 'svg quad true set')
s = patch(s,
    '    var qp = surfSlabPoints[qi];',
    '    var qp = truePtsQuad[qi];',
    1, 'svg quad true values')

# (11) The plan head gains the true size, the datum
# corner, and -- with a target -- the dimensioned line or
# the counter-offer refusal.
s = patch(s,
    '\n'.join([
        '  var hl = surfSlabHighLow(surfSlabPoints);',
        '  var head = "Captured <b>" + n + " of 6</b> points - Highest <b>" + surfSlabFmt(hl.high) + " " + surfSlabUnitWord() + "</b>, Lowest <b>" + surfSlabFmt(hl.low) + " " + surfSlabUnitWord() + "</b>.";',
        '  if (n < 6) {',
        '    return head;',
        '  }',
    ]),
    '\n'.join([
        '  var hl = surfSlabHighLow(surfSlabPoints);',
        '  var head = "Captured <b>" + n + " of 6</b> points - Highest <b>" + surfSlabFmt(hl.high) + " " + surfSlabUnitWord() + "</b>, Lowest <b>" + surfSlabFmt(hl.low) + " " + surfSlabUnitWord() + "</b>.";',
        '  if (n < 6) {',
        '    return head;',
        '  }',
        '  // SBL (v3.2.2): the TRUE size line -- the half-cutter',
        '  // taken out of the readings, true 0,0 at the datum',
        '  // corner of the initial coordinates set. With a',
        '  // dimension-to target, the plan reports the',
        '  // dimensioned size and the stored dimensioned 0,0 --',
        '  // or the counter-offer refusal when the set points',
        '  // do not give the requested size.',
        '  var diaPl = surfSlabFormDiaMm();',
        '  if (isFinite(diaPl) && diaPl > 0) {',
        '    var tpPl = surfSlabTruePoints(surfSlabPoints, diaPl);',
        '    var frPl = surfSlabDatumFrame(tpPl);',
        '    if (frPl) {',
        '      head += "<br>True size (half-cutter taken out of the readings): <b>" + surfSlabFmt(frPl.measW) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(frPl.measL) + " " + surfSlabUnitWord() + " deep</b> - true 0,0 at X " + surfSlabFmt(frPl.origin.x) + ", Y " + surfSlabFmt(frPl.origin.y) + ".";',
        '      var tgPl = surfSlabTargetsMm();',
        '      if (tgPl.x > 0 || tgPl.y > 0) {',
        '        var trPl = surfSlabTargetRect(tpPl, tgPl.x, tgPl.y, diaPl);',
        '        if (trPl && !trPl.refusal) {',
        '          var soPl = surfSlabStoredOriginMm() || trPl.origin;',
        '          head += "<br>Dimensioned to <b>" + surfSlabFmt(trPl.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.l) + " " + surfSlabUnitWord() + " deep</b>, anchored at true 0,0 - dimensioned 0,0 stored at X " + surfSlabFmt(soPl.x) + ", Y " + surfSlabFmt(soPl.y) + ".";',
        '        } else if (trPl && trPl.best) {',
        '          head += "<br><span class=\'fg-red\'>Your dimensions will not be sufficient for this piece. You asked for " + surfSlabFmt(trPl.askedW) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.askedL) + " " + surfSlabUnitWord() + " deep, but the set points do not give that from true 0,0. The best we can make this piece is <b>" + surfSlabFmt(trPl.best.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.best.l) + " " + surfSlabUnitWord() + " deep</b> (keeping your " + trPl.best.kept + ").</span> <button class=\'button primary\' onclick=\'surfSlabTargetAccept()\'>Use the best size</button>";',
        '        } else {',
        '          head += "<br><span class=\'fg-red\'>Your dimensions will not be sufficient for this piece. You asked for " + surfSlabFmt(tgPl.x > 0 ? tgPl.x : frPl.measW) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(tgPl.y > 0 ? tgPl.y : frPl.measL) + " " + surfSlabUnitWord() + " deep, but the set points do not give that from true 0,0.</span>";',
        '        }',
        '      }',
        '    }',
        '  }',
    ]),
    1, 'plan true size line')

# (12) The review gains the dimension-to inputs.
s = patch(s,
    '      "<p>Every number below is editable - type over any of them and the plan is reworked from what you typed.</p>" +',
    '\n'.join([
        '      "<p><b>Finished size (dimension to)</b> - anchored at true 0,0, worked from the initial coordinates set: Width <input id=\'surfSlabTargetXIn\' type=\'number\' style=\'width:90px;\' value=\'" + surfSlabTargetDisp("#surfaceSlabTargetX") + "\' oninput=\'surfSlabTargetTyped()\'> x Deep <input id=\'surfSlabTargetYIn\' type=\'number\' style=\'width:90px;\' value=\'" + surfSlabTargetDisp("#surfaceSlabTargetY") + "\' oninput=\'surfSlabTargetTyped()\'> " + surfSlabUnitWord() + " - leave blank for the measured size. When a size is entered, 0,0 is recalculated for the dimensioned piece and stored.</p>" +',
        '      "<p>Every number below is editable - type over any of them and the plan is reworked from what you typed.</p>" +',
    ]),
    1, 'review dimension inputs')

# (13) A different slab clears the dimension-to state
# with the points: its targets and its dimensioned 0,0
# belonged to the old slab's coordinates set.
s = patch(s,
    '\n'.join([
        '  surfSlabPoints = [];',
        '  surfSlabSavePoints();',
        '  surfSlabSummaryUpdate();',
        '  surfSlabRender();',
        '  surfSlabMsg("Different slab - the old heights are cleared',
    ]),
    '\n'.join([
        '  surfSlabPoints = [];',
        '  $("#surfaceSlabTargetX").val("0");',
        '  $("#surfaceSlabTargetY").val("0");',
        '  $("#surfaceSlabOriginX").val("0");',
        '  $("#surfaceSlabOriginY").val("0");',
        '  try { surfFormSaveNow(); } catch (e) {}',
        '  surfSlabSavePoints();',
        '  surfSlabSummaryUpdate();',
        '  surfSlabRender();',
        '  surfSlabMsg("Different slab - the old heights are cleared',
    ]),
    1, 'different slab clears dimension state')

# (14) The generator: compensate once, dimension when a
# target is set, refuse plainly (with the counter-offer)
# when the set points do not give it. No-target output is
# the v33 generator fed the TRUE points -- byte for byte.
s = patch(s,
    '\n'.join([
        '  localStorage.setItem("lastSurfacingTool", JSON.stringify(data));',
        '',
        '  var quadInfo = surfSlabQuad(pts, dia);',
        '  var surfModel = surfSlabSurfaceModel(pts);',
    ]),
    '\n'.join([
        '  localStorage.setItem("lastSurfacingTool", JSON.stringify(data));',
        '',
        '  // SBL (v3.2.2): EVERYTHING BASED OFF THE INITIAL',
        '  // COORDINATES SET. The readings are compensated ONCE',
        '  // here (surfSlabTruePoints -- the half-cutter taken',
        '  // out); the territory, the surface model and the',
        '  // plan all derive from the true set. The radius',
        '  // inset inside surfSlabQuad then operates on the',
        '  // true outline as designed -- no double',
        '  // compensation. With a dimension-to target, the',
        '  // territory is the anchored rectangle\'s own inset',
        '  // and the dimensioned 0,0 is stored; a target the',
        '  // set points do not give is refused, with the',
        '  // counter-offer, and no job is built.',
        '  var truePts = surfSlabTruePoints(pts, dia);',
        '  var surfModel = surfSlabSurfaceModel(truePts);',
        '  var quadInfo = null;',
        '  var dimLine = "";',
        '  var tgGen = (typeof surfSlabTargetsMm == "function") ? surfSlabTargetsMm() : { x: 0, y: 0 };',
        '  if (tgGen && (tgGen.x > 0 || tgGen.y > 0)) {',
        '    var trGen = surfSlabTargetRect(truePts, tgGen.x, tgGen.y, dia);',
        '    if (!trGen || trGen.refusal) {',
        '      var askW = trGen ? trGen.askedW : tgGen.x, askL = trGen ? trGen.askedL : tgGen.y;',
        '      var refMsg = "Your dimensions will not be sufficient for this piece. You asked for " + askW.toFixed(2) + "mm wide x " + askL.toFixed(2) + "mm deep, but the set points do not give that from true 0,0.";',
        '      if (trGen && trGen.best) {',
        '        refMsg += " The best we can make this piece is " + trGen.best.w.toFixed(2) + "mm wide x " + trGen.best.l.toFixed(2) + "mm deep (keeping your " + trGen.best.kept + ") - accept the best size on the review, or measure again.";',
        '      }',
        '      printLog("<span class=\'fg-red\'>[ Surfacing / Flattening Wizard ] </span><span class=\'fg-red\'>" + refMsg + "</span>");',
        '      return;',
        '    }',
        '    var tvGen = trGen.territory;',
        '    var tMnX = Infinity, tMxX = -Infinity, tMnY = Infinity, tMxY = -Infinity;',
        '    for (var tvi = 0; tvi < tvGen.length; tvi++) {',
        '      if (tvGen[tvi].x < tMnX) { tMnX = tvGen[tvi].x; }',
        '      if (tvGen[tvi].x > tMxX) { tMxX = tvGen[tvi].x; }',
        '      if (tvGen[tvi].y < tMnY) { tMnY = tvGen[tvi].y; }',
        '      if (tvGen[tvi].y > tMxY) { tMxY = tvGen[tvi].y; }',
        '    }',
        '    quadInfo = { verts: tvGen, raw: trGen.rect, fromCorners: true, minX: tMnX, maxX: tMxX, minY: tMnY, maxY: tMxY };',
        '    dimLine = "; Dimensioned to " + trGen.w.toFixed(2) + "mm wide x " + trGen.l.toFixed(2) + "mm deep from true 0,0 at X " + trGen.origin.x.toFixed(2) + ", Y " + trGen.origin.y.toFixed(2) + " - the dimensioned 0,0 is stored with the job\\n";',
        '    try {',
        '      $("#surfaceSlabOriginX").val(surfFmt(surfSlabToDisp(trGen.origin.x), 3));',
        '      $("#surfaceSlabOriginY").val(surfFmt(surfSlabToDisp(trGen.origin.y), 3));',
        '      surfFormSaveNow();',
        '    } catch (dimStoreErr) {}',
        '  } else {',
        '    quadInfo = surfSlabQuad(truePts, dia);',
        '  }',
    ]),
    1, 'generator compensation + dimension-to')
s = patch(s,
    '    "; Surfacing / Flattening Operation - Slab Flattening (SBL v3.1.4)\\n" +',
    '\n'.join([
        '    "; Surfacing / Flattening Operation - Slab Flattening (SBL v3.1.4)\\n" +',
        '    dimLine +',
    ]),
    1, 'generator dimension header line')

(SRC / 'surfacing-v34.js').write_text(s, encoding='utf-8')
print('surfacing-v34.js written')
print('PATCH-V322-OK')
