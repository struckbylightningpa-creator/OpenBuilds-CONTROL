import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.8 (Dec 12 2026) -- TWO changes on the shipped v3.1.7,
# both from Dennis live at the machine flattening Jsea's
# blank (19:58-20:00 EST):
#
# 1. MEASUREMENTS SURVIVE A MISHAP. His mouse button stuck
#    during continuous Y travel, the carriage ran away, and
#    the capture session was nearly lost. Ruling: "I need to
#    be able to input those dimensions again... so I don't
#    have to go through and put every measurement back in"
#    and "I want to be able to have a manual input." So:
#      * The six captured points (X/Y/Z each) PERSIST to a
#        dedicated localStorage store the moment they change
#        (capture / undo / clear / edit / typed entry) -- not
#        only when a job is generated, as before. They survive
#        closing the dialogue and restarting the program.
#      * On reopening, saved points show as captured (values
#        + the six-point map) and the flow RESUMES at the
#        first missing point. (Z is still re-zeroed off the
#        wasteboard first -- the dictated safety rule; the
#        POINTS are what resume.)
#      * Every captured point's X / Y / height is an EDITABLE
#        field in the dialogue -- type over any number and
#        the plan is reworked from what was typed.
#      * MANUAL ENTRY IS FIRST-CLASS: the next point can be
#        typed in whole (X / Y / height + "Add point N by
#        hand") with no jogging and no capturing at all, on
#        the zero screen and the capture screen alike. A fully
#        hand-entered set of six feeds the same plan math as
#        a captured set.
#      * "Clear all captured points" -- one click, obviously
#        labelled, on every screen -- for a genuinely new
#        slab; the clear is itself persisted.
#      * Cup Setup's capture state (the six wizard-form
#        height fields) is persisted into the wizard's saved
#        state at Record time, the same fix where that state
#        lives.
#
# 2. RUNAWAY PROTECTION on the wizard jog pads (the machine
#    is belt-driven -- a stuck button keeps it trying to go):
#      * A prominent STOP button on both pads fires the main
#        window's jog-cancel immediately and unconditionally.
#      * A 30-second maximum continuous hold: past the cap,
#        jog-cancel fires on its own and the pad says why.
#      * Window blur, dialogue close (Done), and the pointer
#        leaving the pad all cancel a running travel, on top
#        of the v3.1.7 release-anywhere path.
#
# Nothing else changes: the v3.1.6 connection gate, the job
# lockout, continuous jog (v3.1.7), the surface-aware passes
# (v3.1.4) and the splash/thunder (v3.1.5/3.1.6) are as
# shipped. New sources: surfacing-v23.js / main-v25.js /
# app-index-v41.html / package-v3.1.8.json. main changes are
# the build label only; the thunder asset is untouched.
copy(src/'surfacing-v22.js', src/'surfacing-v23.js')
copy(src/'main-v24.js', src/'main-v25.js')
copy(root/'app-index-v40.html', root/'app-index-v41.html')
copy(src/'package-v3.1.7.json', src/'package-v3.1.8.json')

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
# surfacing-v23.js -- 1. the persistence block, right after
# the slab state vars: save / load / unit + field helpers /
# editable-point edit / typed entry / the manual-entry and
# saved-points blocks the dialogue renders.
# =====================================================================

STATE_OLD = r'''var surfSlabPoints = [];
var surfSlabZeroed = false;'''

