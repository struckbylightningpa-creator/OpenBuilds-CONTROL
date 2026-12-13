# patch-v351.py -- SBL MISSION CONTROL v3.5.1 (Dec 13 2026)
# ITEM D, AS RULED. One change only: the dimension-to
# derivation anchors the stored 0,0 at CORNER 1 -- the
# compensated X1/Y1 position (front-left) -- exactly as
# the v3.5.0 experiment implemented it. In v3.5.0 the
# change was built as an experiment, measured against
# the hard gate, and HELD (the taper jobs changed; the
# counter-offer flipped). Dennis ruled Dec 13 2026
# ~16:31 EST: "Anchor 0,0 at corner 1 -- X1, Y1 becomes
# X0, Y0 as I designed it." The measured consequences he
# accepted, reproduced by harness-v3.5.1.js section BN:
#   taper 508 x 304.8 job: 8,742 -> 8,739 chars, header
#     origin X 508.00 -> X 0.00, framing trace starts at
#     the corner-1 vertex (G0 X12.700 Y12.700);
#   rectangle 508 x 381 job: 10,800 -> 10,797 chars;
#   taper 508 x 355.6 refusal: the counter-offer flips
#     from best 254.03 x 355.6 (kept length) to best
#     508 x 330.20 (kept width);
#   stored origin on the taper: (508, 0) -> (0, 0);
#   no dimension-to: byte-identical (10,846 chars) --
#     the change is confined to surfSlabTargetRect; the
#     datum frame, the compensation, the plan and the
#     generator are untouched.
# Outputs: src/surfacing-v39.js, src/main-v43.js,
# app-index-v59.html, src/package-v3.5.1.json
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

# ================= surfacing-v38.js -> surfacing-v39.js =================
surf = rd("src/surfacing-v38.js")

# ---- D as ruled: re-anchor the dimension-to frame at
# corner 1, inside surfSlabTargetRect only. The datum
# frame itself (surfSlabDatumFrame) is NOT touched: the
# plan's true-size line, the no-target stored origin and
# the Tool Sheet's non-target path keep the v3.5.0
# derivation, and jobs without a dimension-to target are
# byte-identical.
surf = rep(surf, r"""  var fr = surfSlabDatumFrame(truePts);
  if (!fr) { return { refusal: true, best: null, origin: null, askedW: wMm, askedL: lMm }; }
  var W = (isFinite(wMm) && wMm > 0) ? wMm : fr.measW;""",
r"""  var fr = surfSlabDatumFrame(truePts);
  if (!fr) { return { refusal: true, best: null, origin: null, askedW: wMm, askedL: lMm }; }
  // SBL (v3.5.1, Dec 13 2026): ITEM D AS RULED (Dennis,
  // ~16:31 EST: "Anchor 0,0 at corner 1 -- X1, Y1
  // becomes X0, Y0 as I designed it"). The dimension-to
  // rectangle -- and with it the stored dimensioned
  // 0,0 -- anchors at CORNER 1, the compensated
  // position of the front-left corner (X1/Y1), not at
  // the datum frame's own origin (the front edge's
  // max-X end). The frame is rebuilt from the same
  // locked quadrilateral: corner 1 is the front edge's
  // other endpoint; uW runs back along the front edge;
  // uL runs along corner 1's own side edge; the extents
  // are the same honest projections, taken from corner
  // 1. Everything downstream in this function -- the
  // fit test, the territory, the counter-offer -- works
  // in the rebuilt frame exactly as it worked in the
  // datum frame. The datum frame itself is untouched:
  // the difference is exactly this anchoring (the
  // v3.5.0 gate record measured it; harness BN proves
  // the ruled side).
  var c1Quad = fr.quad;
  var c1Edge = -1, c1Mid = Infinity, ci;
  for (ci = 0; ci < 4; ci++) {
    var c1MidY = (c1Quad[ci].y + c1Quad[(ci + 1) % 4].y) / 2;
    if (c1MidY < c1Mid) { c1Mid = c1MidY; c1Edge = ci; }
  }
  var c1Ea = c1Quad[c1Edge], c1Eb = c1Quad[(c1Edge + 1) % 4];
  // The datum frame took the front edge's max-X end as
  // its origin (and returns that origin as a copy, so
  // it cannot be recognised by reference): corner 1 is
  // the same edge's other end, by the frame's own
  // discriminator. Its side neighbour is the quad
  // vertex beside it that is not the front edge's far
  // end -- all comparisons here stay inside the quad's
  // own vertex objects.
  var c1Pt = (c1Ea.x < c1Eb.x) ? c1Ea : c1Eb;
  var c1Mate = (c1Pt === c1Ea) ? c1Eb : c1Ea;
  var c1Pos = c1Quad.indexOf(c1Pt);
  var c1NA = c1Quad[(c1Pos + 1) % 4], c1NB = c1Quad[(c1Pos + 3) % 4];
  var c1Side = (c1NA === c1Mate) ? c1NB : c1NA;
  var c1LLen = Math.sqrt((c1Side.x - c1Pt.x) * (c1Side.x - c1Pt.x) + (c1Side.y - c1Pt.y) * (c1Side.y - c1Pt.y));
  if (!(c1LLen > 1e-9)) { return { refusal: true, best: null, origin: null, askedW: wMm, askedL: lMm }; }
  var c1UW = { x: -fr.uW.x, y: -fr.uW.y };
  var c1UL = { x: (c1Side.x - c1Pt.x) / c1LLen, y: (c1Side.y - c1Pt.y) / c1LLen };
  var c1MeasW = 0, c1MeasL = 0;
  for (ci = 0; ci < 4; ci++) {
    var c1Dw = (c1Quad[ci].x - c1Pt.x) * c1UW.x + (c1Quad[ci].y - c1Pt.y) * c1UW.y;
    var c1Dl = (c1Quad[ci].x - c1Pt.x) * c1UL.x + (c1Quad[ci].y - c1Pt.y) * c1UL.y;
    if (c1Dw > c1MeasW) { c1MeasW = c1Dw; }
    if (c1Dl > c1MeasL) { c1MeasL = c1Dl; }
  }
  fr = { quad: c1Quad, origin: { x: c1Pt.x, y: c1Pt.y }, uW: c1UW, uL: c1UL, measW: c1MeasW, measL: c1MeasL };
  var W = (isFinite(wMm) && wMm > 0) ? wMm : fr.measW;""", 1, "D: TargetRect re-anchors at corner 1")

