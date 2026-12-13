#!/usr/bin/env python3
# patch-v330.py -- SBL CONTROL v3.3.0 (Dec 13 2026, Dennis's order
# ~14:18 EST: "Now let's Implement those into the control
# program."). Built ON TOP of the v3.2.2 sources (main-v38,
# app-index-v54, package-v3.2.2, surfacing-v34). LOCAL BUILD
# ONLY -- nothing here deploys.
#
#   FEATURE 1 -- Guided edge-measuring in the slab wizard: the
#     wizard walks Dennis's four flank touches in his order
#     (right side / left flank; left side / right flank; front
#     edge = Y0 / back flank; back edge / front flank). Each Set
#     writes the reading into the EXISTING corner-edit state, so
#     the walk lands on the same corner state typed entry
#     produces -- no parallel state; v3.2.2's compensation,
#     dimension-to, the plan and the stored 0,0 all work
#     unchanged downstream.
#   FEATURE 2 -- "This Is My Machine" profile (Tools): X/Y max
#     travel, Z max height, router-or-spindle as a selectable
#     list (DeWalt 611 first), drive type (belt / lead screw /
#     servo). Persisted with the verified-save pattern.
#   FEATURE 3 -- Bit & wood library: feed is DERIVED (Dennis,
#     Dec 13 2026 ~14:25 EST): feed = actual RPM x chip load x
#     flutes; chip load set by the bit and the wood's hardness
#     (Janka -- carried in the data UNDER THE HOOD; no
#     user-facing output quotes it); actual RPM from the
#     profile's router/spindle through its dial/RPM table;
#     per-drive-type caps limit the advised feed. The answer is
#     spoken in the user's real controls: a DIAL setting for a
#     dial router, RPM for a spindle, feed in in/min. Where the
#     surfacing wizard asks feedrate/RPM, the library pick is
#     offered as an alternative to typing (typing stays).
#
# Run: python3 patch-v330.py   (from ~/workspace/openbuilds)
import hashlib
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


