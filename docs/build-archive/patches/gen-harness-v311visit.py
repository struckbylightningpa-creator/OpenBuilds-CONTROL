import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.1.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v311visit: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget the sources for the fourth v3.1.1 pass:
# index-v27 -> index-v28, app-index-v32 -> app-index-v33.
# (main-v17 and minidro-v4 are unchanged.)
rep("'src', 'index-v27.js'", "'src', 'index-v28.js'", 2)
rep("section('X. Section 6.2: mini DRO (minidro-v4.html / index-v27 / app-index-v29)')",
    "section('X. Section 6.2: mini DRO (minidro-v4.html / index-v28 / app-index-v29)')")
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v27 / minidro-v4 / jog-v3 / app-index-v32)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v28 / minidro-v4 / jog-v3 / app-index-v33)')")
rep("section('AB. v3.1.1: mini DRO height fix (index-v27 / minidro-v4)')",
    "section('AB. v3.1.1: mini DRO height fix (index-v28 / minidro-v4)')")
rep("SBL Mini DRO Bounds (index-v27, v3.1.1, Dec 12 2026)",
    "SBL Mini DRO Bounds (index-v28, v3.1.1, Dec 12 2026)", 2)
rep("'mini DRO bounds block markers present in index-v27'",
    "'mini DRO bounds block markers present in index-v28'")
rep("section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v27)')",
    "section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v28)')")
rep("const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v32.html'), 'utf8');",
    "const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v33.html'), 'utf8');")
rep("'app-index-v32 header/title stamped v3.1.1'",
    "'app-index-v33 header/title stamped v3.1.1'")
rep("'main window: app-index-v32 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v33 carries the same two emits -- one shared pause/resume path'")
rep('"server: the \'pause\' / \'resume\' socket handlers both windows share exist in index-v27"',
    '"server: the \'pause\' / \'resume\' socket handlers both windows share exist in index-v28"')
rep("section('AD. v3.1.1: Buy Me a Coffee button (app-index-v32 / index-v27)')",
    "section('AD. v3.1.1: Buy Me a Coffee button (app-index-v33 / index-v28)')")
rep("'coffee: the server handler exists in index-v27'",
    "'coffee: the server handler exists in index-v28'")
rep("section('AE. v3.1.1: Feedback button (app-index-v32 / index-v27)')",
    "section('AE. v3.1.1: Feedback button (app-index-v33 / index-v28)')")
rep("'feedback: the server handler exists in index-v27'",
    "'feedback: the server handler exists in index-v28'")
rep("section('AF. v3.1.1: SBL window + tray icons (index-v27)')",
    "section('AF. v3.1.1: SBL window + tray icons (index-v28)')")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v27 / app-index-v32)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v28 / app-index-v33)')")

section_ai = r'''
// ---------------------------------------------------------------- AI
section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v33 / index-v28)');
const visitAt = html30.indexOf("socket.emit('visitsbldesigns', true)");
ok(visitAt >= 0, 'visit: a main-bar button emits visitsbldesigns');
const visitBlock = visitAt >= 0 ? html30.substring(html30.lastIndexOf('<button', visitAt), html30.indexOf('</button>', visitAt)) : '';
ok(visitBlock.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() === 'SBL Designs', 'visit: the button label is exactly "SBL Designs"');
ok(visitBlock.indexOf('ribbon-button') >= 0, 'visit: the button carries the ribbon-button style of its neighbours');
ok(visitBlock.indexOf('img/sbl-logo.jpg') >= 0, 'visit: the button keeps its SBL logo face');
ok(visitAt >= 0 && html30.substring(visitAt, visitAt + 700).indexOf('<span class="title">Visit</span>') >= 0, 'visit: the button sits in its original "Visit" ribbon group');
ok(html30.indexOf("emit('openbuilds'") < 0, 'visit: the restored button does NOT emit the removed openbuilds event');
ok(idx23.indexOf('socket.on("visitsbldesigns"') >= 0, 'visit: the server handler exists in index-v28');
ok(idx23.indexOf("shell.openExternal('https://sbldesigns.art')") >= 0, 'visit: the handler opens exactly https://sbldesigns.art via shell.openExternal');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_ai + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.1.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V311VISIT-OK')
