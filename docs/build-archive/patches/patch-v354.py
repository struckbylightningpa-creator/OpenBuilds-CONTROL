# patch-v354.py -- SBL MISSION CONTROL v3.5.4 (Dec 13 2026)
# THE INTRO DIAGRAM: the 0,0,0 GOES TO THE BOTTOM RIGHT
# CORNER. Dennis, from a photo of his laptop screen
# (Dec 13 2026 ~17:17 EST): on the Surfacing /
# Flattening Wizard's intro screen, the explainer
# diagram's "0,0,0" leader pointed at the slab's front
# edge run, not at a corner -- "Not a deal-breaker but
# the 000 is not pointing to the corner." His rulings,
# in order: (1) the 0,0,0 belongs at the corner where
# Width and Length meet -- the vertex shared by the
# edge the Width label measures and the edge the
# Length label measures; (2) FINAL, superseding for
# THIS drawing: "The left side of the drawing is too
# busy and we need to make the 0,0,0 at the bottom
# right corner" -- the label and its leader move to
# the drawn slab's BOTTOM RIGHT corner vertex (front
# edge x right edge), label on the lower-right side,
# so the left side keeps only Bit Diameter / Final
# Cut Depth / Depth per Pass. This is the wizard
# intro explainer illustration ONLY: the operator-
# view capture diagram and its locked corner spec
# (corner 1 front-left, X1/Y1 -> X0/Y0) are NOT
# touched, and no cutting math or wizard behavior
# changes anywhere.
# The shipped diagram was the stock wizard1.png -- a
# raster image has no leader endpoint to move, so the
# picture is redrawn as an inline SVG in the same
# schematic style as the wizard's own cup/flip
# pictures, reproducing the explainer (isometric
# slab, red raster passes, the bit, all six labels
# with their leaders and dimension lines) with ONE
# deliberate difference: the 0,0,0 label sits at the
# lower right and its leader terminates EXACTLY on
# the slab's bottom-right vertex (370,210 in the
# drawing's coordinates -- the shared vertex of the
# front/Width edge and the right/Length edge), with
# a red origin dot on the same point. Harness BQ
# asserts all of it BY THE NUMBERS, pins every other
# label and leader to its drawn coordinate, and
# proves surfacing-v40 differs from v39 in this
# block ONLY (byte-for-byte otherwise).
# Outputs: src/surfacing-v40.js, src/main-v46.js,
# app-index-v62.html, src/package-v3.5.4.json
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

# ================= surfacing-v39.js -> surfacing-v40.js =================
surf = rd("src/surfacing-v39.js")

