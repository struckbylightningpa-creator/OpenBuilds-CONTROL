#!/usr/bin/env python3
# gen-harness-v351.py -- generates harness-v3.5.1.js from
# harness-v3.5.0.js: blanket retargets to the v3.5.1
# sources (main-v43, surfacing-v39, app-index-v59,
# package-v3.5.1) + targeted updates ONLY where v3.5.1
# deliberately changes an expectation -- item D as
# ruled (Dennis, Dec 13 2026 ~16:31 EST): the BI
# dimension-to / counter-offer / stored-origin
# assertions flip to the corner-1 side, the BK
# byte-identity set drops surfSlabTargetRect (the one
# changed function) and the Tool Sheet / DXF origin
# expectations follow the anchor, the BM-D gate record
# resolves as RULED, and a new section BN reproduces
# the gate's measured job numbers on the ruled side
# (8,739 / 10,797 / 10,846 / the flipped counter-
# offer). Every replace asserts its exact count.
import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

t = open("harness-v3.5.0.js", encoding="utf-8").read()

def rep(old, new, count, label):
    global t
    n = t.count(old)
    if n != count:
        print("FAIL %s: expected %d, found %d" % (label, count, n))
        sys.exit(1)
    t = t.replace(old, new)
    print("ok   %s (%d)" % (label, n))

def splice_between(start_marker, end_marker, new_text, label):
    global t
    a = t.index(start_marker)
    b = t.index(end_marker, a)
    if a < 0 or b <= a:
        print("FAIL %s: markers not found in order" % label)
        sys.exit(1)
    t = t[:a] + new_text + t[b:]
    print("ok   %s (spliced %d chars)" % (label, len(new_text)))

# ---------------- blanket retargets ----------------
rep("surfacing-v38.js", "surfacing-v39.js", 15, "retarget surfacing")
rep("main-v42.js", "main-v43.js", 6, "retarget main")
rep("app-index-v58.html", "app-index-v59.html", 7, "retarget app-index")
rep("package-v3.5.0.json", "package-v3.5.1.json", 5, "retarget package")

# BL is the carried v3.4.1-fixes proof: its byte-identity
# list names the historical step (v36 -> v37 labels) and
# its "current" side was the v3.5.0 file. v3.5.1 changes
# surfSlabTargetRect on purpose, so BL keeps proving its
# own step against surfacing-v38; BK + BN carry the
# TargetRect truth for v39.
rep("const blSurf37 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v39.js'), 'utf8');",
    "const blSurf37 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v38.js'), 'utf8');", 1, "BL: proof side stays on the v3.5.0 file")

# ---------------- version stamps (section ~Y) ----------------
rep("ok(pkg31.version === '3.5.0', 'package-v3.5.1.json reports version 3.5.0');",
    "ok(pkg31.version === '3.5.1', 'package-v3.5.1.json reports version 3.5.1');", 1, "Y: package version")
rep("""ok(main15.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.0";') >= 0, 'main-v42 window label stamped v3.5.0 (SBL Mission Control -- item H)');""",
    """ok(main15.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.1";') >= 0, 'main-v43 window label stamped v3.5.1 (SBL Mission Control -- item H)');""", 1, "Y: build label")
rep("ok(html30.indexOf('SBL Mission Control v3.5.0') >= 0 && html30.indexOf('build v3.5.0') >= 0, 'app-index-v58 header/title stamped v3.5.0 (SBL Mission Control -- item H)');",
    "ok(html30.indexOf('SBL Mission Control v3.5.1') >= 0 && html30.indexOf('build v3.5.1') >= 0, 'app-index-v59 header/title stamped v3.5.1 (SBL Mission Control -- item H)');", 1, "Y: html stamps")

# ---------------- BH: structure joins follow the stamps ----------------
rep("const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('SBL Mission Control v3.5.0')",
    "const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('SBL Mission Control v3.5.1')", 1, "BH: main base label join")
rep("ok(bhHtml55NoTools.split('v3.4.1').join('v3.5.0') === bhHtml52",
    "ok(bhHtml55NoTools.split('v3.4.1').join('v3.5.0').split('v3.5.1').join('v3.5.0') === bhHtml52", 1, "BH: html lhs maps the v3.5.1 stamps down to the v58 expectation")