STATE_NEW = r'''var surfSlabPoints = [];
var surfSlabZeroed = false;

// SBL (v3.1.8, Dec 12 2026): the captured points PERSIST --
// a mishap must never cost the operator his measurements.
// Live incident (19:58 EST): Dennis's mouse button stuck
// during continuous Y travel, the carriage ran away, and
// the capture session was nearly lost with it. His ruling:
// "I need to be able to input those dimensions again... so
// I don't have to go through and put every measurement back
// in" -- and "I want to be able to have a manual input."
// So the six points (X/Y/Z each, canonical mm) are written
// to their own localStorage store the moment they change --
// capture, undo, clear, edit, typed entry -- and read back
// when the wizard opens. Before v3.1.8 they were only saved
// as a side effect of generating a job, so closing the
// dialogue or the program mid-measure lost them. On reopen,
// saved points show as captured (the rows below + the
// six-point map) and the flow resumes at the first missing
// point; Z is still re-zeroed off the wasteboard first (the
// dictated safety rule -- it is the POINTS that resume).
var SURF_SLAB_POINTS_KEY = "surfSlabPoints";

function surfSlabSavePoints() {
  try { localStorage.setItem(SURF_SLAB_POINTS_KEY, JSON.stringify(surfSlabPoints)); } catch (e) {}
}

function surfSlabLoadPoints() {
  var raw = null;
  try { raw = localStorage.getItem(SURF_SLAB_POINTS_KEY); } catch (e) {}
  if (!raw) { return false; }
  var arr = null;
  try { arr = JSON.parse(raw); } catch (e) { return false; }
  if (!arr || Object.prototype.toString.call(arr) !== "[object Array]") { return false; }
  var out = [];
  for (var i = 0; i < arr.length && out.length < 6; i++) {
    var p = arr[i];
    if (p && isFinite(parseFloat(p.x)) && isFinite(parseFloat(p.y)) && isFinite(parseFloat(p.z))) {
      out.push({ x: parseFloat(p.x), y: parseFloat(p.y), z: parseFloat(p.z) });
    }
  }
  if (out.length) { surfSlabPoints = out; return true; }
  return false;
}

function surfSlabToDisp(mmVal) {
  return surfCurrentUnits == "in" ? mmVal / 25.4 : mmVal;
}

function surfSlabToMm(dispVal) {
  return surfCurrentUnits == "in" ? dispVal * 25.4 : dispVal;
}

function surfSlabFieldNum(id) {
  var el = document.getElementById(id);
  if (!el) { return NaN; }
  return parseFloat(el.value);
}

function surfSlabEditPoint(i) {
  // A captured point re-typed by hand (v3.1.8): the edited
  // values feed the same plan math as machine captures --
  // the plan, the surface model and the generator all read
  // surfSlabPoints, never the capture path.
  if (i < 0 || i >= surfSlabPoints.length) { return; }
  var x = surfSlabFieldNum("surfSlabPt" + i + "X");
  var y = surfSlabFieldNum("surfSlabPt" + i + "Y");
  var z = surfSlabFieldNum("surfSlabPt" + i + "Z");
  if (!isFinite(x) || !isFinite(y) || !isFinite(z)) {
    surfSlabRender();
    surfSlabMsg("Point " + (i + 1) + " was NOT changed - X, Y and the height all need numbers.");
    return;
  }
  surfSlabPoints[i] = { x: surfSlabToMm(x), y: surfSlabToMm(y), z: surfSlabToMm(z) };
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  var hl = surfSlabHighLow(surfSlabPoints);
  surfSlabMsg("Point " + (i + 1) + " updated by hand - height " + surfSlabFmt(surfSlabPoints[i].z) + " " + surfSlabUnitWord() + ". Highest " + surfSlabFmt(hl.high) + ", lowest " + surfSlabFmt(hl.low) + ". Saved - it survives closing the wizard.");
}

function surfSlabAddTyped() {
  // MANUAL ENTRY, first-class (v3.1.8, Dennis: "I want to
  // be able to have a manual input"): the next point typed
  // in whole -- X, Y and height -- with no jogging and no
  // capturing at all. It lands in the same array a capture
  // lands in, so the plan math cannot tell the difference.
  if (surfSlabPoints.length >= 6) { return; }
  var x = surfSlabFieldNum("surfSlabNewX");
  var y = surfSlabFieldNum("surfSlabNewY");
  var z = surfSlabFieldNum("surfSlabNewZ");
  if (!isFinite(x) || !isFinite(y) || !isFinite(z)) {
    surfSlabMsg("Type all three numbers for point " + (surfSlabPoints.length + 1) + " - X, Y and the height - then Add.");
    return;
  }
  var pt = { x: surfSlabToMm(x), y: surfSlabToMm(y), z: surfSlabToMm(z) };
  surfSlabPoints.push(pt);
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  var hl2 = surfSlabHighLow(surfSlabPoints);
  var warn = pt.z <= 0.05 ? " <b class='fg-red'>That height is ~0 - is it measured up from the WASTEBOARD?</b>" : "";
  surfSlabMsg("Point " + surfSlabPoints.length + " typed in by hand - height " + surfSlabFmt(pt.z) + " " + surfSlabUnitWord() + ". Highest so far " + surfSlabFmt(hl2.high) + ", lowest " + surfSlabFmt(hl2.low) + ". Saved." + warn);
}

function surfSlabManualBlock() {
  if (surfSlabPoints.length >= 6) { return ""; }
  var n = surfSlabPoints.length + 1;
  return "<div style='margin:10px 0; border-top:1px solid #666; padding-top:8px;'>" +
    "<b>Or type point " + n + " in by hand</b> - no jogging, no capturing. Read the numbers off the DRO (or your notes) and type them:<br>" +
    "X <input id='surfSlabNewX' type='number' style='width:84px;'> Y <input id='surfSlabNewY' type='number' style='width:84px;'> height <input id='surfSlabNewZ' type='number' style='width:84px;'> " + surfSlabUnitWord() + "<br>" +
    "<button class='button primary' style='margin-top:6px;' onclick='surfSlabAddTyped()'>Add point " + n + " by hand</button></div>";
}

function surfSlabSavedBlock() {
  if (!surfSlabPoints.length) { return ""; }
  var n = surfSlabPoints.length;
  var next = n >= 6
    ? "All six are in - zero Z, press Done, then Proceed on the wizard to build the job."
    : "Zero Z, then carry on at Point " + (n + 1) + " - nothing needs re-measuring.";
  return "<p><b>Saved points: " + n + " of 6 are already in.</b> They are kept on this machine and survive closing the wizard and the program. " + next + " A wrong number can be fixed right here - type over it:</p>" +
    "<p>" + surfSlabRows() + "</p>";
}'''

