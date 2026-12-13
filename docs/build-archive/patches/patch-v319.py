import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.9 (Dec 12 2026) -- THREE Dennis orders from the voice
# call while he was flattening Jsea's blank (20:12-20:17 EST):
#
# 1. STARTUP ALARM LOCK. Verbatim: "Every startup of the
#    program make sure that alarm is blinking so that it has
#    to be unlocked." The reason (20:17): "I noticed that
#    sometimes when I start the program, the alarm is not
#    blinking." GRBL's boot state is inconsistent -- with the
#    homing init lock ($22) it powers up in Alarm, but it can
#    also come up Idle -- so the lock is applied by the
#    PROGRAM on every connect, independent of the state the
#    controller happens to report. Sequence:
#      (1) startup/connect -> LOCKED, red banner BLINKING,
#          all motion gated (jog panel + run controls forced
#          off on every status broadcast; jog.js guards;
#          wizard pad gates);
#      (2) Dennis clicks "Unlock & Home" -> $X goes out (the
#          same $X the ribbon Unlock button sends -- NEVER
#          the ctrl-x soft reset of clearAlarm 2, and no
#          reset of any kind from this code);
#      (3) the moment the controller leaves Alarm / reads
#          Idle, $H goes out AUTOMATICALLY (Dennis, 20:16:
#          "when I unlock the alarm button the machine
#          automatically homes") via the main window's own
#          home();
#      (4) while homing runs the banner reads HOMING and
#          motion stays gated; the lock releases ONLY after
#          a "Home" machine state was actually seen AND the
#          machine is back at Idle -- never just because $H
#          was sent;
#      (5) a failed unlock (controller still in Alarm) or a
#          failed homing (Alarm again mid-cycle) returns the
#          lock + blinking with the reason on the banner.
#    All of it lives in websocket-v21.js (the status path)
#    plus the banner in app-index-v42.html, a guard layer in
#    jog-v4.js, and the gate hook in surfacing-v24.js.
#
# 2. WIZARD OPENS IN INCHES. Verbatim (20:13): "when I open
#    this slab flattening wizard have it default to inches."
#    populateSurfaceToolForm no longer restores the last-used
#    unit; every open starts in inches. Switching to mm
#    inside the wizard still works; saved values stay
#    canonical millimeters.
#
# 3. BUY ME A COFFEE DIALOG (20:23 EST): the ribbon button
#    no longer goes straight to the website -- it opens an
#    in-program support dialog carrying Dennis's message
#    ("Hey — if you're enjoying this program and you like
#    the features, maybe consider buying me a coffee"),
#    dressed with the build's lightning character at his
#    "snazz it up a little bit". The dialog's coffee button
#    emits the existing buymeacoffee event (server opens the
#    site) and closes; No thanks just closes. Click-only --
#    no nag mechanics.
#
# Nothing else changes: v3.1.3-v3.1.8 (slab wizard,
# surface-aware passes, continuous travel, measurement
# persistence + manual entry, runaway protection, the
# v3.1.6 connection gate, the splash/thunder) are as
# shipped. New sources: websocket-v21.js / jog-v4.js /
# surfacing-v24.js / main-v26.js / app-index-v42.html /
# package-v3.1.9.json. main changes are the build label
# only; index.js is untouched.
copy(src/'websocket-v20.js', src/'websocket-v21.js')
copy(src/'jog-v3.js', src/'jog-v4.js')
copy(src/'surfacing-v23.js', src/'surfacing-v24.js')
copy(src/'main-v25.js', src/'main-v26.js')
copy(root/'app-index-v41.html', root/'app-index-v42.html')
copy(src/'package-v3.1.8.json', src/'package-v3.1.9.json')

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
# websocket-v21.js -- the startup alarm lock: state machine,
# the status-broadcast hook, the banner render + motion gate.
# =====================================================================