rep("'v3.5.0 structure: app-index-v58 differs from v52 by the version stamps and the SBL Mission Control rename ONLY",
    "'v3.5.1 structure: app-index-v59 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v59 itself is v58 with the two v3.5.1 stamps)", 1, "BH: html structure label")

# ---------------- BK: the tool sheet follows the anchor ----------------
rep("section('BK. v3.5.0 (carrying the v3.4.0 tool sheet): THE TOOL SHEET -- the plain-language document (wood + machine + bit -> dial/RPM, feed, depth per pass, stepover; roughing + finishing) + the DXF companion (true outline + dimensioned rectangle, origin on the stored 0,0) (main-v41, surfacing-v37)');",
    "section('BK. v3.5.1 (carrying the v3.4.0 tool sheet; the dimensioned piece origin is CORNER 1 as ruled): THE TOOL SHEET -- the plain-language document (wood + machine + bit -> dial/RPM, feed, depth per pass, stepover; roughing + finishing) + the DXF companion (true outline + dimensioned rectangle, origin on the stored 0,0) (main-v43, surfacing-v39)');", 1, "BK: title")
rep("const bkSurf36Base = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v37.js'), 'utf8');",
    "const bkSurf36Base = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v38.js'), 'utf8');", 1, "BK: byte-identity base moves to v38")
rep("'byte-identity (v3.5.0): the compensation + datum math is byte-identical v37 -> v38 -- v3.5.0 touches capture, labels, the diagram and the library; the item-D origin change is NOT in (gate record in BM)'",
    "'byte-identity (v3.5.1): the compensation + datum math is byte-identical v38 -> v39 -- v3.5.1 changes ONLY the dimension-to anchor, inside surfSlabTargetRect (item D as ruled; proof in BN)'", 1, "BK: datum byte-identity label")
rep("'byte-identity: createSurfaceGcode is byte-identical v37 -> v38 (the G-code generator is untouched)'",
    "'byte-identity: createSurfaceGcode is byte-identical v38 -> v39 (the G-code generator is untouched)'", 1, "BK: generator byte-identity label")
rep("ok(bkFnSrc(bkSurf36, 'surfSlabTargetRect') === bkFnSrc(bkSurf36Base, 'surfSlabTargetRect'), 'byte-identity: the dimension-to geometry is byte-identical v37 -> v38');",
    "ok(bkFnSrc(bkSurf36, 'surfSlabTargetRect') !== bkFnSrc(bkSurf36Base, 'surfSlabTargetRect') && bkFnSrc(bkSurf36, 'surfSlabTargetRect').length > 1000, 'item D (v3.5.1): surfSlabTargetRect is the ONE geometry function that changes v38 -> v39 -- the corner-1 re-anchor Dennis ruled on; every other geometry function in this section is byte-identical');", 1, "BK: TargetRect is the one changed function")
rep("ok(Math.abs(bkPd.origin.x - 508) < 0.001 && Math.abs(bkPd.origin.y - 0) < 0.001, 'piece: the stored 0,0 is the true datum corner (508, 0) -- everything based off the initial coordinates set');",
    "ok(Math.abs(bkPd.origin.x - 0) < 0.001 && Math.abs(bkPd.origin.y - 0) < 0.001, 'piece: the dimensioned piece 0,0 is CORNER 1 (0, 0) -- item D as ruled (v3.5.1); everything based off the initial coordinates set');", 1, "BK: piece origin is corner 1")
rep("ok(!!bkOutline && bkOutline.closed === true && bkVertSet(bkOutline) === '-508,0 | -508,330.2 | 0,0 | 0,381', 'dxf: the SLAB-OUTLINE is the TRUE outline as a closed vector, drawn relative to the stored 0,0');",
    "ok(!!bkOutline && bkOutline.closed === true && bkVertSet(bkOutline) === '0,0 | 0,330.2 | 508,0 | 508,381', 'dxf: the SLAB-OUTLINE is the TRUE outline as a closed vector, drawn relative to the stored 0,0 -- corner 1, so the outline own corner sits at the drawing origin (v3.5.1)');", 1, "BK: DXF outline relative to corner 1")
