import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.1.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v311pause: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget the server + mini DRO sources: index-v25 -> index-v26,
# minidro-v3.html -> minidro-v4.html.
rep("'src', 'index-v25.js'", "'src', 'index-v26.js'", 2)
rep("section('X. Section 6.2: mini DRO (minidro-v3.html / index-v25 / app-index-v29)')",
    "section('X. Section 6.2: mini DRO (minidro-v4.html / index-v26 / app-index-v29)')")
rep("const minidro = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v3.html'), 'utf8');",
    "const minidro = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');")
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v25 / minidro-v3 / jog-v3 / app-index-v31)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v26 / minidro-v4 / jog-v3 / app-index-v31)')")
rep("const minidro2 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v3.html'), 'utf8');",
    "const minidro2 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');")
rep("const minidro3 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v3.html'), 'utf8');",
    "const minidro3 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');")

# The Dec 11 "no controls" assertions (sections X + AA) are reversed
# by Dennis's Dec 12 order: Pause + Resume are now required; Stop is
# still forbidden.
rep(r"""minidro.indexOf("emit('pause'") < 0 && minidro.indexOf("emit('stop'") < 0 && minidro.toLowerCase().indexOf('feed hold') < 0""",
    r"""minidro.indexOf("emit('pause', true)") >= 0 && minidro.indexOf("emit('resume', true)") >= 0 && minidro.indexOf("emit('stop'") < 0""")
rep(r"""'mini DRO: NO hold/resume/stop controls (Dennis\'s ruling)'""",
    r"""'mini DRO: Pause + Resume controls present (Dennis reversed the Dec 11 no-buttons ruling, Dec 12 2026); still NO stop control'""")
rep(r"""minidro2.indexOf("emit('pause'") < 0 && minidro2.indexOf("emit('stop'") < 0""",
    r"""minidro2.indexOf("emit('pause', true)") >= 0 && minidro2.indexOf("emit('resume', true)") >= 0 && minidro2.indexOf("emit('stop'") < 0""")
rep("'mini DRO v3: still NO hold/resume/stop controls'",
    "'mini DRO v4: Pause + Resume present; still NO stop control'")
rep("mini DRO v3:", "mini DRO v4:", 5)

# Section AB: the height fix grows for the button row (428 / 400).
rep("section('AB. v3.1.1: mini DRO height fix (index-v25 / minidro-v3)')",
    "section('AB. v3.1.1: mini DRO height fix (index-v26 / minidro-v4)')")
rep("SBL Mini DRO Bounds (index-v25, v3.1.1, Dec 12 2026)",
    "SBL Mini DRO Bounds (index-v26, v3.1.1, Dec 12 2026)", 2)
rep("'mini DRO bounds block markers present in index-v25'",
    "'mini DRO bounds block markers present in index-v26'")
rep("ok(MBM.DEFH === 372, 'mini DRO: the default height is 372 (was 316 in v3.1.0)');",
    "ok(MBM.DEFH === 428, 'mini DRO: the default height is 428 (372 in the first v3.1.1 build; +56 for the Pause/Resume row)');")
rep("ok(MBM.MINH === 344, 'mini DRO: the minimum height is 344 (was 220 in v3.1.0)');",
    "ok(MBM.MINH === 400, 'mini DRO: the minimum height is 400 (344 in the first v3.1.1 build)');")
rep("ok(mdb.width === 288 && mdb.height === 372 && mdb.x === undefined && mdb.y === undefined, 'mini DRO: no saved bounds = the 288x372 default, no position');",
    "ok(mdb.width === 288 && mdb.height === 428 && mdb.x === undefined && mdb.y === undefined, 'mini DRO: no saved bounds = the 288x428 default, no position');")
rep("ok(mdb.height === 372 && mdb.width === 300 && mdb.x === 10 && mdb.y === 20, 'mini DRO: a saved v3.0-era height (288) is raised to 372 -- width/x/y preserved exactly');",
    "ok(mdb.height === 428 && mdb.width === 300 && mdb.x === 10 && mdb.y === 20, 'mini DRO: a saved v3.0-era height (288) is raised to 428 -- width/x/y preserved exactly');")
rep("mdb = MBM.migrate({ width: 300, height: 343, x: 1, y: 2 });",
    "mdb = MBM.migrate({ width: 300, height: 399, x: 1, y: 2 });")
rep("ok(mdb.height === 372 && mdb.width === 300 && mdb.x === 1 && mdb.y === 2, 'mini DRO: a saved height just under the minimum (343) is raised to 372');",
    "ok(mdb.height === 428 && mdb.width === 300 && mdb.x === 1 && mdb.y === 2, 'mini DRO: a saved height just under the minimum (399) is raised to 428');")
rep("mdb = MBM.migrate({ width: 320, height: 344, x: 5, y: 6 });",
    "mdb = MBM.migrate({ width: 320, height: 400, x: 5, y: 6 });")
rep("ok(mdb.height === 344 && mdb.width === 320 && mdb.x === 5 && mdb.y === 6, 'mini DRO: a saved height at the minimum (344) is left untouched');",
    "ok(mdb.height === 400 && mdb.width === 320 && mdb.x === 5 && mdb.y === 6, 'mini DRO: a saved height at the minimum (400) is left untouched');")
