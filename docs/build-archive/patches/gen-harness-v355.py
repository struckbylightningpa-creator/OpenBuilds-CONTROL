#!/usr/bin/env python3
# gen-harness-v355.py -- generate harness-v3.5.5.js from
# harness-v3.5.4.js: retarget the current-build reads to the
# v3.5.5 files (surfacing-v41, websocket-v23, main-v47,
# app-index-v63, package-v3.5.5), flip the ONE deliberate
# behavior change in BL (a press on the minimize button can
# now start a drag -- v3.4.1's assertion inverted by the
# v3.5.5 fix), and append section BR: the three gates
# (websocket-v23), the per-box Set (surfacing-v41), and the
# drag-is-not-minimize proof (main-v47). BQ's frozen v39/v40
# pair and the T/U/AS historical websocket-v21 fixtures stay
# except AS, which now extracts the lock from the shipped
# websocket-v23 (the lock code is byte-identical there; BR
# proves it).
import pathlib
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = pathlib.Path(__file__).resolve().parent
src = (ROOT / "harness-v3.5.4.js").read_text(encoding="utf-8")


def rep(text, old, new, count=1):
    found = text.count(old)
    if found != count:
        raise SystemExit("anchor count %d (expected %d) for: %r" % (found, count, old[:90]))
    return text.replace(old, new)


# ---- Y / stamps -------------------------------------------------------------
src = rep(src, "const pkg31 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v3.5.4.json'), 'utf8'));",
          "const pkg31 = JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'package-v3.5.5.json'), 'utf8'));")
src = rep(src, "ok(pkg31.version === '3.5.4', 'package-v3.5.4.json reports version 3.5.4');",
          "ok(pkg31.version === '3.5.5', 'package-v3.5.5.json reports version 3.5.5');")
src = rep(src, "const main15 = fs.readFileSync(path.join(__dirname, 'src', 'main-v46.js'), 'utf8');",
          "const main15 = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');")
src = rep(src, "ok(main15.indexOf('var SBL_BUILD_LABEL = \"SBL Mission Control v3.5.4\";') >= 0, 'main-v46 window label stamped v3.5.4 (SBL Mission Control -- item H)');",
          "ok(main15.indexOf('var SBL_BUILD_LABEL = \"SBL Mission Control v3.5.5\";') >= 0, 'main-v47 window label stamped v3.5.5 (SBL Mission Control -- item H)');")
src = rep(src, "const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v62.html'), 'utf8');",
          "const html30 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');")
src = rep(src, "ok(html30.indexOf('SBL Mission Control v3.5.4') >= 0 && html30.indexOf('build v3.5.4') >= 0, 'app-index-v62 header/title stamped v3.5.4 (SBL Mission Control -- item H)');",
          "ok(html30.indexOf('SBL Mission Control v3.5.5') >= 0 && html30.indexOf('build v3.5.5') >= 0, 'app-index-v63 header/title stamped v3.5.5 (SBL Mission Control -- item H)');")
src = rep(src, "const html31 = fs.readFileSync(path.join(__dirname, 'app-index-v62.html'), 'utf8');",
          "const html31 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');")

# ---- surfacing current reads -> v41 ------------------------------------------
for var in ["surf19", "surf20", "surf21", "surf22", "surf23", "surf24", "biSurf34", "bjSurf35", "bmSurf", "bnSurf"]:
    src = rep(src, "const %s = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v40.js'), 'utf8');" % var,
              "const %s = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');" % var)
src = rep(src, "const bjHtml55 = fs.readFileSync(path.join(__dirname, 'app-index-v62.html'), 'utf8');",
          "const bjHtml55 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');")
src = rep(src, "const bkHtml56 = fs.readFileSync(path.join(__dirname, 'app-index-v62.html'), 'utf8');",
          "const bkHtml56 = fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8');")

# ---- main current reads -> v47 ------------------------------------------------
for var in ["bjMain39", "bkMain40", "blMain41", "bmMain"]:
    src = rep(src, "const %s = fs.readFileSync(path.join(__dirname, 'src', 'main-v46.js'), 'utf8');" % var,
              "const %s = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');" % var)

# ---- BH: base label map + the v63 structure chain ------------------------------
src = rep(src, "const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('SBL Mission Control v3.5.4').split('OpenBuilds CONTROL Devtools').join('SBL Mission Control Devtools');",
          "const bhMainBase = bhMain36.split('Struck By Lightning v3.2.0').join('SBL Mission Control v3.5.5').split('OpenBuilds CONTROL Devtools').join('SBL Mission Control Devtools');")
src = rep(src, ".split('v3.5.4').join('v3.5.0').split('> Keyboard Shortcuts</a>')",
          ".split('v3.5.4').join('v3.5.0').split('v3.5.5').join('v3.5.0').split('> Keyboard Shortcuts</a>')")
src = rep(src, "'v3.5.4 structure: app-index-v62 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v62 = v61 with the two v3.5.4 stamps ONLY",
          "'v3.5.5 structure: app-index-v63 differs from v52 by the version stamps and the SBL Mission Control rename ONLY (v63 = v62 with the two v3.5.5 stamps ONLY")