rep("bkVertSet(bkPiecePoly) === '-508,0 | -508,304.8 | 0,0 | 0,304.8', 'dxf: the PIECE rectangle is closed, at real size, ANCHORED on the origin -- its corner sits at (0,0), so the import lands with its corner at the origin');",
    "bkVertSet(bkPiecePoly) === '0,0 | 0,304.8 | 508,0 | 508,304.8', 'dxf: the PIECE rectangle is closed, at real size, ANCHORED on the origin -- corner 1 sits at (0,0), so the import lands with its corner at the origin');", 1, "BK: DXF piece relative to corner 1")
rep("bkPdRefuse.reason.indexOf('best we can make this piece is 10 in wide and 14 in long') >= 0, 'refusal: a target the set points cannot give refuses the DXF too, WITH the counter-offer (Dennis, ~14:02 EST)');",
    "bkPdRefuse.reason.indexOf('best we can make this piece is 20 in wide and 13 in long') >= 0, 'refusal: a target the set points cannot give refuses the DXF too, WITH the counter-offer -- flipped by the item-D ruling: 20 in wide and 13 in long from corner 1 (10 wide x 14 long from the datum corner before it) (Dennis, ~14:02 EST)');", 1, "BK: DXF refusal counter-offer flipped")
rep("""bkText.indexOf("This piece's 0,0: X 508.0, Y 0.0") >= 0, 'document: the finished size and the stored 0,0 ride on the sheet');""",
    """bkText.indexOf("This piece's 0,0: X 0.0, Y 0.0") >= 0, 'document: the finished size and the stored 0,0 ride on the sheet -- corner 1 (X 0.0, Y 0.0) since the v3.5.1 ruling');""", 1, "BK: document origin is corner 1")

# ---------------- BI: dimension-to flips to corner 1 ----------------
rep("ok(!!biFit && !biFit.refusal && biNear(biFit.w, 508, 0.01) && biNear(biFit.l, 304.8, 0.01) && biNear(biFit.origin.x, 508, 0.01) && biNear(biFit.origin.y, 0, 0.01), 'dimension-to (taper): 508 wide x 304.8 deep (20 x 12) FITS, anchored at true 0,0 (508, 0)');",
    "ok(!!biFit && !biFit.refusal && biNear(biFit.w, 508, 0.01) && biNear(biFit.l, 304.8, 0.01) && biNear(biFit.origin.x, 0, 0.01) && biNear(biFit.origin.y, 0, 0.01), 'dimension-to (taper): 508 wide x 304.8 deep (20 x 12) FITS, anchored at CORNER 1 (0, 0) -- item D as ruled (v3.5.1); the datum corner (508, 0) anchored it before the ruling');", 1, "BI: taper fit origin flips to corner 1")
rep("""// -- dimension-to 20 x 14 on the taper: REFUSAL with the
// counter-offer (keep the length, maximise the width).""",
    """// -- dimension-to 20 x 14 on the taper: REFUSAL with the
// counter-offer. From corner 1 (v3.5.1, item D as ruled)
// it keeps the WIDTH and maximises the length; from the
// datum corner (v3.5.0 and before) it kept the length.""", 1, "BI: refusal comment follows the ruling")
rep("ok(!!biRef && !!biRef.refusal && !!biRef.best && biRef.best.kept === 'length' && biNear(biRef.best.l, 355.6, 0.01) && biNear(biRef.best.w, 254, 0.5), 'dimension-to refusal (taper): 508 x 355.6 (20 x 14) does not fit the set points -- best make keeps the LENGTH 355.6 and maximises width to 254 (the back edge reaches 355.6 at x = 254)');",
    "ok(!!biRef && !!biRef.refusal && !!biRef.best && biRef.best.kept === 'width' && biNear(biRef.best.w, 508, 0.01) && biNear(biRef.best.l, 330.2, 0.01), 'dimension-to refusal (taper): 508 x 355.6 (20 x 14) does not fit the set points -- best make keeps the WIDTH 508 and maximises length to 330.2 (corner 1 own side edge) -- the counter-offer FLIPPED by the item-D ruling (v3.5.1); it kept the length (254.03 x 355.6) in v3.5.0 and before');", 1, "BI: refusal counter-offer flips")
