import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.7 (Dec 12 2026) -- ONE change on the shipped v3.1.6:
# CONTINUOUS (hold-to-jog) travel on the surfacing wizard's
# jog pads. Dennis, live at the machine on v3.1.6 with the
# wizard pad finally working (the v3.1.6 connection fix):
# "yes it works but I need continuous feed on travel instead
# of .1 .01 .001" -- stepping across a slab to the six capture
# points a fraction of an inch at a time is no way to travel.
#
# The wizard now mirrors the MAIN WINDOW's continuous jog
# (jog.js) exactly -- the same mode, the same mechanism, one
# motion path, no forked behaviour:
#   * Mode: the main window's own allowContinuousJog global
#     behind its "Continuous" checkbox (#jogTypeContinuous),
#     persisted in localStorage 'continuousJog'. Both wizard
#     pads carry the same toggle, read/write the same setting,
#     and keep the main checkbox in sync. Continuous ON hides
#     the step sizes, exactly like the main window hides its
#     distance buttons; OFF brings them back (the 0.001 touch
#     for zeroing off the wasteboard is untouched).
#   * Start (press-and-hold): the main window's continuous
#     start -- a $J move of 1000 mm at the axis's own jog feed
#     (jogRateX / jogRateY / jogRateZ), clamped to the soft
#     limits when enabled ($20; travel $130/$131/$132; the
#     main window's own formulas), sent through sendGcode(),
#     which IS the main window's runCommand emit.
#   * Stop (release / slide off / release anywhere): the main
#     window's own cancelJog() -- the jog stop emit the server
#     turns into GRBL's jog-cancel byte. The wizard also sets
#     the shared continuousJogRunning flag, so the main
#     window's document-level mouseup handler is a second
#     cancel path, exactly as on the main panel.
#   * The v3.1.6 connection gate (surfMeasureConnected) and
#     the job lockout (surfJobRunning) guard the continuous
#     start with the same messages as the step jog.
#
# New sources: surfacing-v22.js / main-v24.js /
# app-index-v40.html / package-v3.1.7.json. main changes are
# the build label only; the thunder asset is untouched.
copy(src/'surfacing-v21.js', src/'surfacing-v22.js')
copy(src/'main-v23.js', src/'main-v24.js')
copy(root/'app-index-v39.html', root/'app-index-v40.html')
copy(src/'package-v3.1.6.json', src/'package-v3.1.7.json')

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
# surfacing-v22.js -- 1. the continuous-travel block, inserted
# right after surfJog (the Cup Setup step jog, unchanged).
# =====================================================================

SURF_JOG_OLD = r'''function surfJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfJobRunning()) {
    surfMeasureMsg("A job is running - jogging is locked out until it finishes.");
    return;
  }
  var rate = axis == "Z" ? parseFloat(typeof jogRateZ != "undefined" ? jogRateZ : NaN) : parseFloat(typeof jogRateX != "undefined" ? jogRateX : NaN);
  if (!isFinite(rate)) rate = axis == "Z" ? 2000 : 4000;
  var d = surfJogStepVal() * sign;
  sendGcode("$J=G91 G21 " + axis + d.toFixed(3) + " F" + rate.toFixed(0) + "\n");
}'''

