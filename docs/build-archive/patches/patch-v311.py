import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.1 bases on the shipped v3.1.0 sources (the deployed laptop set).
copy(src/'index-v24.js', src/'index-v25.js')
copy(src/'main-v15.js', src/'main-v16.js')
copy(src/'minidro-v2.html', src/'minidro-v3.html')
copy(src/'package-v3.1.json', src/'package-v3.1.1.json')
copy(root/'app-index-v30.html', root/'app-index-v31.html')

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

# =====================================================================
# index-v25.js — Mini DRO height fix: default 372, minimum 344, and a
# migration that raises too-short saved bounds (Dennis's ~288 from
# v3.0.0) to the new default while keeping width/position as saved.
# =====================================================================

bounds_block = r'''
// --- SBL Mini DRO Bounds (index-v25, v3.1.1, Dec 12 2026) BEGIN ---
// v3.1.1 height fix (Dennis, Dec 12 2026, live on v3.1.0: "The mini
// Dro needs to be a little taller I'm getting a scroll bar"). Two
// causes: (1) the v3.1 progress line brought the content to ~296 px
// of viewport, and a framed window at the 316 default only yields
// ~283 px of viewport -- overflow even at the default; (2) bounds
// saved under v3.0.0 (~288) overrode the v3.1 default entirely.
// Fix: the default height is 372, the window minimum is 344 (a ~311
// px viewport floor, always above the content), and saved bounds run
// through the migration below: a saved height under the 344 minimum
// is raised to the 372 default, while width and position are kept
// exactly as saved. The raised height then persists through the
// existing moved/resized save, so the migration runs once.
var SBL_MINIDRO_DEFAULT_HEIGHT = 372;
var SBL_MINIDRO_MIN_HEIGHT = 344;
function sblMiniDroMigrateBounds(savedBounds) {
  var bounds = {
    width: 288,
    height: SBL_MINIDRO_DEFAULT_HEIGHT
  };
  if (!savedBounds) {
    return bounds;
  }
  if (typeof savedBounds.width === 'number') {
    bounds.width = savedBounds.width;
  }
  bounds.height = (typeof savedBounds.height === 'number' && savedBounds.height >= SBL_MINIDRO_MIN_HEIGHT) ? savedBounds.height : SBL_MINIDRO_DEFAULT_HEIGHT;
  if (typeof savedBounds.x === 'number' && typeof savedBounds.y === 'number') {
    bounds.x = savedBounds.x;
    bounds.y = savedBounds.y;
  }
  return bounds;
}
// --- SBL Mini DRO Bounds (index-v25, v3.1.1, Dec 12 2026) END -----

'''

patch(src/'index-v25.js', [
    # 1. The bounds block goes immediately before showMiniDroWindow.
    ("function showMiniDroWindow() {",
     bounds_block + "function showMiniDroWindow() {", 1),
    # 2. Window options come from the migrated bounds; the minimum
    #    height is the 344 floor (was 220).
    ("""  var savedBounds = miniDroLoadBounds();
  var miniDroOptions = {
    width: 288,
    height: 316,
    minWidth: 220,
    minHeight: 220,""",
     """  var savedBounds = miniDroLoadBounds();
  var startBounds = sblMiniDroMigrateBounds(savedBounds);
  var miniDroOptions = {
    width: startBounds.width,
    height: startBounds.height,
    minWidth: 220,
    minHeight: SBL_MINIDRO_MIN_HEIGHT,""", 1),
    # 3. The saved-bounds override becomes a position-only override;
    #    width/height already came from the migration.
    ("""  if (savedBounds) {
    miniDroOptions.width = savedBounds.width;
    miniDroOptions.height = savedBounds.height;
    if (typeof savedBounds.x === 'number' && typeof savedBounds.y === 'number') {
      miniDroOptions.x = savedBounds.x;
      miniDroOptions.y = savedBounds.y;
    }
  }""",
     """  if (typeof startBounds.x === 'number' && typeof startBounds.y === 'number') {
    miniDroOptions.x = startBounds.x;
    miniDroOptions.y = startBounds.y;
  }""", 1),
])

# =====================================================================
# main-v16.js — build label only
# =====================================================================

patch(src/'main-v16.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.0";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.1";', 1),
])

# =====================================================================
# minidro-v3.html — belt and braces: the page itself never scrolls
# =====================================================================

patch(src/'minidro-v3.html', [
    ("""  html, body {
    margin: 0;
    padding: 0;
    background: #1a1a1a;""",
     """  html, body {
    margin: 0;
    padding: 0;
    /* v3.1.1: fixed-size panel; the window can no longer shrink
       below the height the content needs -- never show a scroll bar. */
    overflow: hidden;
    background: #1a1a1a;""", 1),
])

# =====================================================================
# package-v3.1.1.json + app-index-v31.html — stamps
# =====================================================================

patch(src/'package-v3.1.1.json', [
    ('"version": "3.1.0"', '"version": "3.1.1"', 1),
])

patch(root/'app-index-v31.html', [
    ('Struck By Lightning build v3.1.0', 'Struck By Lightning build v3.1.1', 1),
    ('Struck By Lightning v3.1.0', 'Struck By Lightning v3.1.1', 1),
])

print('PATCH-V311-OK')
