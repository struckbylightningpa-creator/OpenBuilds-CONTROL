import pathlib, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
h = (root/'harness-v3.1.5.js').read_text(encoding='utf-8')

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        print(f'FAIL gen-harness-v315sync: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    h = h.replace(old, new)

# Retarget for the v3.1.5 sync amendment: main-v21 -> main-v22,
# app-index-v37 -> app-index-v38. Version stays 3.1.5.
rep("section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v37)')",
    "section('AA. v3.1: mini DRO progress + units mirror + minimize popup (index-v29 / minidro-v4 / jog-v3 / app-index-v38)')")
rep("'main window: app-index-v37 carries the same two emits -- one shared pause/resume path'",
    "'main window: app-index-v38 carries the same two emits -- one shared pause/resume path'")
rep("section('AD. v3.1.1: Buy Me a Coffee button (app-index-v37 / index-v29)')",
    "section('AD. v3.1.1: Buy Me a Coffee button (app-index-v38 / index-v29)')")
rep("section('AE. v3.1.1: Feedback button (app-index-v37 / index-v29)')",
    "section('AE. v3.1.1: Feedback button (app-index-v38 / index-v29)')")
rep("section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v37)')",
    "section('AG. v3.1.1: OpenBuilds auto-updater plumbing removed (index-v29 / app-index-v38)')")
rep("section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v37 / index-v29)')",
    "section('AI. v3.1.1: Visit SBL Designs button restored, repointed (app-index-v38 / index-v29)')")
rep("section('AJ. v3.1.2 + v3.1.5: thunder on the splash intro (main-v21 / index-v29 / sbl-thunder.wav)')",
    "section('AJ. v3.1.2 + v3.1.5: thunder on the splash intro (main-v22 / index-v29 / sbl-thunder.wav)')")
rep("'thunder: main-v21 loads the asset for the splash'",
    "'thunder: main-v22 loads the asset for the splash'")
rep("section('AM. v3.1.5: a REAL thunder recording, and the splash lasts as long as the thunder (main-v21 / sbl-thunder.wav)')",
    "section('AM. v3.1.5: a REAL thunder recording, and the splash lasts as long as the thunder (main-v22 / sbl-thunder.wav)')")
rep("'src', 'main-v21.js'", "'src', 'main-v22.js'")
rep("'app-index-v37.html'", "'app-index-v38.html'")
rep("'main-v21 window label stamped v3.1.5'", "'main-v22 window label stamped v3.1.5'")
rep("'app-index-v37 header/title stamped v3.1.5'", "'app-index-v38 header/title stamped v3.1.5'")

section_an = r'''
// ---------------------------------------------------------------- AN
section('AN. v3.1.5 sync: the lightning is SEEN at the moment the thunder CRACKS (main-v22 / app-index-v38)');
let crackIdx315 = -1;
for (let ti = 44; ti + 1 < thunderBuf.length; ti += 2) { if (Math.abs(thunderBuf.readInt16LE(ti)) >= 0.5 * thunderPeak) { crackIdx315 = (ti - 44) / 2; break; } }
const crackMs315 = crackIdx315 >= 0 ? crackIdx315 / 44.1 : -1;
const crackMatch315 = main15.match(/var SBL_THUNDER_CRACK_MS = (\d+);/);
ok(!!crackMatch315 && crackMs315 > 0 && Math.abs(parseInt(crackMatch315[1], 10) - crackMs315) <= 100, 'sync PAIRING: the flash offset in the code (' + (crackMatch315 ? crackMatch315[1] : '?') + ' ms) equals the measured crack onset in the shipped thunder (' + crackMs315.toFixed(0) + ' ms -- first sample at half the strike peak) within 100 ms');
ok(main15.indexOf('setTimeout(fireBoltFlash, SBL_THUNDER_CRACK_MS)') >= 0 && main15.indexOf('function fireBoltFlash()') >= 0, 'sync: the flash is scheduled from the crack offset when the thunder starts');
ok(html30.indexOf('id="sblboltflash"') >= 0, 'sync: the splash markup carries the lightning flash overlay');
ok(main15.indexOf("document.getElementById('sblboltflash')") >= 0 && main15.indexOf('clearTimeout(splashBoltTimer)') >= 0, 'sync: the flash drives the overlay, and dismissing the splash cancels a pending flash');

'''

rep("setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),",
    section_an + "setTimeout(function() {\n  ok(fs.readFileSync(stateFile, 'utf8') === payload(9),")

(root/'harness-v3.1.5.js').write_text(h, encoding='utf-8')
print('GEN-HARNESS-V315SYNC-OK')
