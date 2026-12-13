#!/usr/bin/env python3
# patch-v340.py -- SBL CONTROL v3.4.0 (Dec 13 2026, Dennis's
# order ~14:31 EST: "Make the plan of action and implement").
# THE TOOL SHEET, built on v3.3.0's final sources.
#
# The feature, from Dennis's rulings of Dec 13 2026:
#   ~14:20 EST: the program generates a tool sheet for the
#     user's CAM program (Aspire / VCarve / Carveco).
#   ~14:24 EST: "Wouldn't it just be easier to generate a
#     document that say hey with this wood at this janka
#     hardness and using your belt fed machine with a Dewalt
#     Router you need a speed of this and your dial setting at
#     this on your router" -- the PLAIN-LANGUAGE DOCUMENT is
#     the primary deliverable.
#   ~14:25 EST: "They don't even need it to tell him the
#     Janka hardness" -- the hardness drives the numbers
#     under the hood (v3.3.0's library math) and is NEVER
#     printed on the sheet.
#   ~14:30 EST (tapped): depth per pass and stepover ride on
#     the sheet too.
#   ~14:22 EST: the importable companion format is DXF --
#     the one format Aspire, VCarve Desktop and Carveco all
#     open. The DXF draws the dimensioned piece from the
#     surfacing wizard: the TRUE slab outline (the locked
#     quadrilateral of the compensated set) and the
#     DIMENSIONED RECTANGLE as closed vectors at real size,
#     the drawing's origin sitting on the stored 0,0, so the
#     import lands true-sized with its corner at the origin.
#     When no dimensioned piece exists, the export says so
#     in plain words instead of drawing nothing quietly.
#   Everything is read off stored data -- the machine
#     profile, the stored bits (diameter + flutes), the wood
#     database, the wizard's stored points / targets / 0,0 --
#     nothing is re-typed.
#
# This patch produces four files:
#   main-v39.js         -> main-v40.js        (label, a Tool
#     Setup button, and the Tool Sheet block)
#   app-index-v55.html  -> app-index-v56.html (stamps + the
#     Tool Sheet menu item, comment-wrapped like v3.3.0's)
#   package-v3.3.0.json -> package-v3.4.0.json (version only)
#   surfacing-v35.js    -> surfacing-v36.js   (ADDITIVE ONLY:
#     the piece-data + DXF block at end of file; the
#     generator and every wizard path are byte-untouched)
#
# DEPLOY: Dennis, Dec 13 2026 ~14:32 EST: "Deploy your
# changes as soon as you finish building them" + "I don't
# have control running." Deploy follows the green harness,
# after v3.3.0's deploy (DEPLOY-V330-OK).
import io
import os
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "src")


def rd(path):
    with io.open(path, "r", encoding="utf-8") as f:
        return f.read()


