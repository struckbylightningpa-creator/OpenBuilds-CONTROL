#!/usr/bin/env python3
# gen-harness-v340.py -- generate harness-v3.4.0.js from
# harness-v3.3.0.js: blanket-retarget the current-build
# references (main-v39 -> main-v40, app-index-v55 ->
# app-index-v56, package-v3.3.0 -> package-v3.4.0,
# surfacing-v35 -> surfacing-v36), restamp section Y,
# update BH's two structural checks for the v3.4.0 delta
# (the label and the Tool Sheet menu item, stripped like
# v3.3.0's), restore BJ's two block-marker reads (they
# name the v3.3.0 block in main, which keeps its historical
# marker), and append section BK (the Tool Sheet: the
# plain-language document + the DXF companion).
# Historical reads (surfacing-v33/v31, main-v36/v37,
# index-v32, app-index-v52-era bases) stay as they were.
#
# Run: python3 gen-harness-v340.py   (from ~/workspace/openbuilds)
import io
import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = os.path.dirname(os.path.abspath(__file__))


def rd(name):
    with io.open(os.path.join(BASE, name), "r", encoding="utf-8") as f:
        return f.read()


def wr(name, text):
    with io.open(os.path.join(BASE, name), "w", encoding="utf-8", newline="") as f:
        f.write(text)


def rep(text, old, new, count, label):
    found = text.count(old)
    if found != count:
        print("FAIL: %s -- expected %d occurrence(s), found %d" % (label, count, found))
        sys.exit(1)
    print("ok: %s (%d)" % (label, count))
    return text.replace(old, new)


h = rd("harness-v3.3.0.js")

# -- blanket retargets -------------------------------------------------
h = rep(h, "main-v39", "main-v40", 20, "blanket: main-v39 -> main-v40")
h = rep(h, "app-index-v55", "app-index-v56", 17, "blanket: app-index-v55 -> app-index-v56")
h = rep(h, "package-v3.3.0", "package-v3.4.0", 2, "blanket: package-v3.3.0 -> package-v3.4.0")
h = rep(h, "surfacing-v35", "surfacing-v36", 32, "blanket: surfacing-v35 -> surfacing-v36")

# -- section Y restamps --------------------------------------------------
h = rep(h, "section('Y. v3.3.0 stamps — no stale labels');",
        "section('Y. v3.4.0 stamps — no stale labels');", 1, "Y: title")
h = rep(h, "ok(pkg31.version === '3.3.0', 'package-v3.4.0.json reports version 3.3.0');",
        "ok(pkg31.version === '3.4.0', 'package-v3.4.0.json reports version 3.4.0');", 1, "Y: package version")
h = rep(h, "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.3.0\";') >= 0, 'main-v40 window label stamped v3.3.0');",
        "ok(main15.indexOf('var SBL_BUILD_LABEL = \"Struck By Lightning v3.4.0\";') >= 0, 'main-v40 window label stamped v3.4.0');", 1, "Y: main label")
h = rep(h, "ok(html30.indexOf('Struck By Lightning v3.3.0') >= 0 && html30.indexOf('build v3.3.0') >= 0, 'app-index-v56 header/title stamped v3.3.0');",
        "ok(html30.indexOf('Struck By Lightning v3.4.0') >= 0 && html30.indexOf('build v3.4.0') >= 0, 'app-index-v56 header/title stamped v3.4.0');", 1, "Y: html stamps")

# -- BH structural updates ------------------------------------------------
h = rep(h, "bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.3.0')",
        "bhMain36.split('Struck By Lightning v3.2.0').join('Struck By Lightning v3.4.0')", 1, "BH: main base label")