SURF_JOG_NEW = r'''function surfJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfJobRunning()) {
    surfMeasureMsg("A job is running - jogging is locked out until it finishes.");
    return;
  }
  var rate = axis == "Z" ? parseFloat(typeof jogRateZ != "undefined" ? jogRateZ : NaN) : parseFloat(typeof jogRateX != "undefined" ? jogRateX : NaN);
  if (!isFinite(rate)) rate = axis == "Z" ? 2000 : 4000;
  var d = surfJogStepVal() * sign;
  sendGcode("$J=G91 G21 " + axis + d.toFixed(3) + " F" + rate.toFixed(0) + "\n");
}

// SBL (v3.1.7, Dec 12 2026): CONTINUOUS (hold-to-jog) travel
// on the wizard pads. Dennis, live at the machine on v3.1.6
// with the wizard pad finally working: "I need continuous
// feed on travel instead of .1 .01 .001" -- stepping across
// a slab to the capture points a fraction of an inch at a
// time is no way to travel. This mirrors the MAIN WINDOW's
// continuous jog (jog.js) exactly -- the same mode, the same
// mechanism, one motion path, no forked behaviour:
//   * The mode is the main window's own: the
//     allowContinuousJog global behind its "Continuous"
//     checkbox (#jogTypeContinuous), persisted in
//     localStorage 'continuousJog'. The wizard pads carry
//     the same toggle, read and write the same setting, and
//     keep the main window's checkbox in sync -- flip it in
//     either place and both agree. Just like the main
//     window, continuous ON hides the step sizes; OFF brings
//     them back (the fine steps stay for touching down).
//   * Press-and-hold a direction button = the main window's
//     continuous start: a $J move of 1000 mm at the axis's
//     own jog feed (jogRateX / jogRateY / jogRateZ), clamped
//     to the soft limits when they are enabled ($20, travel
//     $130 / $131 / $132, the main window's own formulas),
//     sent through sendGcode() -- which IS the main window's
//     runCommand emit, so the bytes on the wire are the same.
//   * Release -- on the button, slid off it, or anywhere --
//     is the main window's own cancelJog(): the jog stop
//     emit the server turns into GRBL's jog-cancel byte.
//     The wizard sets the shared continuousJogRunning flag,
//     so the main window's document-level mouseup handler
//     cancels too, exactly as it does for the main panel.
//   * A plain press with continuous OFF is the step jog it
//     has always been (surfJog / surfSlabJog above and
//     below) -- untouched.
// The v3.1.6 connection gate and the job lockout guard the
// continuous start with the same messages as the step jog.
var surfJogContRunning = false;

function surfJogFamilyMsg(fam, txt) {
  if (fam == "slab") { surfSlabMsg(txt); } else { surfMeasureMsg(txt); }
}

function surfJogFeedFor(axis) {
  var rate;
  if (axis == "Z") {
    rate = parseFloat(typeof jogRateZ != "undefined" ? jogRateZ : NaN);
    if (!isFinite(rate)) { rate = 2000; }
  } else if (axis == "Y") {
    rate = parseFloat(typeof jogRateY != "undefined" ? jogRateY : NaN);
    if (!isFinite(rate)) { rate = parseFloat(typeof jogRateX != "undefined" ? jogRateX : NaN); }
    if (!isFinite(rate)) { rate = 4000; }
  } else {
    rate = parseFloat(typeof jogRateX != "undefined" ? jogRateX : NaN);
    if (!isFinite(rate)) { rate = 4000; }
  }
  return rate;
}

function surfJogContinuousOn() {
  return typeof allowContinuousJog != "undefined" ? !!allowContinuousJog : false;
}

function surfJogSetContinuous(fam, on) {
  // The main window's own mode flag + its own persistence
  // (jog.js) -- one setting for the whole program.
  allowContinuousJog = !!on;
  try { localStorage.setItem('continuousJog', on ? 'true' : 'false'); } catch (e) {}
  var mainToggle = document.getElementById('jogTypeContinuous');
  if (mainToggle) { mainToggle.checked = !!on; }
  if (document.activeElement && document.activeElement.blur) { document.activeElement.blur(); }
  if (fam == "slab") { surfSlabRender(); } else { surfMeasureRender(); }
}

function surfJogTravelStart(fam, axis, sign) {
  if (surfJogContRunning) { return; }
  if (!surfMeasureConnected()) {
    surfJogFamilyMsg(fam, "Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfJobRunning()) {
    surfJogFamilyMsg(fam, "A job is running - jogging is locked out until it finishes.");
    return;
  }
  var direction = axis + (sign < 0 ? "-" : "");
  var distance = 1000;
  var st = surfStatus();
  var hasSoftLimits = false;
  if (typeof grblParams != "undefined" && grblParams && Object.keys(grblParams).length > 0) {
    if (parseInt(grblParams.$20) == 1) { hasSoftLimits = true; }
  }
  if (hasSoftLimits && st && st.machine && st.machine.position && st.machine.position.work && st.machine.position.offset) {
    var maxTravel = parseInt(axis == "X" ? grblParams.$130 : (axis == "Y" ? grblParams.$131 : grblParams.$132));
    var work = axis == "X" ? st.machine.position.work.x : (axis == "Y" ? st.machine.position.work.y : st.machine.position.work.z);
    var off = axis == "X" ? st.machine.position.offset.x : (axis == "Y" ? st.machine.position.offset.y : st.machine.position.offset.z);
    var posNow = parseFloat(off) + parseFloat(work);
    if (isFinite(maxTravel) && isFinite(posNow)) {
      // The main window's own clamp (jog.js): GRBL space is
      // all negative, so a negative move can run (travel +
      // position) and a positive move can run (-position),
      // less 1 mm of margin either way.
      if (sign < 0) { distance = (maxTravel + posNow) - 1; } else { distance = (0 - posNow) - 1; }
      distance = distance.toFixed(3);
      if (distance < 1) {
        surfJogFamilyMsg(fam, "That jog would hit the " + direction + " soft limit - move the other way first.");
        return;
      }
    }
  }
  sendGcode("$J=G91 G21 " + direction + distance + " F" + surfJogFeedFor(axis) + "\n");
  surfJogContRunning = true;
  if (typeof continuousJogRunning != "undefined") { continuousJogRunning = true; }
  if (typeof waitingForStatus != "undefined") { waitingForStatus = true; }
}

function surfJogTravelStop() {
  if (!surfJogContRunning) { return; }
  surfJogContRunning = false;
  // The main window's own cancel (jog.js cancelJog): the jog
  // stop emit -- the server turns it into GRBL's jog-cancel
  // real-time byte -- and it clears the shared running flag.
  if (typeof cancelJog == "function") { cancelJog(); return; }
  if (typeof continuousJogRunning != "undefined") { continuousJogRunning = false; }
  if (typeof socket != "undefined" && socket && socket.emit) {
    socket.emit('stop', { stop: false, jog: true, abort: false });
  }
}

function surfJogPress(fam, axis, sign, ev) {
  if (ev && ev.which && ev.which > 1) { return; }
  if (ev && ev.preventDefault) { ev.preventDefault(); }
  if (surfJogContinuousOn()) {
    surfJogTravelStart(fam, axis, sign);
  } else if (fam == "slab") {
    surfSlabJog(axis, sign);
  } else {
    surfJog(axis, sign);
  }
}

function surfJogRelease(ev) {
  if (ev && ev.preventDefault) { ev.preventDefault(); }
  surfJogTravelStop();
}

function surfJogModeRow(fam) {
  var on = surfJogContinuousOn();
  return "<label style='cursor:pointer;'><input type='checkbox'" + (on ? " checked" : "") +
    " onchange='surfJogSetContinuous(\"" + fam + "\", this.checked)'> Continuous jog - hold a direction to travel</label><br>" +
    (on ? "<span>Continuous is ON: press and hold a direction button to travel at full jog feed; let go to stop.</span><br>" : "");
}

function surfJogBtn(fam, axis, sign, label, style) {
  var press = "surfJogPress(\"" + fam + "\",\"" + axis + "\"," + sign + ",event)";
  return "<button class='button' style='" + style + "' onmousedown='" + press + "' onmouseup='surfJogRelease(event)' onmouseleave='surfJogRelease()' ontouchstart='" + press + "' ontouchend='surfJogRelease(event)'>" + label + "</button>";
}'''

