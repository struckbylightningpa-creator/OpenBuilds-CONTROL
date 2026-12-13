import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.1.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v312: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget the sources for v3.1.2: index-v28 -> index-v29,
# main-v17 -> main-v18, app-index-v33 -> app-index-v34,
# package-v3.1.1 -> package-v3.1.2. The Mini DRO bounds block
# markers inside the server source still literally read
# "index-v28" (patch-v312 did not rename them), so the BB/BE
# constants stay untouched.
rep("'src', 'index-v28.js'", "'src', 'index-v29.js'", 2)
rep("section('X. Section 6.2: mini DRO (minidro-v4.html / index-v28 / app-index-v29)')",
    "section('X. Section 6.2: mini DRO (minidro-v4.html / index-v29 / app-index-v29)')")
rep("'mini DRO bounds block markers present in index-v28'",
    "'mini DRO bounds block markers present in index-v29'")
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v28 / minidro-v4 / jog-v3 / app-index-v33)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v34)')")
rep("section('AB. v3.1.1: mini DRO height fix (index-v28 / minidro-v4)')",
    "section('AB. v3.1.1: mini DRO height fix (index-v29 / minidro-v4)')")
rep("section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v28)')",
    "section('AC. v3.1.1: mini DRO Pause + Resume + no menu bar (minidro-v4 / index-v29)')")
rep("'main window: app-index-v33 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v34 carries the same two emits -- one shared pause/resume path'")
rep("both windows share exist in index-v28",
    "both windows share exist in index-v29")
rep("section('AD. v3.1.1: Buy Me a Coffee button (app-index-v33 / index-v28)')",
    "section('AD. v3.1.1: Buy Me a Coffee button (app-index-v34 / index-v29)')")
rep("'coffee: the server handler exists in index-v28'",
    "'coffee: the server handler exists in index-v29'")
rep("section('AE. v3.1.1: Feedback button (app-index-v33 / index-v28)')",
    "section('AE. v3.1.1: Feedback button (app-index-v34 / index-v29)')")
rep("'feedback: the server handler exists in index-v28'",
    "'feedback: the server handler exists in index-v29'")
rep("section('AF. v3.1.1: SBL window + tray icons (index-v28)')",
    "section('AF. v3.1.1: SBL window + tray icons (index-v29)')")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v28 / app-index-v33)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v34)')")
rep("section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v33 / index-v28)')",
    "section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v34 / index-v29)')")
rep("'visit: the server handler exists in index-v28'",
    "'visit: the server handler exists in index-v29'")

# Section Y becomes the v3.1.2 stamp section.
rep("section('Y. v3.1.1 stamps — no stale labels')",
    "section('Y. v3.1.2 stamps — no stale labels')")
rep("'src', 'package-v3.1.1.json'", "'src', 'package-v3.1.2.json'")
rep("'src', 'main-v17.js'", "'src', 'main-v18.js'")
rep("'app-index-v33.html'", "'app-index-v34.html'")
rep("ok(pkg31.version === '3.1.1', 'package-v3.1.1.json reports version 3.1.1');",
    "ok(pkg31.version === '3.1.2', 'package-v3.1.2.json reports version 3.1.2');")
rep("""ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.1";') >= 0, 'main-v17 window label stamped v3.1.1');""",
    """ok(main15.indexOf('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.2";') >= 0, 'main-v18 window label stamped v3.1.2');""")
rep("ok(html30.indexOf('Struck By Lightning v3.1.1') >= 0 && html30.indexOf('build v3.1.1') >= 0, 'app-index-v33 header/title stamped v3.1.1');",
    "ok(html30.indexOf('Struck By Lightning v3.1.2') >= 0 && html30.indexOf('build v3.1.2') >= 0, 'app-index-v34 header/title stamped v3.1.2');")