def wr(path, text):
    with io.open(path, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def rep(text, old, new, count, label):
    found = text.count(old)
    if found != count:
        print("FAIL: %s -- expected %d occurrence(s), found %d" % (label, count, found))
        sys.exit(1)
    print("ok: %s (%d)" % (label, count))
    return text.replace(old, new)


# ------------------------------------------------------------------
# 1. main-v40.js -- label + Tool Setup button + the Tool Sheet block
# ------------------------------------------------------------------
main = rd(os.path.join(SRC, "main-v39.js"))
main = rep(main,
           'var SBL_BUILD_LABEL = "Struck By Lightning v3.3.0";',
           'var SBL_BUILD_LABEL = "Struck By Lightning v3.4.0";',
           1, "main: version label")
main = rep(main,
           "<p><button class='button success' onclick='sblLibrarySave()'>Save the setup data</button> <button class='button js-dialog-close'>Close</button></p>\";",
           "<p><button class='button success' onclick='sblLibrarySave()'>Save the setup data</button> <button class='button primary' onclick='sblToolSetupSheet()'>Make my tool sheet</button> <button class='button js-dialog-close'>Close</button></p>\";",
           1, "main: Tool Setup gains the tool-sheet button")

MAIN_BLOCK = r'''
// --- SBL Tool Sheet (main-v40, v3.4.0, Dec 13 2026) BEGIN ---
// THE TOOL SHEET (Dennis, Dec 13 2026 ~14:20-14:31 EST).
// After a tool setup -- wood + bit + the user's own machine
// profile -- the program writes the sheet: a plain-language
// document in Dennis's pattern ("hey with this wood ... and
// using your belt fed machine with a Dewalt Router you need
// a speed of this and your dial setting at this"), carrying
// the setup for BOTH the 3D roughing pass and the 3D
// finishing pass, to be entered in the user's own CAM
// program (Aspire / VCarve / Carveco) when they generate
// their toolpaths. The numbers come from the tool setup's
// own math (sblLibAdvice): feed derived from the wood's
// hardness and the machine's actual RPM by chip load,
// flutes counted, depth per pass and stepover carried too
// (Dennis, ~14:30 EST). The hardness itself stays under
// the hood -- it is never printed (Dennis, ~14:25 EST:
// "They don't even need it to tell him the Janka
// hardness"). When the wizard holds a measured, dimensioned
// piece, the sheet carries the piece too -- measured true
// size, finished size, the stored 0,0, finished height --
// and the DXF export (surfToolSheetDxf, in the surfacing
// wizard's file, where the geometry lives) draws it.
// Everything is read off stored data; nothing is re-typed.
function sblTsIn(mm, dp) { return (mm / 25.4).toFixed(typeof dp === "number" ? dp : 2); }
function sblTsMm(mm) { return (Math.round(mm * 10) / 10).toFixed(1); }
function sblTsEsc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function sblToolSheetPiece() {
  if (typeof surfToolSheetPieceData !== "function") { return { ok: false, reason: "The Flattening & Dimensioning wizard's data is not available in this window." }; }
  try { return surfToolSheetPieceData(); } catch (e) { return { ok: false, reason: "The measured piece could not be read." }; }
}
function sblToolSheetText() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad();
  var pick = sblSetupPickLoad() || {};
  var bit = (pick.bitId && sblById(lib.bits, pick.bitId)) || (lib.bits && lib.bits.length ? lib.bits[0] : null);
  var wood = (pick.woodId && sblById(lib.woods, pick.woodId)) || (lib.woods && lib.woods.length ? lib.woods[0] : null);
  var adv = null, router = null;
  if (prof) {
    router = sblById(lib.routers, prof.cutter);
    if (bit && wood) {
      adv = sblLibAdvice({ travelX: prof.travelX, travelY: prof.travelY, travelZ: prof.travelZ, cutter: prof.cutter, drive: pick.drive || prof.drive }, lib, bit.id, wood.id);
    }
  }
  var driveWord = prof ? (prof.drive === "belt" ? "belt driven" : (prof.drive === "leadscrew" ? "lead screw" : (prof.drive === "servo" ? "servo" : String(prof.drive || "")))) : "";
  var L = [];
  L.push("SBL CONTROL - TOOL SHEET");
  L.push("Take this into your CAM program (Aspire / VCarve / Carveco): these are the numbers to enter when you generate the 3D roughing and 3D finishing toolpaths.");
  L.push("");
  if (adv) { L.push(adv.text); L.push(""); }
  L.push("MACHINE");
  if (prof) {
    L.push("  Drive: " + driveWord);
    if (router) { L.push("  " + (router.kind === "spindle" ? "Spindle: " : "Router: ") + router.name); }
  } else {
    L.push("  No machine profile yet - set one under This Is My Machine, and this sheet will speak to your machine.");
  }
  L.push("");
  L.push("TOOL SETUP");
  if (bit) { L.push("  Bit: " + bit.name + " - " + bit.diaMm + " mm (" + sblTsIn(bit.diaMm, 3) + " in), " + (bit.flutes || 1) + " flutes"); }
  if (wood) { L.push("  Wood: " + wood.name); }
  L.push("");
  if (adv) {
    var speedLine = adv.dial !== null ? ("dial setting " + adv.dial + " (" + sblFmtNum(adv.rpm) + " RPM)") : (router && router.kind === "spindle" ? (sblFmtNum(adv.rpm) + " RPM") : ("about " + sblFmtNum(adv.rpm) + " RPM"));
    L.push("3D ROUGHING PASS");
    L.push("  Speed: " + speedLine);
    L.push("  Feed rate: " + adv.passes.roughing.feedIpm + " in/min");
    L.push("  Depth per pass: " + adv.passes.roughing.depthIn.toFixed(3) + " in (" + sblTsMm(adv.passes.roughing.depthMm) + " mm)");
    L.push("");
    L.push("3D FINISHING PASS");
    L.push("  Speed: " + speedLine);
    L.push("  Feed rate: " + adv.passes.finishing.feedIpm + " in/min");
    var soIn = bit ? (bit.diaMm * (adv.passes.finishing.stepoverPct || 0) / 100) / 25.4 : 0;
    L.push("  Stepover: " + adv.passes.finishing.stepoverPct + "% of bit diameter (" + soIn.toFixed(3) + " in)");
    L.push("");
  } else {
    L.push("Once your machine is set up (This Is My Machine) and a tool is picked (Tool Setup), this sheet carries the speed, the dial setting or RPM, the feed rate, the depth per pass and the stepover for both passes.");
    L.push("");
  }
  L.push("THE PIECE (from the Flattening & Dimensioning wizard)");
  var pd = sblToolSheetPiece();
  if (pd && pd.ok) {
    if (pd.depths && pd.depths.length === 2 && Math.abs(pd.depths[1] - pd.depths[0]) > 0.5) {
      L.push("  Measured true size: " + sblTsIn(pd.measW) + " in wide, " + sblTsIn(pd.depths[0]) + " in deep at one end and " + sblTsIn(pd.depths[1]) + " in at the other (" + sblTsMm(pd.measW) + " mm wide)");
    } else {
      L.push("  Measured true size: " + sblTsIn(pd.measW) + " in wide x " + sblTsIn(pd.measL) + " in deep (" + sblTsMm(pd.measW) + " x " + sblTsMm(pd.measL) + " mm)");
    }
    if (pd.targetSet) {
      L.push("  Finished size: " + sblTsIn(pd.finW) + " in wide x " + sblTsIn(pd.finL) + " in deep (" + sblTsMm(pd.finW) + " x " + sblTsMm(pd.finL) + " mm)");
    } else {
      L.push("  Finished size: the measured size (no finished size was set in the wizard)");
    }
    L.push("  This piece's 0,0: X " + sblTsMm(pd.origin.x) + ", Y " + sblTsMm(pd.origin.y) + " in machine coordinates - stored with the piece");
    if (pd.finishMm > 0) { L.push("  Finished height: " + sblTsIn(pd.finishMm, 3) + " in (" + sblTsMm(pd.finishMm) + " mm)"); }
    L.push("  The DXF export draws this piece's true outline" + (pd.targetSet ? " and its finished rectangle" : "") + " at real size, with the drawing's origin on this 0,0 - import it into your CAM program and the shape lands true-sized with its corner at the origin.");
  } else {
    L.push("  " + (pd ? pd.reason : "No measured piece is on record."));
  }
  return L.join("\n");
}
function sblToolSheetOpen() {
  var pd = sblToolSheetPiece();
  var dxfBtn = (pd && pd.ok)
    ? "<button class='button primary' onclick='sblToolSheetSaveDxf()'>Save DXF (.dxf)</button>"
    : "<button class='button primary' disabled>Save DXF (.dxf)</button>";
  var dxfNote = (pd && pd.ok)
    ? "<p>The DXF carries the piece's true outline" + (pd.targetSet ? " and its finished rectangle" : "") + " at real size, with the drawing's origin on the piece's 0,0 - import it into Aspire, VCarve or Carveco.</p>"
    : "<p class='fg-amber'>No DXF yet: " + sblTsEsc(pd ? pd.reason : "") + "</p>";
  var html =
    "<p>Your tool setup, written out plain - the numbers to carry into your CAM program - with your measured piece when there is one.</p>" +
    "<textarea id='sblTsText' readonly rows='18' style='width:100%; font-family:monospace; margin:8px 0;'></textarea>" +
    dxfNote +
    "<p id='sblTsMsg' class='fg-red'></p>" +
    "<p><button class='button success' onclick='sblToolSheetSaveText()'>Save sheet (.txt)</button> " + dxfBtn + " <button class='button' onclick='sblToolSheetPrint()'>Print</button> <button class='button js-dialog-close'>Close</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-file-alt'></i> Tool Sheet", content: html, toTop: true, width: 640, clsDialog: "dark" });
  var ta = document.getElementById("sblTsText");
  if (ta) { ta.value = sblToolSheetText(); }
}
function sblToolSetupSheet() {
  // From the Tool Setup dialog: the sheet is made for the
  // setup on screen right now -- the pick is stored first
  // (the verified save), then the sheet opens on it.
  var bitId = sblFieldStr("sblLibBitSel");
  var woodId = sblFieldStr("sblLibWoodSel");
  var drive = sblFieldStr("sblLibDriveSel");
  if (bitId || woodId) { sblSetupPickSave({ bitId: bitId, woodId: woodId, drive: drive || "belt" }); }
  sblToolSheetOpen();
}
function sblToolSheetMsg(t) { sblSetHtml("sblTsMsg", t); }
function sblToolSheetSaveText() {
  var ta = document.getElementById("sblTsText");
  var text = ta ? ta.value : sblToolSheetText();
  invokeSaveAsDialog(new Blob([text], { type: "text/plain" }), "tool-sheet.txt");
}
function sblToolSheetSaveDxf() {
  if (typeof surfToolSheetDxf !== "function") { sblToolSheetMsg("The DXF export is not available in this window."); return; }
  var r = null;
  try { r = surfToolSheetDxf(); } catch (e) { r = null; }
  if (!r || !r.ok) { sblToolSheetMsg(r ? r.reason : "The DXF could not be drawn."); return; }
  invokeSaveAsDialog(new Blob([r.dxf], { type: "application/dxf" }), "tool-sheet.dxf");
}
function sblToolSheetPrint() {
  var ta = document.getElementById("sblTsText");
  var text = ta ? ta.value : sblToolSheetText();
  var w = null;
  try { w = window.open("", "_blank"); } catch (e) { w = null; }
  if (!w) { sblToolSheetMsg("The print window was blocked - save the sheet as a file instead."); return; }
  w.document.write("<html><head><title>SBL Control - Tool Sheet</title></head><body><pre style=\"font-family:monospace; font-size:13px;\">" + sblTsEsc(text) + "</pre></body></html>");
  w.document.close();
  try { w.focus(); w.print(); } catch (e) {}
}
// --- SBL Tool Sheet (main-v40, v3.4.0, Dec 13 2026) END -----
'''

anchor_main = "// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----"
main = rep(main, anchor_main, anchor_main + "\n" + MAIN_BLOCK, 1, "main: the Tool Sheet block")
wr(os.path.join(SRC, "main-v40.js"), main)
print("wrote src/main-v40.js")

# ------------------------------------------------------------------
# 2. app-index-v56.html -- stamps + the Tool Sheet menu item
# ------------------------------------------------------------------
html = rd(os.path.join(BASE, "app-index-v55.html"))
html = rep(html, "app-index-v55", "app-index-v56", 3, "html: self stamp")
html = rep(html, "main-v39 fires", "main-v40 fires", 1, "html: main stamp")
# Protect the historical v3.3.0 menu markers from the version
# restamp: they name the build that added them.
html = rep(html, "SBL v3.3.0 tools items", "SBL @@TOOLS@@ tools items", 2, "html: protect v3.3.0 markers")
html = rep(html, "v3.3.0", "v3.4.0", 6, "html: version stamps")
html = rep(html, "SBL @@TOOLS@@ tools items", "SBL v3.3.0 tools items", 2, "html: restore v3.3.0 markers")
menu_anchor = """                    <!-- SBL v3.3.0 tools items END -->"""
menu_new = """                    <!-- SBL v3.3.0 tools items END -->
                    <!-- SBL v3.4.0 tool sheet item BEGIN -->
                    <li onclick="sblToolSheetOpen();"><a href="#"><i class="fas fa-file-alt"></i> Tool Sheet</a></li>
                    <!-- SBL v3.4.0 tool sheet item END -->"""
html = rep(html, menu_anchor, menu_new, 1, "html: the Tool Sheet menu item")
wr(os.path.join(BASE, "app-index-v56.html"), html)
print("wrote app-index-v56.html")

# ------------------------------------------------------------------
# 3. package-v3.4.0.json -- version only
# ------------------------------------------------------------------
pkg = rd(os.path.join(SRC, "package-v3.3.0.json"))
pkg = rep(pkg, '"version": "3.3.0"', '"version": "3.4.0"', 1, "package: version")
wr(os.path.join(SRC, "package-v3.4.0.json"), pkg)
print("wrote src/package-v3.4.0.json")

# ------------------------------------------------------------------
# 4. surfacing-v36.js -- ADDITIVE ONLY: piece data + DXF at EOF
# ------------------------------------------------------------------
surf = rd(os.path.join(SRC, "surfacing-v35.js"))

SURF_BLOCK = r'''
// --- SBL (v3.4.0, Dec 13 2026): THE TOOL SHEET'S PIECE + DXF BEGIN ---
// The Tool Sheet's geometry half (Dennis, Dec 13 2026
// ~14:20-14:24 EST): the dimensioned piece from THIS
// wizard, drawn as a DXF the user's CAM program (Aspire /
// VCarve Desktop / Carveco -- DXF is the one format they
// all open) can import: the TRUE slab outline (the locked
// quadrilateral of the compensated set) and the
// DIMENSIONED RECTANGLE as closed vectors at real size,
// the drawing's origin sitting on the stored 0,0, so the
// import lands true-sized with its corner at the origin.
// Everything is read off the STORED data -- the points
// store, the form store (canonical mm) -- never the
// screen, so the sheet can be made without reopening the
// wizard, and nothing is re-typed. When no dimensioned
// piece exists the answer is a plain reason, never a
// quietly empty drawing. Pure store + geometry: no DOM,
// no jQuery -- the same functions serve the dialog and
// the harness alike.
function surfToolSheetStoredPoints(data) {
  var arr = null;
  try { var raw = localStorage.getItem(SURF_SLAB_POINTS_KEY); if (raw) { arr = JSON.parse(raw); } } catch (e) { arr = null; }
  if (!arr || Object.prototype.toString.call(arr) !== "[object Array]" || !arr.length) { arr = data ? data.surfaceSlabPoints : null; }
  var out = [];
  if (arr && Object.prototype.toString.call(arr) === "[object Array]") {
    for (var i = 0; i < arr.length && out.length < 6; i++) {
      var p = arr[i];
      if (p && isFinite(parseFloat(p.x)) && isFinite(parseFloat(p.y)) && isFinite(parseFloat(p.z))) {
        out.push({ x: parseFloat(p.x), y: parseFloat(p.y), z: parseFloat(p.z) });
      }
    }
  }
  return out;
}
function surfToolSheetPieceData() {
  var data = {};
  try { var rawD = localStorage.getItem("lastSurfacingTool"); if (rawD) { var parsed = JSON.parse(rawD); if (parsed && typeof parsed == "object") { data = parsed; } } } catch (e) { data = {}; }
  var points = surfToolSheetStoredPoints(data);
  if (!points.length) { return { ok: false, reason: "No slab has been measured yet. Measure a slab in the Flattening & Dimensioning wizard and this sheet will carry its outline." }; }
  if (points.length < 6) { return { ok: false, reason: "The slab measuring is not finished - " + points.length + " of the 6 points are set. Finish measuring in the Flattening & Dimensioning wizard and the sheet can be drawn." }; }
  var dia = parseFloat(data.surfaceDiameter);
  if (!isFinite(dia) || dia <= 0) { return { ok: false, reason: "The wizard has no bit diameter on record for this piece, so its true outline cannot be worked out. Open the Flattening & Dimensioning wizard and check the bit diameter." }; }
  var truePts = surfSlabTruePoints(points, dia);
  var fr = surfSlabDatumFrame(truePts);
  if (!fr) { return { ok: false, reason: "Those set points do not outline a slab the program can draw. Re-measure the slab in the Flattening & Dimensioning wizard." }; }
  var depths = [];
  for (var i = 0; i < 4; i++) {
    var dl = (fr.quad[i].x - fr.origin.x) * fr.uL.x + (fr.quad[i].y - fr.origin.y) * fr.uL.y;
    if (dl > 1) { depths.push(dl); }
  }
  depths.sort(function(a, b) { return a - b; });
  var finishMm = parseFloat(data.surfaceSlabFinish);
  var base = { ok: true, quad: fr.quad, measW: fr.measW, measL: fr.measL, depths: depths, finishMm: isFinite(finishMm) ? finishMm : 0 };
  var tgX = parseFloat(data.surfaceSlabTargetX), tgY = parseFloat(data.surfaceSlabTargetY);
  if ((isFinite(tgX) && tgX > 0) || (isFinite(tgY) && tgY > 0)) {
    var tr = surfSlabTargetRect(truePts, isFinite(tgX) ? tgX : 0, isFinite(tgY) ? tgY : 0, dia);
    if (!tr || tr.refusal) {
      var bestTxt = "";
      if (tr && tr.best) { bestTxt = " The best we can make this piece is " + (Math.round(tr.best.w / 25.4 * 100) / 100) + " in wide and " + (Math.round(tr.best.l / 25.4 * 100) / 100) + " in long."; }
      return { ok: false, reason: "The finished size set in the wizard will not fit this piece." + bestTxt + " Accept the best size in the wizard - or clear the size - and this sheet can be drawn." };
    }
    base.rect = tr.rect; base.origin = tr.origin; base.finW = tr.w; base.finL = tr.l; base.targetSet = true;
    return base;
  }
  var soX = parseFloat(data.surfaceSlabOriginX), soY = parseFloat(data.surfaceSlabOriginY);
  base.origin = (isFinite(soX) && isFinite(soY)) ? { x: soX, y: soY } : { x: fr.origin.x, y: fr.origin.y };
  base.rect = null; base.finW = fr.measW; base.finL = fr.measL; base.targetSet = false;
  return base;
}
function surfToolSheetDxfNum(n) { return String(Math.round(n * 1000) / 1000); }
function surfToolSheetDxf() {
  var pd = surfToolSheetPieceData();
  if (!pd.ok) { return pd; }
  var O = pd.origin;
  var L = [];
  function g(c, v) { L.push(String(c)); L.push(String(v)); }
  function poly(layer, pts) {
    g(0, "LWPOLYLINE"); g(100, "AcDbEntity"); g(8, layer); g(100, "AcDbPolyline");
    g(90, pts.length); g(70, 1);
    for (var i = 0; i < pts.length; i++) { g(10, surfToolSheetDxfNum(pts[i].x - O.x)); g(20, surfToolSheetDxfNum(pts[i].y - O.y)); }
  }
  g(0, "SECTION"); g(2, "HEADER");
  g(9, "$ACADVER"); g(1, "AC1015");
  g(9, "$INSUNITS"); g(70, 4);
  g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "TABLES");
  g(0, "TABLE"); g(2, "LAYER"); g(100, "AcDbSymbolTable"); g(70, 3);
  var layers = [["SLAB-OUTLINE", 7], ["PIECE", 3], ["ORIGIN", 1]];
  for (var li = 0; li < layers.length; li++) {
    g(0, "LAYER"); g(100, "AcDbSymbolTableRecord"); g(100, "AcDbLayerTableRecord");
    g(2, layers[li][0]); g(70, 0); g(62, layers[li][1]); g(6, "Continuous");
  }
  g(0, "ENDTAB"); g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "ENTITIES");
  poly("SLAB-OUTLINE", pd.quad);
  if (pd.rect) { poly("PIECE", pd.rect); }
  g(0, "LINE"); g(100, "AcDbEntity"); g(8, "ORIGIN"); g(100, "AcDbLine");
  g(10, -10); g(20, 0); g(30, 0); g(11, 10); g(21, 0); g(31, 0);
  g(0, "LINE"); g(100, "AcDbEntity"); g(8, "ORIGIN"); g(100, "AcDbLine");
  g(10, 0); g(20, -10); g(30, 0); g(11, 0); g(21, 10); g(31, 0);
  g(0, "POINT"); g(100, "AcDbEntity"); g(8, "ORIGIN"); g(100, "AcDbPoint");
  g(10, 0); g(20, 0); g(30, 0);
  g(0, "ENDSEC");
  g(0, "EOF");
  return { ok: true, dxf: L.join("\r\n") + "\r\n", piece: pd };
}
// --- SBL (v3.4.0, Dec 13 2026): THE TOOL SHEET'S PIECE + DXF END ---
'''

if "surfToolSheetPieceData" in surf:
    print("FAIL: surfacing-v35 already carries the tool sheet block")
    sys.exit(1)
surf = surf.rstrip("\n") + "\n" + SURF_BLOCK
wr(os.path.join(SRC, "surfacing-v36.js"), surf)
print("wrote src/surfacing-v36.js")

print("patch-v340 complete")