# ---- AS: extract the lock from the shipped websocket-v23 -----------------------
src = rep(src, "(websocket-v21 / app-index-v57 / jog-v4)", "(websocket-v23 / app-index-v57 / jog-v4)")
src = rep(src, "const ws21 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v21.js'), 'utf8');",
          "const ws21 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v23.js'), 'utf8');")
src = rep(src, "the unlock action exist in websocket-v21'", "the unlock action exist in websocket-v23'")
src = rep(src, "extracted from the real websocket-v21 source'", "extracted from the real websocket-v23 source'")

# ---- BM: ship map, package key, label, websocket-v23 scope ----------------------
src = rep(src, "const bmShip = { 'main-v46.js': bmMain, 'surfacing-v40.js': bmSurf, 'app-index-v62.html': fs.readFileSync(path.join(__dirname, 'app-index-v62.html'), 'utf8'), 'package-v3.5.4.json': fs.readFileSync(path.join(__dirname, 'src', 'package-v3.5.4.json'), 'utf8'), 'index-v33.js': bmIdx33, 'sbl-updater-v2.js': bmUpd2, 'update-v2.html': bmUpg2, 'websocket-v22.js': bmWs22 };",
          "const bmShip = { 'main-v47.js': bmMain, 'surfacing-v41.js': bmSurf, 'app-index-v63.html': fs.readFileSync(path.join(__dirname, 'app-index-v63.html'), 'utf8'), 'package-v3.5.5.json': fs.readFileSync(path.join(__dirname, 'src', 'package-v3.5.5.json'), 'utf8'), 'index-v33.js': bmIdx33, 'sbl-updater-v2.js': bmUpd2, 'update-v2.html': bmUpg2, 'websocket-v23.js': bmWs23 };")
src = rep(src, "const bmPkg = JSON.parse(bmShip['package-v3.5.4.json']);",
          "const bmPkg = JSON.parse(bmShip['package-v3.5.5.json']);")
src = rep(src, "ok(bmMain.indexOf('var SBL_BUILD_LABEL = \"SBL Mission Control v3.5.4\";') >= 0",
          "ok(bmMain.indexOf('var SBL_BUILD_LABEL = \"SBL Mission Control v3.5.5\";') >= 0")
src = rep(src, "ok(bmShip['app-index-v62.html'].indexOf('<title>SBL Mission Control</title>') >= 0, 'BM-H: the page title (the window title source) reads SBL Mission Control');",
          "ok(bmShip['app-index-v63.html'].indexOf('<title>SBL Mission Control</title>') >= 0, 'BM-H: the page title (the window title source) reads SBL Mission Control');")
src = rep(src, "ok(bmDiffLines(bmWs21, bmWs22).count === 1 && bmWs22.indexOf('SBL Mission Control probably quit or crashed') >= 0, 'BM-H: the websocket client differs in exactly its 1 name line');",
          """ok(bmDiffLines(bmWs21, bmWs22).count === 1 && bmWs22.indexOf('SBL Mission Control probably quit or crashed') >= 0, 'BM-H: the websocket client differs in exactly its 1 name line');
const bmWs23 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v23.js'), 'utf8');
const bmGateB = '// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) BEGIN ---';
const bmGateE = '// --- SBL Three gates (websocket-v23, v3.5.5, Dec 13 2026) END -----';
const bmGateBlock = bmWs23.substring(bmWs23.indexOf(bmGateB), bmWs23.indexOf(bmGateE) + bmGateE.length);
ok(bmGateBlock.length > 400 && bmWs23.split(bmGateBlock).join('').split('\\n').filter(function(l) { return l.indexOf('the three gates render with the lock') < 0 && l !== ''; }).join('\\n') === bmWs22.split('\\n').filter(function(l) { return l !== ''; }).join('\\n'), 'BM scope: websocket-v23 is v22 plus the three-gates block and its two render calls ONLY -- the v3.1.9 startup lock is byte-identical (blank lines aside)');""")

# ---- BL: the ONE deliberate behavior flip ---------------------------------------
src = rep(src, "ok(blW.api.dragState() === null, 'minimize + drag: a press on the minimize button never starts a drag');",
          "ok(blW.api.dragState() !== null && blW.api.dragState().el === blA.dlg, 'minimize + drag (v3.5.5, FLIPPED from v3.4.1): a press on the minimize button now STARTS a drag like the rest of the title bar -- Dennis\\'s drag-minimize report; an unmoved press still clicks through (BR proves both halves)');")

# ---- BH: the SECOND deliberate behavior flip (the drag-resize pin) -------------
src = rep(src, "ok(!('width' in bhDlg.style) && !('height' in bhDlg.style), 'drag: width/height are never written -- the fit-content sizing is untouched');",
          "ok(bhDlg.style.width === '480px' && bhDlg.style.height === '300px', 'drag (v3.5.5, FLIPPED from v3.2.1): a drag now WRITES width/height once at drag start -- pinned to the size the dialog already has (480x300 here), so the px left/top rewrite can never collapse a CSS-sized dialog (the 17-37-50 video resize, ~1:02 in)');")