rep("ok(html30.indexOf('Struck By Lightning v3.1.0') < 0 && html30.indexOf('build v3.1.0') < 0 && main15.indexOf('Struck By Lightning v3.1.0') < 0, 'no stale v3.1.0 user-visible labels (the v2.0.3 lesson)');",
    "ok(html30.indexOf('Struck By Lightning v3.1.1') < 0 && html30.indexOf('build v3.1.1') < 0 && main15.indexOf('Struck By Lightning v3.1.1') < 0, 'no stale v3.1.1 user-visible labels (the v2.0.3 lesson)');")

section_aj = r'''
// ---------------------------------------------------------------- AJ
section('AJ. v3.1.2: lightning crack on the splash intro (main-v18 / index-v29 / sbl-thunder.wav)');
const thunderPath = path.join(__dirname, 'src', 'sbl-thunder.wav');
ok(fs.existsSync(thunderPath), 'thunder: the sbl-thunder.wav asset exists in src/');
const thunderBuf = fs.existsSync(thunderPath) ? fs.readFileSync(thunderPath) : Buffer.alloc(0);
ok(thunderBuf.length > 40000 && thunderBuf.length < 1000000, 'thunder: the asset is lean (' + thunderBuf.length + ' bytes, under 1 MB)');
ok(thunderBuf.length >= 44 && thunderBuf.slice(0, 4).toString('latin1') === 'RIFF' && thunderBuf.slice(8, 12).toString('latin1') === 'WAVE', 'thunder: the asset is a genuine WAV (RIFF/WAVE header)');
const thunderRate = thunderBuf.length >= 44 ? thunderBuf.readUInt32LE(24) : 0;
const thunderByteRate = thunderBuf.length >= 44 ? thunderBuf.readUInt32LE(28) : 0;
const thunderData = thunderBuf.length >= 44 ? thunderBuf.readUInt32LE(40) : 0;
const thunderDur = thunderByteRate > 0 ? thunderData / thunderByteRate : 0;
ok(thunderRate === 44100 && thunderDur >= 1.0 && thunderDur <= 4.0, 'thunder: 44.1 kHz, strike-length duration (' + thunderDur.toFixed(2) + ' s)');
let thunderPeak = 0;
for (let ti = 44; ti + 1 < thunderBuf.length; ti += 2) { const tv = Math.abs(thunderBuf.readInt16LE(ti)); if (tv > thunderPeak) { thunderPeak = tv; } }
ok(thunderPeak >= 31000 && thunderPeak <= 32767, 'thunder: mastered HOT (peak ' + thunderPeak + ' of 32767 -- hit it hard, no clipping)');
ok(main15.indexOf("new Audio('/img/sbl-thunder.wav')") >= 0, 'thunder: main-v18 loads the asset for the splash');
ok(main15.indexOf('playSplashThunder();') >= 0, 'thunder: playback fires in the splash intro path');
ok(main15.indexOf('splashThunder.play()') >= 0, 'thunder: the play call exists');
ok(main15.indexOf('splashThunderPlayed = true;') >= 0 && main15.indexOf('if (splashThunderPlayed || !splashThunder)') >= 0, 'thunder: a played-flag enforces ONE-SHOT playback (no replay on later windows)');
ok(main15.indexOf('splashThunder.loop') < 0, 'thunder: no loop is set on the splash audio');
ok(main15.indexOf('thunderPromise.catch(function() {});') >= 0, 'thunder: a rejected play() promise is swallowed (failure guard)');
ok(main15.indexOf('splashThunder = null;') >= 0, 'thunder: a failed Audio construction degrades to null (failure guard)');
ok(main15.indexOf('splashThunder.pause()') >= 0, 'thunder: dismissing the splash stops the thunder tail');
ok(main15.indexOf('splashThunder.volume = 1.0;') >= 0, 'thunder: playback volume is full (hit it hard)');
ok(idx23.indexOf("autoplayPolicy: 'no-user-gesture-required'") >= 0, 'thunder: the jog window autoplayPolicy unlocks the splash sound (index-v29)');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_aj + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.2.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V312-OK')