def sha(name):
    with open(os.path.join(BASE, name), "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


# =====================================================================
# 1. main-v39.js -- v3.3.0 label + the machine profile / library block
# =====================================================================
main = rd("src/main-v38.js")
main = rep(main, "Struck By Lightning v3.2.2", "Struck By Lightning v3.3.0", 1, "main: version label")

MAIN_BLOCK = r"""

// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) BEGIN ---
// "This Is My Machine" + the Bit & Wood Library (Dennis's design,
// Dec 13 2026 -- dimensioning-and-machine-design.md). The profile
// says what the machine IS: X/Y max travel, max Z height, the
// router-or-spindle (a selectable list, DeWalt 611 first), and
// the drive type (belt / lead screw / servo). The library says
// what the bits and woods need. Its feed rate is DERIVED, never
// stored per combination (Dennis, Dec 13 2026):
//   feed (in/min) = actual RPM x chip load x flutes
// The chip load is set by the bit and the wood's hardness
// (Janka, carried in the data under the hood -- the answers the
// program speaks are dial settings, RPM and feed rates, never
// hardness numbers). The actual RPM comes from the profile's
// router or spindle through its own dial/RPM table. The drive
// type caps the advised feed: a belt machine is not advised
// like a lead screw or a servo. Everything below is editable
// data, persisted with the verified-save pattern (write, read
// back, compare) the rest of the program uses.
var SBL_MACHINE_KEY = "sblMachineProfile";
var SBL_LIBRARY_KEY = "sblBitWoodLibrary";
var SBL_SETUP_KEY = "sblToolSetupPick";

function sblStoreSave(key, obj) {
  try {
    var s = JSON.stringify(obj);
    localStorage.setItem(key, s);
    return localStorage.getItem(key) === s;
  } catch (e) { return false; }
}
function sblStoreLoad(key) {
  try {
    var s = localStorage.getItem(key);
    return s ? JSON.parse(s) : null;
  } catch (e) { return null; }
}
function sblById(list, id) {
  if (!list) { return null; }
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
  return null;
}
function sblFmtNum(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function sblLibSeed() {
  // Routers and spindles. The DeWalt DWP611 dial table is
  // FACTORY -- DeWalt's manual, Speed Selection Chart:
  // 1=16,000  2=18,200  3=20,400  4=22,600  5=24,800  6=27,000.
  // The Makita RT0701C (10,000-30,000), Bosch Colt PR20EVS
  // (16,000-35,000) and DeWalt DW618 (8,000-24,000) figures are
  // the manufacturers' published RPM ranges; no dial table is
  // published with them, so the answer for those is an RPM
  // figure. The spindles are editable defaults (0-24,000).
  var routers = [
    { id: "dewalt-611", name: "DeWalt 611 (DWP611)", kind: "router", rpmMin: 16000, rpmMax: 27000, dial: [[1, 16000], [2, 18200], [3, 20400], [4, 22600], [5, 24800], [6, 27000]], src: "factory" },
    { id: "makita-rt0701c", name: "Makita RT0701C", kind: "router", rpmMin: 10000, rpmMax: 30000, dial: null, src: "maker range" },
    { id: "bosch-colt", name: "Bosch Colt (PR20EVS)", kind: "router", rpmMin: 16000, rpmMax: 35000, dial: null, src: "maker range" },
    { id: "dewalt-618", name: "DeWalt 618 (DW618)", kind: "router", rpmMin: 8000, rpmMax: 24000, dial: null, src: "maker range" },
    { id: "spindle-65", name: "65mm spindle (VFD)", kind: "spindle", rpmMin: 0, rpmMax: 24000, dial: null, src: "default" },
    { id: "spindle-80", name: "80mm spindle 1.5-2.2kW (VFD)", kind: "spindle", rpmMin: 0, rpmMax: 24000, dial: null, src: "default" }
  ];
  // Bits. chipRef = chip load (inches per tooth) in the
  // reference wood (red oak); rpmTarget = the speed the bit
  // wants before the machine's own table has its say.
  var bits = [
    { id: "upcut-250", name: "1/4 in upcut spiral", diaMm: 6.35, flutes: 2, chipRef: 0.002, rpmTarget: 20000 },
    { id: "downcut-125", name: "1/8 in downcut spiral", diaMm: 3.175, flutes: 2, chipRef: 0.001, rpmTarget: 22000 },
    { id: "surface-1250", name: "1-1/4 in surfacing bit", diaMm: 31.75, flutes: 2, chipRef: 0.004, rpmTarget: 14000 },
    { id: "vbit-90", name: "90 degree V-bit", diaMm: 12.7, flutes: 2, chipRef: 0.0015, rpmTarget: 18000 }
  ];
  // Woods. janka = published Janka side hardness (USDA Forest
  // Products Laboratory, Wood Handbook FPL-GTR-282, at 12%
  // moisture) -- the reason the woods feed differently. It
  // stays under the hood: nothing the program shows quotes it.
  var woods = [
    { id: "red-oak", name: "Red Oak", janka: 1290 },
    { id: "hard-maple", name: "Hard Maple", janka: 1450 },
    { id: "white-oak", name: "White Oak", janka: 1360 },
    { id: "black-walnut", name: "Black Walnut", janka: 1010 },
    { id: "black-cherry", name: "Black Cherry", janka: 950 },
    { id: "poplar", name: "Poplar", janka: 540 },
    { id: "white-pine", name: "Eastern White Pine", janka: 380 }
  ];
  return {
    version: 1,
    routers: routers, bits: bits, woods: woods,
    chipHardnessRef: 1290, chipHardnessExp: 0.5,
    driveCaps: { belt: 120, leadscrew: 200, servo: 300 },
    driveDepth: { belt: 0.8, leadscrew: 1, servo: 1.15 },
    passes: {
      roughing: { chipFactor: 1, depthDiaFactor: 0.5 },
      finishing: { chipFactor: 0.6, stepoverPct: 10 }
    }
  };
}
function sblLibLoad() {
  var lib = sblStoreLoad(SBL_LIBRARY_KEY);
  if (!lib || !lib.routers || !lib.bits || !lib.woods || !lib.driveCaps) {
    lib = sblLibSeed();
    sblStoreSave(SBL_LIBRARY_KEY, lib);
  }
  return lib;
}
function sblLibSave(lib) { return sblStoreSave(SBL_LIBRARY_KEY, lib); }
function sblMachineLoad() { return sblStoreLoad(SBL_MACHINE_KEY); }
function sblMachineSave(profile) { return sblStoreSave(SBL_MACHINE_KEY, profile); }
// The user's saved setup: the last bit / wood / drive picked in
// the Tool Setup, remembered (verified save) so their setup is
// still their setup next time they open it.
function sblSetupPickLoad() { return sblStoreLoad(SBL_SETUP_KEY); }
function sblSetupPickSave(pick) { return sblStoreSave(SBL_SETUP_KEY, pick); }
function sblLibDialFor(router, rpm) {
  if (!router || !router.dial || !router.dial.length) { return null; }
  var best = null, bestD = null;
  for (var i = 0; i < router.dial.length; i++) {
    var d = Math.abs(router.dial[i][1] - rpm);
    if (bestD === null || d < bestD) { bestD = d; best = router.dial[i][0]; }
  }
  return best;
}
function sblLibHardnessFactor(lib, wood) {
  var ref = lib.chipHardnessRef || 1290;
  var exp = (typeof lib.chipHardnessExp === "number") ? lib.chipHardnessExp : 0.5;
  var j = (wood && wood.janka > 0) ? wood.janka : ref;
  return Math.pow(ref / j, exp);
}
function sblLibChipLoad(lib, bit, wood) {
  return bit.chipRef * sblLibHardnessFactor(lib, wood);
}
function sblLibAdvice(profile, lib, bitId, woodId) {
  if (!profile || !lib) { return null; }
  var bit = sblById(lib.bits, bitId);
  var wood = sblById(lib.woods, woodId);
  var router = sblById(lib.routers, profile.cutter);
  if (!bit || !wood || !router) { return null; }
  var dial = sblLibDialFor(router, bit.rpmTarget);
  var rpm = null, i;
  if (dial !== null) {
    for (i = 0; i < router.dial.length; i++) { if (router.dial[i][0] === dial) { rpm = router.dial[i][1]; } }
  } else {
    rpm = Math.max(router.rpmMin || 0, Math.min(router.rpmMax || bit.rpmTarget, bit.rpmTarget));
  }
  var chip = sblLibChipLoad(lib, bit, wood);
  var cap = (lib.driveCaps && lib.driveCaps[profile.drive]) || 0;
  var pf = lib.passes || { roughing: { chipFactor: 1, depthDiaFactor: 0.5 }, finishing: { chipFactor: 0.6, stepoverPct: 10 } };
  var depthFactor = (lib.driveDepth && lib.driveDepth[profile.drive]) || 1;
  var depthMm = (bit.diaMm || 0) * (pf.roughing.depthDiaFactor || 0.5) * sblLibHardnessFactor(lib, wood) * depthFactor;
  var depthIn = depthMm / 25.4;
  function passFeed(factor) {
    var f = Math.round((rpm * chip * factor * (bit.flutes || 1)) / 5) * 5;
    if (cap > 0 && f > cap) { f = cap; }
    if (f < 5) { f = 5; }
    return f;
  }
  var roughRaw = Math.round((rpm * chip * (pf.roughing.chipFactor || 1) * (bit.flutes || 1)) / 5) * 5;
  var capped = cap > 0 && roughRaw > cap;
  var feed = passFeed(pf.roughing.chipFactor || 1);
  var finFeed = passFeed(pf.finishing.chipFactor || 0.6);
  var driveWord = profile.drive === "belt" ? "belt driven" : (profile.drive === "leadscrew" ? "lead screw" : (profile.drive === "servo" ? "servo" : String(profile.drive || "")));
  var head = "Hey - your " + driveWord + " machine, " + router.name + ", " + bit.name + " in " + wood.name + ": ";
  var tail;
  if (dial !== null) { tail = "your dial setting at " + dial + " and your feed rate at " + feed + " in/min."; }
  else if (router.kind === "spindle") { tail = "set " + sblFmtNum(rpm) + " RPM and your feed rate at " + feed + " in/min."; }
  else { tail = "set it to about " + sblFmtNum(rpm) + " RPM and your feed rate at " + feed + " in/min."; }
  if (capped) { tail += " (That is all a " + driveWord + " machine should be asked for on this pick.)"; }
  var speedLine = dial !== null ? ("dial setting " + dial + " (" + sblFmtNum(rpm) + " RPM)") : (router.kind === "spindle" ? (sblFmtNum(rpm) + " RPM") : ("about " + sblFmtNum(rpm) + " RPM"));
  var sheet =
    "TOOL SETUP - take this into your CAM program (Aspire / VCarve / Carveco)\n" +
    "Machine: " + driveWord + ", " + router.name + "\n" +
    "Bit: " + bit.name + " (" + (bit.diaMm || 0) + " mm, " + (bit.flutes || 1) + " flutes)\n" +
    "Wood: " + wood.name + "\n\n" +
    "3D ROUGHING PASS\n" +
    "  Speed: " + speedLine + "\n" +
    "  Feed rate: " + feed + " in/min\n" +
    "  Depth per pass: " + depthIn.toFixed(3) + " in (" + (Math.round(depthMm * 10) / 10) + " mm)\n\n" +
    "3D FINISHING PASS\n" +
    "  Speed: " + speedLine + "\n" +
    "  Feed rate: " + finFeed + " in/min\n" +
    "  Stepover: " + (pf.finishing.stepoverPct || 10) + "% of bit diameter\n\n" +
    "Enter these when you generate the roughing and finishing toolpaths in your CAM program.";
  return {
    rpm: rpm, dial: dial, feedIpm: feed, chipLoad: chip, capped: capped, text: head + tail,
    passes: {
      roughing: { feedIpm: feed, depthMm: depthMm, depthIn: depthIn },
      finishing: { feedIpm: finFeed, stepoverPct: pf.finishing.stepoverPct || 10 }
    },
    sheet: sheet
  };
}
function sblOptionsHtml(list, selId, labelFn) {
  var s = "";
  for (var i = 0; i < list.length; i++) {
    s += "<option value='" + list[i].id + "'" + (list[i].id === selId ? " selected" : "") + ">" + labelFn(list[i]) + "</option>";
  }
  return s;
}
function sblFieldStr(id) { var el = document.getElementById(id); return el ? String(el.value || "") : ""; }
function sblFieldNum(id) { var el = document.getElementById(id); var v = el ? parseFloat(el.value) : NaN; return isNaN(v) ? 0 : v; }
function sblSetField(id, v) { var el = document.getElementById(id); if (el) { el.value = v; } }
function sblSetHtml(id, h) { var el = document.getElementById(id); if (el) { el.innerHTML = h; } }
function sblMachineOpen() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad() || { travelX: 0, travelY: 0, travelZ: 0, cutter: "dewalt-611", drive: "belt" };
  function inch(mm) { return mm ? String(Math.round((mm / 25.4) * 100) / 100) : ""; }
  var cutterOpts = sblOptionsHtml(lib.routers, prof.cutter, function(r) { return r.name; });
  cutterOpts += "<option value='custom-new'>+ Add my own router / spindle...</option>";
  var drives = [{ id: "belt", name: "Belt" }, { id: "leadscrew", name: "Lead screw" }, { id: "servo", name: "Servo" }];
  var html =
    "<p>Tell the program what your machine is, once. From then on the Tool Setup speaks to THIS machine - its router or spindle, its drive.</p>" +
    "<div class='row mb-2'><label class='cell-sm-6'>X max travel (inches)</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchTravelX' value='" + inch(prof.travelX) + "'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Y max travel (inches)</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchTravelY' value='" + inch(prof.travelY) + "'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Max Z height (inches)</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchTravelZ' value='" + inch(prof.travelZ) + "'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Router or spindle</label><div class='cell-sm-6'><select id='sblMchCutter' onchange='sblMachineCutterChanged()'>" + cutterOpts + "</select></div></div>" +
    "<div id='sblMchCustomRow' style='display:none; border:1px solid #555; padding:8px; margin-bottom:8px;'>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Its name</label><div class='cell-sm-6'><input type='text' id='sblMchCustomName'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Kind</label><div class='cell-sm-6'><select id='sblMchCustomKind'><option value='router'>Router</option><option value='spindle'>Spindle</option></select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Lowest RPM</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchCustomMin' value='0'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Highest RPM</label><div class='cell-sm-6'><input type='number' step='any' id='sblMchCustomMax' value='24000'></div></div>" +
    "</div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Drive type</label><div class='cell-sm-6'><select id='sblMchDrive'>" + sblOptionsHtml(drives, prof.drive, function(d) { return d.name; }) + "</select></div></div>" +
    "<p id='sblMchMsg' class='fg-red'></p>" +
    "<p><button class='button success' onclick='sblMachineSaveFromDialog()'>Save my machine</button> <button class='button js-dialog-close'>Cancel</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-cog'></i> This Is My Machine", content: html, toTop: true, width: 560, clsDialog: "dark" });
  sblMachineCutterChanged();
}
function sblMachineCutterChanged() {
  var sel = document.getElementById("sblMchCutter");
  var row = document.getElementById("sblMchCustomRow");
  if (sel && row && row.style) { row.style.display = sel.value === "custom-new" ? "" : "none"; }
}
function sblMachineSaveFromDialog() {
  var lib = sblLibLoad();
  var cutter = sblFieldStr("sblMchCutter");
  if (cutter === "custom-new") {
    var rtr = {
      id: "custom-" + new Date().getTime(),
      name: sblFieldStr("sblMchCustomName") || "My router / spindle",
      kind: sblFieldStr("sblMchCustomKind") || "router",
      rpmMin: sblFieldNum("sblMchCustomMin") || 0,
      rpmMax: sblFieldNum("sblMchCustomMax") || 24000,
      dial: null, src: "custom"
    };
    lib.routers.push(rtr);
    if (!sblLibSave(lib)) { sblSetHtml("sblMchMsg", "The new router could not be saved - storage refused the write."); return; }
    cutter = rtr.id;
  }
  var prof = {
    travelX: sblFieldNum("sblMchTravelX") * 25.4,
    travelY: sblFieldNum("sblMchTravelY") * 25.4,
    travelZ: sblFieldNum("sblMchTravelZ") * 25.4,
    cutter: cutter,
    drive: sblFieldStr("sblMchDrive") || "belt"
  };
  if (!sblMachineSave(prof)) { sblSetHtml("sblMchMsg", "The profile could not be saved - storage refused the write."); return; }
  Metro.dialog.close();
}
function sblToolSetupOpen() {
  var lib = sblLibLoad();
  var prof = sblMachineLoad();
  var pick = sblSetupPickLoad() || {};
  var bitSel = (pick.bitId && sblById(lib.bits, pick.bitId)) ? pick.bitId : (lib.bits.length ? lib.bits[0].id : "");
  var woodSel = (pick.woodId && sblById(lib.woods, pick.woodId)) ? pick.woodId : (lib.woods.length ? lib.woods[0].id : "");
  var drive = pick.drive || (prof ? prof.drive : "belt");
  var drives = [{ id: "belt", name: "Belt" }, { id: "leadscrew", name: "Lead screw" }, { id: "servo", name: "Servo" }];
  var html =
    "<p>Set up your tool here - bit, wood, and YOUR machine - and the program writes the tool sheet: the numbers you carry into your CAM program (Aspire, VCarve, Carveco) when you generate the 3D roughing and 3D finishing passes. The feed follows the bit, the wood, and the speed your machine will actually run.</p>" +
    (prof ? "" : "<p class='fg-amber'>No machine profile yet - set one under This Is My Machine so the sheet speaks to your machine.</p>") +
    "<div class='row mb-2'><label class='cell-sm-6'>Bit</label><div class='cell-sm-6'><select id='sblLibBitSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(lib.bits, bitSel, function(b) { return b.name; }) + "</select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Wood</label><div class='cell-sm-6'><select id='sblLibWoodSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(lib.woods, woodSel, function(w) { return w.name; }) + "</select></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Drive</label><div class='cell-sm-6'><select id='sblLibDriveSel' onchange='sblLibraryRefresh()'>" + sblOptionsHtml(drives, drive, function(d) { return d.name; }) + "</select></div></div>" +
    "<textarea id='sblLibSheet' readonly rows='15' style='width:100%; font-family:monospace; margin:8px 0;'></textarea>" +
    "<fieldset style='border:1px solid #555; padding:8px; margin-bottom:8px;'><legend>The setup data underneath - your numbers, make them your own</legend>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Chip load (in per tooth)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibChipIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Speed the bit wants (RPM)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibRpmTargetIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Flutes</label><div class='cell-sm-6'><input type='number' step='1' id='sblLibFlutesIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Diameter (mm)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibDiaIn'></div></div>" +
    "</fieldset>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Feed limit for the drive above (in/min)</label><div class='cell-sm-6'><input type='number' step='any' id='sblLibCapIn'></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Add a bit</label><div class='cell-sm-6'><input type='text' id='sblLibNewBitName' placeholder='Name'> <input type='number' step='any' id='sblLibNewBitDia' placeholder='Dia (mm)' style='width:90px;'> <button class='button small' onclick='sblLibraryAddBit()'>Add bit</button></div></div>" +
    "<div class='row mb-2'><label class='cell-sm-6'>Add a wood</label><div class='cell-sm-6'><input type='text' id='sblLibNewWoodName' placeholder='Name'> <select id='sblLibNewWoodClass'><option value='hard'>Hard, like oak</option><option value='medium'>Medium, like walnut</option><option value='soft'>Soft, like pine</option></select> <button class='button small' onclick='sblLibraryAddWood()'>Add wood</button></div></div>" +
    "<p id='sblLibMsg' class='fg-red'></p>" +
    "<p><button class='button success' onclick='sblLibrarySave()'>Save the setup data</button> <button class='button js-dialog-close'>Close</button></p>";
  Metro.dialog.create({ title: "<i class='fas fa-wrench'></i> Tool Setup", content: html, toTop: true, width: 600, clsDialog: "dark" });
  sblLibraryRefresh();
}
function sblLibraryRefresh() {
  var lib = sblLibLoad();
  var bit = sblById(lib.bits, sblFieldStr("sblLibBitSel"));
  var wood = sblById(lib.woods, sblFieldStr("sblLibWoodSel"));
  var drive = sblFieldStr("sblLibDriveSel") || "belt";
  if (bit) {
    sblSetField("sblLibChipIn", bit.chipRef);
    sblSetField("sblLibRpmTargetIn", bit.rpmTarget);
    sblSetField("sblLibFlutesIn", bit.flutes);
    sblSetField("sblLibDiaIn", bit.diaMm);
  }
  sblSetupPickSave({ bitId: bit ? bit.id : "", woodId: wood ? wood.id : "", drive: drive });
  if (lib.driveCaps && lib.driveCaps[drive]) { sblSetField("sblLibCapIn", lib.driveCaps[drive]); }
  var prof = sblMachineLoad();
  if (!prof) { sblSetField("sblLibSheet", "Set up This Is My Machine first - then the tool sheet for your machine shows here."); return; }
  var p2 = { travelX: prof.travelX, travelY: prof.travelY, travelZ: prof.travelZ, cutter: prof.cutter, drive: drive };
  var adv = sblLibAdvice(p2, lib, bit ? bit.id : "", wood ? wood.id : "");
  sblSetField("sblLibSheet", adv ? adv.sheet : "No sheet for that pick yet.");
}
function sblLibrarySave() {
  var lib = sblLibLoad();
  var bit = sblById(lib.bits, sblFieldStr("sblLibBitSel"));
  if (bit) {
    var chip = parseFloat(sblFieldStr("sblLibChipIn"));
    if (chip > 0) { bit.chipRef = chip; }
    var rt = parseFloat(sblFieldStr("sblLibRpmTargetIn"));
    if (rt > 0) { bit.rpmTarget = rt; }
    var fl = parseInt(sblFieldStr("sblLibFlutesIn"), 10);
    if (fl > 0) { bit.flutes = fl; }
    var dia = parseFloat(sblFieldStr("sblLibDiaIn"));
    if (dia > 0) { bit.diaMm = dia; }
  }
  var drive = sblFieldStr("sblLibDriveSel") || "belt";
  var cap = parseFloat(sblFieldStr("sblLibCapIn"));
  if (cap > 0 && lib.driveCaps) { lib.driveCaps[drive] = cap; }
  if (!sblLibSave(lib)) { sblSetHtml("sblLibMsg", "The library could not be saved - storage refused the write."); return; }
  sblSetHtml("sblLibMsg", "");
  sblLibraryRefresh();
}
function sblLibraryAddBit() {
  var lib = sblLibLoad();
  var name = sblFieldStr("sblLibNewBitName");
  if (!name) { sblSetHtml("sblLibMsg", "Give the bit a name first."); return; }
  var nb = { id: "bit-" + new Date().getTime(), name: name, diaMm: sblFieldNum("sblLibNewBitDia") || 6.35, flutes: 2, chipRef: 0.002, rpmTarget: 20000 };
  lib.bits.push(nb);
  if (!sblLibSave(lib)) { sblSetHtml("sblLibMsg", "The bit could not be saved - storage refused the write."); return; }
  var sel = document.getElementById("sblLibBitSel");
  if (sel) { sel.innerHTML = sblOptionsHtml(lib.bits, nb.id, function(b) { return b.name; }); sel.value = nb.id; }
  sblSetHtml("sblLibMsg", "");
  sblLibraryRefresh();
}
function sblLibraryAddWood() {
  var lib = sblLibLoad();
  var name = sblFieldStr("sblLibNewWoodName");
  if (!name) { sblSetHtml("sblLibMsg", "Give the wood a name first."); return; }
  var cls = sblFieldStr("sblLibNewWoodClass") || "medium";
  var janka = cls === "hard" ? 1290 : (cls === "soft" ? 450 : 1000);
  var nw = { id: "wood-" + new Date().getTime(), name: name, janka: janka };
  lib.woods.push(nw);
  if (!sblLibSave(lib)) { sblSetHtml("sblLibMsg", "The wood could not be saved - storage refused the write."); return; }
  var sel = document.getElementById("sblLibWoodSel");
  if (sel) { sel.innerHTML = sblOptionsHtml(lib.woods, nw.id, function(w) { return w.name; }); sel.value = nw.id; }
  sblSetHtml("sblLibMsg", "");
  sblLibraryRefresh();
}
// --- SBL Machine profile + bit & wood library (main-v39, v3.3.0, Dec 13 2026) END -----
"""

main = main + MAIN_BLOCK
wr("src/main-v39.js", main)
print("wrote src/main-v39.js")


# =====================================================================
# 2. app-index-v55.html -- stamps + the two Tools menu items
# =====================================================================
html = rd("app-index-v54.html")
html = rep(html, "app-index-v54", "app-index-v55", 3, "html: self stamp")
html = rep(html, "main-v38 fires", "main-v39 fires", 1, "html: main stamp")
html = rep(html, "v3.2.2", "v3.3.0", 6, "html: version stamps")
TOOLS_ITEMS = """<li onclick="populateSurfaceToolForm();"><a href="#"><i class="fas fa-exchange-alt"></i> Surfacing / Flattening Wizard</a></li>
                    <!-- SBL v3.3.0 tools items BEGIN -->
                    <li onclick="sblMachineOpen();"><a href="#"><i class="fas fa-cog"></i> This Is My Machine</a></li>
                    <li onclick="sblToolSetupOpen();"><a href="#"><i class="fas fa-wrench"></i> Tool Setup</a></li>
                    <!-- SBL v3.3.0 tools items END -->"""
html = rep(
    html,
    '<li onclick="populateSurfaceToolForm();"><a href="#"><i class="fas fa-exchange-alt"></i> Surfacing / Flattening Wizard</a></li>',
    TOOLS_ITEMS,
    1,
    "html: This Is My Machine + Bit & Wood Library menu items",
)
wr("app-index-v55.html", html)
print("wrote app-index-v55.html")

# =====================================================================
# 3. package-v3.3.0.json
# =====================================================================
pkg = rd("src/package-v3.2.2.json")
pkg = rep(pkg, '"version": "3.2.2"', '"version": "3.3.0"', 1, "package: version")
wr("src/package-v3.3.0.json", pkg)
print("wrote src/package-v3.3.0.json")


# =====================================================================
# 4. surfacing-v35.js -- guided edge-measuring + the Tool Setup row
# =====================================================================
surf = rd("src/surfacing-v34.js")

# -- 4a. Stage 1: the Tool Setup pick row (typing stays) --------------
LIB_ROW = """          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Tool Setup<br> <small class="dark">Pick a bit and a wood - your tool setup sets Feedrate and RPM for your machine</small></label>
            <div class="cell-sm-6">
              <select id="surfLibBit"></select>
              <select id="surfLibWood" style="margin-top:4px;"></select>
              <button type="button" class="button primary small" style="margin-top:4px;" onclick="surfLibAsk()">Use my tool setup</button>
              <div id="surfLibAnswer" style="margin-top:4px;"></div>
            </div>
          </div>
"""
surf = rep(
    surf,
    """          <div class="row mb-2">
            <label class="cell-sm-6">Width (<span class="surf-len-unit">mm</span>)<br> <small class="dark">X-Axis</small></label>""",
    LIB_ROW + """          <div class="row mb-2">
            <label class="cell-sm-6">Width (<span class="surf-len-unit">mm</span>)<br> <small class="dark">X-Axis</small></label>""",
    1,
    "surfacing: Tool Setup pick row on Stage 1",
)

# -- 4b. populate: fill the pick lists when the wizard opens ----------
surf = rep(
    surf,
    "  surfFormBindSave();\n}",
    "  surfFormBindSave();\n  if (typeof surfLibFill == \"function\") { surfLibFill(); }\n}",
    1,
    "surfacing: populate fills the Tool Setup lists",
)

# -- 4c. guided-walk state, beside the corner edits it writes into ----
surf = rep(
    surf,
    "var surfSlabCornerEdits = {};",
    """var surfSlabCornerEdits = {};
// SBL (v3.3.0, Dec 13 2026): GUIDED EDGE-MEASURING state --
// Dennis's four flank touches, walked step by step (design
// note: dimensioning-and-machine-design.md). Session state
// only, exactly like the corner edits: each Set writes its
// reading INTO surfSlabCornerEdits, so the walk lands on the
// same corner state typed entry produces -- no parallel
// state, and everything downstream (the half-cutter
// compensation, dimension-to, the plan, the stored 0,0)
// works unchanged.
var surfSlabGuideStep = 0; // 0 = not walking, 1..4 = the touch being set, 5 = all four edges set
var surfSlabGuideEdges = { xMax: null, xMin: null, yMin: null, yMax: null }; // the four readings (mm), as set
var surfSlabGuideSteps = [
  null,
  { key: "xMax", axis: "x", corners: [3, 5], title: "Edge 1 of 4 - the slab's RIGHT side", body: "Run the cutter along the slab's right side, in Y, until the LEFT side of the cutter just kisses the slab's right edge - then press Set this edge. This edge is where X = 0 comes from." },
  { key: "xMin", axis: "x", corners: [0, 2], title: "Edge 2 of 4 - the slab's LEFT side", body: "The other end now: the RIGHT side of the cutter against the slab's left edge - then Set." },
  { key: "yMin", axis: "y", corners: [0, 3], title: "Edge 3 of 4 - the edge CLOSEST TO YOU", body: "The front edge, nearest the operator. Cutter in front of the slab: the BACK side of the cutter against that edge - then Set. This edge is Y0." },
  { key: "yMax", axis: "y", corners: [2, 5], title: "Edge 4 of 4 - the BACK edge", body: "The edge farthest from you. Cutter behind the slab: the FRONT side of the cutter against the back edge - then Set." }
];""",
    1,
    "surfacing: guided-walk state",
)

# -- 4d. the walk's functions + the Tool Setup pick functions ---------
GUIDE_FUNCS = r"""
// SBL (v3.3.0, Dec 13 2026): GUIDED EDGE-MEASURING -- the
// wizard walks the user through Dennis's four flank touches
// in his order. Every Set reads the machine position exactly
// like a capture does, and writes the reading into the corner
// edits for the two corners on that edge -- the SAME state
// typed entry writes -- so the corners the walk produces are
// the corners the rest of the wizard already understands.
function surfSlabGuideStart() {
  surfSlabGuideStep = 1;
  surfSlabGuideEdges = { xMax: null, xMin: null, yMin: null, yMax: null };
  surfSlabRender();
}
function surfSlabGuideStop() {
  surfSlabGuideStep = 0;
  surfSlabRender();
}
function surfSlabGuideBack() {
  if (surfSlabGuideStep >= 2 && surfSlabGuideStep <= 5) { surfSlabGuideStep = surfSlabGuideStep - 1; }
  surfSlabRender();
}
function surfSlabGuideSet() {
  if (surfSlabGuideStep < 1 || surfSlabGuideStep > 4) { return; }
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg("Machine is not connected - connect before setting an edge."); return; }
  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg("A job is running - the edges wait until it finishes."); return; }
  var st = surfStatus();
  if (!st || !st.machine || !st.machine.position || !st.machine.position.work) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
  var def = surfSlabGuideSteps[surfSlabGuideStep];
  var val = st.machine.position.work[def.axis];
  if (typeof val != "number" || !isFinite(val)) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
  surfSlabGuideEdges[def.key] = val;
  for (var k = 0; k < def.corners.length; k++) {
    var ci = def.corners[k];
    if (!surfSlabCornerEdits[ci]) { surfSlabCornerEdits[ci] = {}; }
    surfSlabCornerEdits[ci][def.axis] = val;
  }
  var done = surfSlabGuideStep >= 4;
  surfSlabGuideStep = done ? 5 : surfSlabGuideStep + 1;
  surfSlabRender();
  if (done) { surfSlabMsg("All four edges are set - the corner boxes carry the readings. Now capture the six heights; each one lands on the edges you just measured."); }
}
// Where a circle-side Z entry lands when the edges came from
// the walk: the point's own edges (a corner), or its end edge
// and the middle of the front/back edges (a middle point).
// Fraction-based off the layout grid, so it holds for either
// grain direction. Null until all four edges are set.
function surfSlabGuideTarget(i) {
  if (typeof surfSlabGuideEdges == "undefined" || !surfSlabGuideEdges) { return null; }
  var e = surfSlabGuideEdges;
  if (e.xMax === null || e.xMax === undefined || e.xMin === null || e.xMin === undefined || e.yMin === null || e.yMin === undefined || e.yMax === null || e.yMax === undefined) { return null; }
  var lp = surfSlabLayoutPoint(i);
  var mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, j, q;
  for (j = 0; j < 6; j++) { q = surfSlabLayoutPoint(j); if (q.x < mnx) { mnx = q.x; } if (q.x > mxx) { mxx = q.x; } if (q.y < mny) { mny = q.y; } if (q.y > mxy) { mxy = q.y; } }
  var fx = (mxx > mnx) ? (lp.x - mnx) / (mxx - mnx) : 0;
  var fy = (mxy > mny) ? (lp.y - mny) / (mxy - mny) : 0;
  return { x: e.xMin + fx * (e.xMax - e.xMin), y: e.yMin + fy * (e.yMax - e.yMin), z: lp.z };
}
// The diagram walks with the user: edges already set draw
// green, the edge being set draws red, on the outline itself.
function surfSlabGuideSvgEdges() {
  var step = (typeof surfSlabGuideStep != "undefined") ? surfSlabGuideStep : 0;
  var e = (typeof surfSlabGuideEdges != "undefined" && surfSlabGuideEdges) ? surfSlabGuideEdges : null;
  if (!e || step < 1) { return ""; }
  var lines = {
    xMax: "<line x1='400' y1='28' x2='400' y2='178' ",
    xMin: "<line x1='100' y1='28' x2='100' y2='178' ",
    yMin: "<line x1='100' y1='28' x2='400' y2='28' ",
    yMax: "<line x1='100' y1='178' x2='400' y2='178' "
  };
  var keys = ["xMax", "xMin", "yMin", "yMax"];
  var s = "";
  for (var i = 0; i < keys.length; i++) {
    if (e[keys[i]] !== null && e[keys[i]] !== undefined) {
      s += lines[keys[i]] + "stroke='#2e9e4f' stroke-width='5' data-guide-set='" + keys[i] + "'/>";
    }
  }
  if (step >= 1 && step <= 4 && typeof surfSlabGuideSteps != "undefined" && surfSlabGuideSteps[step]) {
    var active = surfSlabGuideSteps[step].key;
    s += lines[active] + "stroke='#d40000' stroke-width='5' data-guide-active='" + active + "'/>";
  }
  return s;
}
function surfSlabGuidePanelHtml() {
  var step = (typeof surfSlabGuideStep != "undefined") ? surfSlabGuideStep : 0;
  if (step >= 1 && step <= 4 && typeof surfSlabGuideSteps != "undefined" && surfSlabGuideSteps[step]) {
    var def = surfSlabGuideSteps[step];
    var e = (typeof surfSlabGuideEdges != "undefined" && surfSlabGuideEdges) ? surfSlabGuideEdges : {};
    function mark(k) { return (e[k] !== null && e[k] !== undefined) ? " <b class='fg-green'>set</b>" : ""; }
    return "<div style='border:2px solid #d40000; padding:8px; margin-bottom:8px;'>" +
      "<b>Measuring the edges - " + def.title + "</b>" +
      "<p>" + def.body + "</p>" +
      "<p style='font-size:0.9em;'>Right side" + mark("xMax") + " &middot; Left side" + mark("xMin") + " &middot; Front (Y0)" + mark("yMin") + " &middot; Back" + mark("yMax") + "</p>" +
      "<p><button class='button success' onclick='surfSlabGuideSet()'>Set this edge</button> " +
      (step > 1 ? "<button class='button' onclick='surfSlabGuideBack()'>Back</button> " : "") +
      "<button class='button' onclick='surfSlabGuideStop()'>Stop the walk</button></p></div>";
  }
  if (step == 5) {
    return "<div style='border:2px solid #2e9e4f; padding:8px; margin-bottom:8px;'><b>Edges measured by the walk.</b> The corner boxes carry the four readings - capture the six heights and each point lands on those edges. <button class='button small' onclick='surfSlabGuideStart()'>Re-measure the edges</button></div>";
  }
  if (typeof surfSlabPoints != "undefined" && surfSlabPoints.length == 0) {
    return "<div style='border:2px solid #2e9e4f; padding:8px; margin-bottom:8px;'><b>Measure the edges by touch:</b> the wizard walks you around the slab, one edge at a time - touch the cutter to each edge and Set it. No guessing where 0,0 is, ever. <button class='button success' onclick='surfSlabGuideStart()'>Walk me through the edges</button><p style='font-size:0.9em;'>Or type the corners below, the way it has always worked.</p></div>";
  }
  return "";
}
// SBL (v3.3.0, Dec 13 2026): the Tool Setup pick on Stage 1 --
// the lists come from the setup data (main program), and Ask
// fills Feedrate and RPM with the setup's answer for THIS
// machine. Typing stays exactly as it was.
function surfLibFill() {
  try {
    if (typeof sblLibLoad != "function" || typeof sblById != "function") { return; }
    var lib = sblLibLoad();
    if (!lib || !lib.bits || !lib.woods) { return; }
    var bitOpts = "", woodOpts = "", i;
    for (i = 0; i < lib.bits.length; i++) { bitOpts += "<option value='" + lib.bits[i].id + "'>" + lib.bits[i].name + "</option>"; }
    for (i = 0; i < lib.woods.length; i++) { woodOpts += "<option value='" + lib.woods[i].id + "'>" + lib.woods[i].name + "</option>"; }
    var curBit = $("#surfLibBit").val();
    var curWood = $("#surfLibWood").val();
    $("#surfLibBit").html(bitOpts);
    $("#surfLibWood").html(woodOpts);
    if (curBit && sblById(lib.bits, curBit)) { $("#surfLibBit").val(curBit); }
    if (curWood && sblById(lib.woods, curWood)) { $("#surfLibWood").val(curWood); }
  } catch (e) {}
}
function surfLibAsk() {
  function say(t) { $("#surfLibAnswer").html(t); }
  if (typeof sblLibAdvice != "function" || typeof sblLibLoad != "function" || typeof sblMachineLoad != "function") {
    say("The tool setup lives in the main program - it is not loaded here."); return;
  }
  var lib = sblLibLoad();
  var prof = sblMachineLoad();
  if (!prof) { say("Tell the program your machine first - Wizards &amp; Tools, This Is My Machine - then your tool setup can speak to it."); return; }
  var adv = sblLibAdvice(prof, lib, $("#surfLibBit").val(), $("#surfLibWood").val());
  if (!adv) { say("The tool setup has no answer for that pick yet."); return; }
  var feedDisp = (typeof surfCurrentUnits != "undefined" && surfCurrentUnits == "in") ? adv.feedIpm : Math.round(adv.feedIpm * 25.4);
  $("#surfaceFeedrate").val(feedDisp);
  $("#surfaceRPM").val(adv.rpm);
  if (typeof surfFormSaveNow == "function") { surfFormSaveNow(); }
  say("<b>" + adv.text + "</b> Feedrate and RPM are filled in above - change them if you know better.");
}
"""
surf = rep(
    surf,
    "function surfSlabAddCircleZ() {",
    GUIDE_FUNCS + "function surfSlabAddCircleZ() {",
    1,
    "surfacing: guided-walk + Tool Setup functions",
)

# -- 4e. circle-Z lands on the walked edges when they exist -----------
surf = rep(
    surf,
    "  var lp = surfSlabCornerTarget(surfSlabPoints.length);",
    """  var lp = (typeof surfSlabGuideTarget == "function") ? surfSlabGuideTarget(surfSlabPoints.length) : null;
  if (!lp) { lp = surfSlabCornerTarget(surfSlabPoints.length); }""",
    1,
    "surfacing: circle-Z prefers the walked edges",
)

# -- 4f. the capture diagram walks with the user ----------------------
surf = rep(
    surf,
    """    "<rect x='100' y='28' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";""",
    """    "<rect x='100' y='28' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";
  if (typeof surfSlabGuideSvgEdges == "function") { s += surfSlabGuideSvgEdges(); }""",
    1,
    "surfacing: diagram edge overlay",
)

# -- 4g. the capture screen: walk panel in, hand controls step aside --
surf = rep(
    surf,
    """    "<p id='surfSlabMsg' class='fg-cyan'></p>" +
    surfSlabJogPad() +
    "<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +""",
    """    "<p id='surfSlabMsg' class='fg-cyan'></p>" +
    ((typeof surfSlabGuidePanelHtml == "function") ? surfSlabGuidePanelHtml() : "") +
    surfSlabJogPad() +
    ((typeof surfSlabGuideStep != "undefined" && surfSlabGuideStep >= 1 && surfSlabGuideStep <= 4) ? "" : ("<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +""",
    1,
    "surfacing: capture screen walk panel (open)",
)
surf = rep(
    surf,
    """    (surfSlabPoints.length ? "<button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Clear all captured points</button>" : "") + "</p>" +
    surfSlabManualBlock() +
    "</div></div>\"""",
    """    (surfSlabPoints.length ? "<button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Clear all captured points</button>" : "") + "</p>" +
    surfSlabManualBlock())) +
    "</div></div>\"""",
    1,
    "surfacing: capture screen walk panel (close)",
)

# -- 4h. a fresh open starts with the walk off ------------------------
surf = rep(
    surf,
    "  surfSlabRestoredSet = surfSlabPoints.length >= 6;",
    """  surfSlabRestoredSet = surfSlabPoints.length >= 6;
  surfSlabGuideStep = 0;
  surfSlabGuideEdges = { xMax: null, xMin: null, yMin: null, yMax: null };""",
    1,
    "surfacing: open resets the walk",
)

# -- 4i. Z labels (Dennis's OBS video, Dec 13 2026 ~13:21 EST,
#        checked ~14:39 EST): the six height points are Z1-Z6,
#        never bare numbers -- X1-X4 / Y1-Y4 stay outside.
surf = rep(
    surf,
    """      "<text x='" + (pos[i][0] - 4) + "' y='" + (pos[i][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (i + 1) + "</text>";""",
    """      "<text x='" + (pos[i][0] - 8) + "' y='" + (pos[i][1] + 4) + "' font-family='sans-serif' font-size='11' fill='#ffffff'>" + "Z" + (i + 1) + "</text>";""",
    1,
    "surfacing: capture diagram circles read Z1-Z6",
)
surf = rep(
    surf,
    """      "<text x='" + (pos[ci][0] - 4) + "' y='" + (pos[ci][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (ci + 1) + "</text>" +""",
    """      "<text x='" + (pos[ci][0] - 8) + "' y='" + (pos[ci][1] + 4) + "' font-family='sans-serif' font-size='11' fill='#ffffff'>" + "Z" + (ci + 1) + "</text>" +""",
    1,
    "surfacing: locked-outline corner circles read Z1-Z6",
)
surf = rep(
    surf,
    """    rows += "<td style='padding:1px 3px; text-align:center;'><b>" + (h + 1) + "</b></td>";""",
    """    rows += "<td style='padding:1px 3px; text-align:center;'><b>Z" + (h + 1) + "</b></td>";""",
    1,
    "surfacing: review grid columns headed Z1-Z6",
)

# -- 4j. No clipped values (same video: the review's X boxes
#        read "19." with the .9 cut off at 19.9): the grid
#        inputs widen 62px -> 96px and the diagram's corner
#        set boxes 60px -> 84px, so full values at full
#        precision (508.0, -12.7, 330.2, 19.9) always show.
surf = rep(
    surf,
    """      rows += "<td style='padding:1px 3px;'><input id='surfSlabPt" + i + axes[a][0] + "' type='number' style='width:62px;' value='" + surfSlabFmt(val) + "' onchange='surfSlabEditPoint(" + i + ")'></td>";""",
    """      rows += "<td style='padding:1px 3px;'><input id='surfSlabPt" + i + axes[a][0] + "' type='number' style='width:96px;' value='" + surfSlabFmt(val) + "' onchange='surfSlabEditPoint(" + i + ")'></td>";""",
    1,
    "surfacing: review grid inputs widened (no clipped values)",
)
surf = rep(
    surf,
    """    var inStyle = captured ? "width:60px; font-weight:bold; color:#222222;" : "width:60px; color:#8a8a8a;";""",
    """    var inStyle = captured ? "width:84px; font-weight:bold; color:#222222;" : "width:84px; color:#8a8a8a;";""",
    1,
    "surfacing: corner set boxes widened (no clipped values)",
)

wr("src/surfacing-v35.js", surf)
print("wrote src/surfacing-v35.js")

print("")
print("SHA-256:")
for name in ["src/main-v39.js", "app-index-v55.html", "src/package-v3.3.0.json", "src/surfacing-v35.js"]:
    print("  %s  %s" % (sha(name), name))
print("patch-v330 done -- LOCAL BUILD ONLY, nothing deployed.")