patch(src/'surfacing-v23.js', [
    (STATE_OLD, STATE_NEW, 1),
])

# =====================================================================
# surfacing-v23.js -- 2. the wizard restore: the dedicated
# capture store wins over the job-generation side effect.
# =====================================================================

patch(src/'surfacing-v23.js', [
    (r'''  surfSlabPoints = (data.surfaceSlabPoints && data.surfaceSlabPoints.length) ? data.surfaceSlabPoints : [];''',
     r'''  surfSlabPoints = (data.surfaceSlabPoints && data.surfaceSlabPoints.length) ? data.surfaceSlabPoints : [];
  surfSlabLoadPoints(); // SBL v3.1.8: the dedicated capture store (saved at capture time) wins when present''', 1),
])

# =====================================================================
# surfacing-v23.js -- 3. the point rows become EDITABLE
# fields (X / Y / height per captured point).
# =====================================================================

ROWS_OLD = r'''function surfSlabRows() {
  var rows = "";
  for (var i = 0; i < surfSlabPoints.length; i++) {
    var p = surfSlabPoints[i];
    rows += "Point " + (i + 1) + ": X " + surfSlabFmt(p.x) + ", Y " + surfSlabFmt(p.y) + " - height <b>" + surfSlabFmt(p.z) + " " + surfSlabUnitWord() + "</b><br>";
  }
  return rows;
}'''

ROWS_NEW = r'''function surfSlabRows() {
  // SBL (v3.1.8): every captured point is shown as EDITABLE
  // fields -- X, Y and height -- so a dimension can be
  // re-typed by hand if a capture is lost, wrong, or the
  // session was interrupted. Editing feeds the same plan
  // math as capturing (surfSlabEditPoint).
  var rows = "";
  for (var i = 0; i < surfSlabPoints.length; i++) {
    var p = surfSlabPoints[i];
    rows += "<div style='margin:3px 0;'>Point " + (i + 1) + ": X <input id='surfSlabPt" + i + "X' type='number' style='width:84px;' value='" + surfSlabFmt(p.x) + "' onchange='surfSlabEditPoint(" + i + ")'> Y <input id='surfSlabPt" + i + "Y' type='number' style='width:84px;' value='" + surfSlabFmt(p.y) + "' onchange='surfSlabEditPoint(" + i + ")'> height <input id='surfSlabPt" + i + "Z' type='number' style='width:84px;' value='" + surfSlabFmt(p.z) + "' onchange='surfSlabEditPoint(" + i + ")'> " + surfSlabUnitWord() + "</div>";
  }
  return rows;
}'''

patch(src/'surfacing-v23.js', [
    (ROWS_OLD, ROWS_NEW, 1),
])

# =====================================================================
# surfacing-v23.js -- 4. the capture dialogue: load saved
# points on open, Done cancels any travel, the zero screen
# shows saved points + manual entry, the capture screen
# gains Clear + manual entry, the all-six screen's clear
# is obviously labelled.
# =====================================================================

