#!/usr/bin/env python3
# gen-harness-v350.py -- generates harness-v3.5.0.js from
# harness-v3.4.1.js: blanket retargets to the v3.5.0
# sources (main-v42, surfacing-v38, app-index-v58,
# package-v3.5.0) + targeted updates where v3.5.0
# deliberately changed behavior (BJ walk -> the unified
# loop, BC/BD/BI label + diagram expectations, BH jump
# gate fixtures + structure joins, BK base v37, BL loop
# world) + the appended section BM (the loop proof,
# items E/F/G/H/I/J proofs, the item-D gate record).
# Every replace asserts its exact occurrence count.
import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

t = open("harness-v3.4.1.js", encoding="utf-8").read()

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
    b = t.index(end_marker)
    if a < 0 or b <= a:
        print("FAIL %s: markers not found in order" % label)
        sys.exit(1)
    t = t[:a] + new_text + t[b:]
    print("ok   %s (spliced %d chars)" % (label, len(new_text)))

# ---------------- blanket retargets ----------------
rep("surfacing-v37.js", "surfacing-v38.js", 13, "retarget surfacing")
rep("main-v41.js", "main-v42.js", 4, "retarget main")
rep("app-index-v57.html", "app-index-v58.html", 4, "retarget app-index")
rep("package-v3.4.1.json", "package-v3.5.0.json", 2, "retarget package")

# ---------------- version stamps (section ~Y) ----------------
rep("ok(pkg31.version === '3.4.1', 'package-v3.5.0.json reports version 3.4.1');",
    "ok(pkg31.version === '3.5.0', 'package-v3.5.0.json reports version 3.5.0');", 1, "Y: package version")
rep("""ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.4.1";') >= 0, 'main-v41 window label stamped v3.4.1');""",
    """ok(main15.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.0";') >= 0, 'main-v42 window label stamped v3.5.0 (SBL Mission Control -- item H)');""", 1, "Y: build label")
rep("ok(html30.indexOf('Struck By Lightning v3.4.1') >= 0 && html30.indexOf('build v3.4.1') >= 0, 'app-index-v57 header/title stamped v3.4.1');",
    "ok(html30.indexOf('SBL Mission Control v3.5.0') >= 0 && html30.indexOf('build v3.5.0') >= 0, 'app-index-v58 header/title stamped v3.5.0 (SBL Mission Control -- item H)');", 1, "Y: html stamps")

# ---------------- name lists gain the loop + label helpers ----------------
# (azNames at the mkStageSim definition and baNames at the
# mkLifeSim definition share an identical tail; the anchors
# include the line that follows each list to stay unique.)
rep("'surfSlabSyncCupFromPoints', 'surfSlabSetProfile'];\nfunction mkStageSim",
    "'surfSlabSyncCupFromPoints', 'surfSlabSetProfile', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];\nfunction mkStageSim",
    1, "azNames gains the v3.5.0 loop functions")
rep("'surfLibFill', 'surfLibAsk'];",
    "'surfLibFill', 'surfLibAsk', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLayoutPoint', 'surfSlabCornerTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];",
    1, "aqNames (mkSlabSim) gains the v3.5.0 loop functions")
rep("'surfSlabSyncCupFromPoints', 'surfSlabSetProfile'];\nconst BA_FORM_SELS",
    "'surfSlabSyncCupFromPoints', 'surfSlabSetProfile', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];\nconst BA_FORM_SELS",
    1, "baNames gains the v3.5.0 loop functions")

# ---------------- BJ: title, steps table, sim plumbing ----------------
rep("section('BJ. v3.3.0: GUIDED EDGE-MEASURING (the four flank touches, same corner state as typed entry) + THIS IS MY MACHINE + TOOL SETUP (derived feeds, roughing + finishing sheet) (surfacing-v37, main-v41)');",
    "section('BJ. v3.5.0: THE UNIFIED LOOP WALK supersedes the guided edge walk (its full proof is BM) + THIS IS MY MACHINE + TOOL SETUP, 27 woods (derived feeds, roughing + finishing sheet) (surfacing-v38, main-v42)');", 1, "BJ: title")
rep("const start = text.indexOf('var surfSlabGuideSteps = [');",
    "const start = text.indexOf('var surfSlabLoopSets = [');", 1, "BJ: steps table needle (bjStepsSrc)")
rep("'statics: the profile / tool-setup block is present in main-v41, marked BEGIN/END'",
    "'statics: the profile / tool-setup block is present in main-v42, marked BEGIN/END'", 1, "BJ: statics label")
rep("""    'var surfSlabGuideStep = 0;',
    'var surfSlabGuideEdges = { xMax: null, xMin: null, yMin: null, yMax: null };',""",
    """    'var surfSlabLoopStep = 0;',
    'var surfSlabLoopLanded = {};',
    'var surfSlabLoopDroPrior = null;',""", 1, "BJ sim prelude: loop state")
rep("guideStart: surfSlabGuideStart, guideSet: surfSlabGuideSet, guideBack: surfSlabGuideBack, guideStop: surfSlabGuideStop, guideTarget: surfSlabGuideTarget, rows: surfSlabRows,",
    "loopStart: surfSlabLoopStart, loopSet: surfSlabLoopSet, loopBack: surfSlabLoopBack, loopStop: surfSlabLoopStop, loopPanel: surfSlabLoopPanelHtml, pointTarget: surfSlabPointTarget, cornerOf: surfSlabCornerOf, setProfile: surfSlabSetProfile, rows: surfSlabRows,", 1, "BJ sim return: loop entries")
rep("guideStep: function() { return surfSlabGuideStep; }, guideEdges: function() { return surfSlabGuideEdges; },",
    "loopStep: function() { return surfSlabLoopStep; }, loopLanded: function() { return surfSlabLoopLanded; },", 1, "BJ sim return: loop accessors")
rep("toolSetupOpen: sblToolSetupOpen, pickLoad: sblSetupPickLoad };",
    "toolSetupOpen: sblToolSetupOpen, pickLoad: sblSetupPickLoad, requestWood: (typeof sblLibraryRequestWood === \"function\") ? sblLibraryRequestWood : null };", 1, "BJ main sim return: requestWood")
rep("ok(bjSeed.routers.length === 6 && bjSeed.bits.length === 4 && bjSeed.woods.length === 7, 'seed: 6 routers/spindles, 4 bits, 7 woods in the setup data');",
    "ok(bjSeed.routers.length === 6 && bjSeed.bits.length === 4 && bjSeed.woods.length === 27, 'seed: 6 routers/spindles, 4 bits, 27 woods in the setup data (v3.5.0 item E: Purple Heart, African Bubinga, Mahogany + 17 North American natives join the original 7)');", 1, "BJ: seed counts 27 woods")