h = rep(
    h,
    r"""const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '');""",
    r"""const bhHtml55NoTools = html30.replace(/\n[ ]*<!-- SBL v3\.3\.0 tools items BEGIN -->[\s\S]*?<!-- SBL v3\.3\.0 tools items END -->/, '').replace(/\n[ ]*<!-- SBL v3\.4\.0 tool sheet item BEGIN -->[\s\S]*?<!-- SBL v3\.4\.0 tool sheet item END -->/, '');""",
    1,
    "BH: html equality (strip the v3.4.0 Tool Sheet item too)",
)
h = rep(
    h,
    r"""ok(bhHtml55NoTools === bhHtml52.split('app-index-v52').join('app-index-v56').split('main-v36 fires').join('main-v40 fires').split('v3.2.0').join('v3.3.0'), 'v3.2.1 structure: app-index-v56 differs from v52 by the version stamps ONLY -- plus the two v3.3.0 Tools menu items, stripped for this comparison');""",
    r"""ok(bhHtml55NoTools === bhHtml52.split('app-index-v52').join('app-index-v56').split('main-v36 fires').join('main-v40 fires').split('v3.2.0').join('v3.4.0'), 'v3.2.1 structure: app-index-v56 differs from v52 by the version stamps ONLY -- plus the v3.3.0 Tools menu items and the v3.4.0 Tool Sheet item, stripped for this comparison');""",
    1,
    "BH: html equality (join to v3.4.0)",
)

# -- BJ block-marker reads: the v3.3.0 block in main keeps its
#    historical (main-v39) marker; the blanket retarget rewrote
#    BJ's two indexOf strings, so restore them.
h = rep(h, "(main-v40, v3.3.0, Dec 13 2026) BEGIN ---",
        "(main-v39, v3.3.0, Dec 13 2026) BEGIN ---", 1, "BJ: BEGIN marker restored")
h = rep(h, "(main-v40, v3.3.0, Dec 13 2026) END -----",
        "(main-v39, v3.3.0, Dec 13 2026) END -----", 1, "BJ: END marker restored")