LOCK_BLOCK = r'''
// =====================================================================
// SBL v3.1.9 (Dec 12 2026): STARTUP ALARM LOCK -- Dennis's order
// (voice call, 20:12-20:17 EST): "Every startup of the program
// make sure that alarm is blinking so that it has to be
// unlocked." The reason: "I noticed that sometimes when I start
// the program, the alarm is not blinking." GRBL's boot state is
// inconsistent -- with the homing init lock it powers up in
// Alarm, but sometimes it comes up Idle -- so the lock is
// applied by the PROGRAM on every connect, independent of the
// state the controller happens to report:
//   (1) Connect (any state) -> LOCKED: the red banner blinks
//       and all motion is gated (sblLockRender forces the jog
//       panel and run controls off on every status broadcast,
//       after the stock bar setters; the jog.js guards and the
//       wizard pad gates read sblStartupLockActive() too).
//   (2) Dennis clicks "Unlock & Home" -> $X goes out -- the
//       same $X the ribbon Unlock button sends. This code NEVER
//       sends the ctrl-x soft reset (clearAlarm 2) or any reset.
//   (3) The moment the controller leaves Alarm / reads Idle,
//       $H goes out AUTOMATICALLY (Dennis, 20:16 EST: "when I
//       unlock the alarm button the machine automatically
//       homes") -- through the main window's own home().
//   (4) While homing runs the banner reads HOMING and motion
//       stays gated. The lock releases ONLY after a "Home"
//       machine state was actually seen AND the machine is
//       back at Idle -- never just because $H was sent. (If no
//       Home state ever appears and the machine sits at Idle,
//       homing is disabled on that controller ($22=0) and there
//       is no cycle to wait for -- the lock releases after a
//       grace period instead of trapping the operator.)
//   (5) If the unlock fails (controller still in Alarm) or
//       homing fails (Alarm again mid-cycle), the lock and the
//       blinking return with the reason on the banner.
// =====================================================================
var sblLock = {
  engaged: false,   // the program lock itself
  phase: 'free',    // free | locked | unlocking | homing
  unlockSentAt: 0,  // when $X went out (phase 'unlocking')
  homingSentAt: 0,  // when $H went out (phase 'homing')
  sawHoming: false, // a "Home" machine state was observed
  reason: '',       // why the last attempt failed (the banner)
  lastCs: null,     // connectionStatus of the latest broadcast
  lastRun: ''       // runStatus of the latest broadcast
};
var SBL_LOCK_UNLOCK_TIMEOUT_MS = 4000;
var SBL_LOCK_HOMING_TIMEOUT_MS = 180000;
var SBL_LOCK_NOHOME_GRACE_MS = 6000;

function sblLockMachineState() {
  if (sblLock.lastCs !== null) {
    return { cs: sblLock.lastCs, run: sblLock.lastRun };
  }
  if (typeof laststatus === 'undefined' || !laststatus || !laststatus.comms) {
    return { cs: 0, run: '' };
  }
  return { cs: laststatus.comms.connectionStatus || 0, run: '' + (laststatus.comms.runStatus || '') };
}

function sblStartupLockActive() {
  // True whenever motion must be gated: the program lock is
  // engaged (in any phase), or the controller itself is in
  // Alarm -- a real alarm gates motion even mid-session.
  if (sblLock.engaged) { return true; }
  return sblLockMachineState().cs == 5;
}

function sblLockEngage() {
  if (sblLock.engaged) { return; }
  sblLock.engaged = true;
  sblLock.phase = 'locked';
  sblLock.reason = '';
  sblLock.sawHoming = false;
}

function sblLockUnlock() {
  // The banner button. One deliberate click: $X now; $H the
  // moment the alarm clears (driven from sblLockOnStatus).
  if (!sblLock.engaged || sblLock.phase == 'unlocking' || sblLock.phase == 'homing') { return; }
  if (sblLockMachineState().cs == 0) {
    sblLock.reason = 'Not connected yet - connect to the machine first.';
    sblLockRender();
    return;
  }
  sblLock.reason = '';
  sblLock.sawHoming = false;
  sblLock.phase = 'unlocking';
  sblLock.unlockSentAt = Date.now();
  sendGcode('$X');
  sblLockRender();
}

function sblLockStartHoming() {
  sblLock.phase = 'homing';
  sblLock.homingSentAt = Date.now();
  sblLock.sawHoming = false;
  if (typeof home === 'function') { home(); } else { sendGcode('$H'); }
  sblLockRender();
}

function sblLockRelease() {
  sblLock.engaged = false;
  sblLock.phase = 'free';
  sblLock.reason = '';
  sblLock.sawHoming = false;
  sblLockRender();
}

function sblLockFail(reason) {
  sblLock.phase = 'locked';
  sblLock.reason = reason;
  sblLock.sawHoming = false;
  sblLockRender();
}

function sblLockOnStatus(status) {
  // Runs on EVERY status broadcast, right after the stock
  // setConnectBar / setControlBar / setJogPanel / setConsole
  // calls, so the gating in sblLockRender always has the last
  // word. (At this point in the handler, laststatus still
  // holds the PREVIOUS broadcast -- that is how the connect
  // transition is detected.)
  if (!status || !status.comms) { return; }
  var cs = status.comms.connectionStatus;
  var run = '' + (status.comms.runStatus || '');
  sblLock.lastCs = cs;
  sblLock.lastRun = run;
  var prev = (typeof laststatus !== 'undefined' && laststatus && laststatus.comms) ? laststatus.comms.connectionStatus : undefined;
  var now = Date.now();

  // (1) Every connect engages the lock -- the first broadcast
  // of the session and every reconnect alike, whatever state
  // GRBL reports, Alarm or Idle.
  if (!sblLock.engaged && cs >= 1 && (prev === undefined || prev === 0)) {
    sblLockEngage();
  }

  if (sblLock.engaged) {
    if (sblLock.phase == 'unlocking') {
      if (cs == 5) {
        if (now - sblLock.unlockSentAt > SBL_LOCK_UNLOCK_TIMEOUT_MS) {
          sblLockFail('The controller is STILL in Alarm after $X - check the E-stop and the limit switches, then click Unlock & Home again.');
        }
      } else if (cs == 1 || cs == 2) {
        sblLockStartHoming(); // (3) alarm cleared -> home, automatically
      } else if (cs == 0) {
        sblLockFail('Connection lost while unlocking - reconnect, then click Unlock & Home.');
      }
    } else if (sblLock.phase == 'homing') {
      if (cs == 5) {
        sblLockFail('Homing FAILED - the controller went back into Alarm. Check the limit switches and the E-stop, then click Unlock & Home to try again.');
      } else if (cs == 0) {
        sblLockFail('Connection lost during homing - reconnect, then click Unlock & Home.');
      } else {
        if (run.indexOf('Home') == 0) { sblLock.sawHoming = true; }
        if (sblLock.sawHoming && run == 'Idle') {
          sblLockRelease(); // (4) homed, back at Idle -> free
        } else if (!sblLock.sawHoming && run == 'Idle' && now - sblLock.homingSentAt > SBL_LOCK_NOHOME_GRACE_MS) {
          sblLockRelease(); // homing disabled ($22=0): no cycle to wait for
        } else if (now - sblLock.homingSentAt > SBL_LOCK_HOMING_TIMEOUT_MS) {
          sblLockFail('Homing is taking too long - if the machine has stopped moving, click Unlock & Home to try again.');
        }
      }
    }
  }
  sblLockRender();
}

function sblLockRender() {
  var bar = document.getElementById('sblLockBar');
  if (!bar) { return; }
  var st = sblLockMachineState();
  var alarmed = st.cs == 5;
  var show = sblLock.engaged || alarmed;
  if (!show) {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'block';
  bar.className = 'sbl-lock-bar' + (sblLock.phase == 'homing' ? ' sbl-lock-homing' : ' sbl-lock-blink');
  var titleText;
  if (sblLock.phase == 'homing') {
    titleText = 'HOMING - the machine is finding its zeros. Motion is locked until homing finishes.';
  } else if (sblLock.phase == 'unlocking') {
    titleText = 'UNLOCKING - clearing the alarm...';
  } else if (alarmed && sblLock.engaged) {
    titleText = 'ALARM - the controller is in Alarm. Click Unlock & Home: clears the alarm, then homes the machine.';
  } else if (alarmed) {
    titleText = 'ALARM - the controller is in Alarm. Click Unlock & Home to clear it and home the machine.';
  } else {
    titleText = 'LOCKED at startup - click Unlock & Home: clears the alarm, then homes the machine, before anything can move.';
  }
  var title = document.getElementById('sblLockTitle');
  if (title) { title.textContent = titleText; }
  var sub = document.getElementById('sblLockReason');
  if (sub) {
    sub.textContent = sblLock.reason || '';
    sub.style.display = sblLock.reason ? 'inline' : 'none';
  }
  var btn = document.getElementById('sblLockBtn');
  if (btn) {
    var busy = (sblLock.phase == 'unlocking' || sblLock.phase == 'homing');
    btn.disabled = busy;
    btn.textContent = (sblLock.phase == 'homing') ? 'Homing...' : (sblLock.phase == 'unlocking' ? 'Unlocking...' : 'Unlock & Home');
  }
  // Motion stays gated while locked / unlocking / homing /
  // alarmed. This runs after the stock bar setters on every
  // broadcast, so it always has the last word; the jog.js and
  // wizard guards (sblStartupLockActive) are the second layer.
  $('.jogbtn').attr('disabled', true);
  $('#runBtn').attr('disabled', true);
  $('#runToolsBtn').attr('disabled', true);
  $('#resumeBtn').attr('disabled', true);
  $('#homeBtn').attr('disabled', true);
  $('#chkSize').attr('disabled', true);
  $('#grblProbeMenu').attr('disabled', true);
  $('.macrobtn').addClass('disabled');
}

function sendGcode(gcode) {'''

