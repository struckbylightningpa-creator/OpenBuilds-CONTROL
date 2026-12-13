import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.1.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v311coffee: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget the sources for the third v3.1.1 pass:
# index-v26 -> index-v27, app-index-v31 -> app-index-v32,
# main-v16 -> main-v17.
rep("'src', 'index-v26.js'", "'src', 'index-v27.js'", 2)
rep("section('X. Section 6.2: mini DRO (minidro-v4.html / index-v26 / app-index-v29)')",
    "section('X. Section 6.2: mini DRO (minidro-v4.html / index-v27 / app-index-v29)')")
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v26 / minidro-v4 / jog-v3 / app-index-v31)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v27 / minidro-v4 / jog-v3 / app-index-v32)')")
rep("section('AB. v3.1.1: mini DRO height fix (index-v26 / minidro-v4)')",
    "section('AB. v3.1.1: mini DRO height fix (index-v27 / minidro-v4)')")
rep("SBL Mini DRO Bounds (index-v26, v3.1.1, Dec 12 2026)",
    "SBL Mini DRO Bounds (index-v27, v3.1.1, Dec 12 2026)", 2)
rep("'mini DRO bounds block markers present in index-v26'",
    "'mini DRO bounds block markers present in index-v27'")
rep("section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v26)')",
    "section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v27)')")
rep("const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v31.html'), 'utf8');",
    "const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v32.html'), 'utf8');")
rep("'app-index-v31 header/title stamped v3.1.1'",
    "'app-index-v32 header/title stamped v3.1.1'")
rep("'main window: app-index-v31 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v32 carries the same two emits -- one shared pause/resume path'")
rep('"server: the \'pause\' / \'resume\' socket handlers both windows share exist in index-v26"',
    '"server: the \'pause\' / \'resume\' socket handlers both windows share exist in index-v27"')
rep("const main15 = fs.readFileSync(path.join(__dirname, 'src', 'main-v16.js'), 'utf8');",
    "const main15 = fs.readFileSync(path.join(__dirname, 'src', 'main-v17.js'), 'utf8');")
rep("'main-v16 window label stamped v3.1.1'",
    "'main-v17 window label stamped v3.1.1'")

sections_ad_ah = r'''
// ---------------------------------------------------------------- AD
section('AD. v3.1.1: Buy Me a Coffee button (app-index-v32 / index-v27)');
const bmcAt = html30.indexOf("socket.emit('buymeacoffee', true)");
ok(bmcAt >= 0, 'coffee: a main-bar button emits buymeacoffee');
const bmcBlock = bmcAt >= 0 ? html30.substring(html30.lastIndexOf('<button', bmcAt), html30.indexOf('</button>', bmcAt)) : '';
ok(bmcBlock.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() === 'Buy Me a Coffee', 'coffee: the button label is exactly "Buy Me a Coffee"');
ok(bmcBlock.indexOf('ribbon-button') >= 0, 'coffee: the button carries the ribbon-button style of its neighbours');
ok(idx23.indexOf('socket.on("buymeacoffee"') >= 0, 'coffee: the server handler exists in index-v27');
ok(idx23.indexOf("shell.openExternal('https://buymeacoffee.com/struckbylightningpa')") >= 0, 'coffee: the handler opens the exact Buy Me a Coffee URL via shell.openExternal');

// ---------------------------------------------------------------- AE
section('AE. v3.1.1: Feedback button (app-index-v32 / index-v27)');
const fbAt = html30.indexOf("socket.emit('sblfeedback', true)");
ok(fbAt >= 0, 'feedback: a main-bar button emits sblfeedback');
const fbBlock = fbAt >= 0 ? html30.substring(html30.lastIndexOf('<button', fbAt), html30.indexOf('</button>', fbAt)) : '';
ok(fbBlock.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() === 'Feedback', 'feedback: the button label is exactly "Feedback"');
ok(fbAt > bmcAt && bmcAt >= 0, 'feedback: the button sits right after the Buy Me a Coffee button');
ok(idx23.indexOf('socket.on("sblfeedback"') >= 0, 'feedback: the server handler exists in index-v27');
ok(idx23.indexOf("shell.openExternal('https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/issues/new')") >= 0, 'feedback: the handler opens the verified fork issues/new URL via shell.openExternal');

// ---------------------------------------------------------------- AF
section('AF. v3.1.1: SBL window + tray icons (index-v27)');
ok(idx23.indexOf("const iconPath = path.join(__dirname, 'app/img/sbl-logo.jpg');") >= 0, 'icon: the base identity icon (tray / balloon / taskbar overlay) is the SBL logo asset');
ok(idx23.indexOf("icon: path.join(__dirname, 'app/img/sbl-logo.jpg'),") >= 0, 'icon: the Mini DRO window carries the SBL logo icon');
const jogSeg = idx23.substring(idx23.indexOf('function createJogWindow'), idx23.indexOf('function createJogWindow') + 1800);
ok(jogSeg.indexOf('"/app/img/sbl-logo.jpg"') >= 0, 'icon: the main (jog) window icon is the SBL logo asset');
ok(jogSeg.indexOf('"/app/favicon.png"') < 0, 'icon: the main window no longer loads the never-existent app/favicon.png');

// ---------------------------------------------------------------- AG
section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v27 / app-index-v32)');
ok(idx23.indexOf('electron-updater') < 0, 'updater: no electron-updater reference in the shipped server');
ok(idx23.indexOf('autoUpdater') < 0, 'updater: no autoUpdater symbol in the shipped server');
ok(idx23.indexOf('quitAndInstall') < 0 && idx23.indexOf('checkForUpdates') < 0, 'updater: no quitAndInstall / checkForUpdates calls remain');
ok(idx23.indexOf('"applyUpdate"') < 0 && idx23.indexOf('"downloadUpdate"') < 0, 'updater: the update socket hooks are gone from the server');
ok(idx23.indexOf('updateready') < 0 && idx23.indexOf('updateprogress') < 0 && idx23.indexOf('updateIsDownloading') < 0, 'updater: no update broadcast events or download state remain');
ok(html30.indexOf('downloadUpdate') < 0 && html30.indexOf('applyUpdate') < 0, 'updater: the Update Ready dialog and its apply emit are gone from the main window');

// ---------------------------------------------------------------- AH
section('AH. v3.1.1: OpenBuilds outbound links removed (shipped set)');
const obUrl = /(https?:)?\/\/[^\s"'<>]*(openbuilds\.com|openbuildspartstore\.com|getfabber\.com)/;
ok(!obUrl.test(idx23), 'links: no OpenBuilds / partstore / fabber URL in the shipped server');
ok(!obUrl.test(html30), 'links: no OpenBuilds / partstore / fabber URL in the main window');
ok(!obUrl.test(main15), 'links: no OpenBuilds / partstore / fabber URL in main.js');
ok(!obUrl.test(minidro4), 'links: no OpenBuilds / partstore / fabber URL in the Mini DRO page');
const goneEvents = ['opencam', 'openbuilds', 'opendocs', 'openforum', 'lightburn', 'vectric', 'fabber', 'openbuildspartstore'];
ok(goneEvents.every(function(ev) { return html30.indexOf("emit('" + ev + "'") < 0; }), 'links: no frontend entry point emits a removed link event');
ok(goneEvents.every(function(ev) { return idx23.indexOf('socket.on("' + ev + '"') < 0; }), 'links: no server handler remains for a removed link event');
ok(idx23.indexOf('socket.on("carveco"') >= 0, 'links: the carveco handler (not an OpenBuilds link) survives untouched');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    sections_ad_ah + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.1.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V311COFFEE-OK')