patch(src/'surfacing-v22.js', [
    (SURF_JOG_OLD, SURF_JOG_NEW, 1),
])

# =====================================================================
# surfacing-v22.js -- 2. the Cup Setup pad: press-driven
# buttons + the Continuous toggle row.
# =====================================================================

CUP_PAD_OLD = r'''function surfJogPad() {
  var steps = surfCurrentUnits == "in" ? [0.1, 0.01, 0.001] : [5, 0.5, 0.05];
  var cur = surfCurrentUnits == "in" ? surfJogStepIn : surfJogStepMm;
  var unitWord = surfCurrentUnits == "in" ? "in" : "mm";
  var btns = "";
  for (var i = 0; i < steps.length; i++) {
    var cls = steps[i] == cur ? "button primary" : "button";
    btns += "<button class='" + cls + "' onclick='surfJogSetStep(" + steps[i] + ")'>" + steps[i] + " " + unitWord + "</button> ";
  }
  return "<div style='margin:8px 0;'><b>Jog the carriage:</b> step " + btns + "<br>" +
    "<table style='margin-top:6px;'><tr>" +
    "<td></td><td><button class='button' style='min-width:52px;' onclick='surfJog(\"Y\",1)'>Y+ &#9650;</button></td><td></td>" +
    "<td rowspan='3' style='padding-left:14px;'><button class='button' style='min-width:52px;' onclick='surfJog(\"Z\",1)'>Z+ &#9650;</button><br>" +
    "<button class='button' style='min-width:52px;margin-top:6px;' onclick='surfJog(\"Z\",-1)'>Z- &#9660;</button></td></tr>" +
    "<tr><td><button class='button' style='min-width:52px;' onclick='surfJog(\"X\",-1)'>&#9664; X-</button></td>" +
    "<td></td>" +
    "<td><button class='button' style='min-width:52px;' onclick='surfJog(\"X\",1)'>X+ &#9654;</button></td></tr>" +
    "<tr><td></td><td><button class='button' style='min-width:52px;' onclick='surfJog(\"Y\",-1)'>Y- &#9660;</button></td><td></td></tr></table></div>";
}'''

