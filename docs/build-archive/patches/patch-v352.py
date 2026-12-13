# patch-v352.py -- SBL MISSION CONTROL v3.5.2 (Dec 13 2026)
# HOTKEYS, BROUGHT TO DENNIS'S STANDARD + THE DIMENSION
# WIZARD BUTTON. Dennis's directive (~16:34 EST): "If
# those programs do something mine doesn't, we gotta fix
# that" -- first named item: hot keys (the feature that
# sold gSender in the r/hobbycnc thread). The Phase 1
# audit (hotkeys-help-audit-v352.md) found a full
# rebindable shortcut system already shipping as
# heritage (keyboard-v2.js) -- but with no provable
# typing guard, blank feed/spindle override defaults,
# no flattener key, no per-axis zero keys, no
# reset-to-defaults, and technical wording throughout.
# This build hardens and plain-spokenizes it:
#   (1) THE TYPING GUARD (the absolute rule): one
#       capture-phase guard stands in front of every
#       shortcut binding. If the key is being typed
#       into a text box, a dropdown, the console or
#       the G-code editor, it is TEXT -- it can never
#       jog the machine or fire an action. The only
#       exception is the shortcut editor's own key
#       boxes, where pressing a key ASSIGNS it.
#   (2) THE OFFLINE GUARD: machine actions (jog,
#       home, zeros, run/pause) will not fire while
#       no machine is connected. The stop key is
#       never blocked, on purpose.
#   (3) NEW ACTIONS: Open the Dimension Wizard (F),
#       Set Zero X / Y / Z only (ship unassigned, the
#       panel offers them) -- each calling the exact
#       handler/G-code its on-screen button sends.
#   (4) DEFAULTS COMPLETED: feed override Q/A and
#       spindle override W/S ship assigned (the values
#       the old backfill already gave stored maps).
#   (5) THE PANEL REBUILT in Dennis's plain language:
#       grouped rows, every action explained in a few
#       words, conflicts refused with a plain sentence
#       naming the action that owns the key, and a
#       "Put the keys back how they shipped" button.
#       The factory map lives in ONE function
#       (sblHotkeyDefaults) so fresh installs and the
#       reset button can never drift apart.
#   (6) THE DIMENSION WIZARD BUTTON (Dennis, ~16:47
#       EST): a dedicated labeled ribbon button --
#       "Dimension Wizard" -- in the Wizards group,
#       calling populateSurfaceToolForm(), the same
#       handler as the Wizards & Tools menu item,
#       which stays in place.
# Base: the deployed v3.5.1 sources (DEPLOY-V351-OK,
# harness 1176/1176). Outputs: src/keyboard-v3.js,
# src/main-v44.js, app-index-v60.html,
# src/package-v3.5.2.json. No cutting math anywhere:
# surfacing-v39.js is not touched.
import io, os, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))

def rd(p):
    with io.open(os.path.join(HERE, p), "r", encoding="utf-8", newline="") as f:
        return f.read()

def wr(p, t):
    with io.open(os.path.join(HERE, p), "w", encoding="utf-8", newline="") as f:
        f.write(t)

def rep(text, old, new, count, label):
    n = text.count(old)
    if n != count:
        print("FAIL %s: expected %d occurrence(s), found %d" % (label, count, n))
        sys.exit(1)
    print("ok   %s (%d)" % (label, count))
    return text.replace(old, new)

def splice(text, start_marker, end_marker, new_text, label):
    a = text.index(start_marker)
    b = text.index(end_marker, a)
    if a < 0 or b <= a:
        print("FAIL %s: markers not found in order" % label)
        sys.exit(1)
    print("ok   %s (spliced %d chars)" % (label, len(new_text)))
    return text[:a] + new_text + text[b:]

# ================= keyboard-v2.js -> keyboard-v3.js =================
kb = rd("src/keyboard-v2.js")