rep("'mini DRO: showMiniDroWindow wires the 344 floor + the bounds migration'",
    "'mini DRO: showMiniDroWindow wires the 400 floor + the bounds migration'")

section_ac = r'''
// ---------------------------------------------------------------- AC
section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v26)');
const minidro4 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v4.html'), 'utf8');
ok(minidro4.indexOf('id="pauseBtn"') >= 0 && minidro4.indexOf('id="resumeBtn"') >= 0, 'mini DRO v4: Pause and Resume buttons exist');
ok(minidro4.indexOf("socket.emit('pause', true)") >= 0, "mini DRO v4: Pause emits ('pause', true) -- the main window Pause Job button's exact emit");
ok(minidro4.indexOf("socket.emit('resume', true)") >= 0, "mini DRO v4: Resume emits ('resume', true) -- the main window Resume Job button's exact emit");
ok(html30.indexOf("socket.emit('pause', true)") >= 0 && html30.indexOf("socket.emit('resume', true)") >= 0, 'main window: app-index-v31 carries the same two emits -- one shared pause/resume path');
ok(idx23.indexOf("socket.on('pause'") >= 0 && idx23.indexOf("socket.on('resume'") >= 0, "server: the 'pause' / 'resume' socket handlers both windows share exist in index-v26");
ok(minidro4.indexOf("emit('stop'") < 0 && minidro4.indexOf("emit('resumeLastJob'") < 0 && minidro4.indexOf('resumeInterruptedJob') < 0, 'mini DRO v4: NO stop emit and NO stopped-job resume-engine hooks -- pause/resume of a running job only');
const mdOptsAt = idx23.indexOf("title: 'SBL Mini DRO'");
ok(mdOptsAt >= 0 && idx23.substring(mdOptsAt - 200, mdOptsAt).indexOf('autoHideMenuBar: true') >= 0, 'server: the mini DRO window options carry autoHideMenuBar');
ok(idx23.indexOf('miniDroWindow.setMenu(null)') >= 0 && idx23.indexOf('miniDroWindow.setMenuBarVisibility(false)') >= 0, 'server: the mini DRO menu is removed outright (setMenu(null) + bar hidden) -- no File/Edit/View/Window/Help');
ok((idx23.match(/autoHideMenuBar: true/g) || []).length === 3, 'server: autoHideMenuBar count is 3 -- the two pre-existing windows plus the mini DRO (main windows untouched)');
// Button state rules, exercised against the real page script with a
// stubbed DOM + socket.
const mdBody = minidro4.split('<script>')[1].split('</script>')[0];
function mkMdEl() {
  return {
    textContent: '', className: '', value: '100', disabled: false, _h: {},
    addEventListener: function(ev, fn) { this._h[ev] = fn; }
  };
}
const mdEls = {};
const mdHandlers = {};
const mdEmitted = [];
const mdSocket = {
  on: function(ev, fn) { mdHandlers[ev] = fn; },
  emit: function(ev, arg) { mdEmitted.push([ev, arg]); }
};
const mdDocument = { getElementById: function(id) { if (!mdEls[id]) { mdEls[id] = mkMdEl(); } return mdEls[id]; } };
const mdWindow = { addEventListener: function() {} };
const mdLocalStorage = { getItem: function() { return 'mm'; } };
new Function('document', 'window', 'io', 'localStorage', mdBody)(mdDocument, mdWindow, function() { return mdSocket; }, mdLocalStorage);
function mdStatus(paused, connStatus, jobActive) {
  mdHandlers['status']({
    machine: { position: { work: { x: 1, y: 2, z: 3 } }, overrides: { feedOverride: 100 } },
    comms: { displayUnits: 'mm', paused: paused, connectionStatus: connStatus },
    job: jobActive ? { active: true, total: 100, percent: 10, etaMs: 60000 } : { active: false, total: 0, percent: 0, etaMs: null }
  });
}
mdStatus(false, 3, true);
ok(mdEls.pauseBtn.disabled === false && mdEls.pauseBtn.textContent === 'Pause' && mdEls.resumeBtn.disabled === true, 'mini DRO state: running + not paused = Pause live, Resume disabled');
mdStatus(true, 4, true);
ok(mdEls.pauseBtn.disabled === true && mdEls.pauseBtn.textContent === 'PAUSED' && mdEls.pauseBtn.className === 'paused' && mdEls.resumeBtn.disabled === false, 'mini DRO state: paused = Pause shows PAUSED (marked, disabled), Resume live');
mdStatus(false, 2, false);
ok(mdEls.pauseBtn.disabled === true && mdEls.resumeBtn.disabled === true, 'mini DRO state: no job running = neither button live');
mdEls.pauseBtn._h.click();
mdEls.resumeBtn._h.click();
ok(mdEmitted.length === 2 && mdEmitted[0][0] === 'pause' && mdEmitted[0][1] === true && mdEmitted[1][0] === 'resume' && mdEmitted[1][1] === true, "mini DRO clicks: Pause emits ('pause', true), Resume emits ('resume', true) -- the main window's exact events");

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_ac + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.1.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V311PAUSE-OK')