# ---- mkBjSim: extract + expose the per-box Set ----------------------------------
src = rep(src, "'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore'];",
          "'surfSlabLoopPanelHtml', 'surfSlabLoopDroShow', 'surfSlabLoopDroRestore', 'surfSlabBoxSet', 'surfSlabBoxValue', 'surfSlabBoxPanelHtml', 'surfSlabPointNames'];", count=3)

# ---- BJ: the review-grid header assertion follows Dennis's newest word --------
# (v3.5.0's "columns headed Z1-Z6" is superseded by the 17-37-50 video:
# corner columns now name all three readings; BS proves the new headers.)
src = rep(src, "ok(['Z1', 'Z2', 'Z3', 'Z4', 'Z5', 'Z6'].every(function(z) { return bjRows.indexOf('<b>' + z + '</b>') >= 0; }), 'video item 1: the review grid heads its six point columns Z1-Z6');",
          "ok(['X1 · Y1 · Z1', 'Z2', 'X4 · Y4 · Z3', 'X3 · Y3 · Z4', 'Z5', 'X2 · Y2 · Z6'].every(function(z) { return bjRows.indexOf('<b>' + z + '</b>') >= 0; }), 'video item 1 (v3.5.5, superseded by the 17-37-50 video): the review grid heads its point columns with each point own readings, named by surfSlabCornerOf -- under this grain-Y grid point 3 sits at the front-right (corner 4) and point 6 at the back-left (corner 2); under grain-X (BS) they read X2 Y2 Z3 and X4 Y4 Z6, as dictated');")

# ---- keyboard current reads -> v4, BD sim gains the point-names helper --------
src = rep(src, "const boKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v3.js'), 'utf8');",
          "const boKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v4.js'), 'utf8');")
src = rep(src, "const bpKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v3.js'), 'utf8');",
          "const bpKb = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v4.js'), 'utf8');")
src = rep(src, "const bbNames = baNames.concat(['surfMeasureTypeHeight']);",
          "const bbNames = baNames.concat(['surfMeasureTypeHeight', 'surfSlabPointNames']);")
src = rep(src, "loopPanel: surfSlabLoopPanelHtml, pointTarget:",
          "loopPanel: surfSlabLoopPanelHtml, boxSet: (typeof surfSlabBoxSet === \"function\") ? surfSlabBoxSet : null, boxPanel: (typeof surfSlabBoxPanelHtml === \"function\") ? surfSlabBoxPanelHtml : null, pointTarget:")