# ---- (1)+(2)+(4) the SBL block: factory defaults in
# one function, plain labels, the machine-action set,
# the combo builder and the guard. Inserted between
# the global var and the ready handler.
kb = rep(kb, r"""var keyboardShortcuts = false;

$(document).ready(function() {""",
r"""var keyboardShortcuts = false;

// SBL (keyboard-v3, v3.5.2, Dec 13 2026): HOTKEYS,
// BROUGHT TO DENNIS'S STANDARD. The Phase 1 audit
// (hotkeys-help-audit-v352.md) found this heritage
// system sound in its bones -- a full rebindable map,
// persisted in localStorage, jog keys pressing the
// very buttons on screen -- and wanting in four
// places: no provable guard against firing while the
// operator is TYPING, blank feed/spindle override
// defaults, no key for the Dimension Wizard or for
// one-axis zeros, and wording only a programmer
// would love. The block below is the fix: the factory
// map in one function, plain names for every action,
// and one guard standing in front of every binding.

// The factory key map. Fresh installs start here;
// the editor's "Put the keys back how they shipped"
// button reapplies it; the two read this one list so
// they can never drift apart. v3.5.2 completes the
// defaults the old load-time backfill only half
// gave: feed override Q/A and spindle override W/S
// ship assigned. New actions: zeroX / zeroY / zeroZ
// (one axis at a time -- they ship unassigned; the
// panel offers them) and openFlattener (F).
function sblHotkeyDefaults() {
  return {
    xP: "right", //X+
    xM: "left", //X-
    yP: "up", //Y+
    yM: "down", //Y-
    zP: "pageup", //Z+
    zM: "pagedown", //Z-
    aP: "2", //A+
    aM: "1", //A-
    stepP: "+", // Increase Step Size
    stepM: "-", // Decrease Step Size
    estop: "esc", // Abort / Emergency
    playpause: "space", // Start, Pause, Resume
    unlockAlarm: "end", // Clear Alarm
    home: "home", // Home All
    setzeroxyz: "insert", // Set ZERO XYZ
    gotozeroxyz: "del", // go to zero xyz
    incJogMode: "/", // Incremental Jog Mode
    conJogMode: "*", // Continuous Jog Mode
    froInc: "q", // Increase Feedrate Override
    froDec: "a", // Decrease Feedrate Override
    toInc: "w", // Increase Tool Speed Override
    toDec: "s", // Decrease Tool Speed Override
    jogSpeedM: "0", // Decrease Jog Speed
    jogSpeedP: ".", // Increase Jog Speed
    zeroX: "", // Set ZERO X only (v3.5.2)
    zeroY: "", // Set ZERO Y only (v3.5.2)
    zeroZ: "", // Set ZERO Z only (v3.5.2)
    openFlattener: "f" // Open the Dimension Wizard (v3.5.2)
  };
}

// Plain names for every action -- the editor's rows
// and its conflict message speak in these, never in
// the internal property names.
var sblHotkeyLabels = {
  xP: "Jog X+", xM: "Jog X-", yP: "Jog Y+", yM: "Jog Y-",
  zP: "Jog Z+", zM: "Jog Z-", aP: "Jog A+", aM: "Jog A-",
  stepP: "Bigger jog step", stepM: "Smaller jog step",
  estop: "Stop the job now", playpause: "Run / Pause / Resume",
  unlockAlarm: "Unlock (clear the alarm)", home: "Home the machine",
  setzeroxyz: "Set zero (X, Y and Z)", gotozeroxyz: "Go to zero",
  incJogMode: "One step at a time (incremental jog)",
  conJogMode: "Jog while held (continuous jog)",
  froInc: "Feed rate up", froDec: "Feed rate down",
  toInc: "Spindle speed up", toDec: "Spindle speed down",
  jogSpeedM: "Jog speed down", jogSpeedP: "Jog speed up",
  zeroX: "Set zero (X only)", zeroY: "Set zero (Y only)",
  zeroZ: "Set zero (Z only)", openFlattener: "Open the Dimension Wizard"
};

// The actions that move the machine or run a job.
// The guard will not fire them while no machine is
// connected. Stop (estop) is NOT in this list on
// purpose: the stop key is never blocked.
var sblHotkeyMachineActions = {
  xP: 1, xM: 1, yP: 1, yM: 1, zP: 1, zM: 1, aP: 1, aM: 1,
  home: 1, setzeroxyz: 1, gotozeroxyz: 1,
  zeroX: 1, zeroY: 1, zeroZ: 1, playpause: 1
};

// Build the stored-map name of a key event ("q",
// "ctrl+q", "right", "space", "esc", ...) -- the same
// naming the editor's capture and the macro bindings
// have always used, in one place. A press of a bare
// modifier key names nothing ("").
function sblHotkeyCombo(evt) {
  if (!evt) { return ""; }
  var newVal = "";
  if (evt.altKey) { newVal += 'alt+'; }
  if (evt.ctrlKey) { newVal += 'ctrl+'; }
  if (evt.shiftKey) { newVal += 'shift+'; }
  var k = (evt.key || "").toLowerCase();
  if (k === 'alt' || k === 'control' || k === 'shift') { return ""; }
  if (evt.keyCode === 32 || k === ' ') { newVal += 'space'; }
  else if (k === 'escape') { newVal += 'esc'; }
  else if (k === 'arrowleft') { newVal += 'left'; }
  else if (k === 'arrowright') { newVal += 'right'; }
  else if (k === 'arrowup') { newVal += 'up'; }
  else if (k === 'arrowdown') { newVal += 'down'; }
  else if (k === 'delete') { newVal += 'del'; }
  else { newVal += k; }
  return newVal;
}

// THE GUARD (v3.5.2). One capture-phase listener,
// registered by bindKeys(), stands in front of every
// shortcut binding in this file and answers for each
// key press: "allow", "block-typing" or
// "block-offline".
//   block-typing -- the press is being typed into a
//     text box, a dropdown, the console input or the
//     G-code editor. A key being typed is TEXT: it
//     must never jog the machine or fire an action.
//     The one exception is the shortcut editor's own
//     key boxes: pressing a key there ASSIGNS it, so
//     the guard steps aside (returns "allow" at
//     once, whatever the machine state).
//   block-offline -- the press names a machine
//     action and no machine is connected.
// Unmapped keys, and the built-in F1/F5/F6, are
// always allowed: they are not this file's business.
function sblHotkeyGuard(evt) {
  if (!evt) { return "allow"; }
  var t = evt.target;
  if (t && t.classList && t.classList.contains('keyboardshortcutinput')) {
    return "allow"; // the editor's own key boxes: assignment, not a command
  }
  var combo = sblHotkeyCombo(evt);
  if (!combo) { return "allow"; }
  var action = null;
  if (typeof keyboardShortcuts !== "undefined" && keyboardShortcuts) {
    for (var prop in keyboardShortcuts) {
      if (keyboardShortcuts[prop] && keyboardShortcuts[prop] === combo) { action = prop; break; }
    }
  }
  var macroHit = false;
  if (!action && typeof buttonsarray !== "undefined" && buttonsarray) {
    for (var mi = 0; mi < buttonsarray.length; mi++) {
      if (buttonsarray[mi].macrokeyboardshortcut && buttonsarray[mi].macrokeyboardshortcut === combo) { macroHit = true; break; }
    }
  }
  if (!action && !macroHit) { return "allow"; }
  if (t) {
    var tag = (t.tagName || "").toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable === true) {
      return "block-typing";
    }
  }
  if (action && sblHotkeyMachineActions[action]) {
    var cs = (typeof laststatus !== "undefined" && laststatus && laststatus.comms) ? laststatus.comms.connectionStatus : 0;
    if (!(cs >= 2)) { return "block-offline"; }
  }
  return "allow";
}

var sblHotkeyGuardBound = false;

$(document).ready(function() {""", 1, "KB: SBL defaults + labels + guard block")