# -- section BK -----------------------------------------------------------
BK_JS = r'''
// ---------------------------------------------------------------- BK
section('BK. v3.4.0: THE TOOL SHEET -- the plain-language document (wood + machine + bit -> dial/RPM, feed, depth per pass, stepover; roughing + finishing) + the DXF companion (true outline + dimensioned rectangle, origin on the stored 0,0) (main-v40, surfacing-v36)');
const bkMain40 = fs.readFileSync(path.join(__dirname, 'src', 'main-v40.js'), 'utf8');
const bkSurf36 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v36.js'), 'utf8');
const bkSurf35 = fs.readFileSync(path.join(__dirname, 'src', 'surfacing-v35.js'), 'utf8');
const bkHtml56 = fs.readFileSync(path.join(__dirname, 'app-index-v56.html'), 'utf8');
function bkFnSrc(text, name) {
  const start = text.indexOf('function ' + name + '(');
  if (start < 0) { return ''; }
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i++) {
    if (text[i] === '{') { depth++; }
    if (text[i] === '}') { depth--; if (depth === 0) { return text.substring(start, i + 1); } }
  }
  return '';
}
// -- the surfacing changes are ADDITIVE ONLY: v36 is v35 plus the
//    tool-sheet block at the end of the file, and the generator
//    itself is byte-identical.
ok(bkSurf36.indexOf(bkSurf35.replace(/\n+$/, '')) === 0, 'additive only: surfacing-v36 begins with surfacing-v35 entire (the tool-sheet block is appended, nothing upstream moved)');
ok(bkFnSrc(bkSurf36, 'createSurfaceGcode') === bkFnSrc(bkSurf35, 'createSurfaceGcode') && bkFnSrc(bkSurf36, 'createSurfaceGcode').length > 1000, 'byte-identity: createSurfaceGcode is byte-identical v35 -> v36 (the G-code generator is untouched)');
ok(bkFnSrc(bkSurf36, 'surfSlabTargetRect') === bkFnSrc(bkSurf35, 'surfSlabTargetRect'), 'byte-identity: the dimension-to geometry is byte-identical v35 -> v36');
// ---------- the surfacing sim (piece data + DXF, pure store + geometry) ----------
const bkSurfNames = ['surfSlabTruePoints', 'surfSlabCorners', 'surfSlabOrderQuad', 'surfSlabInsetQuad', 'surfSlabDatumFrame', 'surfSlabPointInQuad', 'surfSlabMaxT', 'surfSlabTargetRect', 'surfToolSheetStoredPoints', 'surfToolSheetPieceData', 'surfToolSheetDxfNum', 'surfToolSheetDxf'];
ok(bkSurfNames.every(function(n) { return bkFnSrc(bkSurf36, n).length > 0; }), 'statics: every geometry / tool-sheet function the DXF needs is present in surfacing-v36');
const bkSurfBody = bkSurfNames.map(function(n) { return bkFnSrc(bkSurf36, n); }).join('\n');
function mkBkSurf(store) {
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const factory = new Function('localStorage',
    'var SURF_SLAB_POINTS_KEY = "surfSlabPoints";\n' + bkSurfBody + '\nreturn { piece: surfToolSheetPieceData, dxf: surfToolSheetDxf };');
  return factory(lsStub);
}
// ---------- the main sim (profile + library + tool sheet block) ----------
const bkBlockStart = bkMain40.indexOf('// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---');
const bkBlockEndMark = '// --- SBL Tool Sheet (main-v40, v3.4.0, Dec 13 2026) END -----';
const bkBlockEnd = bkMain40.indexOf(bkBlockEndMark);
ok(bkBlockStart >= 0 && bkBlockEnd > bkBlockStart, 'statics: the tool-sheet block is present in main-v40, marked BEGIN/END, right after the v3.3.0 block');
const bkMainBlock = bkMain40.substring(bkBlockStart, bkBlockEnd + bkBlockEndMark.length);
function BkBlob(parts, opts) { this.parts = parts; this.type = opts ? opts.type : ''; }
function mkBkMain(store, surfApi) {
  const lsStub = {
    getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function(k, v) { store[k] = String(v); },
    removeItem: function(k) { delete store[k]; }
  };
  const docFields = {};
  const docStub = { getElementById: function(id) { if (!docFields[id]) { docFields[id] = { value: '', style: {}, innerHTML: '' }; } return docFields[id]; }, activeElement: null };
  const dialogs = [];
  const metroStub = { dialog: { create: function(o) { dialogs.push(o); }, close: function() {} } };
  const printed = { html: '', printed: false };
  const winStub = { open: function() { return { document: { write: function(s) { printed.html += s; }, close: function() {} }, focus: function() {}, print: function() { printed.printed = true; } }; } };
  const saves = [];
  const saveStub = function(blob, name) { saves.push({ blob: blob, name: name }); };
  const factory = new Function('localStorage', 'document', 'Metro', 'window', 'Blob', 'invokeSaveAsDialog', 'surfToolSheetPieceData', 'surfToolSheetDxf',
    bkMainBlock + '\nreturn { text: sblToolSheetText, open: sblToolSheetOpen, setupSheet: sblToolSetupSheet, saveText: sblToolSheetSaveText, saveDxf: sblToolSheetSaveDxf, printSheet: sblToolSheetPrint, pickLoad: sblSetupPickLoad };');
  const api = factory(lsStub, docStub, metroStub, winStub, BkBlob, saveStub,
    surfApi ? surfApi.piece : undefined, surfApi ? surfApi.dxf : undefined);
  return { api: api, dialogs: dialogs, docFields: docFields, saves: saves, printed: printed };
}
// ---------- the stores ----------
// Dennis's taper readings (the v3.2.2 worked example): a 1 in
// bit; true slab 508 wide, depth 330.2 tapering to 381.
const bkReadings = [
  { x: -12.7, y: 341.696, z: 50.8 }, { x: -12.7, y: 165.1, z: 50.8 }, { x: -12.7, y: -12.7, z: 50.8 },
  { x: 520.7, y: 395.036, z: 50.8 }, { x: 520.7, y: 190.5, z: 50.8 }, { x: 520.7, y: -12.7, z: 50.8 }
];
function bkPieceStore(targetY) {
  return {
    surfSlabPoints: JSON.stringify(bkReadings),
    lastSurfacingTool: JSON.stringify({ surfaceDiameter: 25.4, surfaceSlabTargetX: 508, surfaceSlabTargetY: targetY, surfaceSlabOriginX: 508, surfaceSlabOriginY: 0, surfaceSlabFinish: 0 })
  };
}
const bkProfBelt = JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'dewalt-611', drive: 'belt' });
const bkPick = JSON.stringify({ bitId: 'upcut-250', woodId: 'red-oak', drive: 'belt' });
// ---------- piece data: the taper + a 20 x 12 dimension-to ----------
const bkSurfA = mkBkSurf(bkPieceStore(304.8));
const bkPd = bkSurfA.piece();
ok(bkPd.ok === true && bkPd.targetSet === true, 'piece: the stored taper set + a 20 x 12 target gives a dimensioned piece');
ok(Math.abs(bkPd.origin.x - 508) < 0.001 && Math.abs(bkPd.origin.y - 0) < 0.001, 'piece: the stored 0,0 is the true datum corner (508, 0) -- everything based off the initial coordinates set');
ok(Math.abs(bkPd.measW - 508) < 0.01 && bkPd.depths.length === 2 && Math.abs(bkPd.depths[0] - 330.2) < 0.01 && Math.abs(bkPd.depths[1] - 381) < 0.01, 'piece: measured true size 508 wide, deep 330.2 at one end and 381 at the other (the taper, honestly)');
ok(Math.abs(bkPd.finW - 508) < 0.01 && Math.abs(bkPd.finL - 304.8) < 0.01, 'piece: the finished size is the dimensioned rectangle, 508 x 304.8');
// ---------- the DXF ----------
const bkDxfRes = bkSurfA.dxf();
ok(bkDxfRes.ok === true && typeof bkDxfRes.dxf === 'string', 'dxf: a dimensioned piece draws');
function bkDxfPairs(dxf) {
  const lines = dxf.split('\r\n');
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) { pairs.push([lines[i].trim(), lines[i + 1].trim()]); }
  return pairs;
}
function bkDxfPolys(dxf) {
  const pairs = bkDxfPairs(dxf);
  const polys = [];
  let cur = null;
  for (let i = 0; i < pairs.length; i++) {
    const c = pairs[i][0], v = pairs[i][1];
    if (c === '0') {
      if (v === 'LWPOLYLINE') { cur = { layer: null, closed: false, verts: [] }; polys.push(cur); }
      else { cur = null; }
      continue;
    }
    if (!cur) { continue; }
    if (c === '8') { cur.layer = v; }
    else if (c === '70') { cur.closed = v === '1'; }
    else if (c === '10') { cur.verts.push([parseFloat(v), 0]); }
    else if (c === '20' && cur.verts.length) { cur.verts[cur.verts.length - 1][1] = parseFloat(v); }
  }
  return polys;
}
function bkVertSet(poly) { return poly.verts.map(function(v) { return (Math.round(v[0] * 100) / 100) + ',' + (Math.round(v[1] * 100) / 100); }).sort().join(' | '); }
const bkPairs = bkDxfPairs(bkDxfRes.dxf);
const bkAcad = bkPairs.filter(function(p) { return p[0] === '1' && p[1] === 'AC1015'; }).length;
const bkInsIdx = bkPairs.findIndex(function(p) { return p[1] === '$INSUNITS'; });
ok(bkAcad === 1 && bkInsIdx >= 0 && bkPairs[bkInsIdx + 1][0] === '70' && bkPairs[bkInsIdx + 1][1] === '4', 'dxf: an R2000 drawing in millimetres ($ACADVER AC1015, $INSUNITS 4) -- the units Aspire / VCarve / Carveco import');
const bkPolys = bkDxfPolys(bkDxfRes.dxf);
const bkOutline = bkPolys.filter(function(p) { return p.layer === 'SLAB-OUTLINE'; })[0];
const bkPiecePoly = bkPolys.filter(function(p) { return p.layer === 'PIECE'; })[0];
ok(!!bkOutline && bkOutline.closed === true && bkVertSet(bkOutline) === '-508,0 | -508,330.2 | 0,0 | 0,381', 'dxf: the SLAB-OUTLINE is the TRUE outline as a closed vector, drawn relative to the stored 0,0');
ok(!!bkPiecePoly && bkPiecePoly.closed === true && bkPiecePoly.verts[0][0] === 0 && bkPiecePoly.verts[0][1] === 0 && bkVertSet(bkPiecePoly) === '-508,0 | -508,304.8 | 0,0 | 0,304.8', 'dxf: the PIECE rectangle is closed, at real size, ANCHORED on the origin -- its corner sits at (0,0), so the import lands with its corner at the origin');
ok(bkDxfRes.dxf.indexOf('ORIGIN') >= 0 && bkDxfRes.dxf.trim().endsWith('EOF'), 'dxf: the origin is marked on its own layer and the file ends at EOF');
// ---------- when there is no dimensioned piece, the answer is plain ----------
const bkSurfEmpty = mkBkSurf({});
const bkPdEmpty = bkSurfEmpty.piece();
ok(bkPdEmpty.ok === false && bkPdEmpty.reason.indexOf('No slab has been measured yet') >= 0, 'no piece: the reason is stated plainly, not a silent blank');
ok(bkSurfEmpty.dxf().ok === false, 'no piece: no DXF is drawn');
const bkSurfPartial = mkBkSurf({ surfSlabPoints: JSON.stringify(bkReadings.slice(0, 3)), lastSurfacingTool: JSON.stringify({ surfaceDiameter: 25.4 }) });
ok(bkSurfPartial.piece().ok === false && bkSurfPartial.piece().reason.indexOf('3 of the 6 points') >= 0, 'partial set: the sheet says how far the measuring got (3 of the 6 points)');
const bkSurfRefuse = mkBkSurf(bkPieceStore(355.6));
const bkPdRefuse = bkSurfRefuse.piece();
ok(bkPdRefuse.ok === false && bkPdRefuse.reason.indexOf('will not fit this piece') >= 0 && bkPdRefuse.reason.indexOf('best we can make this piece is 10 in wide and 14 in long') >= 0, 'refusal: a target the set points cannot give refuses the DXF too, WITH the counter-offer (Dennis, ~14:02 EST)');
// ---------- the document: Dennis's worked example, with the piece ----------
const bkStoreA = Object.assign({ sblMachineProfile: bkProfBelt, sblToolSetupPick: bkPick }, bkPieceStore(304.8));
const bkMainA = mkBkMain(bkStoreA, mkBkSurf(bkStoreA));
const bkText = bkMainA.api.text();
ok(bkText.indexOf('dial setting at 3 and your feed rate at 80 in/min') >= 0, 'document: the headline is Dennis\'s sentence -- belt driven machine, DeWalt router, this bit: dial setting at 3, feed rate at 80 in/min');
ok(bkText.indexOf('3D ROUGHING PASS') >= 0 && bkText.indexOf('Depth per pass: 0.100 in (2.5 mm)') >= 0, 'document: the roughing entry carries speed, feed and DEPTH PER PASS');
ok(bkText.indexOf('3D FINISHING PASS') >= 0 && bkText.indexOf('Feed rate: 50 in/min') >= 0 && bkText.indexOf('Stepover: 10% of bit diameter (0.025 in)') >= 0, 'document: the finishing entry carries its gentler feed and the STEPOVER');
ok(bkText.indexOf('Measured true size: 20.00 in wide, 13.00 in deep at one end and 15.00 in at the other') >= 0, 'document: the piece block states the measured TRUE size, taper and all');
ok(bkText.indexOf('Finished size: 20.00 in wide x 12.00 in deep') >= 0 && bkText.indexOf("This piece's 0,0: X 508.0, Y 0.0") >= 0, 'document: the finished size and the stored 0,0 ride on the sheet');
ok(!/janka/i.test(bkText) && bkText.indexOf('1290') < 0, 'document: the hardness is NEVER quoted -- it does its figuring under the hood (Dennis, ~14:25 EST)');
// ---------- the document without a piece / without a profile ----------
const bkStoreB = { sblMachineProfile: bkProfBelt, sblToolSetupPick: bkPick };
const bkTextB = mkBkMain(bkStoreB, mkBkSurf(bkStoreB)).api.text();
ok(bkTextB.indexOf('dial setting at 3') >= 0 && bkTextB.indexOf('No slab has been measured yet') >= 0, 'document: no piece yet -- the setup numbers still print, and the piece block says why, plainly');
const bkStoreC = { sblMachineProfile: JSON.stringify({ travelX: 609.6, travelY: 914.4, travelZ: 127, cutter: 'spindle-80', drive: 'servo' }), sblToolSetupPick: bkPick };
const bkTextC = mkBkMain(bkStoreC, mkBkSurf(bkStoreC)).api.text();
ok(bkTextC.indexOf('20,000 RPM') >= 0 && bkTextC.indexOf('dial setting') < 0, 'document: a spindle is answered in RPM (20,000 RPM), never a dial number');
const bkTextD = mkBkMain({}, mkBkSurf({})).api.text();
ok(bkTextD.indexOf('No machine profile yet') >= 0 && bkTextD.indexOf('Bit: 1/4 in upcut spiral') >= 0, 'document: no profile yet -- the sheet says so plainly and still names the stored bit it would use');
// ---------- the dialog, the saves, the print ----------
const bkMainDlg = mkBkMain(bkStoreA, mkBkSurf(bkStoreA));
bkMainDlg.api.open();
ok(bkMainDlg.dialogs.length === 1 && bkMainDlg.dialogs[0].title.indexOf('Tool Sheet') >= 0, 'dialog: the Tool Sheet opens from the menu');
ok(bkMainDlg.dialogs[0].content.indexOf('Save DXF (.dxf)</button>') >= 0 && bkMainDlg.dialogs[0].content.indexOf('disabled') < 0, 'dialog: with a dimensioned piece on record, the DXF button is live');
ok((bkMainDlg.docFields['sblTsText'].value || '').indexOf('SBL CONTROL - TOOL SHEET') >= 0, 'dialog: the document is written into the sheet view');
const bkMainDlgB = mkBkMain(bkStoreB, mkBkSurf(bkStoreB));
bkMainDlgB.api.open();
ok(bkMainDlgB.dialogs[0].content.indexOf('disabled') >= 0 && bkMainDlgB.dialogs[0].content.indexOf('No DXF yet:') >= 0, 'dialog: with NO dimensioned piece, the DXF button is greyed WITH the plain reason under it');
bkMainDlg.api.saveText();
ok(bkMainDlg.saves.length === 1 && bkMainDlg.saves[0].name === 'tool-sheet.txt' && bkMainDlg.saves[0].blob.parts[0].indexOf('TOOL SHEET') >= 0, 'save: the document saves as tool-sheet.txt through the program\'s own save path');
bkMainDlg.api.saveDxf();
ok(bkMainDlg.saves.length === 2 && bkMainDlg.saves[1].name === 'tool-sheet.dxf' && bkMainDlg.saves[1].blob.parts[0].indexOf('SLAB-OUTLINE') >= 0, 'save: the DXF saves as tool-sheet.dxf, outline inside');
bkMainDlg.api.printSheet();
ok(bkMainDlg.printed.printed === true && bkMainDlg.printed.html.indexOf('TOOL SHEET') >= 0, 'print: the sheet prints from a clean print window');
// ---------- from the Tool Setup dialog: the sheet follows the pick on screen ----------
const bkStoreE = { sblMachineProfile: bkProfBelt };
const bkMainE = mkBkMain(bkStoreE, mkBkSurf(bkStoreE));
bkMainE.docFields['sblLibBitSel'] = { value: 'downcut-125', style: {}, innerHTML: '' };
bkMainE.docFields['sblLibWoodSel'] = { value: 'black-walnut', style: {}, innerHTML: '' };
bkMainE.docFields['sblLibDriveSel'] = { value: 'belt', style: {}, innerHTML: '' };
bkMainE.api.setupSheet();
const bkPickE = bkMainE.api.pickLoad();
ok(!!bkPickE && bkPickE.bitId === 'downcut-125' && bkPickE.woodId === 'black-walnut' && bkMainE.dialogs.length === 1, 'tool setup handoff: Make my tool sheet stores the pick on screen and opens the sheet on it');
ok((bkMainE.docFields['sblTsText'].value || '').indexOf('Black Walnut') >= 0, 'tool setup handoff: the sheet is written for the bit and wood on screen');
// ---------- statics ----------
ok(bkHtml56.indexOf('onclick="sblToolSheetOpen();"') >= 0 && bkHtml56.indexOf('> Tool Sheet<') >= 0, 'statics: the Tools menu carries the Tool Sheet');
ok(bkMain40.indexOf('Make my tool sheet') >= 0 && bkMain40.indexOf("onclick='sblToolSetupSheet()'") >= 0, 'statics: the Tool Setup dialog carries Make my tool sheet');
delete global.laststatus;
'''

anchor = "\ndelete global.laststatus;\n\nsetTimeout(function() {"
idx = h.rfind(anchor)
if idx < 0:
    print("FAIL: tail anchor not found")
    sys.exit(1)
h = h[:idx] + "\n" + BK_JS + h[idx:]
print("ok: section BK inserted before the final tail")

wr("harness-v3.4.0.js", h)
print("wrote harness-v3.4.0.js")
