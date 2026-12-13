# gen-harness-v354.py -- generate harness-v3.5.4.js from
# harness-v3.5.3.js: retarget the v3.5.4 sources
# (surfacing-v40 / main-v46 / app-index-v62 /
# package-v3.5.4), refresh the stamp checks, teach BH
# about the v62 stamps (v62 = v61 with the two v3.5.4
# stamps ONLY -- no markup change -- mapped down for
# the structure comparison), and append section BQ: the v3.5.4 intro diagram --
# the stock wizard1.png redrawn as an inline SVG with
# the 0,0,0 label and leader moved to the slab's
# BOTTOM RIGHT corner (Dennis, Dec 13 2026 ~17:17
# EST), asserted BY THE NUMBERS: the leader endpoint
# equals the shared vertex of the Width-measured
# front edge and the Length-measured right edge (the
# max-(x+y) vertex), every other label/leader pinned
# to its drawn coordinate, and surfacing-v40 proven
# byte-identical to v39 outside the diagram block.
# NOTE on retargets: BP (the v3.5.3 Help section)
# names main-v45 in its own markers and reads -- those
# five occurrences are BP's truth about the v3.5.3
# block and must NOT move; only the eight carried
# occurrences (all before BP) retarget to main-v46.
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
        print("FAIL %s: expected %d, found %d" % (label, count, n))
        sys.exit(1)
    print("ok   %s (%d)" % (label, count))
    return text.replace(old, new)

def rep_first(text, old, new, count, label, before_marker):
    idxs = []
    start = 0
    while True:
        i = text.find(old, start)
        if i < 0:
            break
        idxs.append(i)
        start = i + 1
    if len(idxs) < count:
        print("FAIL %s: expected at least %d occurrences, found %d" % (label, count, len(idxs)))
        sys.exit(1)
    m = text.find(before_marker)
    if m < 0 or any(i > m for i in idxs[:count]):
        print("FAIL %s: a replaced occurrence crosses the marker %r" % (label, before_marker))
        sys.exit(1)
    parts = []
    last = 0
    for i in idxs[:count]:
        parts.append(text[last:i])
        parts.append(new)
        last = i + len(old)
    parts.append(text[last:])
    print("ok   %s (first %d of %d)" % (label, count, len(idxs)))
    return "".join(parts)

t = rd("harness-v3.5.3.js")

# ---- main retarget: carried occurrences only
t = rep_first(t, "main-v45", "main-v46", 8, "retarget main-v46 (carried; BP keeps main-v45)", "section('BP.")
if t.count("main-v45") != 5:
    print("FAIL main-v45 remainder: expected 5 (BP's own), found %d" % t.count("main-v45"))
    sys.exit(1)
print("ok   BP keeps its five main-v45 occurrences")

# ---- blanket source retargets
t = rep(t, "app-index-v61", "app-index-v62", 10, "retarget app-index-v62")
t = rep(t, "package-v3.5.3", "package-v3.5.4", 5, "retarget package-v3.5.4")

# ---- Y stamps
t = rep(t, "SBL Mission Control v3.5.3", "SBL Mission Control v3.5.4", 4, "Y+BH+BM: build label strings to v3.5.4")
t = rep(t, "pkg31.version === '3.5.3'", "pkg31.version === '3.5.4'", 1, "Y: package version check")
t = rep(t, "reports version 3.5.3", "reports version 3.5.4", 1, "Y: package version label")
t = rep(t, "window label stamped v3.5.3", "window label stamped v3.5.4", 1, "Y: main label text")
t = rep(t, "header/title stamped v3.5.3", "header/title stamped v3.5.4", 1, "Y: html label text")
t = rep(t, "'build v3.5.3'", "'build v3.5.4'", 1, "Y: html build stamp check")

# ---- surfacing retarget: the CURRENT-file reads move
# to v40, one by one. EXCEPTION: BK's bkSurf36 /
# bkSurf36Base pair does NOT move -- it is the frozen
# historical proof of the v3.5.1 item-D step (its
# labels read "v38 -> v39": the compensation math
# identical across that step, surfSlabTargetRect the
# ONE function that changed). The pair stays (v39,
# v38) forever; v40's equivalence for BK's functional
# exercises is covered by BQ's byte-identity scope
# proof (v40 == v39 outside the diagram block) and by
# BM/BN exercising the current file directly.
for var in ["surf19", "surf20", "surf21", "surf22", "surf23", "surf24",
            "biSurf34", "bjSurf35", "bmSurf", "bnSurf"]:
    old = "const %s = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v39.js'), 'utf8');" % var
    new = "const %s = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v40.js'), 'utf8');" % var
    t = rep(t, old, new, 1, "surfacing current read -> v40: " + var)
t = rep(t, "'surfacing-v39.js': bmSurf", "'surfacing-v40.js': bmSurf", 1, "BM: ship map names surfacing-v40")
t = rep(t, "(surfacing-v39)');", "(surfacing-v40)');", 1, "BN: title")
t = rep(t, "fs.existsSync(path.join(__dirname, 'src', 'surfacing-v39.js'))",
           "fs.existsSync(path.join(__dirname, 'src', 'surfacing-v40.js'))", 1, "BH-era exists check -> v40")