rep("bjJanka['white-pine'] === 380, 'seed: the woods carry",
    "bjJanka['white-pine'] === 380 && bjJanka['purple-heart'] === 2520 && bjJanka['african-bubinga'] === 1980 && bjJanka['mahogany'] === 800 && bjJanka['osage-orange'] === 2620 && bjJanka['honey-mesquite'] === 2340 && bjJanka['american-persimmon'] === 2300 && bjJanka['shagbark-hickory'] === 1820 && bjJanka['black-locust'] === 1700 && bjJanka['honey-locust'] === 1580 && bjJanka['white-ash'] === 1320 && bjJanka['hackberry'] === 880 && bjJanka['sweetgum'] === 850 && bjJanka['american-elm'] === 830 && bjJanka['sycamore'] === 770 && bjJanka['douglas-fir'] === 660 && bjJanka['sassafras'] === 630 && bjJanka['tulipwood'] === 540 && bjJanka['butternut'] === 490 && bjJanka['basswood'] === 410 && bjJanka['western-red-cedar'] === 350, 'seed: the woods carry", 1, "BJ: all 27 Janka values")

# ---------------- BJ: the old walk block is superseded ----------------
BJ_LOOP_BLOCK = r"""// -- v3.5.0: the split guided walk is SUPERSEDED by the
// unified loop (section BM carries its full proof). What
// BJ still proves here: the loop is the capture screen's
// offered path, the old guide is gone from the source
// (no competing guided flow), and the first set offered
// is corner 1's Y1 (item J: points, not edges).
ok(bjSurf35.indexOf('function surfSlabGuideSet(') < 0 && bjSurf35.indexOf('surfSlabGuideSteps') < 0 && bjSurf35.indexOf('surfSlabGuideStart') < 0, 'loop: the old edge guide is gone from the source -- one guided flow only');
ok(bjSurf35.indexOf('function surfSlabLoopSet(') >= 0 && bjSurf35.indexOf('var surfSlabLoopSets = [') >= 0, 'loop: the unified loop walk is in the source');
const bjL = mkBjSim(bjSurf35, {}, false);
bjSetupGuide(bjL);
ok(bjL.slabBody().indexOf('Walk me around the slab') >= 0 && bjL.slabBody().indexOf('surfSlabLoopStart()') >= 0, 'loop: the capture screen offers the one walk around the slab');
ok(bjL.slabBody().indexOf('Walk me through the edges') < 0 && bjL.slabBody().indexOf('Set this edge') < 0, 'loop (item J): no edge-step staging anywhere on the capture screen');
bjL.api.loopStart();
ok(bjL.api.loopStep() === 1 && bjL.slabBody().indexOf('Set Y1') >= 0 && bjL.slabBody().indexOf('FRONT-LEFT') >= 0, 'loop (item J): the walk opens at corner 1 (front-left) and the first set offered is Y1');
ok(bjL.api.svgPoints().indexOf("data-loop-active='Y1'") >= 0, 'loop: the diagram marks the active set (Y1) while its step is up');
bjL.api.loopStop();
ok(bjL.api.loopStep() === 0, 'loop: Stop puts the walk away');

"""
splice_between("// -- the walk, in Dennis's order, on the taper readings",
               "// -- Dennis's OBS video items",
               BJ_LOOP_BLOCK, "BJ: walk block -> loop superseded block")

# ---------------- BA: circle-Z box tops + landing targets ----------------
rep("'surfSlabTargetAccept', 'surfSlabGuideStart', 'surfSlabGuideSet', 'surfSlabGuideBack', 'surfSlabGuideStop', 'surfSlabGuideTarget', 'surfSlabGuideSvgEdges', 'surfSlabGuidePanelHtml', 'surfLibFill', 'surfLibAsk', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLayoutPoint', 'surfSlabCornerTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];",
    "'surfSlabTargetAccept', 'surfLibFill', 'surfLibAsk', 'surfSlabCornerOf', 'surfSlabPointTarget', 'surfSlabLayoutPoint', 'surfSlabCornerTarget', 'surfSlabLoopStart', 'surfSlabLoopStop', 'surfSlabLoopBack', 'surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];", 1, "AV/AX: the superseded guide names leave the slab sim list (the loop replaced the guide)")
rep("coffeeDlg.indexOf('Enjoying SBL Control?') >= 0", "coffeeDlg.indexOf('Enjoying SBL Mission Control?') >= 0", 1, "AO: coffee dialog headline carries the new program name")
rep("indexOf('SBL CONTROL - TOOL SHEET') >= 0, 'dialog: the document is written into the sheet view'",
    "indexOf('SBL MISSION CONTROL - TOOL SHEET') >= 0, 'dialog: the document is written into the sheet view'", 1, "BK: the tool sheet header carries the new program name")
rep("const baLayout = [[6.35, 6.35], [305, 6.35], [603.65, 6.35], [6.35, 298.65], [305, 298.65], [603.65, 298.65]];",
    "const baLayout = [[6.35, 6.35], [305, 6.35], [603.65, 6.35], [603.65, 298.65], [305, 298.65], [6.35, 298.65]];", 1, "BA: circle-Z landings are the point targets (v3.5.0: points 4 and 6 trade ends in the renumbering)")
rep("const baTops = ['20.8', '42.9', '65.0', '20.8', '42.9', '65.0'];",
    "const baTops = ['62.4', '62.4', '62.4', '38.9', '38.9', '38.9'];", 1, "BA: circle-Z box tops in the isometric view")

# ---------------- BC: labels + isometric box positions ----------------
rep("ok(bcSvgFull.indexOf('left:81.6%') >= 0 && bcSvgFull.indexOf('left:18.4%') >= 0 && bcSvgFull.indexOf('top:0.5%') >= 0 && bcSvgFull.indexOf('top:79.5%') >= 0, '(e) the boxes sit OUTSIDE the slab outline -- X boxes beyond its left and right edges, Y boxes riding the top and bottom edges');",
    "ok(bcSvgFull.indexOf('left:17.6%') >= 0 && bcSvgFull.indexOf('left:82.4%') >= 0 && bcSvgFull.indexOf('top:74.0%') >= 0 && bcSvgFull.indexOf('top:22.0%') >= 0, '(e) (v3.5.0 isometric, operator view) the boxes sit beside their corners -- X1 front-left (17.6%), X3 back-right (82.4%), the front Y boxes below the front edge (74.0%), the back Y boxes above the back edge (22.0%)');", 1, "BC: isometric box positions")