CUP_PAD_NEW = r'''function surfJogPad() {
  var steps = surfCurrentUnits == "in" ? [0.1, 0.01, 0.001] : [5, 0.5, 0.05];
  var cur = surfCurrentUnits == "in" ? surfJogStepIn : surfJogStepMm;
  var unitWord = surfCurrentUnits == "in" ? "in" : "mm";
  var btns = "";
  for (var i = 0; i < steps.length; i++) {
    var cls = steps[i] == cur ? "button primary" : "button";
    btns += "<button class='" + cls + "' onclick='surfJogSetStep(" + steps[i] + ")'>" + steps[i] + " " + unitWord + "</button> ";
  }
  // SBL (v3.1.7): the Continuous toggle row; in continuous
  // mode the step sizes hide -- the main window does the
  // same with its distance buttons. Direction buttons are
  // press-driven (surfJogPress / surfJogRelease): a press
  // steps in step mode, press-and-hold travels in
  // continuous mode, release stops the travel.
  var stepRow = surfJogContinuousOn() ? "" : "step " + btns + "<br>";
  return "<div style='margin:8px 0;'><b>Jog the carriage:</b><br>" +
    surfJogModeRow("cup") +
    stepRow +
    "<table style='margin-top:6px;'><tr>" +
    "<td></td><td>" + surfJogBtn("cup", "Y", 1, "Y+ &#9650;", "min-width:52px;") + "</td><td></td>" +
    "<td rowspan='3' style='padding-left:14px;'>" + surfJogBtn("cup", "Z", 1, "Z+ &#9650;", "min-width:52px;") + "<br>" +
    surfJogBtn("cup", "Z", -1, "Z- &#9660;", "min-width:52px;margin-top:6px;") + "</td></tr>" +
    "<tr><td>" + surfJogBtn("cup", "X", -1, "&#9664; X-", "min-width:52px;") + "</td>" +
    "<td></td>" +
    "<td>" + surfJogBtn("cup", "X", 1, "X+ &#9654;", "min-width:52px;") + "</td></tr>" +
    "<tr><td></td><td>" + surfJogBtn("cup", "Y", -1, "Y- &#9660;", "min-width:52px;") + "</td><td></td></tr></table></div>";
}'''