t = rep(t, "// surfacing-v39.js against simulated broadcast states.",
           "// surfacing-v40.js against simulated broadcast states.", 1, "AO comment -> v40")
t = rep(t, "// functions extracted from surfacing-v39.js.",
           "// functions extracted from surfacing-v40.js.", 1, "AP comment -> v40")
if t.count("surfacing-v39") != 2:
    print("FAIL surfacing-v39 remainder: expected 2 (BK's frozen proof-pair read + its section title), found %d" % t.count("surfacing-v39"))
    sys.exit(1)
print("ok   surfacing-v39 remains only in BK's frozen item-D proof pair (read + title)")

# ---- BH: map the v62 stamps down, retell the label
t = rep(t, r""".split('v3.5.3').join('v3.5.0').split('> Keyboard Shortcuts</a>')""",
r""".split('v3.5.3').join('v3.5.0').split('v3.5.4').join('v3.5.0').split('> Keyboard Shortcuts</a>')""", 1, "BH: map the v62 stamps down for comparison")
t = rep(t, r"""'v3.5.3 structure: app-index-v62 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v61 = v60 with the two v3.5.3 stamps and the Help ribbon button -- the button stripped for this comparison; v60 itself carried the Keyboard Shortcuts menu rename and the Dimension Wizard button, mapped/stripped as in v3.5.2) -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison'""",
r"""'v3.5.4 structure: app-index-v62 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v62 = v61 with the two v3.5.4 stamps ONLY -- no markup change; v61 itself carried the Help ribbon button, stripped for this comparison; v60 carried the Keyboard Shortcuts menu rename and the Dimension Wizard button, mapped/stripped as in v3.5.2) -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison'""", 1, "BH: structure label tells the v3.5.4 truth")