rep("ok(bcQuad.indexOf('>X1 493.65<') >= 0 && bcQuad.indexOf('>Y4 106.35<') >= 0 && bcQuad.indexOf('<polygon') >= 0, '(e) the corners-confirm quadrilateral shows the same outside X/Y beside the locked outline');",
    "ok(bcQuad.indexOf('>X1 106.35<') >= 0 && bcQuad.indexOf('>Y4 106.35<') >= 0 && bcQuad.indexOf('>X3 493.65<') >= 0 && bcQuad.indexOf('<polygon') >= 0, '(e) (v3.5.0 labels) the corners-confirm quadrilateral shows the same TRUE X/Y beside the locked outline, under the confirmed corner map (X1 front-left, X3 back-right)');", 1, "BC: quad labels by the confirmed map")

# ---------------- BD: statics, sims (a)/(b)/(c), (e) positions ----------------
rep("ok(bdSvgSrc.indexOf('left:81.6%') >= 0 && bdSvgSrc.indexOf('left:18.4%') >= 0, 'layout: the X boxes stay on the SIDES, beyond the outline left and right edges');",
    "ok(bdSvgSrc.indexOf('left:17.6%') >= 0 && bdSvgSrc.indexOf('left:82.4%') >= 0, 'layout (v3.5.0 isometric): the X boxes sit beside their corners -- the left corners on the left of the drawing, the right corners on the right');", 1, "BD statics: X box spots")
rep("ok(bdSvgSrc.indexOf('top:0.5%') >= 0 && bdSvgSrc.indexOf('top:79.5%') >= 0, 'layout: the Y boxes ride the TOP and BOTTOM edges (Dennis: Y on top and bottom)');",
    "ok(bdSvgSrc.indexOf('top:74.0%') >= 0 && bdSvgSrc.indexOf('top:22.0%') >= 0, 'layout (v3.5.0 isometric, operator view): the Y boxes ride outside the FRONT edge (74.0%, toward the operator) and the BACK edge (22.0%)');", 1, "BD statics: Y box spots")
rep("ok(bdFnSrc(surf24, 'surfSlabAddCircleZ').indexOf('surfSlabCornerTarget(surfSlabPoints.length)') >= 0, 'corner boxes: the circle-side Z entry captures its point AT the corner target -- a typed corner is where the point lands');",
    "ok(bdFnSrc(surf24, 'surfSlabAddCircleZ').indexOf('surfSlabPointTarget(surfSlabPoints.length)') >= 0, 'corner boxes (v3.5.0): the circle-side Z entry captures its point AT the point target -- the same target the loop walk Z sets land on');", 1, "BD statics: AddCircleZ target")
rep("bdA.setInput('surfSlabCnrX1', '550'); bdA.api.editCorner(3, 'x');",
    "bdA.setInput('surfSlabCnrX3', '550'); bdA.api.editCorner(3, 'x');", 1, "BD (a): type into the back-right X box (X3)")
rep("ok(Math.abs(bdA.api.target(3).x - 550) < 1e-9 && Math.abs(bdA.api.target(3).y - bdA.api.layout(3).y) < 1e-9, '(a) typing X1 on an uncaptured corner moves only that corner target -- the typed X, the layout Y');",
    "ok(Math.abs(bdA.api.target(3).x - 550) < 1e-9 && Math.abs(bdA.api.target(3).y - bdA.api.layout(3).y) < 1e-9, '(a) typing X3 on an uncaptured corner (the back-right corner X box, v3.5.0 labels) moves only that corner target -- the typed X, the layout Y');", 1, "BD (a): label text")
rep("ok(bdA.api.points().length === 4 && Math.abs(bdA.api.points()[3].x - 550) < 1e-9 && Math.abs(bdA.api.points()[3].z - 25) < 1e-9, '(a) the fourth point (corner X1) is captured AT the typed corner -- X 550, not the layout 6.35');",
    "ok(bdA.api.points().length === 4 && Math.abs(bdA.api.points()[3].x - 550) < 1e-9 && Math.abs(bdA.api.points()[3].z - 25) < 1e-9, '(a) the fourth point (the back-right corner) is captured AT the typed corner -- X 550, not the layout 603.65');", 1, "BD (a): landing text")
rep("bdB.setInput('surfSlabCnrX3', '120'); bdB.api.editCorner(0, 'x');",
    "bdB.setInput('surfSlabCnrX1', '120'); bdB.api.editCorner(0, 'x');", 1, "BD (b): type into the front-left X box (X1)")
rep("bdC.setInput('surfSlabCnrX3', '120'); bdC.api.editCorner(0, 'x');",
    "bdC.setInput('surfSlabCnrX1', '120'); bdC.api.editCorner(0, 'x');", 1, "BD (c): type into the front-left X box (X1)")
rep("ok(bdBoxes === 8 && bdSvg.indexOf('top:0.5%') >= 0 && bdSvg.indexOf('top:79.5%') >= 0 && bdSvg.indexOf('left:81.6%') >= 0 && bdSvg.indexOf('left:18.4%') >= 0, '(e) the capture diagram renders all eight corner boxes -- X on the sides, Y on the top and bottom edges');",
    "ok(bdBoxes === 8 && bdSvg.indexOf('top:74.0%') >= 0 && bdSvg.indexOf('top:22.0%') >= 0 && bdSvg.indexOf('left:17.6%') >= 0 && bdSvg.indexOf('left:82.4%') >= 0, '(e) (v3.5.0 isometric) the capture diagram renders all eight corner boxes beside their corners in operator view');", 1, "BD (e): isometric box positions")

# ---------------- BI: quad label ----------------
rep("ok(biD.api.svgQuad().indexOf('>X1 493.65<') >= 0 && biD.api.svgQuad().indexOf('>Y4 106.35<') >= 0, 'display: the locked quadrilateral prints the same TRUE corner coordinates');",
    "ok(biD.api.svgQuad().indexOf('>X1 106.35<') >= 0 && biD.api.svgQuad().indexOf('>Y4 106.35<') >= 0, 'display (v3.5.0 labels): the locked quadrilateral prints the same TRUE corner coordinates under the confirmed corner map (X1 front-left)');", 1, "BI: quad label by the map")

# ---------------- BH: structure joins, server base, jump fixtures ----------------
rep("const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.4.1');",
    "const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('SBL Mission Control v3.5.0').split('OpenBuilds CONTROL Devtools').join('SBL Mission Control Devtools');", 1, "BH: main base label join (item H) + the renamed devtools banner (line 522, inside the compared prefix)")
rep("ok(bhHtml55NoTools === bhHtml52.split('app-index-v52').join('app-index-v57').split('main-v36 fires').join('main-v41 fires').split('v3.2.0').join('v3.4.1'), 'v3.2.1 structure: app-index-v57 differs from v52 by the version stamps ONLY -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison');",
    "ok(bhHtml55NoTools.split('v3.4.1').join('v3.5.0') === bhHtml52.split('app-index-v52').join('app-index-v58').split('main-v36 fires').join('main-v42 fires').split('v3.2.0').join('v3.5.0').split('Struck By Lightning build v3.5.0 - based on OpenBuilds CONTROL v1.0.390').join('SBL Mission Control build v3.5.0').split('Struck By Lightning CONTROL').join('SBL Mission Control').split('Struck By Lightning v3.5.0').join('SBL Mission Control v3.5.0').split('Enjoying SBL Control?').join('Enjoying SBL Mission Control?'), 'v3.5.0 structure: app-index-v58 differs from v52 by the version stamps and the SBL Mission Control rename ONLY -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison');", 1, "BH: html structure joins incl. the rename")