SVG = (r"""<div id="surfDiagramFlat"><!-- SBL v3.5.4 intro diagram BEGIN --><svg viewBox='0 0 520 300' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>"""
r"""<polygon data-part='face-front' points='110,210 370,210 370,228 110,228' fill='#d9d9d9' stroke='#333333'/>"""
r"""<polygon data-part='face-right' points='370,210 430,110 430,128 370,228' fill='#bfbfbf' stroke='#333333'/>"""
r"""<polygon data-part='slab-top' points='110,210 370,210 430,110 170,110' fill='#ffffff' stroke='#333333'/>"""
r"""<polygon data-part='raster-frame' points='130,198 356,198 408,122 186,122' fill='none' stroke='#d40000' stroke-opacity='0.5'/>"""
r"""<g stroke='#d40000' stroke-width='2'><line x1='139' y1='185' x2='365' y2='185'/><line x1='149' y1='173' x2='373' y2='173'/><line x1='158' y1='160' x2='382' y2='160'/><line x1='167' y1='147' x2='391' y2='147'/><line x1='177' y1='135' x2='399' y2='135'/></g>"""
r"""<rect data-part='bit-shank' x='263' y='116' width='14' height='26' fill='#c0c0c0' stroke='#666666'/>"""
r"""<circle data-part='bit-body' cx='270' cy='150' r='14' fill='#b8860b' stroke='#7a5518'/><circle cx='270' cy='150' r='5' fill='#8a8a8a'/>"""
r"""<text data-part='text-bit' x='118' y='42' font-family='sans-serif' font-size='15' fill='#222222'>Bit Diameter</text>"""
r"""<line data-part='leader-bit' x1='238' y1='40' x2='274' y2='120' stroke='#222222' stroke-width='1'/>"""
r"""<text data-part='text-fcd' x='8' y='94' font-family='sans-serif' font-size='15' fill='#222222'>Final Cut Depth</text>"""
r"""<line data-part='leader-fcd' x1='128' y1='92' x2='140' y2='160' stroke='#222222' stroke-width='1'/>"""
r"""<text data-part='text-dpp' x='8' y='134' font-family='sans-serif' font-size='15' fill='#222222'>Depth per Pass</text>"""
r"""<line data-part='leader-dpp' x1='122' y1='132' x2='152' y2='168' stroke='#222222' stroke-width='1'/>"""
r"""<line data-part='ext-width-l' x1='110' y1='232' x2='110' y2='258' stroke='#8a8a8a' stroke-width='1'/>"""
r"""<line data-part='ext-width-r' x1='370' y1='232' x2='370' y2='258' stroke='#8a8a8a' stroke-width='1'/>"""
r"""<line data-part='dim-width' x1='110' y1='254' x2='370' y2='254' stroke='#222222' stroke-width='1.2'/>"""
r"""<polygon data-part='dim-width-arrow' points='370,254 359,250 359,258' fill='#222222'/>"""
r"""<text data-part='text-width' x='148' y='284' font-family='sans-serif' font-size='15' fill='#222222'>Width</text>"""
r"""<line data-part='leader-width' x1='196' y1='276' x2='228' y2='256' stroke='#222222' stroke-width='1'/>"""
r"""<line data-part='ext-length-l' x1='374' y1='212' x2='398' y2='214' stroke='#8a8a8a' stroke-width='1'/>"""
r"""<line data-part='ext-length-r' x1='434' y1='112' x2='458' y2='114' stroke='#8a8a8a' stroke-width='1'/>"""
r"""<line data-part='dim-length' x1='394' y1='216' x2='454' y2='116' stroke='#222222' stroke-width='1.2'/>"""
r"""<polygon data-part='dim-length-arrow' points='454,116 445,122 452,127' fill='#222222'/>"""
r"""<text data-part='text-length' x='452' y='170' font-family='sans-serif' font-size='15' fill='#222222'>Length</text>"""
r"""<line data-part='leader-length' x1='448' y1='162' x2='430' y2='156' stroke='#222222' stroke-width='1'/>"""
r"""<text data-part='text-000' x='428' y='266' font-family='sans-serif' font-size='15' fill='#222222'>0,0,0</text>"""
r"""<line data-part='leader-000' x1='424' y1='258' x2='370' y2='210' stroke='#222222' stroke-width='1.2'/>"""
r"""<circle data-part='origin-dot' cx='370' cy='210' r='3.5' fill='#d40000'/>"""
r"""</svg><!-- SBL v3.5.4 intro diagram END --></div>""")

surf = rep(surf,
r"""<div id="surfDiagramFlat"><img src="img/surfacing/wizard1.png" alt="diameter" border="0" style="max-width: calc(100% - 10px); "></div>""",
SVG, 1, "intro diagram: stock PNG -> inline SVG, 0,0,0 at the bottom right corner")

wr("src/surfacing-v40.js", surf)
print("WROTE src/surfacing-v40.js", len(surf))

# ================= main-v45.js -> main-v46.js =================
main = rd("src/main-v45.js")
main = rep(main, r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.3";""",
r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.4";""", 1, "build label v3.5.4")
wr("src/main-v46.js", main)
print("WROTE src/main-v46.js", len(main))

# ================= app-index-v61.html -> app-index-v62.html =================
html = rd("app-index-v61.html")
html = rep(html, r"""SBL Mission Control build v3.5.3""",
r"""SBL Mission Control build v3.5.4""", 1, "html: logo title stamp")
html = rep(html, r""">SBL Mission Control v3.5.3</span>""",
r""">SBL Mission Control v3.5.4</span>""", 1, "html: window title stamp")
wr("app-index-v62.html", html)
print("WROTE app-index-v62.html", len(html))

# ================= package-v3.5.3.json -> package-v3.5.4.json =================
pkg = rd("src/package-v3.5.3.json")
pkg = rep(pkg, r"""  "version": "3.5.3",""",
r"""  "version": "3.5.4",""", 1, "package version 3.5.4")
wr("src/package-v3.5.4.json", pkg)
print("WROTE src/package-v3.5.4.json", len(pkg))