# ---- fresh installs read the one factory map
kb = rep(kb, r"""  } else {
    keyboardShortcuts = {
      xP: "right", //X+
      xM: "left", //X-
      yP: "up", //Y+
      yM: "down", //Y-
      zP: "pageup", //Z+
      zM: "pagedown", //Z-
      aP: "2", //A+
      aM: "1", //A-
      stepP: "+", // Increase Step Size
      stepM: "-", // Decrease Step Size
      estop: "esc", // Abort / Emergency
      playpause: "space", // Start, Pause, Resume
      unlockAlarm: "end", // Clear Alarm
      home: "home", // Home All
      setzeroxyz: "insert", // Set ZERO XYZ
      gotozeroxyz: "del", // go to zero xyz
      incJogMode: "/", // Incremental Jog Mode
      conJogMode: "*", // Continuous Jog Mode
      froInc: "", // Increase Feedrate Override
      froDec: "", // Decrease Feedrate Override
      toInc: "", // Increase Tool Speed Override
      toDec: "", // Decrease Tool Speed Override
      jogSpeedM: "0", // Increase Step Size
      jogSpeedP: ".", // Decrease Step Size
    }
  }""",
r"""  } else {
    // SBL (v3.5.2): fresh installs read the one
    // factory map -- see sblHotkeyDefaults() above.
    keyboardShortcuts = sblHotkeyDefaults();
  }""", 1, "KB: fresh-install defaults come from sblHotkeyDefaults()")

