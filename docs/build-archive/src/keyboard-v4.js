// keyboard-v4.js - SBL Mission Control v3.5.5 (Dec 13 2026).
// v3.5.5 VIDEO FIX: the typing guard's listener no longer preventDefaults a press blocked for typing -- a shortcut key typed in a box is TEXT again (in v3.5.2/v3.5.4, typing 20400 into a box landed as "4"). Guard verdicts unchanged; only the listener's handling split.
var keyboardShortcuts = false;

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

$(document).ready(function() {

  if (localStorage.getItem('keyboardShortcuts')) {
    keyboardShortcuts = JSON.parse(localStorage.getItem('keyboardShortcuts'));
    // fix incorrect key naming bug from an old version
    if (keyboardShortcuts.xP == "arrowright") {
      keyboardShortcuts.xP == "right"
    }
    // add new key defaults to existing allocations
    if (!keyboardShortcuts.incJogMode) {
      keyboardShortcuts.incJogMode = "/"
    }
    if (!keyboardShortcuts.conJogMode) {
      keyboardShortcuts.conJogMode = "*"
    }
    if (!keyboardShortcuts.gotozeroxyz) {
      keyboardShortcuts.gotozeroxyz = "del"
    }
    // add new key defaults to existing allocations (1.0.257 and older)
    if (!keyboardShortcuts.froInc) {
      keyboardShortcuts.froInc = "q"
    }
    if (!keyboardShortcuts.froDec) {
      keyboardShortcuts.froDec = "a"
    }
    if (!keyboardShortcuts.toInc) {
      keyboardShortcuts.toInc = "w"
    }
    if (!keyboardShortcuts.jogSpeedM) {
      keyboardShortcuts.jogSpeedM = "0"
    }
    if (!keyboardShortcuts.jogSpeedP) {
      keyboardShortcuts.jogSpeedP = "."
    }
    if (!keyboardShortcuts.aM) {
      keyboardShortcuts.aM = "1"
    }
    if (!keyboardShortcuts.aP) {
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
    }



  } else {
    // SBL (v3.5.2): fresh installs read the one
    // factory map -- see sblHotkeyDefaults() above.
    keyboardShortcuts = sblHotkeyDefaults();
  }
  bindKeys()

});