patch(src/'surfacing-v22.js', [
    (CUP_PAD_OLD, CUP_PAD_NEW, 1),
])

# =====================================================================
# surfacing-v22.js -- 3. the slab capture pad: same treatment.
# =====================================================================

SLAB_PAD_OLD = r'''function surfSlabJogPad() {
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
}'''

SLAB_PAD_NEW = r'''function surfSlabJogPad() {
  var steps = surfCurrentUnits == "in" ? [1, 0.1, 0.01, 0.001] : [25, 5, 0.5, 0.05];
  var cur = surfCurrentUnits == "in" ? surfSlabJogStepIn : surfSlabJogStepMm;
  var unitWord = surfCurrentUnits == "in" ? "in" : "mm";
  var btns = "";
  for (var i = 0; i < steps.length; i++) {
    var cls = steps[i] == cur ? "button primary" : "button";
    btns += "<button class='" + cls + "' onclick='surfSlabJogSetStep(" + steps[i] + ")'>" + steps[i] + " " + unitWord + "</button> ";
  }
  // SBL (v3.1.7): the Continuous toggle row, same as the
  // Cup Setup pad -- travel across the slab on press-and-
  // hold, fine steps for the touch-down, one shared mode
  // with the main window.
  var stepRow = surfJogContinuousOn() ? "" : "step " + btns + "<br>";
  return "<div style='margin:8px 0;'><b>Jog the carriage - right here, no leaving the wizard:</b><br>" +
    surfJogModeRow("slab") +
    stepRow +
    "<table style='margin-top:6px;'><tr>" +
    "<td></td><td>" + surfJogBtn("slab", "Y", 1, "Y+ &#9650;", "min-width:52px;") + "</td><td></td>" +
    "<td rowspan='3' style='padding-left:14px;'>" + surfJogBtn("slab", "Z", 1, "Z+ &#9650;", "min-width:52px;") + "<br>" +
    surfJogBtn("slab", "Z", -1, "Z- &#9660;", "min-width:52px;margin-top:6px;") + "</td></tr>" +
    "<tr><td>" + surfJogBtn("slab", "X", -1, "&#9664; X-", "min-width:52px;") + "</td>" +
    "<td></td>" +
    "<td>" + surfJogBtn("slab", "X", 1, "X+ &#9654;", "min-width:52px;") + "</td></tr>" +
    "<tr><td></td><td>" + surfJogBtn("slab", "Y", -1, "Y- &#9660;", "min-width:52px;") + "</td><td></td></tr></table></div>";
}'''

patch(src/'surfacing-v22.js', [
    (SLAB_PAD_OLD, SLAB_PAD_NEW, 1),
])

# =====================================================================
# main-v24.js -- build label only (v3.1.7's change lives in
# the wizard; the thunder and everything else are untouched).
# =====================================================================

patch(src/'main-v24.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.6";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.7";', 1),
])

# =====================================================================
# app-index-v40.html -- stamps only
# =====================================================================

patch(root/'app-index-v40.html', [
    ('      <!-- SBL (app-index-v39, v3.1.6, Dec 12 2026): the lightning\n           flash overlay. main-v23 fires it at the exact moment',
     '      <!-- SBL (app-index-v40, v3.1.7, Dec 12 2026): the lightning\n           flash overlay. main-v24 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.6 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.7 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.6</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.7</span>', 1),
])

# =====================================================================
# package-v3.1.7.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.7.json', [
    ('  "version": "3.1.6",', '  "version": "3.1.7",', 1),
])

for f in ('surfacing-v22.js', 'main-v24.js', 'package-v3.1.7.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v40.html').read_bytes()
print('app-index-v40.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V317-OK')