# ---- section BQ
BQ = r"""
// ---------------------------------------------------------------- BQ
section('BQ. v3.5.4: THE INTRO DIAGRAM -- the 0,0,0 moves to the BOTTOM RIGHT corner (Dennis, Dec 13 2026 ~17:17 EST, from a photo of his screen: the 0,0,0 leader pointed at the front edge run, not at the corner; the left side of the drawing was too busy). The stock wizard1.png is redrawn as an inline SVG; the 0,0,0 label sits at the lower right and its leader terminates EXACTLY on the corner where the Width edge meets the Length edge -- asserted by the numbers; every other label and leader is pinned to its drawn coordinate; surfacing-v40 is byte-identical to v39 outside this one block');
const bqSurf = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v40.js'), 'utf8');
const bqBase = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v39.js'), 'utf8');
const BQ_B = '<!-- SBL v3.5.4 intro diagram BEGIN -->';
const BQ_E = '<!-- SBL v3.5.4 intro diagram END -->';
const bqB = bqSurf.indexOf(BQ_B);
const bqE = bqSurf.indexOf(BQ_E);
ok(bqB >= 0 && bqE > bqB, 'BQ structure: the intro diagram block is present in surfacing-v40 between its markers');
const bqSvg = bqSurf.substring(bqB, bqE);
ok(bqSvg.indexOf('<svg') >= 0 && bqSurf.indexOf('wizard1.png') < 0 && bqBase.indexOf('wizard1.png') >= 0, 'BQ structure: the flat explainer is an inline SVG in v40; the stock wizard1.png reference is gone from v40 (and still on record in the v39 base)');
const bqDivStart = bqSurf.indexOf('<div id="surfDiagramFlat">');
const bqBlockFull = bqSurf.substring(bqDivStart, bqE + BQ_E.length + '</div>'.length);
const bqOldLine = '<div id="surfDiagramFlat"><img src="img/surfacing/wizard1.png" alt="diameter" border="0" style="max-width: calc(100% - 10px); "></div>';
ok(bqSurf.replace(bqBlockFull, bqOldLine) === bqBase, 'BQ scope: surfacing-v40 differs from v39 ONLY in the intro diagram block -- every other byte of the wizard (the capture diagram, the locked corner spec, all cutting math) is identical');
function bqTag(part) { const m = bqSvg.match(new RegExp("<[a-z]+[^>]*data-part='" + part + "'[^>]*>")); return m ? m[0] : ''; }
function bqAttr(tag, name) { const m = tag.match(new RegExp(name + "='([^']*)'")); return m ? m[1] : null; }
function bqTextXY(part) { const t = bqTag(part); return [parseFloat(bqAttr(t, 'x')), parseFloat(bqAttr(t, 'y'))]; }
function bqLineXY(part) { const t = bqTag(part); return [parseFloat(bqAttr(t, 'x1')), parseFloat(bqAttr(t, 'y1')), parseFloat(bqAttr(t, 'x2')), parseFloat(bqAttr(t, 'y2'))]; }
const bqVerts = bqAttr(bqTag('slab-top'), 'points').split(' ').map(function(p) { const a = p.split(','); return [parseFloat(a[0]), parseFloat(a[1])]; });
ok(bqVerts.length === 4, 'BQ geometry: the drawn slab top has exactly four corners');
const bqFront = bqVerts.slice().sort(function(a, b) { return b[1] - a[1]; }).slice(0, 2);
const bqRight = bqVerts.slice().sort(function(a, b) { return b[0] - a[0]; }).slice(0, 2);
const bqShared = bqFront.filter(function(v) { return bqRight.some(function(w) { return w[0] === v[0] && w[1] === v[1]; }); });
ok(bqShared.length === 1, 'BQ geometry: the front edge (the one the Width label measures) and the right edge (the one the Length label measures) share exactly ONE vertex -- the origin corner both dimensions spring from');
const bqCorner = bqShared[0];
const bqMaxSum = Math.max.apply(null, bqVerts.map(function(v) { return v[0] + v[1]; }));
ok(bqCorner[0] + bqCorner[1] === bqMaxSum, 'BQ geometry: that shared vertex is the BOTTOM RIGHT corner of the drawing (the greatest x+y of the four corners)');
const bqLeader = bqLineXY('leader-000');
ok(bqLeader[2] === bqCorner[0] && bqLeader[3] === bqCorner[1], 'BQ THE FIX: the 0,0,0 leader ENDPOINT equals the bottom-right corner vertex (' + bqCorner[0] + ',' + bqCorner[1] + ') exactly -- asserted by the numbers, not by eyeball');
const bqDot = bqTag('origin-dot');
ok(parseFloat(bqAttr(bqDot, 'cx')) === bqCorner[0] && parseFloat(bqAttr(bqDot, 'cy')) === bqCorner[1], 'BQ THE FIX: the red origin dot sits on the same corner vertex');
const bqT000 = bqTextXY('text-000');
ok(bqT000[0] > bqCorner[0] && bqT000[1] > bqCorner[1], 'BQ placement (Dennis): the 0,0,0 label sits right of and below the corner -- the lower-right side of the drawing, off the busy left side');
const bqDimW = bqLineXY('dim-width');
const bqFL = bqFront[0][0] < bqFront[1][0] ? bqFront[0] : bqFront[1];
ok(bqDimW[0] === bqFL[0] && bqDimW[2] === bqCorner[0] && bqDimW[1] === bqDimW[3] && bqDimW[1] > bqCorner[1], 'BQ geometry: the Width dimension line spans the front edge exactly, corner to corner, below it');
const bqDimL = bqLineXY('dim-length');
const bqBR = bqRight[0][0] === bqCorner[0] && bqRight[0][1] === bqCorner[1] ? bqRight[1] : bqRight[0];
const bqEdgeVec = [bqBR[0] - bqCorner[0], bqBR[1] - bqCorner[1]];
const bqDimVec = [bqDimL[2] - bqDimL[0], bqDimL[3] - bqDimL[1]];
ok(bqEdgeVec[0] * bqDimVec[1] - bqEdgeVec[1] * bqDimVec[0] === 0, 'BQ geometry: the Length dimension line runs exactly parallel to the right edge it measures');
ok(['Bit Diameter', 'Final Cut Depth', 'Depth per Pass', 'Width', 'Length', '0,0,0'].every(function(s) { return bqSvg.indexOf('>' + s + '<') >= 0; }), 'BQ labels: all six explainer labels are on the drawing -- Bit Diameter, Final Cut Depth, Depth per Pass, Width, Length, 0,0,0');
const BQ_TEXT_PINS = [['text-bit', 118, 42], ['text-fcd', 8, 94], ['text-dpp', 8, 134], ['text-width', 148, 284], ['text-length', 452, 170], ['text-000', 428, 266]];
ok(BQ_TEXT_PINS.every(function(p) { const xy = bqTextXY(p[0]); return xy[0] === p[1] && xy[1] === p[2]; }), 'BQ pins: every label sits at its drawn coordinate -- Bit Diameter top, Final Cut Depth and Depth per Pass on the left (the only labels left there), Width at the bottom, Length at the right, 0,0,0 at the lower right');
const BQ_LINE_PINS = [['leader-bit', 238, 40, 274, 120], ['leader-fcd', 128, 92, 140, 160], ['leader-dpp', 122, 132, 152, 168], ['leader-width', 196, 276, 228, 256], ['leader-length', 448, 162, 430, 156], ['leader-000', 424, 258, 370, 210], ['dim-width', 110, 254, 370, 254], ['dim-length', 394, 216, 454, 116]];
ok(BQ_LINE_PINS.every(function(p) { const xy = bqLineXY(p[0]); return xy[0] === p[1] && xy[1] === p[2] && xy[2] === p[3] && xy[3] === p[4]; }), 'BQ pins: every leader and dimension line sits at its drawn coordinates -- NO other label or leader moved; the only relocated pair is the 0,0,0 label and its leader, now ending on the bottom-right corner');
"""

t = rep(t, r"""
setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),""",
BQ + r"""
setTimeout(function() {
  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),""", 1, "append section BQ")

wr("harness-v3.5.4.js", t)
print("WROTE harness-v3.5.4.js", len(t))