# ---- stored maps gain the new actions (only when
# truly absent -- a deliberate clear survives)
kb = rep(kb, r"""    if (!keyboardShortcuts.aP) {
      keyboardShortcuts.aP = "2"
    }""",
r"""    if (!keyboardShortcuts.aP) {
      keyboardShortcuts.aP = "2"
    }
    // SBL (v3.5.2): a stored map gains the new
    // actions. === undefined on purpose: a key the
    // operator deliberately cleared stays cleared.
    if (keyboardShortcuts.zeroX === undefined) {
      keyboardShortcuts.zeroX = ""
    }
    if (keyboardShortcuts.zeroY === undefined) {
      keyboardShortcuts.zeroY = ""
    }
    if (keyboardShortcuts.zeroZ === undefined) {
      keyboardShortcuts.zeroZ = ""
    }
    if (keyboardShortcuts.openFlattener === undefined) {
      keyboardShortcuts.openFlattener = "f"
    }""", 1, "KB: stored maps backfill the v3.5.2 actions")

# ---- the guard registers (once) inside bindKeys,
# ahead of every binding
kb = rep(kb, r"""  // console.log("Refreshing Keybindings")

  // Bind for Electron Devtools""",
r"""  // console.log("Refreshing Keybindings")

  // SBL (v3.5.2): THE GUARD stands in front of every
  // binding below (and the macro bindings and the
  // F-key listener). Capture phase: it sees each key
  // press before any bubble-phase binding does, and
  // a blocked press goes no further. Registered once
  // -- bindKeys() runs again on every editor save,
  // and the listener must not stack.
  if (!sblHotkeyGuardBound) {
    sblHotkeyGuardBound = true;
    var sblGuardListener = function(evt) {
      if (sblHotkeyGuard(evt) !== "allow") {
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        evt.preventDefault();
      }
    };
    document.addEventListener('keydown', sblGuardListener, true);
    document.addEventListener('keyup', sblGuardListener, true);
  }

  // Bind for Electron Devtools""", 1, "KB: guard registration in bindKeys")