rep("ok(typeof biGT.gcode() === 'string' && biGT.gcode().indexOf('Dimensioned to 508.00mm wide x 304.80mm deep') >= 0 && biGT.gcode().indexOf('G0 X495.300 Y12.700') >= 0 && biGT.gcode().indexOf('G1 X12.700 Y292.100') >= 0, 'dimension-to generation: the job is headed as dimensioned 508 x 304.8 from true 0,0 and the framing pass traces the anchored rectangles territory');",
    "ok(typeof biGT.gcode() === 'string' && biGT.gcode().length === 8739 && biGT.gcode().indexOf('Dimensioned to 508.00mm wide x 304.80mm deep from true 0,0 at X 0.00, Y 0.00') >= 0 && biGT.gcode().indexOf('G0 X12.700 Y12.700') >= 0 && biGT.gcode().indexOf('G1 X495.300 Y292.100') >= 0, 'dimension-to generation: the job is headed as dimensioned 508 x 304.8 from true 0,0 at X 0.00, Y 0.00 (corner 1), runs 8,739 chars, and the framing pass traces the anchored rectangles territory from corner 1');", 1, "BI: dimensioned job flips to corner 1")
rep("ok(biGT.fields['#surfaceSlabOriginX'] === '508' && biGT.fields['#surfaceSlabOriginY'] === '0' && Math.abs(JSON.parse(biGT.store['lastSurfacingTool']).surfaceSlabOriginX - 508) < 1e-9, 'dimension-to generation: the dimensioned 0,0 (508, 0) is written to the holders AND persisted in the form store');",
    "ok(biGT.fields['#surfaceSlabOriginX'] === '0' && biGT.fields['#surfaceSlabOriginY'] === '0' && Math.abs(JSON.parse(biGT.store['lastSurfacingTool']).surfaceSlabOriginX - 0) < 1e-9, 'dimension-to generation: the dimensioned 0,0 (0, 0) -- corner 1 -- is written to the holders AND persisted in the form store');", 1, "BI: stored origin flips to corner 1")
rep("biGR.logs.join(' ').indexOf('The best we can make this piece is 254') >= 0, 'dimension-to refusal (generation): NO job is built -- the log says plainly the dimensions will not be sufficient for this piece and names the best make (254mm wide, from the readings as given)');",
    "biGR.logs.join(' ').indexOf('The best we can make this piece is 508') >= 0, 'dimension-to refusal (generation): NO job is built -- the log says plainly the dimensions will not be sufficient for this piece and names the best make (508mm wide x 330.2mm deep from corner 1 -- the flipped counter-offer)');", 1, "BI: refusal log names the flipped best make")
rep("biPlanR.indexOf('keeping your length') >= 0",
    "biPlanR.indexOf('keeping your width') >= 0", 1, "BI: review plan keeps the width now")
rep("ok(biNear(parseFloat(biPA.fields['#surfaceSlabTargetX']), 254, 0.5) && biNear(parseFloat(biPA.fields['#surfaceSlabTargetY']), 355.6, 0.01), 'counter-offer: accepting sets the targets to the best numbers (254 x 355.6) without retyping');",
    "ok(biNear(parseFloat(biPA.fields['#surfaceSlabTargetX']), 508, 0.01) && biNear(parseFloat(biPA.fields['#surfaceSlabTargetY']), 330.2, 0.01), 'counter-offer: accepting sets the targets to the best numbers (508 x 330.2 -- the flipped best make) without retyping');", 1, "BI: accept sets the flipped targets")
rep("ok(typeof biPA.gcode() === 'string' && biPA.gcode().indexOf('Dimensioned to 254') >= 0, 'counter-offer: and the job builds at the accepted best size');",
    "ok(typeof biPA.gcode() === 'string' && biPA.gcode().indexOf('Dimensioned to 508') >= 0, 'counter-offer: and the job builds at the accepted best size');", 1, "BI: accepted job heads at 508")
rep("ok(!!biTrapFit && !biTrapFit.refusal && biNear(biTrapFit.origin.x, 603.6674, 0.05) && biNear(biTrapFit.origin.y, 84.8399, 0.05), 'trapezoid fit: 508 x 228.6 (20 x 9) FITS inside the actual quadrilateral, anchored at its datum corner (603.67, 84.84)');",
    "ok(!!biTrapFit && !biTrapFit.refusal && biNear(biTrapFit.origin.x, 0, 0.05) && biNear(biTrapFit.origin.y, 0, 0.05), 'trapezoid fit: 508 x 228.6 (20 x 9) FITS inside the actual quadrilateral, anchored at CORNER 1 (0, 0) -- item D as ruled (v3.5.1); the datum corner (603.67, 84.84) anchored it before the ruling');", 1, "BI: trapezoid fit origin flips to corner 1")
