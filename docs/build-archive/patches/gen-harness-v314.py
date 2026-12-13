import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.3.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v314: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget the sources for v3.1.4: main-v19 -> main-v20,
# app-index-v35 -> app-index-v36, package-v3.1.3 -> package-v3.1.4,
# surfacing-v19 -> surfacing-v20. index-v29 is unchanged.
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v35)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v36)')")
rep("'main window: app-index-v35 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v36 carries the same two emits -- one shared pause/resume path'")
rep("section('AD. v3.1.1: Buy Me a Coffee button (app-index-v35 / index-v29)')",
    "section('AD. v3.1.1: Buy Me a Coffee button (app-index-v36 / index-v29)')")
rep("section('AE. v3.1.1: Feedback button (app-index-v35 / index-v29)')",
    "section('AE. v3.1.1: Feedback button (app-index-v36 / index-v29)')")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v35)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v36)')")
rep("section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v35 / index-v29)')",
    "section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v36 / index-v29)')")
rep("section('AJ. v3.1.2: lightning crack on the splash intro (main-v19 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2: lightning crack on the splash intro (main-v20 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v19 loads the asset for the splash'",
    "'thunder: main-v20 loads the asset for the splash'")
rep("section('AK. v3.1.3: Slab Flattening wizard (surfacing-v19)')",
    "section('AK. v3.1.3: Slab Flattening wizard (surfacing-v20)')")
rep("path.join(__dirname, 'src', 'surfacing-v19.js')",
    "path.join(__dirname, 'src', 'surfacing-v20.js')")
rep("surf19.indexOf('No pass starts above the highest point - no air carving.') >= 0",
    "surf19.indexOf('every pass is trimmed to the wood') >= 0")

# Section Y becomes the v3.1.4 stamp section.
rep("section('Y. v3.1.3 stamps — no stale labels')",
    "section('Y. v3.1.4 stamps — no stale labels')")
rep("'src', 'package-v3.1.3.json'", "'src', 'package-v3.1.4.json'")
rep("'src', 'main-v19.js'", "'src', 'main-v20.js'")
rep("'app-index-v35.html'", "'app-index-v36.html'")
rep("ok(pkg31.version === '3.1.3', 'package-v3.1.3.json reports version 3.1.3');",
    "ok(pkg31.version === '3.1.4', 'package-v3.1.4.json reports version 3.1.4');")
rep("""ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.3";') >= 0, 'main-v19 window label stamped v3.1.3');""",
    """ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.4";') >= 0, 'main-v20 window label stamped v3.1.4');""")
rep("ok(html30.indexOf('Struck By Lightning v3.1.3') >= 0 && html30.indexOf('build v3.1.3') >= 0, 'app-index-v35 header/title stamped v3.1.3');",
    "ok(html30.indexOf('Struck By Lightning v3.1.4') >= 0 && html30.indexOf('build v3.1.4') >= 0, 'app-index-v36 header/title stamped v3.1.4');")
rep("ok(html30.indexOf('Struck By Lightning v3.1.2') < 0 && html30.indexOf('build v3.1.2') < 0 && main15.indexOf('Struck By Lightning v3.1.2') < 0, 'no stale v3.1.2 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.3') < 0 && html30.indexOf('build v3.1.3') < 0 && main15.indexOf('Struck By Lightning v3.1.3') < 0, 'no stale v3.1.3 user-visible labels (the v2.0.3 lesson)');")