# ---- the new bindings: one-axis zeros + the
# Dimension Wizard, calling the very handlers and
# G-code their on-screen buttons use
kb = rep(kb, r"""    if (keyboardShortcuts.incJogMode.length) {""",
r"""    // SBL (v3.5.2): one-axis zeros. The G-code is the
    // same the DRO setzero buttons send (the X button
    // sends 'G10 P0 L20 X0', and so on) -- no parallel
    // logic.
    if (keyboardShortcuts.zeroX && keyboardShortcuts.zeroX.length) {
      $(document).bind('keydown', keyboardShortcuts.zeroX, function(e) {
        e.preventDefault();
        sendGcode('G10 P0 L20 X0')
      });
    }

    if (keyboardShortcuts.zeroY && keyboardShortcuts.zeroY.length) {
      $(document).bind('keydown', keyboardShortcuts.zeroY, function(e) {
        e.preventDefault();
        sendGcode('G10 P0 L20 Y0')
      });
    }

    if (keyboardShortcuts.zeroZ && keyboardShortcuts.zeroZ.length) {
      $(document).bind('keydown', keyboardShortcuts.zeroZ, function(e) {
        e.preventDefault();
        sendGcode('G10 P0 L20 Z0')
      });
    }

    // SBL (v3.5.2): open the Dimension (Surfacing /
    // Flattening) Wizard -- populateSurfaceToolForm()
    // is the exact call the ribbon button and the
    // Wizards & Tools menu item make.
    if (keyboardShortcuts.openFlattener && keyboardShortcuts.openFlattener.length) {
      $(document).bind('keydown', keyboardShortcuts.openFlattener, function(e) {
        e.preventDefault();
        populateSurfaceToolForm();
      });
    }

    if (keyboardShortcuts.incJogMode.length) {""", 1, "KB: zeroX/zeroY/zeroZ + openFlattener bindings")