rep("ok(!!biTrapRef1 && !!biTrapRef1.refusal && !!biTrapRef1.best && biTrapRef1.best.kept === 'width' && biNear(biTrapRef1.best.w, 508, 0.5) && biNear(biTrapRef1.best.l, 254, 0.5), 'trapezoid refusal: 508 x 279.4 (20 x 11) does not fit -- best make keeps the WIDTH 508 and maximises length to 254 (the 10 in datum end)');",
    "ok(!!biTrapRef1 && !!biTrapRef1.refusal && !!biTrapRef1.best && biTrapRef1.best.kept === 'length' && biNear(biTrapRef1.best.l, 279.4, 0.01) && biNear(biTrapRef1.best.w, 295, 0.5), 'trapezoid refusal: 508 x 279.4 (20 x 11) does not fit from corner 1 -- best make keeps the LENGTH 279.4 and maximises width to 295 (the back edge, met from corner 1); before the ruling it kept the width (508 x 254)');", 1, "BI: trapezoid refusal 1 flips")
rep("biNear(biTrapRef2.best.w, 568.1, 1.5), 'trapezoid refusal: 635 x 228.6 (25 x 9) does not fit -- best make keeps the LENGTH 228.6 and maximises width to ~568.1 (the front edge only gives 24 in)');",
    "biNear(biTrapRef2.best.w, 568.46, 1.5), 'trapezoid refusal: 635 x 228.6 (25 x 9) does not fit -- best make keeps the LENGTH 228.6 and maximises width to ~568.5 from corner 1 (the front edge only gives 24 in; 568.1 from the datum corner before the ruling)');", 1, "BI: trapezoid refusal 2 width follows the anchor")
rep("ok(!!biOrg && biNear(biOrg.x, 508, 0.01) && biNear(biOrg.y, 0, 0.01), 'stored 0,0: dimensioning to 508 x 381 (20 x 15) recalculates 0,0 from the initial compensated coordinates set -- the anchor corner (508, 0)');",
    "ok(!!biOrg && biNear(biOrg.x, 0, 0.01) && biNear(biOrg.y, 0, 0.01), 'stored 0,0: dimensioning to 508 x 381 (20 x 15) recalculates 0,0 from the initial compensated coordinates set -- the anchor corner is CORNER 1 (0, 0), item D as ruled (v3.5.1)');", 1, "BI: stored origin (rect) flips to corner 1")
rep("ok(Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginX - 508) < 1e-9 && Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginY - 0) < 1e-9, 'stored 0,0: the recalculated origin is PERSISTED in the form store, the way the points are');",
    "ok(Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginX - 0) < 1e-9 && Math.abs(JSON.parse(biStore15['lastSurfacingTool']).surfaceSlabOriginY - 0) < 1e-9, 'stored 0,0: the recalculated origin is PERSISTED in the form store, the way the points are');", 1, "BI: persisted origin flips to corner 1")
rep("biPlan15.indexOf('dimensioned 0,0 stored at X 508, Y 0') >= 0",
    "biPlan15.indexOf('dimensioned 0,0 stored at X 0, Y 0') >= 0", 1, "BI: plan names the corner-1 stored origin")
rep("ok(biS2.fields['#surfaceSlabOriginX'] === '20' && biS2.fields['#surfaceSlabTargetX'] === '20', 'stored 0,0: a simulated REOPEN reads the dimensioned origin and the targets back from the store (the wizard opens in inches, as always -- 508mm on the holders reads 20)');",
    "ok(biS2.fields['#surfaceSlabOriginX'] === '0' && biS2.fields['#surfaceSlabTargetX'] === '20', 'stored 0,0: a simulated REOPEN reads the dimensioned origin and the targets back from the store (the wizard opens in inches, as always -- the corner-1 origin holder reads 0, the 508mm target reads 20)');", 1, "BI: reopen reads corner 1 back")