patch(src/'surfacing-v23.js', [
    (r'''function surfSlabOpen() {
  surfSlabZeroed = false;''',
     r'''function surfSlabOpen() {
  surfSlabLoadPoints(); // SBL v3.1.8: pick up the saved captures - the flow resumes at the first missing point
  surfJogTravelStop(); // SBL v3.1.8: opening the dialogue never leaves a travel running
  surfSlabZeroed = false;''', 1),
    (r'''    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() {}
    }]
  });
  surfSlabRender();''',
     r'''    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() { surfJogTravelStop(); } // SBL v3.1.8: closing the dialogue cancels any running travel
    }]
  });
  surfSlabRender();''', 1),
    (r'''    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() {}
    }]
  });
  surfMeasureRender();''',
     r'''    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() { surfJogTravelStop(); } // SBL v3.1.8: closing the dialogue cancels any running travel
    }]
  });
  surfMeasureRender();''', 1),
    (r'''      "<p><button class='button primary' onclick='surfSlabSetZero()'>Set Z zero here</button>" +
      (surfSlabPoints.length ? " <button class='button' onclick='surfSlabClear()'>Clear captured points (" + surfSlabPoints.length + ")</button>" : "") + "</p>" +
      "</div></div>"''',
     r'''      "<p><button class='button primary' onclick='surfSlabSetZero()'>Set Z zero here</button>" +
      (surfSlabPoints.length ? " <button class='button' onclick='surfSlabClear()'>Clear all captured points (" + surfSlabPoints.length + ")</button>" : "") + "</p>" +
      surfSlabSavedBlock() +
      surfSlabManualBlock() +
      "</div></div>"''', 1),
    (r'''    "<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +
    (surfSlabPoints.length ? "<button class='button' onclick='surfSlabUndo()'>Undo last point</button>" : "") + "</p>" +
    "</div></div>"''',
     r'''    "<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +
    (surfSlabPoints.length ? "<button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Clear all captured points</button>" : "") + "</p>" +
    surfSlabManualBlock() +
    "</div></div>"''', 1),
    (r'''      "<p><button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Start over</button></p>"''',
     r'''      "<p><button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Clear all captured points</button></p>"''', 1),
    (r'''      "<p>" + surfSlabRows() + "</p>" +''',
     r'''      "<p>Every number below is editable - type over any of them and the plan is reworked from what you typed.</p>" +
      "<p>" + surfSlabRows() + "</p>" +''', 1),
    (r'''    (surfSlabPoints.length ? "<p>" + surfSlabRows() + "</p>" : "") +''',
     r'''    (surfSlabPoints.length ? "<p>Captured so far - every number is editable, type over any of them:</p><p>" + surfSlabRows() + "</p>" : "") +''', 1),
])

# =====================================================================
# surfacing-v23.js -- 5. every mutation of the point set
# persists: capture, undo, clear.
# =====================================================================

patch(src/'surfacing-v23.js', [
    (r'''  surfSlabPoints.push({ x: w.x, y: w.y, z: w.z });
  surfSlabSummaryUpdate();''',
     r'''  surfSlabPoints.push({ x: w.x, y: w.y, z: w.z });
  surfSlabSavePoints();
  surfSlabSummaryUpdate();''', 1),
    (r'''function surfSlabUndo() {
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
}''',
     r'''function surfSlabUndo() {
  if (surfSlabPoints.length) {
    surfSlabPoints.pop();
  }
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
}

function surfSlabClear() {
  // The deliberate reset (v3.1.8): one click, obviously
  // labelled "Clear all captured points" on every screen --
  // for starting a genuinely new slab. The clear is itself
  // persisted, so a reopen starts empty too; persistence
  // never traps the operator with a dead slab's numbers.
  surfSlabPoints = [];
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg("All captured points cleared - and the clear is saved, so a reopen starts empty too.");
}''', 1),
])

# =====================================================================
# surfacing-v23.js -- 6. RUNAWAY PROTECTION in the shared
# continuous-travel block (both pads): the 30 s hold cap,
# the unconditional STOP, the window-blur cancel.
# =====================================================================