# ---- the editor, rebuilt in Dennis's plain
# language (same mechanics: click a box, press a
# key; keyInUse still referees; Save rebinds)
NEW_EDITOR = r"""function keyboardShortcutsEditor() {

  // SBL (keyboard-v3, v3.5.2, Dec 13 2026): the
  // editor rebuilt in plain language. Same mechanics
  // as it ever had -- click a key box, press the key,
  // Save and apply rebinds -- but every action is
  // explained in a few plain words, the groups follow
  // the work (moving / running / speed / zeroing /
  // the program), a taken key is refused with a
  // sentence that names the action that owns it, and
  // "Put the keys back how they shipped" restores
  // sblHotkeyDefaults() in one tap.
  function keyRow(prop, fieldId, label, expl) {
    return `<div class="row mb-1 ml-1 mr-1">
        <label class="cell-sm-6">` + label + (expl ? `<br><span class="text-small fg-gray">` + expl + `</span>` : ``) + `</label>
        <div class="cell-sm-6">
          <input type="text" class="keyboardshortcutinput" readonly id="` + fieldId + `" value="` + (keyboardShortcuts[prop] || "") + `" placeholder="Not set" onclick="$('.keyboardshortcutinput').removeClass('primary').removeClass('newKeyAssignment'); $('#` + fieldId + `').addClass('primary').addClass('newKeyAssignment')">
        </div>
      </div>`;
  }
  function groupRow(name) {
    return `<div class="row mb-1 ml-1 mr-1"><div class="cell-sm-12"><b>` + name + `</b></div></div>`;
  }

  var template = `
  <span class="text-small fg-red" id="alreadyAssignedWarnShortcut" style="display: none;"></span>
  <p class="text-small">These keys run the machine from your keyboard, all through the program &mdash; <b>except while you are typing in a box</b>. If you are typing, every key is just typing, and no key here can move the machine or start anything.</p>
  <p class="text-small">To change a key: click its box, then press the key you want. You can hold Ctrl, Alt or Shift to make a combination. Two actions can never share a key &mdash; if a key is already taken, the program tells you whose it is and will not steal it.</p>
  <div class="p-0 m-0" style="overflow-y: auto; height: calc(100vh - 470px);">
    <form id="keyboardAssignmentForm">`
    + groupRow("Moving the machine")
    + keyRow("xM", "xMnewKey", "Jog X &minus;", "Moves the cutter to the left")
    + keyRow("xP", "xPnewKey", "Jog X +", "Moves the cutter to the right")
    + keyRow("yM", "yMnewKey", "Jog Y &minus;", "Moves the cutter toward you")
    + keyRow("yP", "yPnewKey", "Jog Y +", "Moves the cutter away from you")
    + keyRow("zM", "zMnewKey", "Jog Z &minus;", "Lowers the cutter")
    + keyRow("zP", "zPnewKey", "Jog Z +", "Raises the cutter")
    + keyRow("aM", "aMnewKey", "Jog A &minus;", "Turns the 4th axis one way (only if your machine has one)")
    + keyRow("aP", "aPnewKey", "Jog A +", "Turns the 4th axis the other way")
    + keyRow("stepM", "stepMnewKey", "Smaller jog step", "Each jog moves less")
    + keyRow("stepP", "stepPnewKey", "Bigger jog step", "Each jog moves more")
    + keyRow("jogSpeedM", "jogSpeedMnewKey", "Jog speed down", "Jogging goes slower")
    + keyRow("jogSpeedP", "jogSpeedPnewKey", "Jog speed up", "Jogging goes faster")
    + keyRow("incJogMode", "incJogModeKey", "One step at a time", "A key press jogs one step, then stops")
    + keyRow("conJogMode", "conJogModeKey", "Jog while held", "The machine keeps jogging while you hold the key")
    + groupRow("Running the job")
    + keyRow("playpause", "playPausenewKey", "Run / Pause / Resume", "Starts the job; while it runs, pauses it; while paused, starts it again")
    + keyRow("estop", "stopnewKey", "Stop the job now", "Stops everything right away. This key is never blocked.")
    + keyRow("unlockAlarm", "unlocknewKey", "Unlock", "Clears the alarm so the machine can move again")
    + keyRow("home", "homenewKey", "Home the machine", "Sends every axis to its home switches")
    + groupRow("Speed while a job is running")
    + keyRow("froInc", "froIncKey", "Feed rate up", "The job runs faster")
    + keyRow("froDec", "froDecKey", "Feed rate down", "The job runs slower")
    + keyRow("toInc", "toIncKey", "Spindle speed up", "The spindle turns faster")
    + keyRow("toDec", "toDecKey", "Spindle speed down", "The spindle turns slower")
    + groupRow("Zero &mdash; telling the machine where 0 is")
    + keyRow("setzeroxyz", "setzeroxyznewKey", "Set zero &mdash; X, Y and Z", "Tells the machine: right here is 0, for all three axes")
    + keyRow("zeroX", "zeroXnewKey", "Set zero &mdash; X only", "Right here is 0 for X. Y and Z keep their zeros")
    + keyRow("zeroY", "zeroYnewKey", "Set zero &mdash; Y only", "Right here is 0 for Y. X and Z keep their zeros")
    + keyRow("zeroZ", "zeroZnewKey", "Set zero &mdash; Z only", "Right here is 0 for Z. X and Y keep their zeros")
    + keyRow("gotozeroxyz", "gotozeroxyznewKey", "Go to zero", "Moves the cutter back to 0, 0, 0")
    + groupRow("The program")
    + keyRow("openFlattener", "openFlattenernewKey", "Open the Dimension Wizard", "Opens the slab measuring and flattening wizard")
    + `
    </form>
  </div>
  <p class="text-small fg-gray">F1 (Troubleshooting), F5 (reload the screen) and F6 (jump to the console) are built into the program and cannot be changed.</p>`;

  Metro.dialog.create({
    title: "<i class='far fa-keyboard fa-fw'></i> Keyboard Shortcuts",
    toTop: true,
    content: template,
    width: 640,
    clsDialog: 'dark',
    actions: [{
        caption: "Save and apply",
        cls: "js-dialog-close success",
        onclick: function() {
          keyboardShortcuts.xP = $('#xPnewKey').val()
          keyboardShortcuts.xM = $('#xMnewKey').val()
          keyboardShortcuts.yP = $('#yPnewKey').val()
          keyboardShortcuts.yM = $('#yMnewKey').val()
          keyboardShortcuts.zP = $('#zPnewKey').val()
          keyboardShortcuts.zM = $('#zMnewKey').val()
          keyboardShortcuts.aP = $('#aPnewKey').val()
          keyboardShortcuts.aM = $('#aMnewKey').val()
          keyboardShortcuts.stepP = $('#stepPnewKey').val()
          keyboardShortcuts.stepM = $('#stepMnewKey').val()
          keyboardShortcuts.jogSpeedP = $('#jogSpeedPnewKey').val()
          keyboardShortcuts.jogSpeedM = $('#jogSpeedMnewKey').val()
          keyboardShortcuts.estop = $('#stopnewKey').val()
          keyboardShortcuts.playpause = $('#playPausenewKey').val()
          keyboardShortcuts.unlockAlarm = $('#unlocknewKey').val()
          keyboardShortcuts.home = $('#homenewKey').val()
          keyboardShortcuts.setzeroxyz = $('#setzeroxyznewKey').val()
          keyboardShortcuts.incJogMode = $("#incJogModeKey").val()
          keyboardShortcuts.conJogMode = $("#conJogModeKey").val()
          keyboardShortcuts.gotozeroxyz = $("#gotozeroxyznewKey").val()
          keyboardShortcuts.froInc = $("#froIncKey").val()
          keyboardShortcuts.froDec = $("#froDecKey").val()
          keyboardShortcuts.toInc = $("#toIncKey").val()
          keyboardShortcuts.toDec = $("#toDecKey").val()
          keyboardShortcuts.zeroX = $("#zeroXnewKey").val()
          keyboardShortcuts.zeroY = $("#zeroYnewKey").val()
          keyboardShortcuts.zeroZ = $("#zeroZnewKey").val()
          keyboardShortcuts.openFlattener = $("#openFlattenernewKey").val()
          bindKeys()
        }
      },
      {
        caption: "Put the keys back how they shipped",
        cls: "js-dialog-close",
        onclick: function() {
          var d = sblHotkeyDefaults();
          for (var prop in d) {
            keyboardShortcuts[prop] = d[prop];
          }
          bindKeys()
        }
      },
      {
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          // do nothing
        }
      }
    ]
  });
  $('#keyboardAssignmentForm').bind('keydown', null, function(e) {
    e.preventDefault();
    var newVal = sblHotkeyCombo(e);
    if (!newVal) {
      return; // a bare Ctrl / Alt / Shift press names no key
    }
    var $field = $('.newKeyAssignment');
    if (!$field.length) {
      return;
    }
    if ($field.val() == newVal) {
      $('#alreadyAssignedWarnShortcut').hide();
      $field.removeClass('alert').addClass('primary')
    } else {
      var use = keyInUse(newVal);
      if (use.inUse) {
        // SBL (v3.5.2): the refusal in plain words,
        // naming the action that owns the key. The
        // taken key is NOT written into the box --
        // a conflict is refused, never stolen.
        var who = use.source || "";
        var msg;
        if (who.indexOf("keyboard:") === 0) {
          var whose = who.substring(9);
          if (sblHotkeyLabels[whose]) {
            msg = "\"" + newVal + "\" is already the key for " + sblHotkeyLabels[whose] + ". Two actions cannot share a key &mdash; pick a different key, or change that one first.";
          } else {
            msg = "\"" + newVal + "\" is already the key for " + whose.replace(/<[^>]*>/g, "").trim() + ". Two actions cannot share a key &mdash; pick a different key, or change that one first.";
          }
        } else if (who.indexOf("macro:") === 0) {
          msg = "\"" + newVal + "\" is already the key for the macro \"" + who.substring(6) + "\". Two actions cannot share a key &mdash; pick a different key, or change the macro's key first.";
        } else if (who.indexOf("internal:") === 0) {
          msg = "\"" + newVal + "\" is built into the program and cannot be given to another action. Pick a different key.";
        } else {
          msg = "\"" + newVal + "\" is already in use. Two actions cannot share a key &mdash; pick a different key.";
        }
        $('#alreadyAssignedWarnShortcut').show();
        $('#alreadyAssignedWarnShortcut').appendTo($field.parent());
        $field.removeClass('primary').addClass('alert')
        $('#alreadyAssignedWarnShortcut').html(msg);
      } else {
        $('#alreadyAssignedWarnShortcut').hide();
        $field.removeClass('alert').addClass('primary')
        $field.val(newVal)
      }
    }
  });

}
"""
kb = splice(kb, "function keyboardShortcutsEditor() {", "\nfunction keyInUse(newVal) {", NEW_EDITOR.rstrip("\n") + "\n", "KB: editor rebuilt in plain language")