rep("ok(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'))).digest('hex').indexOf('f6f6db49') === 0, 'v3.2.1 structure: index-v32.js is byte-identical to the deployed v3.2.0 server -- untouched by this build');",
    "ok(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'))).digest('hex').indexOf('f6f6db49') === 0, 'v3.5.0 structure: index-v32.js (the base) is byte-identical to the deployed v3.2.0 server; the renamed server is index-v33.js, diff-proven in BM');", 1, "BH: server base note")
rep("const bhCleanStatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] } };",
    "const bhCleanStatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } };", 1, "BH fixture: clean status is homed (item G)")
rep("const candStatus = { comms: { connectionStatus: 2, resumeRecovery: { fileName: 'banked.gcode' }, resumeRecoveryList: [{ fileName: 'banked.gcode' }] } };",
    "const candStatus = { comms: { connectionStatus: 2, resumeRecovery: { fileName: 'banked.gcode' }, resumeRecoveryList: [{ fileName: 'banked.gcode' }] }, machine: { modals: { homedRecently: true } } };", 1, "BH fixture: recovery status is homed (item G)")

# ---------------- BK: base moves to v37 / main-v41 ----------------
rep("section('BK. v3.4.0: THE TOOL SHEET", "section('BK. v3.5.0 (carrying the v3.4.0 tool sheet): THE TOOL SHEET", 1, "BK: title")
rep("const bkSurf36Base = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v36.js'), 'utf8');",
    "const bkSurf36Base = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v37.js'), 'utf8');", 1, "BK: surfacing base is v37")
rep("'byte-identity (v3.4.1): the compensation + datum math is byte-identical v36 -> v37 -- v3.4.1 touches presentation and the walk only'",
    "'byte-identity (v3.5.0): the compensation + datum math is byte-identical v37 -> v38 -- v3.5.0 touches capture, labels, the diagram and the library; the item-D origin change is NOT in (gate record in BM)'", 1, "BK: datum byte-identity label")
rep("'byte-identity: createSurfaceGcode is byte-identical v36 -> v37 (the G-code generator is untouched)'",
    "'byte-identity: createSurfaceGcode is byte-identical v37 -> v38 (the G-code generator is untouched)'", 1, "BK: generator byte-identity label")
rep("'byte-identity: the dimension-to geometry is byte-identical v36 -> v37'",
    "'byte-identity: the dimension-to geometry is byte-identical v37 -> v38'", 1, "BK: target-rect byte-identity label")
rep("'statics: every geometry / tool-sheet function the DXF needs is present in surfacing-v37'",
    "'statics: every geometry / tool-sheet function the DXF needs is present in surfacing-v38'", 1, "BK: statics label")
rep("'statics: the tool-sheet block is present in main-v41, marked BEGIN/END, right after the v3.3.0 block'",
    "'statics: the tool-sheet block is present in main-v42, marked BEGIN/END, right after the v3.3.0 block'", 1, "BK: main statics label")

# ---------------- BL: title, loop world, walk render ----------------
rep("section('BL. v3.4.1: THE VIDEO FIXES -- machine Save feedback + controller prefill, minimizable dialogs docked at the bottom (main-v41); capture layout, edge-walk tidy + continuous-jog safety (surfacing-v37)');",
    "section('BL. v3.5.0: THE VIDEO FIXES CARRIED INTO THE LOOP -- machine Save feedback + controller prefill, minimizable dialogs docked at the bottom (main-v42); capture layout, loop-walk tidy + continuous-jog safety at every loop Set (surfacing-v38)');", 1, "BL: title")

BL_LOOP_WORLD = r"""// ---- Item 4 functional, v3.5.0: a loop Set forces continuous jog off ------
const blLoopNames = ['surfSlabLoopSet', 'surfSlabLoopLandZ', 'surfSlabLoopRefit', 'surfSlabLoopPointTarget', 'surfSlabPointTarget', 'surfSlabCornerTarget', 'surfSlabLayoutPoint', 'surfSlabCornerOf', 'surfJogContinuousOn', 'surfJogSetContinuous', 'surfJogTravelStop', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];
const blLoopBody = blLoopNames.map(function(n) { return blFnSrc(blSurf37, n); }).join('\n');
const blStepsAt = blSurf37.indexOf('var surfSlabLoopSets = [');
const blStepsSrc = blSurf37.substring(blStepsAt, blSurf37.indexOf('];', blStepsAt) + 2);
ok(blLoopBody.length > 500 && blStepsSrc.indexOf('surfSlabLoopSets') >= 0, 'loop sim: the loop + jog functions extracted');
function blLoopWorld() {
  const store = {};
  const mainToggle = { checked: true };
  const doc = { getElementById: function(id) { return id === 'jogTypeContinuous' ? mainToggle : {}; }, activeElement: null };
  const ls = { getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function(k, v) { store[k] = String(v); }, removeItem: function(k) { delete store[k]; } };
  let cancels = 0;
  const emits = [];
  const factory = new Function('document', 'localStorage', 'surfMeasureConnected', 'surfJobRunning', 'surfStatus', 'surfSlabRender', 'surfSlabMsg', 'cancelJog', 'socket', 'laststatus',
    'var surfSlabLoopStep = 1; var surfSlabLoopLanded = {}; var surfSlabLoopDroPrior = null; var surfSlabPoints = []; var surfSlabCornerEdits = [{}, null, null, null, null, null, null, null]; var surfSlabConfirmStep = false; var surfSlabRestoredSet = false; var surfUnitFactor = 1; var surfSlabDiaMm = 25.4; var allowContinuousJog = true; var surfJogContRunning = true; var continuousJogRunning = true; var surfJogHoldTimer = null;\n' +
    'function surfSlabSavePoints() {} function surfSlabSummaryUpdate() {} function surfSlabPushPoint(p) { surfSlabPoints.push(p); if (surfSlabPoints.length >= 6) { surfSlabConfirmStep = true; } }\n' +
    blStepsSrc + '\n' + blLoopBody +
    '\nreturn { set: surfSlabLoopSet, step: function() { return surfSlabLoopStep; }, edits: function() { return surfSlabCornerEdits; }, contOn: function() { return allowContinuousJog; }, contRunning: function() { return surfJogContRunning; } };');
  const api = factory(doc, ls,
    function() { return true; }, function() { return false; },
    function() { return { machine: { position: { work: { x: 520.7, y: 200, z: 30 } } } }; },
    function() {}, function() {}, function() { cancels++; },
    { emit: function(ev) { emits.push(ev); } },
    { comms: { connectionStatus: 2 }, miniDroOpen: true });
  return { api: api, store: store, mainToggle: mainToggle, cancels: function() { return cancels; }, emits: emits };
}
const blG = blLoopWorld();
blG.api.set();
ok(blG.api.step() === 2 && blG.api.edits()[0] && blG.api.edits()[0].y === 200, 'loop: the first Set (Y1) lands the reading in corner 1 and advances the walk');
ok(blG.api.contOn() === false && blG.mainToggle.checked === false && blG.store['continuousJog'] === 'false', 'loop safety: the Set forced continuous jog OFF -- the mode flag, the main toggle and the stored mode all clear');
ok(blG.cancels() === 1 && blG.api.contRunning() === false, 'loop safety: any continuous travel still running was stopped (the jog cancel fired)');
ok(blFnSrc(blSurf37, 'surfSlabLoopSet').indexOf('surfJogSetContinuous("slab", false)') >= 0, 'loop safety: the force-off rides in the loop Set itself');
"""
splice_between("// ---- Item 4 functional: an edge Set forces continuous jog off --------------",
               "// ---- Items 3 + 4a functional: the wizard sim (mkBjSim from section BJ) -----",
               BL_LOOP_WORLD, "BL: guide world -> loop world")