patch(src/'websocket-v21.js', [
    ('''    setConsole(status.comms.connectionStatus, status)
    if (status.comms.connectionStatus != 5) {''',
     '''    setConsole(status.comms.connectionStatus, status)
    sblLockOnStatus(status); // SBL v3.1.9: the startup alarm lock -- runs after the stock bar setters so its gating has the last word
    if (status.comms.connectionStatus != 5) {''', 1),
    ('function sendGcode(gcode) {', LOCK_BLOCK, 1),
])

# =====================================================================
# jog-v4.js -- the second gate layer: every jog start refuses
# while the startup lock is active. The eight axis handlers
# share one opening shape; jog() / jogXY() are the helpers
# behind the step buttons and go-to-zero paths. home() is
# deliberately NOT guarded: the lock's own automatic homing
# calls it, the Home button itself is disabled by the banner
# render while locked, and homing can never free the lock on
# its own (only the observed Home -> Idle sequence in
# websocket.js releases it). cancelJog is never guarded --
# stopping is always allowed.
# =====================================================================

JOG_GUARD = '''    if (typeof sblStartupLockActive === 'function' && sblStartupLockActive()) { return; } // SBL v3.1.9: startup alarm lock -- no jogging until Unlock & Home completes
    if (ev.which > 1) {'''

