import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.0.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v31: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

rep("// harness-v3.0.js",
    "// harness-v3.1.js")
rep("const SRC = path.join(__dirname, 'src', 'index-v23.js');",
    "const SRC = path.join(__dirname, 'src', 'index-v24.js');")
rep("const idx23 = fs.readFileSync(path.join(__dirname, 'src', 'index-v23.js'), 'utf8');",
    "const idx23 = fs.readFileSync(path.join(__dirname, 'src', 'index-v24.js'), 'utf8');")
rep("section('X. Section 6.2: mini DRO (minidro-v1.html / index-v23 / app-index-v29)');",
    "section('X. Section 6.2: mini DRO (minidro-v2.html / index-v24 / app-index-v29)');")
rep("const minidro = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v1.html'), 'utf8');",
    "const minidro = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v2.html'), 'utf8');")

# Section Y becomes the v3.1.0 stamp checks.
rep("section('Y. v3.0.0 stamps",
    "section('Y. v3.1.0 stamps")
rep("const pkg30 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v3.0.json'), 'utf8'));",
    "const pkg31 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v3.1.json'), 'utf8'));\n"
    "const main15 = fs.readFileSync(path.join(__dirname, 'src', 'main-v15.js'), 'utf8');\n"
    "const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v30.html'), 'utf8');")
rep("ok(pkg30.version === '3.0.0', 'package-v3.0.json reports version 3.0.0');",
    "ok(pkg31.version === '3.1.0', 'package-v3.1.json reports version 3.1.0');")
rep("ok(main14.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.0.0\";') >= 0, 'main-v14 window label stamped v3.0.0');",
    "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.1.0\";') >= 0, 'main-v15 window label stamped v3.1.0');")
rep("ok(html29.indexOf('Struck By Lightning v3.0.0') >= 0 && html29.indexOf('build v3.0.0') >= 0, 'app-index-v29 header/title stamped v3.0.0');",
    "ok(html30.indexOf('Struck By Lightning v3.1.0') >= 0 && html30.indexOf('build v3.1.0') >= 0, 'app-index-v30 header/title stamped v3.1.0');")
rep("ok(html29.indexOf('Struck By Lightning v2.0') < 0 && html29.indexOf('build v2.0') < 0 && main14.indexOf('Struck By Lightning v2.0') < 0, 'no stale v2.0.x user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.0.0') < 0 && html30.indexOf('build v3.0.0') < 0 && main15.indexOf('Struck By Lightning v3.0.0') < 0, 'no stale v3.0.0 user-visible labels (the v2.0.3 lesson)');")

section_aa = r'''
// ---------------------------------------------------------------- AA
section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v24 / minidro-v2 / jog-v3 / app-index-v30)');
const JB = '// --- SBL Job Progress (index-v24, v3.1, Dec 12 2026) BEGIN ----------';
const JE = '// --- SBL Job Progress (index-v24, v3.1, Dec 12 2026) END ------------';
ok(idx23.indexOf(JB) >= 0 && idx23.indexOf(JE) > idx23.indexOf(JB), 'job progress block markers present in index-v24');
const jobBlock = idx23.substring(idx23.indexOf(JB), idx23.indexOf(JE) + JE.length);
const jobFn = new Function(jobBlock + '\nreturn { compute: sblJobProgressCompute };');
const JP = jobFn().compute;
let jp = JP(0, 0, false, 100000);
ok(jp.active === false && jp.percent === 0 && jp.etaMs === null, 'progress: no queue = inactive (dashes on the panel)');
jp = JP(500, 1000, false, 100000);
ok(jp.active === false, 'progress: no job clock = inactive even with a queue present');
jp = JP(0, 1000, 100000, 160000);
ok(jp.active === true && jp.percent === 0 && jp.etaMs === null && jp.elapsedMs === 60000, 'progress: started, nothing executed yet = 0% and no estimate');
jp = JP(250, 1000, 100000, 160000);
ok(jp.active === true && jp.percent === 25 && jp.elapsedMs === 60000 && jp.etaMs === 180000, 'progress: 25% at 60s elapsed = 180s left (pace math)');
jp = JP(1000, 1000, 100000, 460000);
ok(jp.percent === 100 && jp.etaMs === 0, 'progress: fully executed = 100%, nothing left');
jp = JP(1500, 1000, 100000, 460000);
ok(jp.executed === 1000 && jp.percent === 100, 'progress: an over-run pointer is clamped to the total');
ok(idx23.indexOf('sblRefreshJobProgress();') >= 0 && idx23.indexOf('status.job = sblJobProgressCompute') >= 0, 'server: the update loop refreshes status.job from the executed pointer + queue total + job clock');
ok(idx23.indexOf('displayUnits: "mm"') >= 0 && idx23.indexOf("socket.on('setDisplayUnits'") >= 0 && idx23.indexOf("units === 'in' || units === 'mm'") >= 0, 'server: displayUnits broadcast field + validated setDisplayUnits handler');
ok(idx23.indexOf("jogWindow.on('minimize'") >= 0 && idx23.indexOf('showMiniDroWindow();') >= 0, 'server: minimizing the main window pops the Mini DRO up');
const jog3 = fs.readFileSync(path.join(__dirname, 'src', 'jog-v3.js'), 'utf8');
ok(jog3.indexOf("socket.emit('setDisplayUnits', unit)") >= 0, 'jog-v3: the frontend reports its units choice to the server');
ok((jog3.match(/sblReportDisplayUnits\(\);/g) || []).length >= 3, 'jog-v3: mmMode + inMode + the connect re-sync all report the units');
const minidro2 = fs.readFileSync(path.join(__dirname, 'src', 'minidro-v2.html'), 'utf8');
ok(minidro2.indexOf('comms.displayUnits') >= 0 && minidro2.indexOf('data.machine.units') < 0, 'mini DRO v2: units come from comms.displayUnits -- the nonexistent machine.units read (the mm defect) is gone');
ok(minidro2.indexOf('id="jobLine"') >= 0 && minidro2.indexOf('jobPct') >= 0 && minidro2.indexOf('jobEta') >= 0, 'mini DRO v2: the job progress line exists under the axes');
ok(minidro2.indexOf("'--%'") >= 0 && minidro2.indexOf("'-- left'") >= 0, 'mini DRO v2: the idle state shows dashes, never stale numbers');
ok(minidro2.indexOf('fmtEta') >= 0 && minidro2.indexOf("'~' + h") >= 0, 'mini DRO v2: time left renders as a "~" pace estimate');
ok(minidro2.indexOf("emit('pause'") < 0 && minidro2.indexOf("emit('stop'") < 0, 'mini DRO v2: still NO hold/resume/stop controls');
ok(html30.indexOf('Mini Digital<br>Readout') >= 0 && html30.indexOf('Mini<br>DRO') < 0, 'ribbon: the button reads "Mini Digital Readout" in full, no DRO abbreviation');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_aa + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V31-OK')