rep("blS.api.guideStart();", "blS.api.loopStart();", 1, "BL: walk render starts the loop")
rep("""ok(blSvgW.indexOf("id='surfSlabCircleZ'") < 0 && blSvgW.indexOf("data-guide-active='xMax'") >= 0, 'walk tidy: while the walk runs, the Z entry is closed -- the diagram belongs to the walk');""",
    """ok(blSvgW.indexOf("id='surfSlabCircleZ'") < 0 && blSvgW.indexOf("data-loop-active='Y1'") >= 0, 'walk tidy: while the loop runs, the Z entry is closed and the diagram marks the active set (Y1) -- the diagram belongs to the walk');""", 1, "BL: walk render expectation")

BM_SECTION = r"""
// ---------------------------------------------------------------- BM
section('BM. v3.5.0: THE UNIFIED LOOP WALK (locked spec) + ITEMS E (27 woods + seed-merge) / F (wood request) / G (startup gate) / H (SBL MISSION CONTROL rename) / I (Mini DRO rides the walk) / J (points, not edges) + THE ITEM-D GATE RECORD');
const bmSurf = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v38.js'), 'utf8');
const bmMain = fs.readFileSync(path.join(__dirname, 'src', 'main-v42.js'), 'utf8');

// ---- A + J: the loop table and a full simulated walk on
// Dennis's taper readings (the BJ fixture: 1 in bit, form
// 533.4 x 407.7 mm, cut along Y).
const bmStepsAt = bmSurf.indexOf('var surfSlabLoopSets = [');
const bmStepsSrc = bmSurf.substring(bmStepsAt, bmSurf.indexOf('];', bmStepsAt) + 2);
let bmSets = null;
try { bmSets = new Function(bmStepsSrc + '\nreturn surfSlabLoopSets;')(); } catch (e) { ok(false, 'BM: the loop sets table parses: ' + e.message); }
ok(!!bmSets && bmSets.length === 15, 'BM-A: the loop table holds the 14 sets (plus its null head)');
ok(bmSets.slice(1).map(function(s) { return s.label; }).join(',') === 'Y1,X1,Z1,Z2,Z3,X2,Y2,Y3,X3,Z4,Z5,X4,Y4,Z6', 'BM-A/J: the set order is the dictated loop -- corner 1 (front-left) Y1,X1,Z1; middle left Z2; corner 2 (back-left) Z3,X2,Y2; corner 3 (back-right) Y3,X3,Z4; middle right Z5; corner 4 (front-right) X4,Y4,Z6 (the front-right order is the filled-in piece: it follows the loop travel)');
ok(bmSets.slice(1).every(function(s) { return !/Edge [0-9]/.test(s.title) && !/Edge [0-9]/.test(s.body); }), 'BM-J: no step is staged as an edge step -- the walk presents point sets; edges and slab size are derived from the captured corners downstream');
const bmW = mkBjSim(bmSurf, {}, false);
bjSetupGuide(bmW);
const bmReadings = [
  [520.7, -12.7, 25], [-12.7, -12.7, 25], [-12.7, -12.7, 25], [-12.7, 191.168, 20],
  [-12.7, 395.036, 25], [-12.7, 395.036, 25], [-12.7, 395.036, 25], [520.7, 395.036, 25],
  [520.7, 395.036, 25], [520.7, 395.036, 25], [520.7, 191.168, 20], [520.7, -12.7, 25],
  [520.7, -12.7, 25], [520.7, -12.7, 25]
];
bmW.api.loopStart();
ok(bmW.api.loopStep() === 1, 'BM-A: the walk starts at step 1 (corner 1, Y1)');
const bmSeq = [];
for (let bmI = 0; bmI < 14; bmI++) {
  const mBtn = /Set ([XYZ][0-9])/.exec(bmW.api.loopPanel());
  bmSeq.push(mBtn ? mBtn[1] : '?');
  bmW.setPos(bmReadings[bmI][0], bmReadings[bmI][1], bmReadings[bmI][2]);
  bmW.api.loopSet();
}
ok(bmSeq.join(',') === 'Y1,X1,Z1,Z2,Z3,X2,Y2,Y3,X3,Z4,Z5,X4,Y4,Z6', 'BM-A: the panel offers exactly one Set at a time, in the dictated order (offered: ' + bmSeq.join(',') + ')');
ok(bmW.api.loopStep() === 15, 'BM-A: after Z6 the walk is complete');
const bmPts = bmW.api.points().map(function(p) { return [p.x, p.y, p.z]; });
const bmExpectPts = [[-12.7, -12.7, 25], [-12.7, 191.168, 20], [-12.7, 395.036, 25], [520.7, 395.036, 25], [520.7, 191.168, 20], [520.7, -12.7, 25]];
ok(JSON.stringify(bmPts) === JSON.stringify(bmExpectPts), 'BM-A: the walked points equal the typed taper set -- Z3, set before its corner, was refitted onto X2/Y2 when they landed (got ' + JSON.stringify(bmPts) + ')');
const bmJobW = mkStageSim(bmSurf, {}, false); azSlabFields(bmJobW);
bmJobW.fields['#surfaceUnits'] = 'mm'; bmJobW.fields['#surfaceDiameter'] = '25.4'; bmJobW.fields['#surfaceX'] = '533.4'; bmJobW.fields['#surfaceY'] = '407.7';
bmJobW.api.setPoints(bmW.api.points()); bmJobW.api.gen();
const bmJobT = mkStageSim(bmSurf, {}, false); azSlabFields(bmJobT);
bmJobT.fields['#surfaceUnits'] = 'mm'; bmJobT.fields['#surfaceDiameter'] = '25.4'; bmJobT.fields['#surfaceX'] = '533.4'; bmJobT.fields['#surfaceY'] = '407.7';
bmJobT.api.setPoints([[-12.7, -12.7, 25], [-12.7, 191.168, 20], [-12.7, 395.036, 25], [520.7, -12.7, 25], [520.7, 191.168, 20], [520.7, 395.036, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; }));
bmJobT.api.gen();
ok(typeof bmJobW.gcode() === 'string' && bmJobW.gcode() === bmJobT.gcode(), 'BM-A: the job generated from the WALKED set is byte-identical to the job from the same physical set in the pre-v3.5.0 typed array order -- the loop changes capture, never the cut');
ok(bmW.api.points().length === 6, 'BM-A: exactly six points after the walk -- the walk never makes a seventh');

// ---- B: labels everywhere
const bmLab = mkBjSim(bmSurf, {}, false);
bjSetupGuide(bmLab);
bmLab.api.setPoints([[100, 500, 25], [100, 300, 20], [100, 100, 25], [500, 500, 25], [500, 300, 20], [500, 100, 25]].map(function(p) { return { x: p[0], y: p[1], z: p[2] }; }));
const bmSvgFull = bmLab.api.svgPoints();
ok(['surfSlabCnrX1', 'surfSlabCnrY1', 'surfSlabCnrX2', 'surfSlabCnrY2', 'surfSlabCnrX3', 'surfSlabCnrY3', 'surfSlabCnrX4', 'surfSlabCnrY4'].every(function(id) { return bmSvgFull.indexOf("id='" + id + "'") >= 0; }), 'BM-B: all eight corner set boxes carry the confirmed map (C1 front-left X1/Y1, C2 back-left X2/Y2, C3 back-right X3/Y3, C4 front-right X4/Y4)');
const bmRows = bmLab.api.rows();
ok(['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6'].every(function(z) { return bmRows.indexOf(z) >= 0; }), 'BM-B: the review grid names the six heights Z1-Z6 in their loop positions');

// ---- C: the isometric diagram -- fixed point locations,
// the surface wears the selected profile
function bmCircles(html) {
  const out = []; const re = /<circle cx='([\d.]+)' cy='([\d.]+)'/g; let m;
  while ((m = re.exec(html)) !== null) { out.push(m[1] + ',' + m[2]); }
  return out.join(' ');
}
function bmIsoWorld(cup) {
  const w = mkBjSim(bmSurf, {}, false);
  w.api.populate(); w.api.setUnits('mm');
  w.fields['#surfaceDiameter'] = '25.4'; w.fields['#surfaceX'] = '533.4'; w.fields['#surfaceY'] = '407.7';
  w.fields['#surfaceDirection'] = 'y'; w.fields['#surfaceCupMode'] = cup; w.fields['#surfaceSlabFinish'] = '0';
  w.api.openSlab(); w.api.slabZeroAlready();
  w.api.setPoints([]);
  return w;
}
const bmIsoFlat = bmIsoWorld('slab').api.svgPoints();
const bmIsoCup = bmIsoWorld('U').api.svgPoints();
ok(bmCircles(bmIsoFlat).length > 0 && bmCircles(bmIsoFlat) === bmCircles(bmIsoCup), 'BM-C: the six points sit at the SAME drawing locations flat or cupped -- location never changes with profile or state');
ok(bmIsoFlat !== bmIsoCup, 'BM-C: the surface drawing itself wears the selected profile (the cupped slab shows the cup)');
ok(bmIsoWorld('slab').api.svgPoints() === bmIsoFlat, 'BM-C: the flat drawing is the flat drawing, reproducibly');
// cup sync after the renumbering: end 2's fields take the
// points by their physical spots (E2S1 = back-right =
// point 3, E2S2 = front-right = point 5 in the new order)
const bmCup = bmIsoWorld('U');
bmCup.api.setPoints([11, 12, 13, 14, 15, 16].map(function(z, i) { return { x: i * 100, y: i * 50, z: z }; }));
bmCup.api.setProfile('U');
ok(Math.abs(parseFloat(bmCup.fields['#surfaceCupE2S1']) - 16) < 0.001 && Math.abs(parseFloat(bmCup.fields['#surfaceCupE2S2']) - 14) < 0.001, 'BM-C: cup sync still maps end 2 by physical spot after the renumbering (E2S1 = front-right height 16, E2S2 = back-right height 14 -- end 2 side 1 is its front corner, as in v3.4.1)');

// ---- I: the Mini DRO rides the walk
function bmDroRun(droOpen, complete) {
  const emits = [];
  global.socket = { emit: function(ev) { emits.push(ev); } };
  global.laststatus = { comms: { connectionStatus: 2 }, machine: { position: { work: { x: 0, y: 0, z: 0 } } }, miniDroOpen: droOpen };
  const w = mkBjSim(bmSurf, {}, false);
  bjSetupGuide(w);
  w.api.loopStart();
  const afterStart = emits.slice();
  if (complete) {
    for (let k = 0; k < 14; k++) { w.setPos(bmReadings[k][0], bmReadings[k][1], bmReadings[k][2]); w.api.loopSet(); }
  } else {
    w.setPos(bmReadings[0][0], bmReadings[0][1], bmReadings[0][2]); w.api.loopSet();
    w.api.loopStop();
  }
  delete global.socket; delete global.laststatus;
  return { afterStart: afterStart, all: emits };
}
const bmDroHidden = bmDroRun(false, false);
ok(bmDroHidden.afterStart.join(',') === 'openMiniDro', 'BM-I: walk start with the Mini DRO hidden shows it (openMiniDro)');
ok(bmDroHidden.all.join(',') === 'openMiniDro,closeMiniDro', 'BM-I: a mid-walk step changes nothing, and stopping the walk hands the DRO back (closeMiniDro -- it was hidden before)');
const bmDroShown = bmDroRun(true, false);
ok(bmDroShown.all.length === 0, 'BM-I: with the Mini DRO already displayed, the walk neither re-opens nor closes it -- it stays as it was');
const bmDroDone = bmDroRun(false, true);
ok(bmDroDone.all.join(',') === 'openMiniDro,closeMiniDro', 'BM-I: completing the walk restores the prior DRO state too');

// ---- G: the startup gate (the BH jump world, re-driven)
function bmGatePolls(w, n) { for (let i = 0; i < n; i++) { w.poll(); } }
const bmGCtr = bhCounter();
const bmG1 = bhJumpWorld({ splash: { style: { display: 'none' } }, dialogs: [], status: { comms: { connectionStatus: 0, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } }, wizard: bmGCtr.fn });
bmGatePolls(bmG1, 4);
ok(bmGCtr.n() === 0, 'BM-G: no connection -> the wizard never auto-opens');
global.laststatus = { comms: { connectionStatus: 5, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } };
bmGatePolls(bmG1, 4);
ok(bmGCtr.n() === 0, 'BM-G: connected but still in Alarm (not unlocked) -> no wizard');
global.laststatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: false } } };
bmGatePolls(bmG1, 6);
ok(bmGCtr.n() === 0, 'BM-G: connected + unlocked but never homed this session -> no wizard (Dennis: after unlock AND home)');
global.laststatus = { comms: { connectionStatus: 2, resumeRecovery: null, resumeRecoveryList: [] }, machine: { modals: { homedRecently: true } } };
bmGatePolls(bmG1, 3);
ok(bmGCtr.n() === 1, 'BM-G: homing completes -> the wizard opens exactly once');
bmGatePolls(bmG1, 3);
ok(bmGCtr.n() === 1, 'BM-G: and never twice in the session');
delete global.laststatus; delete global.populateSurfaceToolForm;

// ---- E: the twenty woods + the seed-merge
const bmNewWoods = { 'purple-heart': 2520, 'african-bubinga': 1980, 'mahogany': 800, 'osage-orange': 2620, 'honey-mesquite': 2340, 'american-persimmon': 2300, 'shagbark-hickory': 1820, 'black-locust': 1700, 'honey-locust': 1580, 'white-ash': 1320, 'hackberry': 880, 'sweetgum': 850, 'american-elm': 830, 'sycamore': 770, 'douglas-fir': 660, 'sassafras': 630, 'tulipwood': 540, 'butternut': 490, 'basswood': 410, 'western-red-cedar': 350 };
const bmStore = {};
const bmMW = mkBjMain(bmStore, {}, null);
const bmSeed = bmMW.api.seed();
ok(bmSeed.woods.length === 27, 'BM-E: a fresh install seeds 27 woods');
const bmStoredWoods = bmSeed.woods.filter(function(w) { return !(w.id in bmNewWoods); }).map(function(w) { return { id: w.id, name: w.name, janka: w.id === 'red-oak' ? 1111 : w.janka }; });
bmStoredWoods.push({ id: 'my-custom-wood', name: 'My Custom Wood', janka: 999 });
bmStore['sblBitWoodLibrary'] = JSON.stringify({ woods: bmStoredWoods, bits: bmSeed.bits, routers: bmSeed.routers, driveCaps: bmSeed.driveCaps });
const bmLib = bmMW.api.load();
const bmById = {}; bmLib.woods.forEach(function(w) { bmById[w.id] = w; });
ok(Object.keys(bmNewWoods).every(function(id) { return bmById[id] && bmById[id].janka === bmNewWoods[id]; }), 'BM-E: loading with a pre-existing stored library merges in all 20 new woods at their published Janka (Purple Heart 2520, African Bubinga 1980, Mahogany 800 + the 17 natives)');
ok(bmById['red-oak'].janka === 1111 && bmById['my-custom-wood'] && bmById['my-custom-wood'].janka === 999, 'BM-E: stored entries and his edits always win -- the edited red-oak and the custom wood are untouched');
ok(bmLib.woods.slice(0, bmStoredWoods.length).map(function(w) { return w.id; }).join(',') === bmStoredWoods.map(function(w) { return w.id; }).join(','), 'BM-E: the stored order is preserved; merged woods are appended, nothing reordered');
const bmProf = { travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' };
const bmFeed = function(wid) { const a = bmMW.api.advice(bmProf, bmLib, 'upcut-250', wid); return a ? a.feedIpm : null; };
const bmFeedSeed = function(wid) { const a = bmMW.api.advice(bmProf, bmSeed, 'upcut-250', wid); return a ? a.feedIpm : null; };
ok(bmFeedSeed('red-oak') === 80, 'BM-E: the reference setup on red oak still advises 80 in/min (read on the pristine seed library -- the merged fixture library above carries his edited red-oak at 1111 on purpose)');
ok(bmFeed('purple-heart') === 60, 'BM-E: Purple Heart (2520) advises 60 in/min -- below red oak, as a much harder wood must');
ok(bmFeed('african-bubinga') === 65, 'BM-E: African Bubinga (1980) advises 65 in/min -- below red oak');
ok(bmFeed('mahogany') === 105, 'BM-E: Mahogany (800) advises 105 in/min -- above red oak; that is the capped result and it sits UNDER the 120 belt cap, so the cap never engaged');
ok(bmFeed('osage-orange') === 55, 'BM-E: Osage Orange (2620) advises 55 in/min -- below red oak');
const bmBass = bmMW.api.advice(bmProf, bmLib, 'upcut-250', 'basswood');
ok(!!bmBass && bmBass.feedIpm === 120 && bmBass.capped === true, 'BM-E: Basswood (410) derives 145 in/min and the belt cap brings it to 120 (capped flag set)');

// ---- F: the wood-request path
const bmFStore = {};
const bmFW = mkBjMain(bmFStore, {}, null);
bmFW.api.load();
bmFW.api.toolSetupOpen();
const bmFDlg = bmFW.dialogs[bmFW.dialogs.length - 1];
ok(!!bmFDlg && bmFDlg.content.indexOf('My wood is not listed here') >= 0 && bmFDlg.content.indexOf('Ask for it to be added') >= 0 && bmFDlg.content.indexOf('sblLibWoodReqName') >= 0, 'BM-F: the Tool Setup dialog carries the request row -- line, name input, Ask button');
const bmOpened = [];
global.window = { open: function(u) { bmOpened.push(u); } };
bmFW.docFields['sblLibWoodReqName'] = { value: 'Wenge', style: {}, innerHTML: '' };
bmFW.api.requestWood();
ok(bmOpened.length === 1 && bmOpened[0].indexOf('github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new') >= 0 && bmOpened[0].indexOf('title=' + encodeURIComponent('Wood request: Wenge')) >= 0, 'BM-F: Ask opens the fork issues page with the title pre-filled from the typed name');
bmFW.docFields['sblLibWoodReqName'] = { value: '', style: {}, innerHTML: '' };
bmFW.api.requestWood();
ok(bmOpened.length === 1 && (bmFW.docFields['sblLibMsg'] || {}).innerHTML.indexOf('Type the name') >= 0, 'BM-F: an empty name opens nothing -- the dialog asks for the name instead');
delete global.window;

// ---- H: the rename, proven by diff + grep
function bmDiffLines(a, b) {
  const la = a.split('\n'), lb = b.split('\n'); let d = 0;
  for (let i = 0; i < Math.max(la.length, lb.length); i++) { if (la[i] !== lb[i]) { d++; } }
  return { count: d, la: la.length, lb: lb.length };
}
const bmIdx32 = fs.readFileSync(path.join(__dirname, 'src', 'index-v32.js'), 'utf8');
const bmIdx33 = fs.readFileSync(path.join(__dirname, 'src', 'index-v33.js'), 'utf8');
const bmD33 = bmDiffLines(bmIdx32, bmIdx33);
ok(bmD33.lb === bmD33.la + 6, 'BM-H: index-v33 = index-v32 + 6 lines (the Mini DRO status line and its comment) -- the rename changes no server behavior');
ok(bmIdx33.indexOf('Quit SBL Mission Control (Disables all integration until started again)') >= 0 && bmIdx33.indexOf('Starting SBL Mission Control v') >= 0 && bmIdx33.indexOf('status.miniDroOpen') >= 0, 'BM-H: the server presents as SBL Mission Control (tray, startup line) and carries the DRO state');
const bmUpd1 = fs.readFileSync(path.join(__dirname, 'src', 'sbl-updater-v1.js'), 'utf8');
const bmUpd2 = fs.readFileSync(path.join(__dirname, 'src', 'sbl-updater-v2.js'), 'utf8');
ok(bmDiffLines(bmUpd1, bmUpd2).count === 4 && bmUpd2.indexOf('SBL Mission Control Update') >= 0, 'BM-H: the updater differs from v1 in exactly its 4 name lines');
const bmUpg1 = fs.readFileSync(path.join(__dirname, 'src', 'update-v1.html'), 'utf8');
const bmUpg2 = fs.readFileSync(path.join(__dirname, 'src', 'update-v2.html'), 'utf8');
ok(bmDiffLines(bmUpg1, bmUpg2).count === 3 && bmUpg2.indexOf('<title>SBL Mission Control Update</title>') >= 0, 'BM-H: the update page differs in exactly its 3 name lines');
const bmWs21 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v21.js'), 'utf8');
const bmWs22 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v22.js'), 'utf8');
ok(bmDiffLines(bmWs21, bmWs22).count === 1 && bmWs22.indexOf('SBL Mission Control probably quit or crashed') >= 0, 'BM-H: the websocket client differs in exactly its 1 name line');
const bmShip = { 'main-v42.js': bmMain, 'surfacing-v38.js': bmSurf, 'app-index-v58.html': fs.readFileSync(path.join(__dirname, 'app-index-v58.html'), 'utf8'), 'package-v3.5.0.json': fs.readFileSync(path.join(__dirname, 'src', 'package-v3.5.0.json'), 'utf8'), 'index-v33.js': bmIdx33, 'sbl-updater-v2.js': bmUpd2, 'update-v2.html': bmUpg2, 'websocket-v22.js': bmWs22 };
ok(Object.keys(bmShip).every(function(k) { return bmShip[k].indexOf('Control-Test') < 0; }), 'BM-H: no shipped source names the old Control-Test path');
const bmNameHits = [];
Object.keys(bmShip).forEach(function(k) {
  bmShip[k].split('\n').forEach(function(line, ix) {
    if (/SBL Control|OpenBuilds CONTROL|Struck By Lightning v|Struck By Lightning CONTROL/.test(line) && line.indexOf('//') < 0) { bmNameHits.push(k + ':' + (ix + 1)); }
  });
});
ok(bmNameHits.length === 0, 'BM-H: no old program-name string survives in any user-facing (non-comment) line of the shipped sources' + (bmNameHits.length ? ' -- hits: ' + bmNameHits.join(', ') : ''));
const bmPkg = JSON.parse(bmShip['package-v3.5.0.json']);
ok(bmPkg.build.productName === 'SBL Mission Control' && bmPkg.description.indexOf('SBL Mission Control') === 0 && bmPkg.name === 'OpenBuildsCONTROL', 'BM-H: package product naming is SBL Mission Control; the internal name field stays OpenBuildsCONTROL on purpose -- Electron keys the AppData userData folder off it, and the rename leaves user data untouched');
ok(bmMain.indexOf('var SBL_BUILD_LABEL = "SBL Mission Control v3.5.0";') >= 0 && bmMain.indexOf('SBL MISSION CONTROL - TOOL SHEET') >= 0, 'BM-H: the window-title label and the Tool Sheet document header read SBL Mission Control');
ok(bmShip['app-index-v58.html'].indexOf('<title>SBL Mission Control</title>') >= 0, 'BM-H: the page title (the window title source) reads SBL Mission Control');

// ---- D: THE GATE RECORD. Item D asked for the stored
// 0,0 to become corner 1's compensated position. The
// gate: if ANY inherited harness job changes by a single
// byte, D does not ship. Measured on the taper fixture
// (this build's /tmp experiment, mkBiSim worlds):
//   no dimension-to: jobs byte-identical (10,846 chars).
//   dimension-to 508 x 304.8: jobs DIFFER (8,742 vs
//   8,739) -- the header origin line and the framing
//   trace vertex order change; the counter-offer flips
//   (base best 254.03 x 355.6 kept-length vs corner-1
//   best 508 x 330.20 kept-width).
// So D does NOT ship in v3.5.0: the base origin
// derivation stands, and the conflict is Dennis's to
// rule on. The proof that it did not ship:
const bmBi = mkBiSim(bmSurf, {});
biSlabFields(bmBi);
const bmBiReadings = [[-12.7, 341.696], [-12.7, 165.1], [-12.7, -12.7], [520.7, 395.036], [520.7, 190.5], [520.7, -12.7]];
const bmBiZ = [50.8, 48, 50.8, 50.8, 48, 50.8];
const bmTp = bmBi.api.truePoints(bmBiReadings.map(function(p, i) { return { x: p[0], y: p[1], z: bmBiZ[i] }; }), 25.4);
const bmTr = bmBi.api.targetRect(bmTp, 508, 304.8, 25.4);
ok(!!bmTr && Math.abs(bmTr.origin.x - 508) < 0.01 && Math.abs(bmTr.origin.y - 0) < 0.01, 'BM-D GATE: the dimension-to origin on the taper still derives as the base derives it -- (508, 0), NOT corner 1 (0, 0): item D is held for Dennis to rule on, exactly as the hard gate requires');

"""

anchor = "delete global.laststatus;\n\nsetTimeout(function() {"
if t.count(anchor) != 1:
    print("FAIL BM anchor: found %d" % t.count(anchor))
    sys.exit(1)
t = t.replace(anchor, BM_SECTION + "\n" + anchor)
print("ok   BM section inserted")

open("harness-v3.5.0.js", "w", encoding="utf-8").write(t)
print("WROTE harness-v3.5.0.js", len(t))