rep("ok(!!biOrg2 && biNear(biOrg2.x, 508, 0.01) && biNear(biOrg2.y, 0, 0.01), 'stored 0,0: after the reopen the stored origin still reads (508, 0) -- resume works from it, not from a re-derivation');",
    "ok(!!biOrg2 && biNear(biOrg2.x, 0, 0.01) && biNear(biOrg2.y, 0, 0.01), 'stored 0,0: after the reopen the stored origin still reads (0, 0) -- corner 1; resume works from it, not from a re-derivation');", 1, "BI: reopened origin still corner 1")

# ---------------- BM: title, BM-H label, BM-D resolved ----------------
rep("section('BM. v3.5.0: THE UNIFIED LOOP WALK (locked spec) + ITEMS E (27 woods + seed-merge) / F (wood request) / G (startup gate) / H (SBL MISSION CONTROL rename) / I (Mini DRO rides the walk) / J (points, not edges) + THE ITEM-D GATE RECORD');",
    "section('BM. v3.5.0: THE UNIFIED LOOP WALK (locked spec) + ITEMS E (27 woods + seed-merge) / F (wood request) / G (startup gate) / H (SBL MISSION CONTROL rename) / I (Mini DRO rides the walk) / J (points, not edges) + THE ITEM-D GATE RECORD (resolved in v3.5.1 -- see the D record below and section BN)');", 1, "BM: title notes the resolution")
rep("""ok(bmMain.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.0";') >= 0 && bmMain.indexOf('SBL MISSION CONTROL - TOOL SHEET') >= 0, 'BM-H: the window-title label and the Tool Sheet document header read SBL Mission Control');""",
    """ok(bmMain.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.1";') >= 0 && bmMain.indexOf('SBL MISSION CONTROL - TOOL SHEET') >= 0, 'BM-H: the window-title label and the Tool Sheet document header read SBL Mission Control');""", 1, "BM-H: build label follows v3.5.1")

BM_D_NEW = """// ---- D: RESOLVED -- ITEM D AS RULED (v3.5.1). Item D
// asked for the stored 0,0 to become corner 1's
// compensated position. In v3.5.0 the hard gate HELD
// it: measured on this taper fixture, the dimension-to
// jobs changed (8,742 -> 8,739; 10,800 -> 10,797), the
// counter-offer flipped (254.03 x 355.6 kept-length ->
// 508 x 330.20 kept-width) and the stored origin moved
// (508, 0) -> (0, 0). Dennis ruled Dec 13 2026 ~16:31
// EST: "Anchor 0,0 at corner 1 -- X1, Y1 becomes X0,
// Y0 as I designed it." v3.5.1 ships the corner-1
// anchor; the job-level proof is section BN. The
// derivation-level proof that the ruling is in:
const bmBi = mkBiSim(bmSurf, {});
biSlabFields(bmBi);
const bmBiReadings = [[-12.7, 341.696], [-12.7, 165.1], [-12.7, -12.7], [520.7, 395.036], [520.7, 190.5], [520.7, -12.7]];
const bmBiZ = [50.8, 48, 50.8, 50.8, 48, 50.8];
const bmTp = bmBi.api.truePoints(bmBiReadings.map(function(p, i) { return { x: p[0], y: p[1], z: bmBiZ[i] }; }), 25.4);
const bmTr = bmBi.api.targetRect(bmTp, 508, 304.8, 25.4);
ok(!!bmTr && Math.abs(bmTr.origin.x - 0) < 0.01 && Math.abs(bmTr.origin.y - 0) < 0.01, 'BM-D RULED: the dimension-to origin on the taper is CORNER 1 -- (0, 0), the compensated X1/Y1 position (in v3.5.0 this same call derived (508, 0) and the gate held it for the ruling)');
const bmTrR = bmBi.api.targetRect(bmTp, 508, 355.6, 25.4);
ok(!!bmTrR && !!bmTrR.refusal && !!bmTrR.best && bmTrR.best.kept === 'width' && Math.abs(bmTrR.best.w - 508) < 0.01 && Math.abs(bmTrR.best.l - 330.2) < 0.01, 'BM-D RULED: the counter-offer flipped with the anchor -- 508 x 355.6 now offers best 508 x 330.20 keeping the WIDTH (v3.5.0 offered 254.03 x 355.6 keeping the length)');"""
splice_between("// ---- D: THE GATE RECORD.", "\ndelete global.laststatus;", BM_D_NEW, "BM-D: gate record resolves as RULED")