patch(src/'surfacing-v23.js', [
    (r'''var surfJogContRunning = false;''',
     r'''var surfJogContRunning = false;
// SBL (v3.1.8, Dec 12 2026): RUNAWAY PROTECTION. The
// machine is belt-driven -- a stuck button keeps it trying
// to go (Dennis's mouse stuck mid-travel tonight and the
// carriage ran away). Three guards, on top of the v3.1.7
// release paths: a travel held longer than
// surfJogMaxHoldMs (30 seconds) cancels ITSELF; the pads
// carry a STOP button that fires the jog-cancel
// unconditionally; and a window blur cancels any travel
// (dialogue close and pointer-leaving-the-pad cancel too --
// see the pads and the dialogues' Done actions).
var surfJogHoldTimer = null;
var surfJogMaxHoldMs = 30000;
var surfJogContFam = "slab";''', 1),
    (r'''  sendGcode("$J=G91 G21 " + direction + distance + " F" + surfJogFeedFor(axis) + "\n");
  surfJogContRunning = true;''',
     r'''  sendGcode("$J=G91 G21 " + direction + distance + " F" + surfJogFeedFor(axis) + "\n");
  surfJogContRunning = true;
  // SBL v3.1.8: arm the runaway cap -- a direction held
  // past 30 s (a stuck button, a stuck mouse) stops itself.
  surfJogContFam = fam;
  if (surfJogHoldTimer) { clearTimeout(surfJogHoldTimer); }
  surfJogHoldTimer = setTimeout(function() {
    surfJogHoldTimer = null;
    if (surfJogContRunning) {
      surfJogTravelStop();
      surfJogFamilyMsg(surfJogContFam, "Jog stopped on its own - a direction was held for the full 30 seconds. That is the runaway limit: if a button or the mouse sticks, the carriage stops itself.");
    }
  }, surfJogMaxHoldMs);''', 1),
])

TRAVEL_STOP_OLD = r'''function surfJogTravelStop() {
  if (!surfJogContRunning) { return; }
  surfJogContRunning = false;'''

TRAVEL_STOP_NEW = r'''function surfJogTravelStop() {
  if (!surfJogContRunning) { return; }
  surfJogContRunning = false;
  if (surfJogHoldTimer) { clearTimeout(surfJogHoldTimer); surfJogHoldTimer = null; }'''

patch(src/'surfacing-v23.js', [
    (TRAVEL_STOP_OLD, TRAVEL_STOP_NEW, 1),
])

# The STOP button + safety init + Cup heights persistence,
# appended right after surfJogTravelStop's closing (anchored
# on the whole function tail).
TRAVEL_TAIL_OLD = r'''  if (typeof cancelJog == "function") { cancelJog(); return; }
  if (typeof continuousJogRunning != "undefined") { continuousJogRunning = false; }
  if (typeof socket != "undefined" && socket && socket.emit) {
    socket.emit('stop', { stop: false, jog: true, abort: false });
  }
}'''

TRAVEL_TAIL_NEW = r'''  if (typeof cancelJog == "function") { cancelJog(); return; }
  if (typeof continuousJogRunning != "undefined") { continuousJogRunning = false; }
  if (typeof socket != "undefined" && socket && socket.emit) {
    socket.emit('stop', { stop: false, jog: true, abort: false });
  }
}

function surfJogStopNow(ev) {
  // SBL (v3.1.8): the pads' STOP button -- the main window's
  // jog-cancel fired IMMEDIATELY and UNCONDITIONALLY (even
  // if this pad did not start the move): STOP means stop.
  if (ev && ev.preventDefault) { ev.preventDefault(); }
  if (surfJogHoldTimer) { clearTimeout(surfJogHoldTimer); surfJogHoldTimer = null; }
  surfJogContRunning = false;
  if (typeof cancelJog == "function") { cancelJog(); }
  else if (typeof socket != "undefined" && socket && socket.emit) {
    socket.emit('stop', { stop: false, jog: true, abort: false });
  }
  if (typeof continuousJogRunning != "undefined") { continuousJogRunning = false; }
}

function surfJogSafetyInit() {
  // SBL (v3.1.8): if the window loses focus mid-travel --
  // the operator alt-tabs, a system dialog grabs focus, the
  // mouse dies -- the travel cancels. A held jog must never
  // outlive the operator's attention.
  try {
    if (typeof window != "undefined" && window.addEventListener) {
      window.addEventListener("blur", function() { surfJogTravelStop(); });
    }
  } catch (e) {}
}
surfJogSafetyInit();

function surfCupSaveHeights() {
  // SBL (v3.1.8): Cup Setup's capture state lives in the
  // wizard form's six height fields -- persist them into
  // the wizard's saved state the moment one is recorded,
  // not only when a job is generated (the same mishap fix
  // as the slab points, where that state lives). Stored
  // canonical mm, like every lastSurfacingTool value.
  try {
    var raw = localStorage.getItem("lastSurfacingTool");
    var data = raw ? JSON.parse(raw) : {};
    var flds = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
    for (var i = 0; i < flds.length; i++) {
      var v = parseFloat($("#" + flds[i]).val());
      if (isFinite(v)) { data[flds[i]] = surfCurrentUnits == "in" ? v * 25.4 : v; }
    }
    data.surfaceUnits = surfCurrentUnits;
    localStorage.setItem("lastSurfacingTool", JSON.stringify(data));
  } catch (e) {}
}'''

