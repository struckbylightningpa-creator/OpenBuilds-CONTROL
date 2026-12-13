import pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.3 (Dennis, Dec 12 2026 18:07-18:15 EST, dictated live while
# setting up to flatten Jsea's cupped-and-bowed crest blank): the
# Slab Flattening wizard, built into the existing surfacing wizard
# (surfacing-v19) as a new Slab Profile, "slab". Dennis's spec, in
# his order:
#   1. Set the cutting bit diameter; set the depth of cut per pass.
#   2. Zero off the wasteboard (one path only, like Cup Setup v18).
#   3. Jog to position 1 and capture the Z height from the control
#      program; positions 2-6 the same. The wizard carries its OWN
#      X/Y/Z jog buttons - the operator never exits the wizard to
#      move the carriage ("I shouldn't have to exit the flattening
#      wizard to move my carriage"). Jogging uses the same
#      sendGcode("$J=G91 G21 ...") machinery as the main window and
#      is locked out while a job runs.
#   4. The wizard NOTES the highest and lowest captured heights and
#      calculates the passes AUTOMATICALLY: total depth = highest
#      - lowest; pass count = ceil(total / depth-per-pass); levels
#      step down from the highest point, the final pass lands
#      exactly on the lowest point. Nothing above the highest
#      point (no air-carving passes), nothing below the lowest,
#      never below wasteboard zero. The operator sees the computed
#      pass count and per-pass depths before running.
#   5. Un-cupping is the whole job, WITH PICTURES: the wizard
#      states and illustrates the two-sided workflow - flatten one
#      side first, then FLIP, then flatten the other side against
#      the true face. On the flip (Side 2) the wizard prompts
#      "What is your finish height?" and Side 2's passes run from
#      the flipped slab's captured heights down to that finish
#      height in the operator's stepdown (never below it, never
#      below wasteboard zero).
# The flat and U/n cup paths are untouched. The generated job is
# loaded through the same editor + parseGcodeInWebWorker path as
# every wizard job, so progress / pause / resume / DRO all work.
#
# New sources: surfacing-v19.js / main-v19.js (label only) /
# app-index-v35.html (stamps only) / package-v3.1.3.json.
copy(src/'surfacing-v18.js', src/'surfacing-v19.js')
copy(src/'main-v18.js', src/'main-v19.js')
copy(root/'app-index-v34.html', root/'app-index-v35.html')
copy(src/'package-v3.1.2.json', src/'package-v3.1.3.json')

def patch(path, subs):
    text = path.read_text(encoding='utf-8')
    for old, new, count in subs:
        n = text.count(old)
        if n != count:
            print(f'FAIL {path.name}: expected {count} occurrence(s) of {old[:70]!r}, found {n}')
            sys.exit(1)
        text = text.replace(old, new)
    path.write_text(text, encoding='utf-8')
    print('patched', path.name)

# =====================================================================
# surfacing-v19.js -- the Slab Flattening profile
# =====================================================================

SLAB_BLOCK = r'''

// =====================================================================
// SBL (surfacing-v19, v3.1.3, Dec 12 2026): SLAB FLATTENING profile.
// Dennis dictated this at the machine while setting up to flatten
// Jsea's cupped-and-bowed crest blank (slab-flattening-design.md):
//   - Set bit diameter + depth of cut per pass (the wizard fields).
//   - Zero off the wasteboard - one path only, no skip.
//   - Jog to each of six positions ON the slab and CAPTURE the Z
//     height from the live readout. The capture dialogue carries
//     its own X/Y/Z jog buttons: the operator never exits the
//     wizard to move the carriage. Jogging goes through the same
//     sendGcode("$J=G91 G21 ...") path as the main window's jog
//     buttons, and is locked out while a job is running.
//   - The wizard NOTES the highest and lowest captured heights and
//     works the passes out by itself: total depth = highest -
//     lowest, pass count = ceil(total / depth-per-pass), levels
//     step down from the highest point and the final pass lands
//     exactly on the lowest point. No pass starts above the
//     highest point (no air carving) and none goes below the
//     lowest - and never below wasteboard zero.
//   - Un-cupping is a two-sided job and the wizard says so, with
//     pictures: flatten one side, FLIP the slab, flatten the other
//     side against the true face. On Side 2 the wizard prompts
//     "What is your finish height?" and the passes run from the
//     flipped slab's captured heights down to that finish height.
// =====================================================================

var surfSlabPoints = [];
var surfSlabZeroed = false;
var surfSlabJogStepIn = 0.1;
var surfSlabJogStepMm = 5;

// SBL-SLAB-PURE-BEGIN
function surfSlabHighLow(points) {
  if (!points || !points.length) {
    return null;
  }
  var high = -Infinity, low = Infinity;
  for (var i = 0; i < points.length; i++) {
    if (points[i].z > high) { high = points[i].z; }
    if (points[i].z < low) { low = points[i].z; }
  }
  return { high: high, low: low };
}

function surfSlabLevels(highZ, floorZ, depthPerPass) {
  // The automatic pass calculation (Dennis, Dec 12 2026): total
  // depth = highest - floor; pass count = ceil(total / depth per
  // pass); levels step down from the highest point and the final
  // pass lands EXACTLY on the floor (Side 1: the lowest captured
  // point; Side 2: the finish height). The floor is clamped at
  // wasteboard zero - no pass ever cuts below Z0. Returns [] when
  // there is nothing to cut (highest at/below the floor).
  var floor = Math.max(floorZ, 0);
  if (!isFinite(highZ) || !isFinite(floor) || !isFinite(depthPerPass) || depthPerPass <= 0) {
    return [];
  }
  var total = highZ - floor;
  if (total <= 1e-9) {
    return [];
  }
  var count = Math.ceil(total / depthPerPass - 1e-9);
  var levels = [];
  for (var k = 1; k <= count; k++) {
    var z = highZ - k * depthPerPass;
    if (z < floor) { z = floor; }
    levels.push(z);
  }
  return levels;
}

function surfSlabRegion(points, diaMm) {
  // The raster covers the region spanned by the captured points;
  // the tool centre travels inset by the bit radius so the bit
  // itself covers the full span (the wizard's existing convention).
  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (var i = 0; i < points.length; i++) {
    if (points[i].x < minX) { minX = points[i].x; }
    if (points[i].x > maxX) { maxX = points[i].x; }
    if (points[i].y < minY) { minY = points[i].y; }
    if (points[i].y > maxY) { maxY = points[i].y; }
  }
  var r = diaMm / 2;
  var x0 = minX + r, x1 = maxX - r, y0 = minY + r, y1 = maxY - r;
  if (x1 < x0) { x0 = x1 = (minX + maxX) / 2; }
  if (y1 < y0) { y0 = y1 = (minY + maxY) / 2; }
  return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, x0: x0, x1: x1, y0: y0, y1: y1 };
}

function surfSlabPlan(points, depthMm, floorMm) {
  // floorMm null -> the floor is the lowest captured point (Side 1).
  if (!points || !points.length || !isFinite(depthMm) || depthMm <= 0) {
    return null;
  }
  var hl = surfSlabHighLow(points);
  if (!hl) {
    return null;
  }
  var floor = (floorMm === null || floorMm === undefined) ? hl.low : floorMm;
  var levels = surfSlabLevels(hl.high, floor, depthMm);
  return { high: hl.high, low: hl.low, floor: Math.max(floor, 0), levels: levels };
}
// SBL-SLAB-PURE-END

function surfJobRunning() {
  // True while the machine is running / holding a job. The server
  // broadcasts GRBL states ("Run", "Hold:0", "Door:0") and app
  // states ("Running", "Paused", "Resuming") in comms.runStatus.
  var st = surfStatus();
  if (!st || !st.comms || !st.comms.runStatus) {
    return false;
  }
  var rs = "" + st.comms.runStatus;
  return rs.indexOf("Run") == 0 || rs.indexOf("Hold") == 0 || rs.indexOf("Door") == 0 || rs == "Paused" || rs == "Resuming";
}

function surfMeasureButton() {
  // The wizard's "Measure the slab" button: the Slab Flattening
  // profile opens its capture dialogue; the cup profiles open
  // Cup Setup, as before.
  if ($("#surfaceCupMode").val() == "slab") {
    surfSlabOpen();
  } else {
    surfMeasureOpen();
  }
}

function surfSlabFmt(mmVal) {
  return surfCurrentUnits == "in" ? surfFmt(mmVal / 25.4, 3) : surfFmt(mmVal, 2);
}

function surfSlabUnitWord() {
  return surfCurrentUnits == "in" ? "in" : "mm";
}

function surfSlabFormDepthMm() {
  var d = parseFloat($("#surfaceDepth").val());
  return surfCurrentUnits == "in" ? d * 25.4 : d;
}

function surfSlabFormFinishMm() {
  var f = parseFloat($("#surfaceSlabFinish").val());
  return surfCurrentUnits == "in" ? f * 25.4 : f;
}

function surfSlabPlanHtml() {
  var n = surfSlabPoints.length;
  if (n == 0) {
    return "No heights captured yet. Press <b>Measure the slab</b> and capture the six points with the bit itself.";
  }
  var hl = surfSlabHighLow(surfSlabPoints);
  var head = "Captured <b>" + n + " of 6</b> points - Highest <b>" + surfSlabFmt(hl.high) + " " + surfSlabUnitWord() + "</b>, Lowest <b>" + surfSlabFmt(hl.low) + " " + surfSlabUnitWord() + "</b>.";
  if (n < 6) {
    return head;
  }
  var side2 = $("#surfaceSlabSide").val() == "2";
  var depthMm = surfSlabFormDepthMm();
  if (!isFinite(depthMm) || depthMm <= 0) {
    return head + "<br>Set a <b>Cut Depth per Pass</b> above zero and the wizard works the passes out.";
  }
  var floorMm = null;
  if (side2) {
    floorMm = surfSlabFormFinishMm();
    if (!isFinite(floorMm) || floorMm <= 0) {
      return head + "<br><b>What is your finish height?</b> Enter it and the wizard works the Side 2 passes out.";
    }
    if (floorMm > hl.low + 1e-9) {
      return head + "<br><span class='fg-red'>The finish height (" + surfSlabFmt(floorMm) + " " + surfSlabUnitWord() + ") is above the flipped slab's lowest point (" + surfSlabFmt(hl.low) + " " + surfSlabUnitWord() + ") - it must be at or below it, or the low spots never clean up.</span>";
    }
  }
  var plan = surfSlabPlan(surfSlabPoints, depthMm, floorMm);
  if (!plan || !plan.levels.length) {
    return head + "<br>The six readings are level with the target - nothing to flatten on this side.";
  }
  var lines = "";
  for (var k = 0; k < plan.levels.length; k++) {
    var above = k == 0 ? plan.high : plan.levels[k - 1];
    lines += "Pass " + (k + 1) + ": cut " + surfSlabFmt(above - plan.levels[k]) + " " + surfSlabUnitWord() + " deep, at Z " + surfSlabFmt(plan.levels[k]) + " " + surfSlabUnitWord() + "<br>";
  }
  var floorWord = side2 ? "the finish height" : "the lowest point";
  return head + "<br>Total depth <b>" + surfSlabFmt(plan.high - plan.floor) + " " + surfSlabUnitWord() + "</b> in <b>" + plan.levels.length + (plan.levels.length == 1 ? " pass" : " passes") + "</b> at " + surfSlabFmt(depthMm) + " " + surfSlabUnitWord() + " per pass:<br>" + lines + "The final pass lands exactly on <b>" + floorWord + "</b> (Z " + surfSlabFmt(plan.floor) + " " + surfSlabUnitWord() + "). No pass starts above the highest point - no air carving.";
}

function surfSlabSummaryUpdate() {
  var el = document.getElementById("surfaceSlabSummary");
  if (!el) {
    return;
  }
  if ($("#surfaceCupMode").val() != "slab") {
    return;
  }
  el.innerHTML = surfSlabPlanHtml();
}

function surfSlabPlanUpdate() {
  var el = document.getElementById("surfSlabPlan");
  if (el) {
    el.innerHTML = surfSlabPlanHtml();
  }
}

// --- Pictures (schematic, same inline-SVG style as the cup diagrams)

function surfSlabSvgCup() {
  return "<svg viewBox='0 0 360 196' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='20' y='152' width='320' height='14' fill='#c9c9c9' stroke='#8a8a8a'/>" +
    "<path d='M 40,84 Q 180,150 320,84 L 320,108 Q 180,174 40,108 Z' fill='#dda952' stroke='#7a5518'/>" +
    "<line x1='30' y1='84' x2='330' y2='84' stroke='#d40000' stroke-width='1.4' stroke-dasharray='5,3'/>" +
    "<text x='30' y='72' font-family='sans-serif' font-size='13' fill='#d40000'>Highest - the corners</text>" +
    "<line x1='180' y1='120' x2='180' y2='146' stroke='#0066cc' stroke-width='1.4' stroke-dasharray='4,2'/>" +
    "<text x='190' y='142' font-family='sans-serif' font-size='13' fill='#0066cc'>Lowest - the middle</text>" +
    "<text x='30' y='186' font-family='sans-serif' font-size='13' fill='#222222'>Z zero = wasteboard</text>" +
    "</svg>";
}

function surfSlabSvgPoints() {
  var pos = [[52, 42], [52, 95], [52, 148], [308, 42], [308, 95], [308, 148]];
  var s = "<svg viewBox='0 0 360 204' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='30' y='20' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";
  for (var i = 0; i < pos.length; i++) {
    var fill = i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000" : "#bbbbbb");
    s += "<circle cx='" + pos[i][0] + "' cy='" + pos[i][1] + "' r='13' fill='" + fill + "' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[i][0] - 4) + "' y='" + (pos[i][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (i + 1) + "</text>";
  }
  s += "<text x='30' y='192' font-family='sans-serif' font-size='13' fill='#222222'>Six capture points: the corners + the middle of each end</text></svg>";
  return s;
}

function surfSlabSvgFlip() {
  return "<svg viewBox='0 0 360 176' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<text x='16' y='30' font-family='sans-serif' font-size='13' fill='#222222'>Side 1: flatten</text>" +
    "<path d='M 16,64 Q 76,100 136,64 L 136,80 Q 76,116 16,80 Z' fill='#dda952' stroke='#7a5518'/>" +
    "<rect x='10' y='120' width='132' height='10' fill='#c9c9c9' stroke='#8a8a8a'/>" +
    "<path d='M 158,88 Q 180,52 202,88' fill='none' stroke='#222222' stroke-width='2'/>" +
    "<polygon points='202,90 191,83 194,95' fill='#222222'/>" +
    "<text x='162' y='140' font-family='sans-serif' font-size='13' fill='#222222'>FLIP</text>" +
    "<text x='216' y='30' font-family='sans-serif' font-size='13' fill='#222222'>Side 2: to finish height</text>" +
    "<path d='M 218,66 Q 279,34 340,66 L 340,82 L 218,82 Z' fill='#dda952' stroke='#7a5518'/>" +
    "<line x1='212' y1='52' x2='346' y2='52' stroke='#d40000' stroke-width='1.4' stroke-dasharray='5,3'/>" +
    "<rect x='212' y='120' width='134' height='10' fill='#c9c9c9' stroke='#8a8a8a'/>" +
    "<line x1='218' y1='82' x2='218' y2='120' stroke='#8a8a8a' stroke-width='1.2'/>" +
    "<line x1='340' y1='82' x2='340' y2='120' stroke='#8a8a8a' stroke-width='1.2'/>" +
    "<text x='216' y='160' font-family='sans-serif' font-size='13' fill='#222222'>Flat face down, on the wasteboard</text>" +
    "</svg>";
}

// --- Capture dialogue

function surfSlabMsg(txt) {
  if (document.getElementById("surfSlabMsg")) {
    $("#surfSlabMsg").html(txt);
  }
}

function surfSlabJogStepVal() {
  return surfCurrentUnits == "in" ? surfSlabJogStepIn * 25.4 : surfSlabJogStepMm;
}

function surfSlabJogSetStep(v) {
  if (surfCurrentUnits == "in") { surfSlabJogStepIn = v; } else { surfSlabJogStepMm = v; }
  surfSlabRender();
}

function surfSlabJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfJobRunning()) {
    surfSlabMsg("A job is running - jogging is locked out until it finishes.");
    return;
  }
  var rate = axis == "Z" ? parseFloat(typeof jogRateZ != "undefined" ? jogRateZ : NaN) : parseFloat(typeof jogRateX != "undefined" ? jogRateX : NaN);
  if (!isFinite(rate)) { rate = axis == "Z" ? 2000 : 4000; }
  var d = surfSlabJogStepVal() * sign;
  sendGcode("$J=G91 G21 " + axis + d.toFixed(3) + " F" + rate.toFixed(0) + "\n");
}

function surfSlabJogPad() {
  var steps = surfCurrentUnits == "in" ? [1, 0.1, 0.01, 0.001] : [25, 5, 0.5, 0.05];
  var cur = surfCurrentUnits == "in" ? surfSlabJogStepIn : surfSlabJogStepMm;
  var unitWord = surfCurrentUnits == "in" ? "in" : "mm";
  var btns = "";
  for (var i = 0; i < steps.length; i++) {
    var cls = steps[i] == cur ? "button primary" : "button";
    btns += "<button class='" + cls + "' onclick='surfSlabJogSetStep(" + steps[i] + ")'>" + steps[i] + " " + unitWord + "</button> ";
  }
  return "<div style='margin:8px 0;'><b>Jog the carriage - right here, no leaving the wizard:</b> step " + btns + "<br>" +
    "<table style='margin-top:6px;'><tr>" +
    "<td></td><td><button class='button' style='min-width:52px;' onclick='surfSlabJog(\"Y\",1)'>Y+ &#9650;</button></td><td></td>" +
    "<td rowspan='3' style='padding-left:14px;'><button class='button' style='min-width:52px;' onclick='surfSlabJog(\"Z\",1)'>Z+ &#9650;</button><br>" +
    "<button class='button' style='min-width:52px;margin-top:6px;' onclick='surfSlabJog(\"Z\",-1)'>Z- &#9660;</button></td></tr>" +
    "<tr><td><button class='button' style='min-width:52px;' onclick='surfSlabJog(\"X\",-1)'>&#9664; X-</button></td>" +
    "<td></td>" +
    "<td><button class='button' style='min-width:52px;' onclick='surfSlabJog(\"X\",1)'>X+ &#9654;</button></td></tr>" +
    "<tr><td></td><td><button class='button' style='min-width:52px;' onclick='surfSlabJog(\"Y\",-1)'>Y- &#9660;</button></td><td></td></tr></table></div>";
}

function surfSlabRows() {
  var rows = "";
  for (var i = 0; i < surfSlabPoints.length; i++) {
    var p = surfSlabPoints[i];
    rows += "Point " + (i + 1) + ": X " + surfSlabFmt(p.x) + ", Y " + surfSlabFmt(p.y) + " - height <b>" + surfSlabFmt(p.z) + " " + surfSlabUnitWord() + "</b><br>";
  }
  return rows;
}

function surfSlabOpen() {
  surfSlabZeroed = false;
  Metro.dialog.create({
    title: "<i class='fas fa-ruler'></i> Slab Flattening - Capture The Six Heights",
    content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;"><div id="surfSlabBody"></div></div>',
    toTop: true,
    width: '92%',
    clsDialog: 'dark',
    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() {}
    }]
  });
  surfSlabRender();
}

function surfSlabRender() {
  var side2 = $("#surfaceSlabSide").val() == "2";
  if (!surfSlabZeroed) {
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>" + (side2 ? "Side 2 - the slab is flipped" : "Side 1 - flatten the first face") + "</b></p>" +
      "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
      "<div style='flex:1 1 300px; min-width:260px;'><center>" + surfSlabSvgCup() + "</center></div>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      "<p>Un-cupping is a two-sided job: <b>flatten one side first, then flip the slab and flatten the other side against the true face.</b> " +
      (side2 ? "The flat face Side 1 made now sits on the wasteboard, so this side's heights are honest." : "This pass makes one true face; the flip comes after it.") + "</p>" +
      "<p><b>First: zero Z off the wasteboard.</b> Every height is measured up from the wasteboard, so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab), then press <b>Set Z zero here</b>. There is deliberately no skip button.</p>" +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      surfSlabJogPad() +
      "<p><button class='button primary' onclick='surfSlabSetZero()'>Set Z zero here</button>" +
      (surfSlabPoints.length ? " <button class='button' onclick='surfSlabClear()'>Clear captured points (" + surfSlabPoints.length + ")</button>" : "") + "</p>" +
      "</div></div>"
    );
    return;
  }
  if (surfSlabPoints.length >= 6) {
    var sideBlock = side2
      ? "<p><b>What is your finish height?</b> Side 1 is true and on the wasteboard by now, so Side 2 can be flattened to an exact final thickness. Enter it here - the passes below are worked out from the flipped slab's heights down to that height, in your Cut Depth per Pass.</p>" +
        "<p>Finish height: <input id='surfSlabFinishIn' type='number' style='width:110px;' value='" + $("#surfaceSlabFinish").val() + "' oninput='surfSlabFinishTyped()'> " + surfSlabUnitWord() + "</p>"
      : "<center>" + surfSlabSvgFlip() + "</center>" +
        "<p>When this job finishes: <b>flip the slab over</b>, put the flat face down, reopen this wizard, choose <b>Side 2</b>, capture the six heights again, and tell it the finish height. That is the whole un-cupping job: Side 1, flip, Side 2.</p>";
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>All six heights captured</b></p>" +
      "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      "<p>" + surfSlabRows() + "</p>" +
      "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfSlabPlanHtml() + "</div>" +
      "</div>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      sideBlock +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      "<p>Press <b>Done</b>, then <b>Proceed</b> on the wizard to build the job.</p>" +
      "<p><button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Start over</button></p>" +
      "</div></div>"
    );
    return;
  }
  var next = surfSlabPoints.length + 1;
  $("#surfSlabBody").html(
    "<p style='font-size:1.15em;'>Point <b>" + next + " of 6</b> - jog the carriage to the point, lower the bit to a touch, then Capture. The height is pulled from the machine readout.</p>" +
    "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
    "<div style='flex:1 1 300px; min-width:260px;'>" +
    "<center>" + surfSlabSvgPoints() + "</center>" +
    (surfSlabPoints.length ? "<p>" + surfSlabRows() + "</p>" : "") +
    "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfSlabPlanHtml() + "</div>" +
    "</div>" +
    "<div style='flex:0 1 340px; min-width:260px;'>" +
    "<p id='surfSlabMsg' class='fg-cyan'></p>" +
    surfSlabJogPad() +
    "<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +
    (surfSlabPoints.length ? "<button class='button' onclick='surfSlabUndo()'>Undo last point</button>" : "") + "</p>" +
    "</div></div>"
  );
}

function surfSlabSetZero() {
  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first.");
    return;
  }
  if (surfJobRunning()) {
    surfSlabMsg("A job is running - wait for it to finish before setting zero.");
    return;
  }
  sendGcode("G21\nG10 P0 L20 Z0\n");
  surfSlabZeroed = true;
  surfSlabRender();
  surfSlabMsg("Z zero set on the wasteboard. Now capture the six heights.");
}

function surfSlabCapture() {
  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first, then capture.");
    return;
  }
  if (surfJobRunning()) {
    surfSlabMsg("A job is running - capturing is locked out until it finishes.");
    return;
  }
  var st = surfStatus();
  if (!st || !st.machine || !st.machine.position || !st.machine.position.work) {
    surfSlabMsg("No position reading from the machine yet.");
    return;
  }
  var w = st.machine.position.work;
  if (!isFinite(w.x) || !isFinite(w.y) || !isFinite(w.z)) {
    surfSlabMsg("No position reading from the machine yet.");
    return;
  }
  surfSlabPoints.push({ x: w.x, y: w.y, z: w.z });
  surfSlabSummaryUpdate();
  surfSlabRender();
  var hl = surfSlabHighLow(surfSlabPoints);
  var warn = w.z <= 0.05 ? " <b class='fg-red'>That reading is ~0 - is Z zeroed on the WASTEBOARD and the bit touching the slab?</b>" : "";
  surfSlabMsg("Captured point " + surfSlabPoints.length + " - height " + surfSlabFmt(w.z) + " " + surfSlabUnitWord() + ". Highest so far " + surfSlabFmt(hl.high) + ", lowest " + surfSlabFmt(hl.low) + "." + warn);
}

function surfSlabUndo() {
  if (surfSlabPoints.length) {
    surfSlabPoints.pop();
  }
  surfSlabSummaryUpdate();
  surfSlabRender();
}

function surfSlabClear() {
  surfSlabPoints = [];
  surfSlabSummaryUpdate();
  surfSlabRender();
}

function surfSlabFinishTyped() {
  var v = $("#surfSlabFinishIn").val();
  $("#surfaceSlabFinish").val(v);
  surfSlabPlanUpdate();
  surfSlabSummaryUpdate();
}

// --- Job generation

function createSlabFlattenGcode(data) {
  var pts = data.surfaceSlabPoints || [];
  if (pts.length != 6) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs all six captured heights - press 'Measure the slab' and capture them with the bit first.</span>");
    return;
  }
  var dia = parseFloat(data.surfaceDiameter);
  var depth = parseFloat(data.surfaceDepth);
  var feed = parseFloat(data.surfaceFeedrate);
  if (!isFinite(dia) || dia <= 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs the bit diameter.</span>");
    return;
  }
  if (!isFinite(depth) || depth <= 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs a Cut Depth per Pass above zero - the passes are calculated from it.</span>");
    return;
  }
  var hl = surfSlabHighLow(pts);
  var side2 = data.surfaceSlabSide == "2";
  var finish = parseFloat(data.surfaceSlabFinish);
  var floor = hl.low;
  if (side2) {
    if (!isFinite(finish) || finish <= 0) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Side 2 needs a finish height above zero - the wizard asks for it at the flip.</span>");
      return;
    }
    if (finish > hl.low + 1e-9) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finish height (" + finish.toFixed(2) + "mm) is above the flipped slab's lowest point (" + hl.low.toFixed(2) + "mm) - it must be at or below it, or the low spots never clean up.</span>");
      return;
    }
    floor = finish;
  }
  var levels = surfSlabLevels(hl.high, floor, depth);
  if (!levels.length) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>The six readings leave nothing to cut on this side (highest " + hl.high.toFixed(2) + "mm, target " + Math.max(floor, 0).toFixed(2) + "mm).</span>");
    return;
  }
  if (hl.low < 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Note: the lowest reading is below wasteboard zero - passes stop at Z0 and never cut into the wasteboard.</span>");
  }

  localStorage.setItem("lastSurfacingTool", JSON.stringify(data));

  var region = surfSlabRegion(pts, dia);
  var dirX = data.surfaceDirection !== "Y";
  var prim = dirX ? "X" : "Y";
  var sec = dirX ? "Y" : "X";
  var pStart = dirX ? region.x0 : region.y0;
  var pEnd = dirX ? region.x1 : region.y1;
  var sStart = dirX ? region.y0 : region.x0;
  var sEnd = dirX ? region.y1 : region.x1;
  var stepoverPct = parseFloat(data.surfaceStepover);
  var lineOver = dia * (stepoverPct / 100);
  if (!isFinite(lineOver) || lineOver <= 0) {
    lineOver = dia * 0.4;
    stepoverPct = 40;
  }
  var linePositions = [];
  for (var lp = sStart; lp < sEnd - 1e-9; lp += lineOver) {
    linePositions.push(lp);
  }
  linePositions.push(sEnd);
  var safeZ = hl.high + 10;
  var finalZ = levels[levels.length - 1];

  var gcode =
    "; Surfacing / Flattening Operation - Slab Flattening (SBL v3.1.3)\n" +
    "; Endmill Diameter: " + dia + "mm\n" +
    "; Stepover: " + stepoverPct + "%, Feedrate: " + feed + "mm/min\n" +
    "; Zeroed off the wasteboard. Captured heights (mm): ";
  for (var ci = 0; ci < pts.length; ci++) {
    gcode += (ci ? ", " : "") + pts[ci].z.toFixed(2);
  }
  gcode += "\n; Highest " + hl.high.toFixed(2) + "mm, Lowest " + hl.low.toFixed(2) + "mm" +
    (side2 ? ", Finish height " + finish.toFixed(2) + "mm (Side 2)" : " (Side 1)") +
    "\n; Passes calculated automatically: " + levels.length + " pass(es), final pass exactly on Z " + finalZ.toFixed(2) + "mm - nothing above the highest point, nothing below the target\n" +
    "G54; Work Coordinates\n" +
    "G21; mm-mode\n" +
    "G90; Absolute Positioning\n" +
    "M3 S" + data.surfaceRPM + "; Spindle On\n";
  if (data.surfaceCoolant == "enabled") {
    gcode += "M8 ;  Coolant On\n";
  }
  gcode += "G4 P1.8; Wait for spindle to come up to speed\n" +
    "G0 Z" + safeZ.toFixed(3) + " ; Move to Safe Height\n" +
    "G1 F" + feed + " ; Set feedrate\n";

  for (var k = 0; k < levels.length; k++) {
    var z = levels[k];
    gcode += "\n; Pass " + (k + 1) + " of " + levels.length + " - Z " + z.toFixed(3) + "\n";
    gcode += "G0 " + prim + pStart.toFixed(3) + " " + sec + linePositions[0].toFixed(3) + " Z" + safeZ.toFixed(3) + " ; Move to start position\n";
    gcode += "G1 " + prim + pStart.toFixed(3) + " " + sec + linePositions[0].toFixed(3) + " Z" + z.toFixed(3) + " ; Plunge\n";
    var fwd = true;
    for (var j = 0; j < linePositions.length; j++) {
      if (j > 0) {
        gcode += "G1 " + sec + linePositions[j].toFixed(3) + "\n";
      }
      gcode += "G1 " + prim + (fwd ? pEnd : pStart).toFixed(3) + "\n";
      fwd = !fwd;
    }
    gcode += "G0 Z" + safeZ.toFixed(3) + " ; Pass complete, lifting to safe height\n";
  }

  if (data.surfaceFraming == "enabled") {
    gcode += "; Framing pass\n";
    gcode += "G0 X" + region.x0.toFixed(3) + " Y" + region.y0.toFixed(3) + " Z" + safeZ.toFixed(3) + "\n";
    gcode += "G1 Z" + finalZ.toFixed(3) + "\n";
    gcode += "G1 X" + region.x1.toFixed(3) + " Y" + region.y0.toFixed(3) + " Z" + finalZ.toFixed(3) + "\n";
    gcode += "G1 X" + region.x1.toFixed(3) + " Y" + region.y1.toFixed(3) + " Z" + finalZ.toFixed(3) + "\n";
    gcode += "G1 X" + region.x0.toFixed(3) + " Y" + region.y1.toFixed(3) + " Z" + finalZ.toFixed(3) + "\n";
    gcode += "G1 X" + region.x0.toFixed(3) + " Y" + region.y0.toFixed(3) + " Z" + finalZ.toFixed(3) + "\n";
    gcode += "G0 Z" + safeZ.toFixed(3) + "\n";
  }

  gcode += "M5 S0\n";
  if (data.surfaceCoolant == "enabled") {
    gcode += "M9 ;  Coolant Off";
  }

  editor.session.setValue(gcode);
  parseGcodeInWebWorker(gcode);
  loadedFileName = "Surfacing/Flattening Wizard Job";
  printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-green'>Slab Flattening job loaded: " + levels.length + " pass(es) from the highest point (" + hl.high.toFixed(2) + "mm) down to " + (side2 ? "the finish height" : "the lowest point") + " (" + finalZ.toFixed(2) + "mm) - no air carving. GCODE Loaded</span>");

  if (typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.create) {
    if (!side2) {
      Metro.dialog.create({
        title: "<i class='fas fa-sync-alt'></i> Side 1 - Then Flip",
        content: "<div style='max-height:74vh; overflow-y:auto; padding-right:6px;'><p>This job flattens the face that's up.</p><center>" + surfSlabSvgFlip() + "</center><p>When it finishes: <b>flip the slab over</b>, put the flat face down on the wasteboard, reopen this wizard, choose <b>Side 2</b>, capture the six heights again, and enter the <b>finish height</b> when it asks. Side 2 flattens to exactly that thickness.</p></div>",
        toTop: true,
        width: '70%',
        clsDialog: 'dark',
        actions: [{
          caption: "Got it",
          cls: "js-dialog-close success",
          onclick: function() {}
        }]
      });
    } else {
      Metro.dialog.create({
        title: "<i class='fas fa-check'></i> Side 2 - Final Thickness",
        content: "<div style='max-height:74vh; overflow-y:auto; padding-right:6px;'><p>This job flattens the flipped slab to exactly the finish height: <b>" + finish.toFixed(2) + "mm</b>. When it ends, the un-cupping job is done - both faces true, at your thickness.</p></div>",
        toTop: true,
        width: '70%',
        clsDialog: 'dark',
        actions: [{
          caption: "Got it",
          cls: "js-dialog-close success",
          onclick: function() {}
        }]
      });
    }
  }
}
'''

patch(src/'surfacing-v19.js', [
    # 1. The Slab Flattening profile option joins the cup select.
    ("""                <option value="U">Cupped - U (low middle)</option>
                <option value="n">Cupped - n (high middle)</option>""",
     """                <option value="U">Cupped - U (low middle)</option>
                <option value="n">Cupped - n (high middle)</option>
                <option value="slab">Slab Flattening - capture 6 points, un-cup the slab</option>""", 1),
    # 2. Slab side + finish-height fields and the plan summary row,
    #    inserted with the other measurement fields (before Coolant).
    ("""          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Enable Coolant/Vacuum</label>""",
     """          <div class="row mb-1">
            <label class="cell-sm-6">Slab: Which Side</label>
            <div class="cell-sm-6">
              <select id="surfaceSlabSide" data-role="input" data-clear-button="false" onchange="surfCupModeChanged()">
                <option value="1" selected>Side 1 - flatten first face</option>
                <option value="2">Side 2 - flipped, finish to height</option>
              </select>
            </div>
          </div>

          <div class="row mb-1">
            <label class="cell-sm-6">Slab: Finish Height (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceSlabFinish" type="number" data-role="input" data-clear-button="false" value="0" data-editable="true" onchange="surfSlabSummaryUpdate()">
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray" id="surfaceSlabSummaryRow" style="display:none;">
            <div class="cell-sm-12" id="surfaceSlabSummary"></div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Enable Coolant/Vacuum</label>""", 1),
    # 3. Help text: the slab workflow, stated in the wizard itself.
    ("""record each height with the bit itself.</small>""",
     """record each height with the bit itself.</small>
          <hr>
          <small class="dark">Slab Flattening profile (Dennis, Dec 12 2026): the wizard walks the whole un-cupping job. Zero off the wasteboard, then jog the carriage to six points on the slab - the wizard has its own jog buttons, you never leave it - and capture each height from the readout. The wizard notes the highest and lowest points and works the passes out by itself: total depth = highest - lowest, stepped down at your Cut Depth per Pass, the final pass exactly on the lowest point - nothing above the highest point, so no pass cuts air. Flatten one side first, then flip the slab and flatten the other side against the true face; on Side 2 the wizard asks for the finish height and flattens to exactly that thickness.</small>""", 1),
    # 4. Depth-per-pass changes refresh the slab plan preview.
    ("""<input id="surfaceDepth" type="number" data-role="input" data-clear-button="false" value="2" data-editable="true">""",
     """<input id="surfaceDepth" type="number" data-role="input" data-clear-button="false" value="2" data-editable="true" onchange="surfSlabSummaryUpdate()">""", 1),
    # 5. The finish height converts with the other length fields.
    ("""var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished"];""",
     """var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish"];""", 1),
    # 6. A unit switch refreshes the slab plan too.
    ("""  surfCurrentUnits = newUnits;
  surfSetUnitLabels();
}""",
     """  surfCurrentUnits = newUnits;
  surfSetUnitLabels();
  if ($("#surfaceCupMode").val() == "slab") {
    surfSlabSummaryUpdate();
  }
}""", 1),
    # 7. Mode changes: slab keeps depth-per-pass live (it drives the
    #    automatic pass calculation), retires Final Cut Depth (the
    #    lowest captured point / finish height sets it instead),
    #    and enables the slab fields only in slab mode.
    ("""function surfCupModeChanged() {
  var on = $("#surfaceCupMode").val() != "flat";
  $("#surfaceCupSide, #surfaceCupE1S1, #surfaceCupE1M, #surfaceCupE1S2, #surfaceCupE2S1, #surfaceCupE2M, #surfaceCupE2S2").prop("disabled", !on);
  $("#surfaceCupFinished").prop("disabled", !(on && $("#surfaceCupSide").val() == "2"));
  // In cup mode the depth fields do not apply (Dennis, Dec 7 2026):
  // passes step down by the cup depth and the last pass lands on the
  // target height (Side 1: the low point; Side 2: the finished height).
  $("#surfaceDepth, #surfaceFinalDepth").prop("disabled", on);
  var surfMode = $("#surfaceCupMode").val();
  $("#surfDiagramFlat").toggle(surfMode == "flat");
  $("#surfDiagramU").toggle(surfMode == "U");
  $("#surfDiagramN").toggle(surfMode == "n");
}""",
     """function surfCupModeChanged() {
  var surfMode = $("#surfaceCupMode").val();
  var cup = surfMode == "U" || surfMode == "n";
  var slab = surfMode == "slab";
  $("#surfaceCupSide, #surfaceCupE1S1, #surfaceCupE1M, #surfaceCupE1S2, #surfaceCupE2S1, #surfaceCupE2M, #surfaceCupE2S2").prop("disabled", !cup);
  $("#surfaceCupFinished").prop("disabled", !(cup && $("#surfaceCupSide").val() == "2"));
  // In cup mode the depth fields do not apply (Dennis, Dec 7 2026):
  // passes step down by the cup depth and the last pass lands on the
  // target height (Side 1: the low point; Side 2: the finished height).
  // In slab mode (Dennis, Dec 12 2026) Cut Depth per Pass DOES
  // apply - it is the stepdown the automatic pass calculation
  // uses - while Final Cut Depth is set by the lowest captured
  // point (Side 1) or the finish height (Side 2) instead.
  $("#surfaceDepth").prop("disabled", cup);
  $("#surfaceFinalDepth").prop("disabled", cup || slab);
  $("#surfaceSlabSide").prop("disabled", !slab);
  $("#surfaceSlabFinish").prop("disabled", !(slab && $("#surfaceSlabSide").val() == "2"));
  $("#surfDiagramFlat").toggle(surfMode == "flat" || slab);
  $("#surfDiagramU").toggle(surfMode == "U");
  $("#surfDiagramN").toggle(surfMode == "n");
  $("#surfaceSlabSummaryRow").toggle(slab);
  if (slab) {
    surfSlabSummaryUpdate();
  }
}""", 1),
    # 8. Picking the slab profile opens its capture dialogue.
    ("""function surfCupModePicked() {
  surfCupModeChanged();
  var m = $("#surfaceCupMode").val();
  if (m == "U" || m == "n") {
    surfMeasureOpen();
  }
}""",
     """function surfCupModePicked() {
  surfCupModeChanged();
  var m = $("#surfaceCupMode").val();
  if (m == "U" || m == "n") {
    surfMeasureOpen();
  } else if (m == "slab") {
    surfSlabOpen();
  }
}""", 1),
    # 9. The Measure button dispatches to the right dialogue.
    ("""        caption: "Measure the slab",
        cls: "primary",
        onclick: function() {
          surfMeasureOpen();
        }""",
     """        caption: "Measure the slab",
        cls: "primary",
        onclick: function() {
          surfMeasureButton();
        }""", 1),
    # 10. Defaults carry the slab fields.
    ("""      surfaceCupFinished: 0
    };""",
     """      surfaceCupFinished: 0,
      surfaceSlabSide: "1",
      surfaceSlabFinish: 0,
      surfaceSlabPoints: []
    };""", 1),
    # 11. Restore the slab fields + captured points on open.
    ("""  if (data.surfaceCupFinished != undefined) { $("#surfaceCupFinished").val(data.surfaceCupFinished); }
  surfCupModeChanged();""",
     """  if (data.surfaceCupFinished != undefined) { $("#surfaceCupFinished").val(data.surfaceCupFinished); }
  if (data.surfaceSlabSide != undefined) { $('#surfaceSlabSide').val(data.surfaceSlabSide); }
  if (data.surfaceSlabFinish != undefined) { $("#surfaceSlabFinish").val(data.surfaceSlabFinish); }
  surfSlabPoints = (data.surfaceSlabPoints && data.surfaceSlabPoints.length) ? data.surfaceSlabPoints : [];
  surfCupModeChanged();""", 1),
    # 12. The job data carries the slab state.
    ("""    surfaceCupFinished: parseFloat($('#surfaceCupFinished').val())
  };""",
     """    surfaceCupFinished: parseFloat($('#surfaceCupFinished').val()),
    surfaceSlabSide: $('#surfaceSlabSide').val(),
    surfaceSlabFinish: parseFloat($('#surfaceSlabFinish').val()),
    surfaceSlabPoints: surfSlabPoints
  };""", 1),
    # 13. Inch display converts the finish height like the rest.
    ("""    data.surfaceCupFinished = data.surfaceCupFinished * 25.4;""",
     """    data.surfaceCupFinished = data.surfaceCupFinished * 25.4;
    data.surfaceSlabFinish = data.surfaceSlabFinish * 25.4;""", 1),
    # 14. Slab generation branches off before the flat/cup paths.
    ("""  console.log(data);

  // Cupped-slab model (Dennis, Dec 7 2026): Z is zeroed off the""",
     """  console.log(data);

  // Slab Flattening (Dennis, Dec 12 2026): its own generator -
  // the flat and cup paths below are untouched.
  if (data.surfaceCupMode == "slab") {
    createSlabFlattenGcode(data);
    return;
  }

  // Cupped-slab model (Dennis, Dec 7 2026): Z is zeroed off the""", 1),
    # 15. The existing Cup Setup jog pad gains the same job-state
    #     lockout the slab pad has (no jogging while a job runs).
    ("""function surfJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }""",
     """function surfJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfJobRunning()) {
    surfMeasureMsg("A job is running - jogging is locked out until it finishes.");
    return;
  }""", 1),
    # 16. Scroll wherever content can overflow (Dennis, Dec 12 2026
    #     18:17 EST - the Mini DRO height lesson): the Cup Setup
    #     dialogue body gets the same max-height scroll wrapper the
    #     main wizard form already has, so its action buttons are
    #     always reachable, never cut off below the window.
    ("""    content: '<div id="surfMeasureBody"></div>',""",
     """    content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;"><div id="surfMeasureBody"></div></div>',""", 1),
    # 17. The cup Side 1 flip-prompt dialogue scrolls too.
    ("""        content: "<p>This job flattens the first face only.</p><p>When it finishes: <b>flip the piece over</b>, measure the six heights again off the wasteboard, reopen this wizard, choose <b>Side 2</b>, and enter the <b>finished height</b>. Side 2 flattens to exactly that thickness.</p>",""",
     """        content: "<div style='max-height:74vh; overflow-y:auto; padding-right:6px;'><p>This job flattens the first face only.</p><p>When it finishes: <b>flip the piece over</b>, measure the six heights again off the wasteboard, reopen this wizard, choose <b>Side 2</b>, and enter the <b>finished height</b>. Side 2 flattens to exactly that thickness.</p></div>",""", 1),
    # 18. The slab block itself, appended at the end of the file.
    ("""  } else {
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn);
  }
}""",
     """  } else {
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn);
  }
}""" + SLAB_BLOCK, 1),
])

# =====================================================================
# main-v19.js -- build label only
# =====================================================================

patch(src/'main-v19.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.2";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.3";', 1),
])

# =====================================================================
# app-index-v35.html -- version stamps only
# =====================================================================

patch(root/'app-index-v35.html', [
    ('title="Struck By Lightning build v3.1.2 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.3 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.2</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.3</span>', 1),
])

# =====================================================================
# package-v3.1.3.json -- version only
# =====================================================================

patch(src/'package-v3.1.3.json', [
    ('"version": "3.1.2"', '"version": "3.1.3"', 1),
])

print('PATCH-V313-OK')