function bindKeys() {
  // Clear all current binds
  $(document).unbind('keydown');

  // Remove Keyboard Bindings from Overridee Sliders
  $("#jrocell").find(".marker").unbind(Metro.events.keydown);
  $("#trocell").find(".marker").unbind(Metro.events.keydown);
  $("#frocell").find(".marker").unbind(Metro.events.keydown);
  $("#jrocell").find(".marker").unbind(Metro.events.keyup);
  $("#trocell").find(".marker").unbind(Metro.events.keyup);
  $("#frocell").find(".marker").unbind(Metro.events.keyup);


  // console.log("Refreshing Keybindings")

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
      var sblVerdict = sblHotkeyGuard(evt);
      if (sblVerdict === "block-typing") {
        // A key being typed is TEXT: stop the shortcut
        // bindings from seeing the press, and NOTHING
        // more. preventDefault here eats the character
        // itself -- digits 0, 1, 2 and "." are shortcut
        // keys, so "20400" used to land as "4" (v3.5.5
        // video fix, session video 2026-12-13_17-37-50).
        evt.stopPropagation();
        evt.stopImmediatePropagation();
      } else if (sblVerdict === "block-offline") {
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        evt.preventDefault();
      }
    };
    document.addEventListener('keydown', sblGuardListener, true);
    document.addEventListener('keyup', sblGuardListener, true);
  }

  // Bind for Electron Devtools
  document.addEventListener('keydown', function(evt) {

    // Remove focus from sliders before executing keyboard shortcuts
    $('#jrocell').focusout()
    $('#trocell').focusout()
    $('#frocell').focusout()

    if (evt.which === 116) {
      // F5 - reload interface
      evt.preventDefault();
      location.reload();
    } else if (evt.which === 117) {
      // F6 - switch to serial console and focus on Console Input
      evt.preventDefault();
      $("#controlTab").click();
      $("#consoletab").click();
      $("#command").focus();
    } else if (evt.which === 112) {
      // F1 - troubleshooting
      evt.preventDefault();
      $("#troubleshootingTab").click();
    }
  });

  // Bind for Macro keys

  if (buttonsarray && buttonsarray.length > 0) {
    for (i = 0; i < buttonsarray.length; i++) {
      if (buttonsarray[i].macrokeyboardshortcut && buttonsarray[i].macrokeyboardshortcut.length) {
        $(document).bind('keydown', buttonsarray[i].macrokeyboardshortcut, function(e) {
          e.preventDefault();
          console.log(e)
          var newVal = "";
          if (e.altKey) {
            newVal += 'alt+'
          }
          if (e.ctrlKey) {
            newVal += 'ctrl+'
          }
          if (e.shiftKey) {
            newVal += 'shift+'
          }
          if (e.key.toLowerCase() != 'alt' && e.key.toLowerCase() != 'control' && e.key.toLowerCase() != 'shift') {
            if (e.keyCode == 32) {
              newVal += 'space';
            } else if (e.key.toLowerCase() == 'escape') {
              newVal += 'esc';
            } else if (e.key.toLowerCase() == 'arrowleft') {
              newVal += 'left';
            } else if (e.key.toLowerCase() == 'arrowright') {
              newVal += 'right';
            } else if (e.key.toLowerCase() == 'arrowup') {
              newVal += 'up';
            } else if (e.key.toLowerCase() == 'arrowdown') {
              newVal += 'down';
            } else if (e.key.toLowerCase() == 'delete') {
              newVal += 'del';
            } else {
              newVal += e.key.toLowerCase();
            }
          }

          var macro = searchMacro("macrokeyboardshortcut", newVal, buttonsarray)
          console.log(macro)
          if (macro) {
            // SBL (keyboard-v2, v2.0.6, Dec 11 2026): keyboard shortcuts
            // route through runMacro (macros.js) -- the same
            // confirm-before-run gate as the Macros-tab buttons. See
            // the WHY comment at the top of macros.js: before this, a
            // shortcut executed the macro instantly, so the gate could
            // have been bypassed by pressing a key instead of clicking.
            runMacro(macro);
          } else {
            printLog("<span class='fg-red'>[ ERROR ]</span>  <span class='fg-red'>Macro not found for " + newVal + "</span>")
          }
        });
      }
    }
  }

  // Bind for Jog and Control Buttons

  // JOG KEYS
  if (keyboardShortcuts) {
    if (keyboardShortcuts.xM.length) {
      $(document).bind('keydown', keyboardShortcuts.xM, function(event) {
        event.preventDefault();
        if (!event.originalEvent.repeat) {
          rippleEffect($('.xM'), "#e21b1b")
          $('#xM').mousedown();
        }
      });
      $(document).bind('keyup', keyboardShortcuts.xM, function(event) {
        event.preventDefault();
        $('#xM').mouseup();
      });
    }

    if (keyboardShortcuts.xP.length) {
      $(document).bind('keydown', keyboardShortcuts.xP, function(event) {
        event.preventDefault();
        if (!event.originalEvent.repeat) {
          rippleEffect($('.xP'), "#e21b1b")
          $('#xP').mousedown();
        }
      });

      $(document).bind('keyup', keyboardShortcuts.xP, function(event) {
        event.preventDefault();
        $('#xP').mouseup();
      });
    }
    if (keyboardShortcuts.yM.length) {
      $(document).bind('keydown', keyboardShortcuts.yM, function(event) {
        event.preventDefault();
        if (!event.originalEvent.repeat) {
          rippleEffect($('.yM'), "#5de21b")
          $('#yM').mousedown();
        }
      });

      $(document).bind('keyup', keyboardShortcuts.yM, function(event) {
        event.preventDefault();
        $('#yM').mouseup();
      });
    }
    if (keyboardShortcuts.yP.length) {
      $(document).bind('keydown', keyboardShortcuts.yP, function(event) {
        event.preventDefault();
        if (!event.originalEvent.repeat) {
          rippleEffect($('.yP'), "#5de21b")
          $('#yP').mousedown();
        }
      });
      $(document).bind('keyup', keyboardShortcuts.yP, function(event) {
        event.preventDefault();
        $('#yP').mouseup();

      });
    }
    if (keyboardShortcuts.zM.length) {
      $(document).bind('keydown', keyboardShortcuts.zM, function(event) {
        event.preventDefault();
        if (!event.originalEvent.repeat) {
          rippleEffect($('.zM'), "#1ba1e2")
          $('#zM').mousedown();
        }
      });
      $(document).bind('keyup', keyboardShortcuts.zM, function(event) {
        event.preventDefault();
        $('#zM').mouseup();
      });
    }
    if (keyboardShortcuts.zP.length) {
      $(document).bind('keydown', keyboardShortcuts.zP, function(event) {
        event.preventDefault();
        if (!event.originalEvent.repeat) {
          rippleEffect($('.zP'), "#1ba1e2")
          $('#zP').mousedown();
        }
      });
      $(document).bind('keyup', keyboardShortcuts.zP, function(event) {
        event.preventDefault();
        $('#zP').mouseup();
      });
    }

    if (keyboardShortcuts.aM.length) {
      $(document).bind('keydown', keyboardShortcuts.aM, function(event) {
        event.preventDefault();
        if (laststatus.machine.has4thAxis) {
          if (!event.originalEvent.repeat) {
            rippleEffect($('.aM'), "#fa6800")
            $('#aM').mousedown();
          }
        }

      });
      $(document).bind('keyup', keyboardShortcuts.aM, function(event) {
        event.preventDefault();
        if (laststatus.machine.has4thAxis) {
          $('#aM').mouseup();
        }
      });
    }
    if (keyboardShortcuts.aP.length) {
      $(document).bind('keydown', keyboardShortcuts.aP, function(event) {
        event.preventDefault();
        if (laststatus.machine.has4thAxis) {
          if (!event.originalEvent.repeat) {
            rippleEffect($('.aP'), "#fa6800")
            $('#aP').mousedown();
          }
        }
      });
      $(document).bind('keyup', keyboardShortcuts.aP, function(event) {
        event.preventDefault();
        if (laststatus.machine.has4thAxis) {
          $('#aP').mouseup();
        }
      });
    }
    // END JOG KEYS

    if (keyboardShortcuts.stepM.length) {
      $(document).bind('keydown', keyboardShortcuts.stepM, function(e) {
        e.preventDefault();
        $('#jogTypeContinuous').prop('checked', false)
        allowContinuousJog = false;
        $('.distbtn').show();
        changeStepSize(-1)
      });
    }
    if (keyboardShortcuts.stepP.length) {
      $(document).bind('keydown', keyboardShortcuts.stepP, function(e) {
        e.preventDefault();
        $('#jogTypeContinuous').prop('checked', false)
        allowContinuousJog = false;
        $('.distbtn').show();
        changeStepSize(1)
      });
    }
    if (keyboardShortcuts.estop.length) {
      $(document).bind('keydown', keyboardShortcuts.estop, function(e) {
        e.preventDefault();
        socket.emit('stop', {
          stop: false,
          jog: false,
          abort: true
        })
      });
    }
    if (keyboardShortcuts.playpause.length) {
      $(document).bind('keydown', keyboardShortcuts.playpause, function(e) {
        e.preventDefault();
        if (laststatus.comms.connectionStatus == 1 || laststatus.comms.connectionStatus == 2) {
          socket.emit('runJob', {
            data: editor.getValue(),
            isJob: true,
            fileName: ""
          });
        } else if (laststatus.comms.connectionStatus == 3) {
          socket.emit('pause', true);
        } else if (laststatus.comms.connectionStatus == 4) {
          socket.emit('resume', true);
        }
      });
    }
    if (keyboardShortcuts.unlockAlarm.length) {
      $(document).bind('keydown', keyboardShortcuts.unlockAlarm, function(e) {
        e.preventDefault();
        Metro.dialog.close($('.closeAlarmBtn').parent().parent());
        socket.emit('clearAlarm', 2);
      });
    }
    if (keyboardShortcuts.home.length) {
      $(document).bind('keydown', keyboardShortcuts.home, function(e) {
        e.preventDefault();
        home();
      });
    }
    if (keyboardShortcuts.setzeroxyz.length) {
      $(document).bind('keydown', keyboardShortcuts.setzeroxyz, function(e) {
        e.preventDefault();
        sendGcode('G10 P0 L20 X0 Y0 Z0')
      });
    }

    if (keyboardShortcuts.gotozeroxyz.length) {
      $(document).bind('keydown', keyboardShortcuts.gotozeroxyz, function(e) {
        e.preventDefault();
        sendGcode('G21 G90');
        sendGcode('G0 Z5');
        sendGcode('G0 X0 Y0');
        sendGcode('G0 Z0');
      });
    }

    // SBL (v3.5.2): one-axis zeros. The G-code is the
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

    if (keyboardShortcuts.incJogMode.length) {
      $(document).bind('keydown', keyboardShortcuts.incJogMode, function(e) {
        e.preventDefault();
        localStorage.setItem('continuousJog', false);
        $('#jogTypeContinuous').prop('checked', false)
        allowContinuousJog = false;
        $('.distbtn').show();
      });
    }

    if (keyboardShortcuts.conJogMode.length) {
      $(document).bind('keydown', keyboardShortcuts.conJogMode, function(e) {
        e.preventDefault();
        localStorage.setItem('continuousJog', true);
        $('#jogTypeContinuous').prop('checked', true)
        allowContinuousJog = true;
        $('.distbtn').hide()
      });
    }

    // froInc: "", // Increase Feedrate Override
    // froDec: "", // Decrease Feedrate Override
    // toInc: "", // Increase Tool Speed Override
    // toDec: "" // Decrease Tool Speed Override
    if (keyboardShortcuts.froInc.length) {
      $(document).bind('keydown', keyboardShortcuts.froInc, function(e) {
        e.preventDefault();
        var newfeed = laststatus.machine.overrides.feedOverride + 10
        feedOverride(newfeed)
      });
    }

    if (keyboardShortcuts.froDec.length) {
      $(document).bind('keydown', keyboardShortcuts.froDec, function(e) {
        e.preventDefault();
        var newfeed = laststatus.machine.overrides.feedOverride - 10
        feedOverride(newfeed)
      });
    }

    if (keyboardShortcuts.toInc.length) {
      $(document).bind('keydown', keyboardShortcuts.toInc, function(e) {
        e.preventDefault();
        var newspeed = laststatus.machine.overrides.spindleOverride + 10
        spindleOverride(newspeed)
      });
    }

    if (keyboardShortcuts.toDec.length) {
      $(document).bind('keydown', keyboardShortcuts.toDec, function(e) {
        e.preventDefault();
        var newspeed = laststatus.machine.overrides.spindleOverride - 10
        spindleOverride(newspeed)
      });
    }

    if (keyboardShortcuts.jogSpeedM.length) {
      $(document).bind('keydown', keyboardShortcuts.jogSpeedM, function(e) {
        e.preventDefault();
        var currentJogOverride = $('#jro').data('slider').val();
        var newVal = currentJogOverride - 10
        if (newVal < 10) {
          newVal = 10;
        }
        jogOverride(newVal)
      });
    }

    if (keyboardShortcuts.jogSpeedP.length) {
      $(document).bind('keydown', keyboardShortcuts.jogSpeedP, function(e) {
        e.preventDefault();
        var currentJogOverride = $('#jro').data('slider').val();
        var newVal = currentJogOverride + 10
        if (newVal > 100) {
          newVal = 100;
        }
        jogOverride(newVal)
        // spindleOverride(newspeed)
      });
    }


    localStorage.setItem('keyboardShortcuts', JSON.stringify(keyboardShortcuts));
  }

}