patch(src/'surfacing-v23.js', [
    (TRAVEL_TAIL_OLD, TRAVEL_TAIL_NEW, 1),
])

# =====================================================================
# surfacing-v23.js -- 7. the STOP button rides the shared
# mode row (both pads get it), and the pointer leaving the
# pad cancels a travel.
# =====================================================================

MODE_ROW_OLD = r'''function surfJogModeRow(fam) {
  var on = surfJogContinuousOn();
  return "<label style='cursor:pointer;'><input type='checkbox'" + (on ? " checked" : "") +
    " onchange='surfJogSetContinuous(\"" + fam + "\", this.checked)'> Continuous jog - hold a direction to travel</label><br>" +
    (on ? "<span>Continuous is ON: press and hold a direction button to travel at full jog feed; let go to stop.</span><br>" : "");
}'''

MODE_ROW_NEW = r'''function surfJogModeRow(fam) {
  var on = surfJogContinuousOn();
  return "<label style='cursor:pointer;'><input type='checkbox'" + (on ? " checked" : "") +
    " onchange='surfJogSetContinuous(\"" + fam + "\", this.checked)'> Continuous jog - hold a direction to travel</label><br>" +
    "<button class='button alert' style='margin:4px 0;' onmousedown='surfJogStopNow(event)'>&#9632; STOP - stop the carriage now</button><br>" +
    (on ? "<span>Continuous is ON: press and hold a direction button to travel at full jog feed; let go to stop. A hold past 30 seconds stops on its own - the runaway limit.</span><br>" : "");
}'''

patch(src/'surfacing-v23.js', [
    (MODE_ROW_OLD, MODE_ROW_NEW, 1),
    (r'''  return "<div style='margin:8px 0;'><b>Jog the carriage:</b><br>" +''',
     r'''  return "<div style='margin:8px 0;' onmouseleave='surfJogRelease()'><b>Jog the carriage:</b><br>" +''', 1),
    (r'''  return "<div style='margin:8px 0;'><b>Jog the carriage - right here, no leaving the wizard:</b><br>" +''',
     r'''  return "<div style='margin:8px 0;' onmouseleave='surfJogRelease()'><b>Jog the carriage - right here, no leaving the wizard:</b><br>" +''', 1),
    (r'''  $(p.field).val(disp);''',
     r'''  $(p.field).val(disp);
  surfCupSaveHeights(); // SBL v3.1.8: the recorded height persists at once, not only at job generation''', 1),
])

# =====================================================================
# main-v25.js -- build label only.
# =====================================================================

patch(src/'main-v25.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.7";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.8";', 1),
])

# =====================================================================
# app-index-v41.html -- stamps only
# =====================================================================

patch(root/'app-index-v41.html', [
    ('      <!-- SBL (app-index-v40, v3.1.7, Dec 12 2026): the lightning\n           flash overlay. main-v24 fires it at the exact moment',
     '      <!-- SBL (app-index-v41, v3.1.8, Dec 12 2026): the lightning\n           flash overlay. main-v25 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.7 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.8 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.7</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.8</span>', 1),
])

# =====================================================================
# package-v3.1.8.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.8.json', [
    ('  "version": "3.1.7",', '  "version": "3.1.8",', 1),
])

for f in ('surfacing-v23.js', 'main-v25.js', 'package-v3.1.8.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v41.html').read_bytes()
print('app-index-v41.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V318-OK')