# ---- append section BR -----------------------------------------------------------
BR_SECTION = r'''
// ---------------------------------------------------------------- BR
section('BR. v3.5.5: THE THREE GATES FIRST (websocket-v23: grayed out until Connect; while the v3.1.9 lock is engaged the Unlock & Home banner button is the only live action; the whole program live only after homing completes; the stop never gated), EVERY BOX ITS OWN SET (surfacing-v41: fourteen readings, fourteen Set buttons, each capturing the live coordinate into its own box only; failures visible, never silent; box sets == walk sets), and DRAG IS NOT MINIMIZE OR RESIZE (main-v47: a moved press is a drag and its click is swallowed; the minimize button drags like the title; an unmoved press still minimizes; a drag pins the size the dialog had when the drag began -- position is the only thing a drag can change)');
// ---- BR-G: the three gates, on the real lock + gate code ----
const brWs23 = fs.readFileSync(path.join(__dirname, 'src', 'websocket-v23.js'), 'utf8');
const brGateVarAt = brWs23.indexOf('var SBL_GATE_SELECTORS');
const brGateVar = brWs23.substring(brGateVarAt, brWs23.indexOf(';', brGateVarAt) + 1);
ok(brGateVar.indexOf('.ribbon-button') >= 0 && brGateVar.indexOf('#command') >= 0 && brGateVar.indexOf('#connectBtn') < 0 && brGateVar.indexOf('#disconnectBtn') < 0 && brGateVar.indexOf('#stopBtn') < 0, 'gate: the gated set is the program action controls -- Connect, Disconnect and Stop are NOT in it');
function brGateWorld() {
  const sent = []; const homes = { n: 0 }; const els = {};
  const docStub = { getElementById: function(id) { if (!els[id]) { els[id] = { style: {}, textContent: '', disabled: false, className: '' }; } return els[id]; } };
  const buckets = {}; const gatedList = [];
  function bucket(sel) { if (!buckets[sel]) { buckets[sel] = { disabled: null, classes: {}, css: {} }; } return buckets[sel]; }
  const jqStub = function(sel) {
    if (sel === '.sbl-gate-off') {
      return {
        removeAttr: function(k) { gatedList.slice().forEach(function(s) { if (k === 'disabled') { buckets[s].disabled = false; } }); return this; },
        removeClass: function(c) { gatedList.slice().forEach(function(s) { delete buckets[s].classes[c]; }); gatedList.length = 0; return this; },
        css: function(k, v) { gatedList.slice().forEach(function(s) { buckets[s].css[k] = v; }); return this; },
        attr: function() { return this; }, addClass: function() { return this; }
      };
    }
    const b = bucket(sel);
    return {
      attr: function(k, v) { if (typeof v !== 'undefined' && k === 'disabled') { b.disabled = v; } return this; },
      removeAttr: function(k) { if (k === 'disabled') { b.disabled = false; } return this; },
      addClass: function(c) { b.classes[c] = true; if (c === 'sbl-gate-off' && gatedList.indexOf(sel) < 0) { gatedList.push(sel); } return this; },
      removeClass: function(c) { delete b.classes[c]; return this; },
      css: function(k, v) { b.css[k] = v; return this; }
    };
  };
  let fakeNow = 1000000;
  const dateStub = { now: function() { return fakeNow; } };
  const gateSrc = asStateSrc + '\n' + ['var SBL_LOCK_UNLOCK_TIMEOUT_MS = 4000;', 'var SBL_LOCK_HOMING_TIMEOUT_MS = 180000;', 'var SBL_LOCK_NOHOME_GRACE_MS = 6000;'].join('\n') + '\n' + brGateVar + '\n' + asNames.concat(['sblGateState', 'sblGateRender']).map(wsFnSrc).join('\n');
  const factory = new Function('document', '$', 'sendGcode', 'home', 'Date',
    gateSrc + '\nreturn { onStatus: sblLockOnStatus, unlock: sblLockUnlock, lock: function() { return sblLock; }, gate: sblGateState };');
  const api = factory(docStub, jqStub, function(g) { sent.push(g); }, function() { homes.n++; }, dateStub);
  return { api: api, sent: sent, homes: homes, els: els, buckets: buckets };
}
function brTick(G, prevCs, cs, run) {
  global.laststatus = (prevCs === null) ? undefined : { comms: { connectionStatus: prevCs, runStatus: '' } };
  G.api.onStatus({ comms: { connectionStatus: cs, runStatus: run } });
}
const BR_GATE_SEL = '.ribbon-button, .ribbon-icon-button, .jogbtn, .macrobtn, #command';
const brG = brGateWorld();
brTick(brG, null, 0, '');
ok(brG.api.gate() === 'preconnect' && brG.buckets[BR_GATE_SEL] && brG.buckets[BR_GATE_SEL].disabled === true, 'gate 1 (before Connect): every action control is disabled -- nothing in the program looks live that cannot work');
ok(brG.buckets['#stopBtn'].disabled !== true && !brG.buckets['#connectBtn'] && !brG.buckets['#disconnectBtn'] && !brG.buckets['#sblLockBtn'], 'gate 1: the gate never touches Connect, Disconnect or the banner button -- and the stop button is never disabled');
brTick(brG, 0, 5, 'Alarm');
ok(brG.api.gate() === 'locked' && brG.buckets[BR_GATE_SEL].disabled === true && brG.els.sblLockBtn.disabled === false, 'gate 2 (connected, in Alarm): everything stays grayed out except the banner Unlock & Home button, which is live');
brG.api.unlock();
ok(brG.sent.length === 1 && brG.sent[0] === '$X', 'gate 2: Unlock & Home sends $X first -- the v3.1.9 flow he ruled on, unchanged');
brTick(brG, 5, 2, 'Idle');
ok(brG.homes.n === 1 && brG.api.gate() === 'locked' && brG.buckets[BR_GATE_SEL].disabled === true, 'gate 2 to 3: the alarm clears and $H fires AUTOMATICALLY (home called exactly once) -- the program stays grayed while homing runs');
brTick(brG, 2, 2, 'Home');
brTick(brG, 2, 2, 'Idle');
ok(brG.api.gate() === 'free' && brG.buckets[BR_GATE_SEL].disabled === false, 'gate 3 (homing complete, back at Idle): the lock releases and the whole program comes live -- the gate removes exactly its own disables');
brTick(brG, 2, 5, 'Alarm');
ok(brG.api.gate() === 'locked' && brG.buckets[BR_GATE_SEL].disabled === true && brG.buckets['#stopBtn'].disabled !== true, 'mid-session alarm: the gray-out returns -- and the stop is STILL never disabled');
delete global.laststatus;
// ---- BR-S: every box its own Set ----
const brSurf41 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v41.js'), 'utf8');
const brSurf40 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v40.js'), 'utf8');
const BR_BOX_B = '// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) BEGIN ---';
const BR_BOX_E = '// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) END -----';
const brBoxBlock = brSurf41.substring(brSurf41.indexOf(BR_BOX_B), brSurf41.indexOf(BR_BOX_E) + BR_BOX_E.length);
ok(brBoxBlock.length > 1500 && brBoxBlock.indexOf('function surfSlabBoxSet(') >= 0 && brBoxBlock.indexOf('function surfSlabBoxPanelHtml(') >= 0, 'box set: the per-box Set block is present in surfacing-v41');
const brSurf41Stripped = brSurf41.split(brBoxBlock + '\n\n').join('').split('\n').filter(function(l) { return l.indexOf('surfSlabBoxPanelHtml') < 0 && l.indexOf('surfStartupLocked == "function"') < 0; }).join('\n').split(' : (i2 < 3 ? [0, 0.5, 1][i2 % 3] : [1, 0.5, 0][i2 % 3]); // SBL v3.5.5 video fix: fallback mirrors the end-B flip -- Z4 back-right, Z6 front-right, always').join(' : [0, 0.5, 1][i2 % 3];').split("surfSlabAddCircleZ()'>Set</button>").join("surfSlabAddCircleZ()'>Add</button>").split('beside its red circle, then Set.').join('beside its red circle, then Add.').split('<b>" + ((typeof surfSlabPointNames == "function") ? surfSlabPointNames(h) : ("Z" + (h + 1))) + "</b></td>"; // SBL v3.5.5 video fix: the column names the readings of the point (X1 - Y1 - Z1)').join('<b>Z" + (h + 1) + "</b></td>";');
ok(brSurf41Stripped.split('\n').slice(2).join('\n') === brSurf40, 'box scope: surfacing-v41 is v40 plus the two header lines, the per-box block, one render line, one guard line and the named video-fix lines ONLY (the two diagram fallbacks, the circle-Z Set button and its message, the review-grid column header) -- the locked corner spec and all cutting math are byte-identical');
const BR_LABELS = ['Y1', 'X1', 'Z1', 'Z2', 'Z3', 'X2', 'Y2', 'Y3', 'X3', 'Z4', 'Z5', 'X4', 'Y4', 'Z6'];
const brP = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brP);
const brPanel0 = brP.api.boxPanel();
let brOrderOk = brPanel0.indexOf('Set any reading on its own') >= 0;
let brLastIx = -1;
BR_LABELS.forEach(function(lab) { const ix = brPanel0.indexOf('surfSlabBoxSet("' + lab + '")'); if (ix < 0 || ix < brLastIx) { brOrderOk = false; } brLastIx = ix; });
ok(brOrderOk, 'box panel: all fourteen readings render in the walk order, each with its OWN Set button');
ok((brPanel0.match(/not set/g) || []).length === 14, 'box panel: before any set, every reading honestly shows not set');
const BR_POS = { Y1: [-12.7, -12.7, 50.8], X1: [-12.7, -12.7, 50.8], Z1: [-12.7, -12.7, 50.8], Z2: [-12.7, 247.65, 48], Z3: [-12.7, 508, 50.8], X2: [-12.7, 508, 50.8], Y2: [-12.7, 508, 50.8], Y3: [508, 508, 50.8], X3: [508, 508, 50.8], Z4: [508, 508, 50.8], Z5: [508, 247.65, 48], X4: [508, -12.7, 50.8], Y4: [508, -12.7, 50.8], Z6: [508, -12.7, 50.8] };
const brB = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brB);
brB.setPos(-12.7, -12.7, 50.8);
brB.api.boxSet('Y1');
ok(brB.api.cornerEdits()[0] && brB.api.cornerEdits()[0].y === -12.7 && typeof brB.api.cornerEdits()[0].x === 'undefined' && brB.api.points().length === 0, 'box set: Y1 captured the live Y into corner 1 Y box ONLY -- no X, no point, nothing else moved');
ok(brB.api.loopStep() === 0 && brB.slabMsg().indexOf('was NOT set') < 0, 'box set: the walk is untouched (never started, never advanced) and the set spoke its success');
['Y1', 'X1', 'Z1', 'Z2', 'X2', 'Y2', 'Z3', 'Y3', 'X3', 'Z4', 'Z5', 'X4', 'Y4', 'Z6'].forEach(function(lab) { const p = BR_POS[lab]; brB.setPos(p[0], p[1], p[2]); brB.api.boxSet(lab); });
ok(brB.api.points().length === 6, 'box set: the full fourteen, set box by box (each corner\'s X/Y before its Z, middles in point order), land all six points');
ok((brB.api.boxPanel().match(/not set/g) || []).length === 0, 'box panel: after the fourteen sets, no reading shows not set');
const brW = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brW);
brW.api.loopStart();
BR_LABELS.forEach(function(lab) { const p = BR_POS[lab]; brW.setPos(p[0], p[1], p[2]); brW.api.loopSet(); });
ok(brW.api.loopStep() === 15 && brW.api.points().length === 6, 'walk (control): the same fourteen readings through the walk land all six points and finish the loop');
ok(JSON.stringify(brB.api.points()) === JSON.stringify(brW.api.points()) && JSON.stringify(brB.api.cornerEdits()) === JSON.stringify(brW.api.cornerEdits()), 'box set == walk set: identical points and corner edits -- the same job either way');
const brF = mkBjSim(brSurf41, {}, false);
bjSetupGuide(brF);
brF.setPos(-12.7, 508, 50.8);
brF.api.boxSet('Z3');
ok(brF.api.points().length === 0 && brF.slabMsg().indexOf('was NOT set') >= 0, 'box set failure (height before its corner): NOT set, said out loud on the wizard -- never silent');
brF.setConn(0);
brF.api.boxSet('X1');
ok(Object.keys(brF.api.cornerEdits()).length === 0 && brF.slabMsg().indexOf('was NOT set') >= 0, 'box set failure (not connected): NOT set, said out loud, nothing stored');
brF.setConn(2);
brF.setPos(NaN, 0, 0);
brF.api.boxSet('X1');
ok(Object.keys(brF.api.cornerEdits()).length === 0 && brF.slabMsg().indexOf('was NOT set') >= 0, 'box set failure (no live reading): NOT set, said out loud, nothing stored');
ok(brBoxBlock.indexOf('surfJogContinuousOn') >= 0 && brBoxBlock.indexOf('surfJogSetContinuous("slab", false)') >= 0, 'box set: the continuous-jog force-off rides in the box Set, mirrored from the walk');
// ---- BR-D: drag is not minimize ----
const brMain47 = fs.readFileSync(path.join(__dirname, 'src', 'main-v47.js'), 'utf8');
const brDragB = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) BEGIN ----';
const brDragE = '// --- SBL Draggable dialogs (main-v37, v3.2.1, Dec 13 2026) END ------';
const brMinB = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) BEGIN ---';
const brMinE = '// --- SBL Minimizable dialogs (main-v41, v3.4.1, Dec 13 2026) END -----';
const brDragBlock = brMain47.substring(brMain47.indexOf(brDragB), brMain47.indexOf(brDragE) + brDragE.length);
const brMinBlock = brMain47.substring(brMain47.indexOf(brMinB), brMain47.indexOf(brMinE) + brMinE.length);
ok(brDragBlock.indexOf('function sblDragSwallowClick(') >= 0 && brDragBlock.indexOf("addEventListener('click', sblDragSwallowClick, true)") >= 0, 'drag guard: the capture-phase click swallow is registered in the drag block');
function brMinWorld() {
  const listeners = {};
  const doc = {
    __dialogs: [],
    addEventListener: function(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    createElement: function(tag) { return blMakeEl(tag, []); },
    head: blMakeEl('head', []),
    documentElement: blMakeEl('html', []),
    body: blMakeEl('body', []),
    querySelectorAll: function(sel) { return sel === '.dialog' ? doc.__dialogs.slice() : []; },
    getElementById: function() { return null; }
  };
  const factory = new Function('document', 'window',
    brDragBlock + '\n' + brMinBlock + '\nreturn { dragDown: sblDragOnDown, dragMove: sblDragOnMove, dragUp: sblDragOnUp, pressDown: sblDragPressDown, pressUp: sblDragPressUp, swallow: sblDragSwallowClick, dragState: function() { return sblDrag; }, minSet: sblMinSet, decorate: sblMinDecorate, docked: function() { return sblDockedDialogs.slice(); } };');
  const api = factory(doc, { innerWidth: 1920, innerHeight: 1080 });
  return { api: api, doc: doc };
}
function brEv(x, y) { const ev = { clientX: x, clientY: y, stopped: false, prevented: false, stopPropagation: function() { ev.stopped = true; }, stopImmediatePropagation: function() { ev.stopped = true; }, preventDefault: function() { ev.prevented = true; } }; return ev; }
const brDW = brMinWorld();
const brDA = blMakeDialog(brDW, 'Wizard');
brDW.api.decorate(brDA.dlg);
brDW.api.pressDown(brEv(130, 95));
brDW.api.dragDown({ target: brDA.title, button: 0, clientX: 130, clientY: 95, preventDefault: function() {} });
brDW.api.dragMove({ clientX: 330, clientY: 195, preventDefault: function() {} });
brDW.api.pressUp(brEv(330, 195));
const brClick1 = brEv(330, 195);
brDW.api.swallow(brClick1);
brDW.api.dragUp();
ok(brDA.dlg.style.left === '320px' && brDA.dlg.style.top === '190px', 'drag: a title drag MOVES the dialog to the drop point (120,90 -> 320,190)');
ok(brDA.dlg.style.width === '560px' && brDA.dlg.style.height === '200px', 'drag (the video resize, ~1:02 in -- "not supposed to resize when I move it"): the drag PINNED the size the dialog had when the drag began (560x200 in this world) -- the px left/top rewrite can no longer collapse a CSS-sized dialog');
ok(!brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 0 && brClick1.stopped === true, 'drag: the moved press changed NOTHING about minimize state -- and its trailing click was swallowed, so no click handler anywhere can act on it');
const brBtn = brDA.dlg.__sblMinBtn;
brDW.api.pressDown(brEv(400, 95));
brDW.api.dragDown({ target: brBtn, button: 0, clientX: 400, clientY: 95, preventDefault: function() {} });
ok(brDW.api.dragState() !== null && brDW.api.dragState().el === brDA.dlg, 'drag (the reported bug): a press ON the minimize button now starts the drag instead of arming a minimize');
brDW.api.dragMove({ clientX: 550, clientY: 155, preventDefault: function() {} });
brDW.api.pressUp(brEv(550, 155));
const brClick2 = brEv(550, 155);
brDW.api.swallow(brClick2);
brDW.api.dragUp();
ok(brClick2.stopped === true && !brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 0, 'drag (the reported bug): pulling the dialog by its minimize button moves it and does NOT minimize it -- the moved click never reaches the button');
ok(brDA.dlg.style.left === '470px' && brDA.dlg.style.top === '250px' && brDA.dlg.style.width === '560px' && brDA.dlg.style.height === '200px', 'drag (the video resize, second drag): the dialog sits at the second drop point (470,250) at the SAME pinned size -- two drags, zero resize');
brDW.api.pressDown(brEv(500, 100));
brDW.api.dragDown({ target: brBtn, button: 0, clientX: 500, clientY: 100, preventDefault: function() {} });
brDW.api.dragUp();
brDW.api.pressUp(brEv(500, 100));
const brClick3 = brEv(500, 100);
brDW.api.swallow(brClick3);
ok(brClick3.stopped === false, 'minimize still works: an UNMOVED press on the minimize button is a real click -- nothing swallows it');
brBtn.__handlers.click[0]({ stopPropagation: function() {} });
ok(brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 1, 'minimize still works: that unmoved click minimizes, exactly as v3.4.1 intended');
brBtn.__handlers.click[0]({ stopPropagation: function() {} });
ok(!brDA.dlg.classList.contains('sbl-minimized') && brDW.api.docked().length === 0 && brDA.dlg.style.left === '470px' && brDA.dlg.style.top === '250px' && brDA.dlg.style.width === '560px' && brDA.dlg.style.height === '200px', 'drag + minimize round trip: restoring a twice-dragged dialog brings back the dragged place at the pinned size -- drag, dock and restore together never resize it');
'''
src += BR_SECTION