section_al = r'''
// ---------------------------------------------------------------- AL
section('AL. v3.1.4: surface-aware slab passes - skip the air, cut only where wood is (surfacing-v20)');
ok(surf19.indexOf('function surfSlabCorners(') >= 0 && surf19.indexOf('function surfSlabQuad(') >= 0 && surf19.indexOf('function surfSlabSurfaceModel(') >= 0 && surf19.indexOf('function surfSlabLineSegments(') >= 0, 'slab v3.1.4: the surface helpers exist (corner classification / corner quad / surface model / line trimming)');
ok(surf19.indexOf('surfSlabQuad(pts, dia)') >= 0 && surf19.indexOf('surfSlabLineSegments(surfModel') >= 0 && surf19.indexOf('surfSlabClipSpan(quadInfo.verts') >= 0, 'slab v3.1.4: generation clips each line to the corner quad and trims it to the modelled surface');
ok(surf19.indexOf('(SBL v3.1.4)') >= 0 && surf19.indexOf('surface-trimmed:') >= 0, 'slab v3.1.4: the job header + per-pass comments carry the v3.1.4 stamp and the trimming note');
ok(surf19.indexOf('var fv = quadInfo.verts;') >= 0, 'slab v3.1.4: the framing pass traces the corner territory (the inset quad), not a rectangle');
const slabPure20 = surf19.substring(surf19.indexOf('// SBL-SLAB-PURE-BEGIN'), surf19.indexOf('// SBL-SLAB-PURE-END'));
const slabFns20 = new Function(slabPure20 + '\nreturn { corners: surfSlabCorners, quad: surfSlabQuad, model: surfSlabSurfaceModel, sz: surfSlabSurfaceZ, clip: surfSlabClipSpan, segs: surfSlabLineSegments, levels: surfSlabLevels };')();
function approxEq(a, b, tol) { return Math.abs(a - b) <= tol; }
// The cupped slab of Dennis's worked example - corners high (25),
// end middles low (20) - in a scrambled capture order, to prove
// the classification does not depend on capture order.
const cupA = [{ x: 400, y: 300, z: 25 }, { x: 0, y: 150, z: 20 }, { x: 0, y: 0, z: 25 }, { x: 400, y: 0, z: 25 }, { x: 0, y: 300, z: 25 }, { x: 400, y: 150, z: 20 }];
const clsA = slabFns20.corners(cupA);
ok(!!clsA && clsA.corners.length === 4 && clsA.middles.length === 2 && clsA.middles.every(function(p) { return p.z === 20; }) && clsA.corners.every(function(p) { return p.z === 25; }), 'slab v3.1.4 math: the six captures classify into the four corners + the two end middles, in any capture order');
const quadA = slabFns20.quad(cupA, 20);
ok(quadA.fromCorners === true && quadA.verts.map(function(v) { return v.x + ',' + v.y; }).sort().join(' ') === '10,10 10,290 390,10 390,290', 'slab v3.1.4 math: the territory is the corner quad inset by the bit radius (10mm on a 20mm bit)');
const modA = slabFns20.model(cupA);
ok(!!modA && modA.low === 20 && modA.high === 25 && approxEq(slabFns20.sz(modA, 0, 0), 25, 1e-9) && approxEq(slabFns20.sz(modA, 0, 150), 20, 1e-9) && approxEq(slabFns20.sz(modA, 200, 150), 20, 1e-9) && approxEq(slabFns20.sz(modA, 200, 10), 24.6667, 0.01), 'slab v3.1.4 math: the modelled surface passes through the captures (corner 25, end middle 20, slab centre 20, near-corner 24.67)');
ok(slabFns20.segs(modA, 23, 10, 390, 150, true, 20).length === 0, 'slab v3.1.4 math (cupped): a shallow pass over the hollow cuts NOTHING - no sweeping over the low middle');
const segCornerRow = slabFns20.segs(modA, 23, 10, 390, 10, true, 20);
ok(segCornerRow.length === 1 && segCornerRow[0][0] === 10 && segCornerRow[0][1] === 390, 'slab v3.1.4 math (cupped): the same shallow pass along the high corner row cuts its full stretch');
ok(slabFns20.segs(modA, 23, 10, 390, 75, true, 20).length === 0 && slabFns20.segs(modA, 22, 10, 390, 75, true, 20).length === 1, 'slab v3.1.4 math (cupped): a mid-slope line joins in only when the pass drops to where its wood stands');
const segFinal = slabFns20.segs(modA, 20, 10, 390, 150, true, 20);
ok(segFinal.length === 1 && segFinal[0][0] === 10 && segFinal[0][1] === 390, 'slab v3.1.4 math (cupped): the final pass - exactly on the lowest point - covers the whole line, so the face comes out flat');
// Asymmetric ends (one end's middle much lower): trimming must
// also shorten a single line, not just skip whole lines.
const cupB = [{ x: 0, y: 0, z: 26 }, { x: 0, y: 300, z: 26 }, { x: 400, y: 0, z: 26 }, { x: 400, y: 300, z: 26 }, { x: 0, y: 150, z: 19 }, { x: 400, y: 150, z: 24 }];
const modB = slabFns20.model(cupB);
const segB = slabFns20.segs(modB, 22, 10, 390, 150, true, 20);
ok(segB.length === 1 && segB[0][0] >= 230 && segB[0][0] <= 245 && segB[0][1] === 390, 'slab v3.1.4 math (uneven cup): the centre line at a mid pass is trimmed to the deep end only - the bit starts where the wood is (crossing 240, padded to 235)');
ok(slabFns20.segs(modB, 25.5, 10, 390, 150, true, 20).length === 0, 'slab v3.1.4 math (uneven cup): above both end middles, the centre line cuts nothing');
// Tapered slab: 330 wide at one end, 381 at the other - the
// region is the quadrilateral, so pass width follows the slab.
const taperC = [{ x: 0, y: 0, z: 25 }, { x: 0, y: 330, z: 25 }, { x: 500, y: 0, z: 25 }, { x: 500, y: 381, z: 25 }, { x: 0, y: 165, z: 21 }, { x: 500, y: 190.5, z: 21 }];
const quadC = slabFns20.quad(taperC, 20);
ok(quadC.fromCorners === true, 'slab v3.1.4 math (taper): the territory comes from the four corners, not a bounding box');
const spanC100 = slabFns20.clip(quadC.verts, 100, true);
ok(!!spanC100 && approxEq(spanC100[0], 10, 1e-6) && approxEq(spanC100[1], 490, 1e-6), 'slab v3.1.4 math (taper): low on the slab, a pass runs the full inset width');
const spanC340 = slabFns20.clip(quadC.verts, 340, true);
ok(!!spanC340 && spanC340[0] > 150 && spanC340[0] < 250 && approxEq(spanC340[1], 490, 1e-6), 'slab v3.1.4 math (taper): at the narrow end height the pass starts deep inside (x~197) - a bounding box would cut air from x=10');
ok(slabFns20.clip(quadC.verts, 375, true) === null, 'slab v3.1.4 math (taper): a line beyond the quad territory is skipped entirely');
// Fallbacks: unclassifiable captures keep the v3.1.3 behaviour.
const fiveD = [{ x: 10, y: 10, z: 5 }, { x: 110, y: 10, z: 5 }, { x: 10, y: 60, z: 5 }, { x: 110, y: 60, z: 5 }, { x: 60, y: 10, z: 5 }];
const quadD = slabFns20.quad(fiveD, 20);
ok(slabFns20.corners(fiveD) === null && slabFns20.model(fiveD) === null && quadD.fromCorners === false && quadD.minX === 20 && quadD.maxX === 100 && quadD.minY === 20 && quadD.maxY === 50, 'slab v3.1.4 math (fallback): unclassifiable captures fall back to the v3.1.3 bounding-box region and full-span lines');
// A dead-level slab still behaves: nothing to cut, and any pass
// at its own height covers fully.
const levelE = [{ x: 0, y: 0, z: 22 }, { x: 0, y: 300, z: 22 }, { x: 400, y: 0, z: 22 }, { x: 400, y: 300, z: 22 }, { x: 0, y: 150, z: 22 }, { x: 400, y: 150, z: 22 }];
const modE = slabFns20.model(levelE);
const segE = slabFns20.segs(modE, 22, 10, 390, 150, true, 20);
ok(segE.length === 1 && segE[0][0] === 10 && segE[0][1] === 390 && slabFns20.levels(22, 22, 2).length === 0, 'slab v3.1.4 math (level slab): no passes are calculated, and a pass at the slab height would cover fully');
// Side 2: passes run to the finish height and land exactly.
const side2F = [{ x: 0, y: 0, z: 30 }, { x: 0, y: 300, z: 30 }, { x: 400, y: 0, z: 30 }, { x: 400, y: 300, z: 30 }, { x: 0, y: 150, z: 24 }, { x: 400, y: 150, z: 24 }];
const modF = slabFns20.model(side2F);
const segFfinal = slabFns20.segs(modF, 19.05, 10, 390, 150, true, 20);
ok(slabFns20.segs(modF, 28, 10, 390, 150, true, 20).length === 0 && segFfinal.length === 1 && segFfinal[0][0] === 10 && segFfinal[0][1] === 390, 'slab v3.1.4 math (Side 2): the first pass skips the hollow, the final pass at the finish height covers fully and lands exactly on it');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_al + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.4.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V314-OK')
