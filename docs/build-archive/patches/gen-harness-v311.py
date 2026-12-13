import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v311: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

rep("// harness-v3.1.js",
    "// harness-v3.1.1.js")
rep("index-v24.js",
    "index-v25.js", 2)
rep("minidro-v2.html",
    "minidro-v3.html", 3)
rep("mini DRO v2:",
    "mini DRO v3:", 5)
rep("app-index-v30",
    "app-index-v31", 3)
rep("package-v3.1.json",
    "package-v3.1.1.json", 2)
rep("main-v15",
    "main-v16", 2)
rep("(minidro-v3.html / index-v24 / app-index-v29)",
    "(minidro-v3.html / index-v25 / app-index-v29)")
rep("(index-v24 / minidro-v2 / jog-v3 / app-index-v31)",
    "(index-v25 / minidro-v3 / jog-v3 / app-index-v31)")

# Section Y becomes the v3.1.1 stamp checks.
rep("section('Y. v3.1.0 stamps",
    "section('Y. v3.1.1 stamps")
rep("ok(pkg31.version === '3.1.0', 'package-v3.1.1.json reports version 3.1.0');",
    "ok(pkg31.version === '3.1.1', 'package-v3.1.1.json reports version 3.1.1');")
rep('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.0";',
    'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.1";')
rep("window label stamped v3.1.0",
    "window label stamped v3.1.1")
rep("ok(html30.indexOf('Struck By Lightning v3.1.0') >= 0 && html30.indexOf('build v3.1.0') >= 0, 'app-index-v31 header/title stamped v3.1.0');",
    "ok(html30.indexOf('Struck By Lightning v3.1.1') >= 0 && html30.indexOf('build v3.1.1') >= 0, 'app-index-v31 header/title stamped v3.1.1');")
rep("ok(html30.indexOf('Struck By Lightning v3.0.0') < 0 && html30.indexOf('build v3.0.0') < 0 && main15.indexOf('Struck By Lightning v3.0.0') < 0, 'no stale v3.0.0 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.0') < 0 && html30.indexOf('build v3.1.0') < 0 && main15.indexOf('Struck By Lightning v3.1.0') < 0, 'no stale v3.1.0 user-visible labels (the v2.0.3 lesson)');")

section_ab = r'''
// ---------------------------------------------------------------- AB
section('AB. v3.1.1: mini DRO height fix (index-v25 / minidro-v3)');
const BB = '// --- SBL Mini DRO Bounds (index-v25, v3.1.1, Dec 12 2026) BEGIN ---';
const BE = '// --- SBL Mini DRO Bounds (index-v25, v3.1.1, Dec 12 2026) END -----';
ok(idx23.indexOf(BB) >= 0 && idx23.indexOf(BE) > idx23.indexOf(BB), 'mini DRO bounds block markers present in index-v25');
const mdBoundsBlock = idx23.substring(idx23.indexOf(BB), idx23.indexOf(BE) + BE.length);
const mdBoundsFn = new Function(mdBoundsBlock + '\nreturn { migrate: sblMiniDroMigrateBounds, DEFH: SBL_MINIDRO_DEFAULT_HEIGHT, MINH: SBL_MINIDRO_MIN_HEIGHT };');
const MBM = mdBoundsFn();
ok(MBM.DEFH === 372, 'mini DRO: the default height is 372 (was 316 in v3.1.0)');
ok(MBM.MINH === 344, 'mini DRO: the minimum height is 344 (was 220 in v3.1.0)');
let mdb = MBM.migrate(null);
ok(mdb.width === 288 && mdb.height === 372 && mdb.x === undefined && mdb.y === undefined, 'mini DRO: no saved bounds = the 288x372 default, no position');
mdb = MBM.migrate({ width: 300, height: 288, x: 10, y: 20 });
ok(mdb.height === 372 && mdb.width === 300 && mdb.x === 10 && mdb.y === 20, 'mini DRO: a saved v3.0-era height (288) is raised to 372 -- width/x/y preserved exactly');
mdb = MBM.migrate({ width: 300, height: 343, x: 1, y: 2 });
ok(mdb.height === 372 && mdb.width === 300 && mdb.x === 1 && mdb.y === 2, 'mini DRO: a saved height just under the minimum (343) is raised to 372');
mdb = MBM.migrate({ width: 320, height: 344, x: 5, y: 6 });
ok(mdb.height === 344 && mdb.width === 320 && mdb.x === 5 && mdb.y === 6, 'mini DRO: a saved height at the minimum (344) is left untouched');
mdb = MBM.migrate({ width: 320, height: 500, x: 5, y: 6 });
ok(mdb.height === 500 && mdb.width === 320, 'mini DRO: a taller saved height (500) is left untouched');
ok(idx23.indexOf('minHeight: SBL_MINIDRO_MIN_HEIGHT') >= 0 && idx23.indexOf('sblMiniDroMigrateBounds(savedBounds)') >= 0, 'mini DRO: showMiniDroWindow wires the 344 floor + the bounds migration');
const minidro3 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v3.html'), 'utf8');
ok(minidro3.indexOf('overflow: hidden') >= 0, 'mini DRO v3: the page hides overflow -- no scroll bar can appear');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_ab + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.1.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V311-OK')