# ---- append section BS: the video fix ------------------------------------
BS_SECTION = r'''
// ---------------------------------------------------------------- BS
section('BS. v3.5.5 VIDEO FIX (session video 2026-12-13_17-37-50, ~4:45 in): with the Width/Length boxes blank, the capture diagram drew Z4 at the FRONT-right and Z6 at the BACK-right -- swapped against the locked corner map -- because the no-layout fallback in both diagram builders ran the second end front-to-back. The fallback now mirrors surfSlabLayoutPoint\'s end-B flip: Z4 back-right, Z6 front-right, in every state');
ok(bjSurf35.split('[1, 0.5, 0][i2 % 3]').length - 1 === 2, 'video fix: both diagram builders (capture + corners-confirm) carry the flipped no-layout fallback');
function bsZPos(svg) {
  const map = {};
  const re = /<circle cx='([0-9.]+)' cy='([0-9.]+)'[^>]*\/><text[^>]*>(Z[1-6])</g;
  let m;
  while ((m = re.exec(svg)) !== null) { map[m[3]] = { x: parseFloat(m[1]), y: parseFloat(m[2]) }; }
  return map;
}
function bsOrder(map) {
  return !!(map.Z1 && map.Z2 && map.Z3 && map.Z4 && map.Z5 && map.Z6 &&
    map.Z3.y < map.Z2.y && map.Z2.y < map.Z1.y &&
    map.Z4.y < map.Z5.y && map.Z5.y < map.Z6.y &&
    map.Z1.x < map.Z4.x && map.Z3.x < map.Z6.x);
}
const bsSim = mkBdSim(bjSurf35, {}, false);
bsSim.api.populate(); bsSim.api.setUnits('mm');
bsSim.fields['#surfaceDiameter'] = '12.7'; bsSim.fields['#surfaceX'] = '610'; bsSim.fields['#surfaceY'] = '610'; bsSim.fields['#surfaceDirection'] = 'X'; bsSim.fields['#surfaceCupMode'] = 'slab';
bsSim.api.openSlab(); bsSim.api.slabZeroAlready();
ok(bsOrder(bsZPos(bsSim.api.svgPoints())), 'diagram (form filled): Z1 front-left, Z3 back-left, Z4 back-right, Z6 front-right -- the locked corner map');
bsSim.fields['#surfaceX'] = ''; bsSim.fields['#surfaceY'] = '';
ok(bsSim.api.layout(0) === null, 'video state reproduced: with Width/Length blank the layout is null -- the fallback draws the diagram');
ok(bsOrder(bsZPos(bsSim.api.svgPoints())), 'video fix (form blank): the fallback capture diagram STILL puts Z4 at the back-right and Z6 at the front-right -- never swapped');
bsSim.api.setPoints([{x:10,y:10,z:30},{x:10,y:300,z:31},{x:10,y:590,z:32},{x:600,y:590,z:33},{x:600,y:300,z:34},{x:600,y:10,z:35}]);
const bsQuadMap = bsZPos(bsSim.api.svgQuad());
ok(!!(bsQuadMap.Z4 && bsQuadMap.Z6 && bsQuadMap.Z4.y < bsQuadMap.Z6.y && bsQuadMap.Z3.y < bsQuadMap.Z1.y), 'video fix (corners-confirm, form blank): the quadrilateral picture also keeps Z4 back-right and Z6 front-right');
const bsRows = bsSim.api.rows();
ok(bsRows.indexOf('<b>X1 · Y1 · Z1</b>') >= 0 && bsRows.indexOf('<b>X2 · Y2 · Z3</b>') >= 0 && bsRows.indexOf('<b>X3 · Y3 · Z4</b>') >= 0 && bsRows.indexOf('<b>X4 · Y4 · Z6</b>') >= 0, 'grid names (video fix, ~6:15 in): each corner point column in the review grid names all three of its readings -- the captured X says X1, the Y says Y1');
ok(bsRows.indexOf('<b>Z2</b>') >= 0 && bsRows.indexOf('<b>Z5</b>') >= 0, 'grid names: the two middle points keep their Z name alone -- they have no X/Y names of their own');
bsSim.api.setPoints([]);
ok(bsSim.api.svgPoints().indexOf("surfSlabAddCircleZ()'>Set</button>") >= 0, 'circle-Z button (video fix, ~5:42 in): the button beside the red circle says Set -- Dennis: "It says add that should say set"');
// -- the typing fix: the guard verdicts stand; the LISTENER stops eating text --
const bsKb4 = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v4.js'), 'utf8');
const bsKb3 = fs.readFileSync(path.join(__dirname, 'src', 'keyboard-v3.js'), 'utf8');
function bsVarFnSrc(text, marker) {
  const at = text.indexOf(marker);
  if (at < 0) { return ''; }
  const fAt = text.indexOf('function', at);
  let depth = 0;
  for (let i = text.indexOf('{', fAt); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(fAt, i + 1); } }
  }
  return '';
}
const bsKb4Body = bsKb4.split('\n').slice(2).join('\n');
const bsListener4Src = bsVarFnSrc(bsKb4Body, 'var sblGuardListener');
const bsListener3Src = bsVarFnSrc(bsKb3, 'var sblGuardListener');
ok(bsListener4Src.length > 200 && bsKb4Body.split(bsListener4Src).join('') === bsKb3.split(bsListener3Src).join(''), 'typing fix scope: keyboard-v4 is keyboard-v3 plus its two header lines and the listener split ONLY -- the guard, the map and every binding are byte-identical');
const bsMap = { xP: 'right', froInc: 'q', jogSpeedM: '0', aM: '1', aP: '2', jogSpeedP: '.', estop: 'esc' };
function bsMakeGuard(cs) {
  return new Function('keyboardShortcuts', 'buttonsarray', 'laststatus',
    boFnSrc(bsKb4, 'sblHotkeyCombo') + '\n' + boVarSrc(bsKb4, 'sblHotkeyMachineActions') + '\n' + boFnSrc(bsKb4, 'sblHotkeyGuard') + '\nreturn sblHotkeyGuard;')(bsMap, [], { comms: { connectionStatus: cs } });
}
const bsListenerOff = new Function('sblHotkeyGuard', 'return (' + bsListener4Src + ');')(bsMakeGuard(0));
const bsListenerOn = new Function('sblHotkeyGuard', 'return (' + bsListener4Src + ');')(bsMakeGuard(2));
function bsKey(listener, key, keyCode, target) {
  const ev = { key: key, keyCode: keyCode || 0, target: target, stopped: false, prevented: false,
    stopPropagation: function() { this.stopped = true; }, stopImmediatePropagation: function() { this.stopped = true; }, preventDefault: function() { this.prevented = true; } };
  listener(ev);
  return ev;
}
const bsInputT = { tagName: 'INPUT', classList: { contains: function() { return false; } } };
const bsBodyT = { tagName: 'BODY', classList: { contains: function() { return false; } } };
const bsEv0 = bsKey(bsListenerOff, '0', 48, bsInputT);
ok(bsEv0.stopped === true && bsEv0.prevented === false, 'typing fix (the video bug, ~1:37 in): "0" typed in a box is stopped as a shortcut but NOT preventDefaulted -- the digit lands as text; in v3.5.4 it vanished');
const bsEv1 = bsKey(bsListenerOff, '1', 49, bsInputT);
const bsEv2 = bsKey(bsListenerOff, '2', 50, bsInputT);
const bsEvDot = bsKey(bsListenerOff, '.', 190, bsInputT);
ok(bsEv1.prevented === false && bsEv2.prevented === false && bsEvDot.prevented === false, 'typing fix: "1", "2" and "." typed in a box also land -- so 20400 types in full, not as "4"');
const bsEvQ = bsKey(bsListenerOff, 'q', 81, bsInputT);
ok(bsEvQ.stopped === true && bsEvQ.prevented === false, 'typing fix: a letter shortcut (Q, feed override) typed in a box is text too -- blocked as a command, kept as a character');
const bsEvOff = bsKey(bsListenerOff, 'ArrowRight', 39, bsBodyT);
ok(bsEvOff.stopped === true && bsEvOff.prevented === true, 'typing fix: a machine key pressed on the main screen while disconnected is still fully blocked -- propagation stopped AND default prevented');
const bsEvOn = bsKey(bsListenerOn, '0', 48, bsBodyT);
ok(bsEvOn.stopped === false && bsEvOn.prevented === false, 'typing fix: "0" on the main screen while connected passes through as the ordinary jog-speed press it always was');
const bsEvEsc = bsKey(bsListenerOff, 'Escape', 27, bsBodyT);
ok(bsEvEsc.stopped === false && bsEvEsc.prevented === false, 'typing fix: the stop key is never blocked by the listener either -- Esc passes through in every state');
'''
src += BS_SECTION

(ROOT / "harness-v3.5.5.js").write_text(src, encoding="utf-8")
print("harness-v3.5.5.js written:", len(src), "bytes")