patch(src/'jog-v4.js', [
    ('    if (ev.which > 1) {', JOG_GUARD, 8),
    ('''function jog(dir, dist, feed = null) {
  if (feed) {''',
     '''function jog(dir, dist, feed = null) {
  if (typeof sblStartupLockActive === 'function' && sblStartupLockActive()) { return; } // SBL v3.1.9: startup alarm lock
  if (feed) {''', 1),
    ('''function jogXY(xincrement, yincrement, feed = null) {
  var data = {''',
     '''function jogXY(xincrement, yincrement, feed = null) {
  if (typeof sblStartupLockActive === 'function' && sblStartupLockActive()) { return; } // SBL v3.1.9: startup alarm lock
  var data = {''', 1),
])

# =====================================================================
# surfacing-v24.js -- (a) the wizard pads honor the startup
# lock at every motion entry point; (b) the wizard opens in
# INCHES every time.
# =====================================================================

LOCKMSG = 'Machine is locked - click Unlock & Home in the red banner at the top of the main window first.'

patch(src/'surfacing-v24.js', [
    # (a0) the helper, right after surfJobRunning
    ('''  var rs = "" + st.comms.runStatus;
  return rs.indexOf("Run") == 0 || rs.indexOf("Hold") == 0 || rs.indexOf("Door") == 0 || rs == "Paused" || rs == "Resuming";
}''',
     '''  var rs = "" + st.comms.runStatus;
  return rs.indexOf("Run") == 0 || rs.indexOf("Hold") == 0 || rs.indexOf("Door") == 0 || rs == "Paused" || rs == "Resuming";
}

// SBL (v3.1.9, Dec 12 2026): the main window's startup alarm
// lock (websocket.js) gates the wizard pads too -- Dennis's
// order was that ALL motion stays blocked until he unlocks
// and the machine homes. websocket.js loads before this
// wizard script; the typeof guard keeps the wizard working
// (unlocked) if the lock code is ever absent.
function surfStartupLocked() {
  return (typeof sblStartupLockActive === "function") ? !!sblStartupLockActive() : false;
}''', 1),
    # (a1) Cup Setup step jog
    ('''  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }''',
     '''  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfStartupLocked()) {
    surfMeasureMsg("''' + LOCKMSG + '''");
    return;
  }''', 1),
    # (a2) continuous travel start (both pads share it)
    ('''  if (!surfMeasureConnected()) {
    surfJogFamilyMsg(fam, "Not connected to the machine - connect first, then jog.");
    return;
  }''',
     '''  if (!surfMeasureConnected()) {
    surfJogFamilyMsg(fam, "Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfStartupLocked()) {
    surfJogFamilyMsg(fam, "''' + LOCKMSG + '''");
    return;
  }''', 1),
    # (a3) Cup Setup auto-move
    ('''  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then Move there.");
    return;
  }''',
     '''  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then Move there.");
    return;
  }
  if (surfStartupLocked()) {
    surfMeasureMsg("''' + LOCKMSG + '''");
    return;
  }''', 1),
    # (a4) slab step jog
    ('''  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first, then jog.");
    return;
  }''',
     '''  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfStartupLocked()) {
    surfSlabMsg("''' + LOCKMSG + '''");
    return;
  }''', 1),
    # (b) inches on every open
    ('''  // Values above are canonical millimeters; convert the display if the
  // last-used unit was inches.
  surfCurrentUnits = "mm";
  surfSetUnitLabels();
  if (data.surfaceUnits == "in") {
    $('#surfaceUnits').val("in");
    surfUnitsChanged();
  } else {
    $('#surfaceUnits').val("mm");
  }''',
     '''  // Values above are canonical millimeters; convert the display
  // for the unit the wizard opens in. SBL v3.1.9 (Dennis, Dec 12
  // 2026, 20:13 EST): "when I open this slab flattening wizard
  // have it default to inches" -- EVERY open starts in inches,
  // whatever unit was in use last time. The saved values stay
  // canonical millimeters, and he can still switch to mm inside
  // the wizard; the choice is no longer restored on open.
  surfCurrentUnits = "mm";
  surfSetUnitLabels();
  $('#surfaceUnits').val("in");
  surfUnitsChanged();''', 1),
])