# ---------------- BN: the ruled side, at job level ----------------
BN_SECTION = r"""// ---------------------------------------------------------------- BN
section('BN. v3.5.1: ITEM D AS RULED -- the dimension-to derivation anchors the stored 0,0 at CORNER 1 (the compensated X1/Y1 position); the gate numbers from the v3.5.0 record, reproduced on the ruled side (surfacing-v39)');
const bnSurf = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v39.js'), 'utf8');
// -- the taper, dimensioned 508 x 304.8: the job the
// gate measured at 8,742 chars from the datum corner
// is 8,739 from corner 1, headed from X 0.00, and its
// framing trace starts at corner 1's inset vertex.
const bnDim = mkBiSim(bnSurf, {}); biSlabFields(bnDim, 25.4); bnDim.api.setPoints(biPts(biTaperRead, biZ));
bnDim.fields['#surfaceSlabTargetX'] = '508'; bnDim.fields['#surfaceSlabTargetY'] = '304.8';
bnDim.api.gen();
ok(typeof bnDim.gcode() === 'string' && bnDim.gcode().length === 8739 && bnDim.gcode().indexOf('Dimensioned to 508.00mm wide x 304.80mm deep from true 0,0 at X 0.00, Y 0.00') >= 0 && bnDim.gcode().indexOf('G0 X12.700 Y12.700') >= 0, 'BN: taper dimension-to 508 x 304.8 job = 8,739 chars (8,742 from the datum corner in v3.5.0), headed from true 0,0 at X 0.00, Y 0.00, framing trace opening at corner 1 (G0 X12.700 Y12.700)');
ok(bnDim.fields['#surfaceSlabOriginX'] === '0' && bnDim.fields['#surfaceSlabOriginY'] === '0', 'BN: the stored dimensioned 0,0 on the taper is (0, 0) -- corner 1, written to the holders by the build');
// -- the true rectangle, dimensioned to its full
// 508 x 381: 10,800 -> 10,797 chars.
const bnRect = mkBiSim(bnSurf, {}); biSlabFields(bnRect, 25.4); bnRect.api.setPoints(biPts(biRectRead, biZ));
bnRect.fields['#surfaceSlabTargetX'] = '508'; bnRect.fields['#surfaceSlabTargetY'] = '381';
bnRect.api.gen();
ok(typeof bnRect.gcode() === 'string' && bnRect.gcode().length === 10797, 'BN: rectangle dimension-to 508 x 381 job = 10,797 chars (10,800 from the datum corner in v3.5.0)');
// -- no dimension-to: the invariant the gate recorded
// holds under the ruling -- byte-identical, 10,846.
const bnPlain = mkBiSim(bnSurf, {}); biSlabFields(bnPlain, 25.4); bnPlain.api.setPoints(biPts(biTaperRead, biZ));
bnPlain.api.gen();
ok(typeof bnPlain.gcode() === 'string' && bnPlain.gcode().length === 10846, 'BN: with NO dimension-to target the taper job is byte-identical to v3.5.0 (10,846 chars) -- the ruling changes dimension-to outputs only');
// -- the counter-offer at generation: the refusal log
// names the flipped best make.
const bnRef = mkBiSim(bnSurf, {}); biSlabFields(bnRef, 25.4); bnRef.api.setPoints(biPts(biTaperRead, biZ));
bnRef.fields['#surfaceSlabTargetX'] = '508'; bnRef.fields['#surfaceSlabTargetY'] = '355.6';
bnRef.api.gen();
ok(bnRef.gcode() === null && bnRef.logs.join(' ').indexOf('The best we can make this piece is 508') >= 0, 'BN: the 508 x 355.6 refusal builds no job and names the flipped best make (508 wide, keeping the width)');
"""
ANCHOR = "delete global.laststatus;\n\nsetTimeout(function() {"
if ANCHOR not in t:
    print("FAIL BN: tail anchor not found")
    sys.exit(1)
t = t.replace(ANCHOR, BN_SECTION + "\n" + ANCHOR, 1)
print("ok   BN section inserted before the tail")

open("harness-v3.5.1.js", "w", encoding="utf-8").write(t)
print("WROTE harness-v3.5.1.js (%d chars)" % len(t))