wr("src/keyboard-v3.js", kb)
print("WROTE src/keyboard-v3.js", len(kb))

# ================= main-v43.js -> main-v44.js =================
main = rd("src/main-v43.js")
main = rep(main, r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.1";""",
r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.2";""", 1, "build label v3.5.2")
wr("src/main-v44.js", main)
print("WROTE src/main-v44.js", len(main))

# ================= app-index-v59.html -> app-index-v60.html =================
html = rd("app-index-v59.html")
html = rep(html, r"""SBL Mission Control build v3.5.1""",
r"""SBL Mission Control build v3.5.2""", 1, "html: logo title stamp")
html = rep(html, r""">SBL Mission Control v3.5.1</span>""",
r""">SBL Mission Control v3.5.2</span>""", 1, "html: window title stamp")
# the shortcut editor's menu item takes the panel's
# own name (the dialog is "Keyboard Shortcuts" now)
html = rep(html, r"""<li onclick="keyboardShortcutsEditor();"><a href="#"><i class="far fa-edit fa-fw"></i> Customize Keyboard Shortcuts</a></li>""",
r"""<li onclick="keyboardShortcutsEditor();"><a href="#"><i class="far fa-edit fa-fw"></i> Keyboard Shortcuts</a></li>""", 1, "html: shortcuts menu item renamed to the panel's name")
# THE DIMENSION WIZARD BUTTON (Dennis, ~16:47 EST):
# its own labeled button at the head of the Wizards
# group -- the same populateSurfaceToolForm() the
# menu item below it calls; the menu route stays.
html = rep(html, r"""                <div>
                  <button id="" class="ribbon-button dropdown-toggle">
                    <span class="icon">
                      <span class="fa-layers fa-fw">
                        <i class="fas fa-hat-wizard"></i>""",
r"""                <!-- SBL v3.5.2 (Dec 13 2026): the Dimension
                     Wizard gets its own button (Dennis,
                     ~16:47 EST: "The Dimension Wizard
                     deserves its own spot on the toolbar
                     with its own button") -- one click on
                     the main ribbon, calling the same
                     populateSurfaceToolForm() as the
                     Wizards & Tools menu item below it.
                     The menu route stays in place. -->
                <button class="ribbon-button" onclick="populateSurfaceToolForm();">
                  <span class="icon">
                    <i class="fas fa-ruler"></i>
                  </span>
                  <span class="caption">Dimension<br>Wizard</span>
                </button>

                <div>
                  <button id="" class="ribbon-button dropdown-toggle">
                    <span class="icon">
                      <span class="fa-layers fa-fw">
                        <i class="fas fa-hat-wizard"></i>""", 1, "html: Dimension Wizard ribbon button")
wr("app-index-v60.html", html)
print("WROTE app-index-v60.html", len(html))

# ================= package-v3.5.1.json -> package-v3.5.2.json =================
pkg = rd("src/package-v3.5.1.json")
pkg = rep(pkg, r"""  "version": "3.5.1",""",
r"""  "version": "3.5.2",""", 1, "package version 3.5.2")
wr("src/package-v3.5.2.json", pkg)
print("WROTE src/package-v3.5.2.json", len(pkg))