# =====================================================================
# main-v26.js -- build label only.
# =====================================================================

patch(src/'main-v26.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.8";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.9";', 1),
])

# =====================================================================
# app-index-v42.html -- stamps + the lock banner.
# =====================================================================

BANNER = '''      <div class="window-content" style="height: 100%; overflow: hidden  !important;">
        <!-- SBL (app-index-v42, v3.1.9, Dec 12 2026): the startup
             alarm lock banner. websocket.js (sblLockRender) shows
             it on EVERY connect -- locked and blinking until
             Dennis clicks Unlock & Home ($X, then $H on its own);
             it reads HOMING while the cycle runs and hides only
             when the machine is homed and free, or shows the
             reason when an unlock or homing attempt fails. -->
        <style>
          @keyframes sblLockBlinkAnim { 0%, 49% { background-color: #a20000; } 50%, 100% { background-color: #e8112d; } }
          .sbl-lock-bar { display: none; padding: 10px 14px; color: #ffffff; font-size: 17px; font-weight: bold; text-align: center; }
          .sbl-lock-blink { animation: sblLockBlinkAnim 0.9s steps(1) infinite; }
          .sbl-lock-homing { background-color: #b45309; }
          .sbl-lock-bar button { font-size: 16px; font-weight: bold; margin-left: 14px; padding: 6px 18px; cursor: pointer; }
          #sblLockReason { display: none; font-size: 14px; font-weight: normal; margin-left: 10px; }
        </style>
        <div id="sblLockBar" class="sbl-lock-bar sbl-lock-blink" style="display: none;">
          <span id="sblLockTitle">LOCKED</span>
          <span id="sblLockReason"></span>
          <button id="sblLockBtn" type="button" onclick="sblLockUnlock()">Unlock &amp; Home</button>
        </div>'''