# ---- D as ruled, the rectangle's winding: at corner 1
# the (front-edge, side-edge) axis pair is left-handed
# where the datum frame's pair is right-handed, so the
# length-first listing below would run CLOCKWISE in the
# corner-1 frame -- and the territory machinery walks
# CCW quads. List the same four corners width-first
# whenever the frame's cross product says the
# length-first order would wind the wrong way. The
# rectangle itself -- the set of four corners, the fit
# test, the counter-offer points -- is unchanged.
surf = rep(surf, r"""  // CCW order (the inset machinery walks CCW quads):
  // from 0,0 up the datum side first, then across.
  var rect = [ptAt(0, 0), ptAt(0, L), ptAt(W, L), ptAt(W, 0)];""",
r"""  // CCW order (the inset machinery walks CCW quads):
  // from 0,0 up the datum side first, then across.
  // SBL (v3.5.1): in the corner-1 frame the axis pair
  // is left-handed (its cross product is positive,
  // where the datum frame's is negative), so there
  // the same listing would run clockwise -- list the
  // width side first instead. Same four corners.
  var rect = (fr.uW.x * fr.uL.y - fr.uW.y * fr.uL.x) > 0
    ? [ptAt(0, 0), ptAt(W, 0), ptAt(W, L), ptAt(0, L)]
    : [ptAt(0, 0), ptAt(0, L), ptAt(W, L), ptAt(W, 0)];""", 1, "D: the rectangle winds CCW in the corner-1 frame")

wr("src/surfacing-v39.js", surf)
print("WROTE src/surfacing-v39.js", len(surf))

# ================= main-v42.js -> main-v43.js =================
main = rd("src/main-v42.js")
main = rep(main, r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.0";""",
r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.1";""", 1, "build label v3.5.1")
wr("src/main-v43.js", main)
print("WROTE src/main-v43.js", len(main))

# ================= app-index-v58.html -> app-index-v59.html =================
html = rd("app-index-v58.html")
html = rep(html, r"""SBL Mission Control build v3.5.0""",
r"""SBL Mission Control build v3.5.1""", 1, "html: logo title stamp")
html = rep(html, r""">SBL Mission Control v3.5.0</span>""",
r""">SBL Mission Control v3.5.1</span>""", 1, "html: window title stamp")
wr("app-index-v59.html", html)
print("WROTE app-index-v59.html", len(html))

# ================= package-v3.5.0.json -> package-v3.5.1.json =================
pkg = rd("src/package-v3.5.0.json")
pkg = rep(pkg, r"""  "version": "3.5.0",""",
r"""  "version": "3.5.1",""", 1, "package version 3.5.1")
wr("src/package-v3.5.1.json", pkg)
print("WROTE src/package-v3.5.1.json", len(pkg))