function keyboardShortcutsEditor() {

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

function keyInUse(newVal) {
  var inUse = false;
  var usedBy = false;

  // Check currently saved Keyboard Shortcuts
  for (const prop in keyboardShortcuts) {
    if (`${keyboardShortcuts[prop]}` == newVal) {
      inUse = true;
      usedBy = "keyboard:" + prop
    }
  }

  // Check Internally hardcoded keys
  if (newVal == "f1") {
    inUse = true;
    usedBy = "internal:troubleshooting";
  }
  if (newVal == "f5") {
    inUse = true;
    usedBy = "internal:refresh";
  }
  if (newVal == "f6") {
    inUse = true;
    usedBy = "internal:console";
  }

  // Check currently assigned Macros
  for (i = 0; i < buttonsarray.length; i++) {
    if (newVal == buttonsarray[i].macrokeyboardshortcut) {
      inUse = true;
      usedBy = "macro:" + buttonsarray[i].title;
    }
  }

  // Check currently edited in keys, not saved yet
  for (i = 0; i < $(".keyboardshortcutinput").length; i++) {
    if ($(".keyboardshortcutinput")[i].value == newVal) {
      inUse = true;
      usedBy = "keyboard:" + $("#" + $(".keyboardshortcutinput")[i].id).parent().siblings().html().trim();
    }
  }

  return {
    inUse: inUse,
    source: usedBy
  };
}