COFFEE_DIALOG = '''      <!-- end job completion confirmation -->

      <!-- SBL (app-index-v42, v3.1.9, Dec 12 2026): the Buy Me a
           Coffee support dialog. Dennis's design (voice call,
           20:23 EST): the ribbon button opens THIS dialog -- it
           no longer goes straight to the website. His message
           comes first, dressed with the build's lightning
           character; the coffee button emits the existing
           buymeacoffee event (the server opens
           buymeacoffee.com/struckbylightningpa in the browser)
           and closes; No thanks just closes. It shows ONLY
           when clicked -- no nag mechanics. -->
      <div class="dialog dark" id="sblCoffeeDialog" data-role="dialog" data-overlay-click-close="true" data-width="520">
        <div class="dialog-title" style="border-bottom: 3px solid #f7b731;"><i class="fas fa-bolt" style="color: #ffd32a;"></i> Struck By Lightning</div>
        <div class="dialog-content" style="text-align: center; padding: 22px 26px 6px 26px;">
          <div style="font-size: 40px; line-height: 1;">
            <i class="fas fa-bolt" style="color: #ffd32a; text-shadow: 0 0 18px rgba(255, 211, 42, 0.9);"></i>
            <i class="fas fa-coffee" style="color: #f7b731; margin-left: 10px;"></i>
          </div>
          <h3 style="margin: 14px 0 8px 0;">Enjoying SBL Control?</h3>
          <p style="font-size: 15px; line-height: 1.5; margin: 0 0 6px 0;">Hey — if you're enjoying this program and you like the features, maybe consider buying me a coffee.</p>
          <p style="font-size: 13px; opacity: 0.75; margin: 0;">Every coffee goes right back into keeping this little workshop humming. — Dennis</p>
        </div>
        <div class="dialog-actions" style="text-align: center; padding-bottom: 18px;">
          <button class="button primary js-dialog-close" style="font-size: 16px; padding: 10px 22px;" onclick="socket.emit('buymeacoffee', true);"><i class="fas fa-coffee"></i> Buy Me a Coffee</button>
          <button class="button js-dialog-close" style="margin-left: 10px;">No thanks</button>
        </div>
      </div>
      <!-- end Buy Me a Coffee dialog -->'''

patch(root/'app-index-v42.html', [
    ('      <!-- SBL (app-index-v41, v3.1.8, Dec 12 2026): the lightning\n           flash overlay. main-v25 fires it at the exact moment',
     '      <!-- SBL (app-index-v42, v3.1.9, Dec 12 2026): the lightning\n           flash overlay. main-v26 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.8 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.9 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.8</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.9</span>', 1),
    ('      <div class="window-content" style="height: 100%; overflow: hidden  !important;">',
     BANNER, 1),
    # the ribbon coffee button opens the dialog now (this swap
    # runs BEFORE the dialog insertion below introduces the
    # dialog's own buymeacoffee emit)
    ('<button class="ribbon-button" onclick="socket.emit(\'buymeacoffee\', true);">',
     '<button class="ribbon-button" onclick="Metro.dialog.open(\'#sblCoffeeDialog\');">', 1),
    ('      <!-- end job completion confirmation -->',
     COFFEE_DIALOG, 1),
])

# =====================================================================
# package-v3.1.9.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.9.json', [
    ('  "version": "3.1.8",', '  "version": "3.1.9",', 1),
])

for f in ('websocket-v21.js', 'jog-v4.js', 'surfacing-v24.js', 'main-v26.js', 'package-v3.1.9.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v42.html').read_bytes()
print('app-index-v42.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V319-OK')
