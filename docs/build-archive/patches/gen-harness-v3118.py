import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
text = (root / 'harness-v3.1.17.js').read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# Blanket retargets to the v3.1.18 file set (the checks
# themselves are unchanged -- they now read the new
# sources). surfacing-v32 is NOT in this build, so the
# G-code identity bases stand exactly as they were:
# AZ + BA + BC still prove v32 output byte-identical to
# the v3.1.16 generator (surfacing-v31). The current
# main-process source advances index-v30 -> index-v31
# (the balloon removal); historical bases (index-v22
# and friends) keep their names.
rep('index-v30', 'index-v31', 21)
rep('main-v34', 'main-v35', 8)
rep('app-index-v50', 'app-index-v51', 10)
rep('package-v3.1.17', 'package-v3.1.18', 2)

# Section Y stamps -> 3.1.18 (same shape as every bump;
# the file names inside these strings were already
# moved by the blanket retargets above).
rep("section('Y. v3.1.17 stamps — no stale labels');",
    "section('Y. v3.1.18 stamps — no stale labels');", 1)
rep("ok(pkg31.version === '3.1.17', 'package-v3.1.18.json reports version 3.1.17');",
    "ok(pkg31.version === '3.1.18', 'package-v3.1.18.json reports version 3.1.18');", 1)
rep('ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.17";\') >= 0, \'main-v35 window label stamped v3.1.17\');',
    'ok(main15.indexOf(\'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.18";\') >= 0, \'main-v35 window label stamped v3.1.18\');', 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.17') >= 0 && html30.indexOf('build v3.1.17') >= 0, 'app-index-v51 header/title stamped v3.1.17');",
    "ok(html30.indexOf('Struck By Lightning v3.1.18') >= 0 && html30.indexOf('build v3.1.18') >= 0, 'app-index-v51 header/title stamped v3.1.18');", 1)
rep("ok(html30.indexOf('Struck By Lightning v3.1.16') < 0 && html30.indexOf('build v3.1.16') < 0 && main15.indexOf('Struck By Lightning v3.1.16') < 0, 'no stale v3.1.16 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.17') < 0 && html30.indexOf('build v3.1.17') < 0 && main15.indexOf('Struck By Lightning v3.1.17') < 0, 'no stale v3.1.17 user-visible labels (the v2.0.3 lesson)');", 1)

# ---------------------------------------------------------------- BF
BF = r'''
// ---------------------------------------------------------------- BF
section('BF. v3.1.18: THE CORNER BOX IS GONE -- the startup tray balloon no longer fires (index-v31)');
const bfIdxNew = fs.readFileSync(path.join(__dirname, 'src', 'index-v31.js'), 'utf8');
const bfIdxOld = fs.readFileSync(path.join(__dirname, 'src', 'index-v30.js'), 'utf8');
ok(bfIdxOld.split('displayBalloon(').length - 1 === 1, 'identification: the v3.1.17 main process fired exactly one tray balloon -- the startup one in the tray-creation code');
ok(bfIdxNew.indexOf('displayBalloon') < 0, 'the balloon call is GONE from index-v31 -- the little corner box and its OS-supplied "OpenBuilds CONTROL" header can no longer appear');
ok(bfIdxNew.indexOf('title: "SBL Control Started"') < 0 && bfIdxNew.indexOf('content: "SBL Control has started successfully"') < 0, 'the balloon title and content assignments are gone with the call');
ok(bfIdxNew.indexOf('index-v31, v3.1.18') >= 0, 'the removal carries its dated SBL note');
const bfOldStart = bfIdxOld.indexOf('        if (appIcon) {\n          appIcon.displayBalloon({');
const bfNewStart = bfIdxNew.indexOf('        // SBL (index-v31, v3.1.18, Dec 13 2026): NO startup');
const bfOldTail = bfIdxOld.indexOf('      } else {', bfOldStart);
const bfNewTail = bfIdxNew.indexOf('      } else {', bfNewStart);
ok(bfOldStart >= 0 && bfNewStart >= 0 && bfOldTail > bfOldStart && bfNewTail > bfNewStart, 'surgery landmarks found in both generations');
ok(bfIdxOld.substring(0, bfOldStart) === bfIdxNew.substring(0, bfNewStart), 'everything before the balloon block is byte-identical to v3.1.17');
ok(bfIdxOld.substring(bfOldTail) === bfIdxNew.substring(bfNewTail), 'everything from the tray else-branch on is byte-identical to v3.1.17');
ok(bfIdxNew.indexOf("label: 'Open User Interface (GUI)'") >= 0, 'tray menu: Open User Interface (GUI) still there');
ok(bfIdxNew.split('Quit SBL Control (Disables all integration until started again)').length - 1 === 2, 'tray menu: the Quit SBL Control items (tray + dock) still there');
ok(bfIdxNew.indexOf('appIcon.setContextMenu(contextMenu)') >= 0 && bfIdxNew.indexOf("appIcon.on('balloon-click'") >= 0, 'tray plumbing intact (the balloon-click handler simply never fires now)');
ok(bfIdxNew.indexOf('electronApp.setAppUserModelId("openbuilds.control")') >= 0, 'the AppUserModelId is unchanged -- we removed the box, not the identity');
const bfMainOld = fs.readFileSync(path.join(__dirname, 'src', 'main-v34.js'), 'utf8');
const bfMainNew = fs.readFileSync(path.join(__dirname, 'src', 'main-v35.js'), 'utf8');
ok(bfMainNew === bfMainOld.split('Struck By Lightning v3.1.17').join('Struck By Lightning v3.1.18'), 'main-v35 differs from main-v34 by the build label ONLY -- splash timing and thunder untouched');
const bfHtmlOld = fs.readFileSync(path.join(__dirname, 'app-index-v50.html'), 'utf8');
const bfHtmlNew = fs.readFileSync(path.join(__dirname, 'app-index-v51.html'), 'utf8');
ok(bfHtmlNew === bfHtmlOld.split('app-index-v50').join('app-index-v51').split('main-v34 fires').join('main-v35 fires').split('v3.1.17').join('v3.1.18'), 'app-index-v51 differs from v50 by the version stamps ONLY');
delete global.laststatus;
'''

tail_marker = '\nsetTimeout(function() {'
idx = text.rfind(tail_marker)
if idx < 0:
    print('FAIL: final setTimeout block not found')
    sys.exit(1)
text = text[:idx] + BF + text[idx:]

out = root / 'harness-v3.1.18.js'
out.write_text(text, encoding='utf-8')
print('wrote', out, len(text), 'bytes')
