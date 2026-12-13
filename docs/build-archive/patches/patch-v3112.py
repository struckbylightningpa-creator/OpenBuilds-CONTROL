import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.12 (Dec 12 2026) -- TWO Dennis orders from the voice
# call while he was flattening Jsea's blank on v3.1.10:
#
# CHANGE 1 -- THE ALREADY-ZEROED DOOR (20:49 EST). Dennis,
# looking at the Cup Setup measure dialogue's zero step:
# "If I've already zeroed off of the wasteboard there's
# no option here" -- "This is where I want [it] to say,
# hey, did you already zero off of the wasteboard so I can
# close this window?" The gap: the v3.1.10 bit question
# guards the slab wizard's OPEN, but (a) each measure
# dialogue's zero STEP still insisted on zeroing right
# there, and (b) a zero set OUTSIDE the wizard (main
# window, earlier session -- it lives in the controller's
# EEPROM) creates no surfSlabZero record, so the question
# never armed. The wizard cannot read from GRBL whether
# the current work offset is a wasteboard zero -- GRBL
# does not label it -- so the affirmation is his word.
# Both zero steps (the Cup Setup surfMeasure dialogue and
# the Slab Flattening dialogue) get an explicit button,
# "I already zeroed off the wasteboard": clicking it
# treats Z0 as established, writes the stored-zero record
# (surfSlabSaveZero -- the same 'surfSlabZero' record, so
# the bit question arms next time), sends NO G-code
# whatsoever (no zeroing, no motion -- the Cup dialogue
# does not even auto-move to Point 1; its Move there
# button does that when he is ready), and advances
# straight to capturing. The fresh-zero paths are exactly
# as they were. Full spec: slab-flattening-design.md,
# "The zero STEP itself needs an 'already zeroed' door".
#
# CHANGE 2 -- THE X BUTTON ACTUALLY CLOSES THE PROGRAM
# (20:50 EST): "If I click the X button on the main
# control, I do not want it to minimize to the taskbar or
# the system panel with an icon. I actually want the
# program to close." Stock CONTROL hides the main window
# to the system tray two ways: the frameless titlebar's X
# button emits 'minimisetotray' (server: jogWindow.hide())
# and the Electron close handler intercepts any other
# close and hides instead of closing (unless forceQuit).
# That is why Dennis was only ever "pretty sure" he had
# closed the program on deploy nights. In index-v30 BOTH
# paths run the ordinary quit (electronApp.quit()): the
# process exits and the tray icon dies with it. The
# titlebar button is retitled "Close" (app-index-v45).
# Everything else about the tray is untouched while the
# app runs -- tray icon, its Open GUI / Quit menu, the
# Minimize button (which pops the Mini DRO, v3.1) all
# behave exactly as before.
#
# Nothing else changes: v3.1.3-v3.1.11 (slab wizard,
# surface-aware passes, continuous travel, measurement
# persistence + manual entry, runaway protection, the
# v3.1.6 connection gate, the splash/thunder, the startup
# alarm lock, inches-on-open, the coffee dialog, the
# Grain Direction label, stored-zero reuse, form
# save-as-you-go) are as shipped. New sources:
# surfacing-v27.js / index-v30.js / main-v29.js /
# app-index-v45.html / package-v3.1.12.json. main changes
# are the build label only; websocket-v21.js and
# jog-v4.js are untouched and not in this deploy.
copy(src/'surfacing-v26.js', src/'surfacing-v27.js')
copy(src/'index-v29.js', src/'index-v30.js')
copy(src/'main-v28.js', src/'main-v29.js')
copy(root/'app-index-v44.html', root/'app-index-v45.html')
copy(src/'package-v3.1.11.json', src/'package-v3.1.12.json')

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
# surfacing-v27.js -- CHANGE 1: the already-zeroed door on
# both zero steps.
# =====================================================================

MEASURE_AFFIRM_FUNC = r'''
function surfMeasureZeroAlready() {
  // SBL (v3.1.12, Dec 12 2026): THE ALREADY-ZEROED DOOR --
  // Dennis, live on v3.1.10 in this very dialogue (20:49
  // EST): "If I've already zeroed off of the wasteboard
  // there's no option here" -- "This is where I want [it]
  // to say, hey, did you already zero off of the
  // wasteboard so I can close this window?" A zero set in
  // the main window (or in an earlier session) lives on
  // the controller and creates no record, so this zero
  // step demanded a fresh zero on the spot with no way
  // past it. This button is his word that the wasteboard
  // zero is already on the controller: NOTHING is sent to
  // the machine -- no G10, and not even the usual move to
  // Point 1 (the capture screen's Move there button does
  // that when he is ready). The stored-zero record is
  // written (surfSlabSaveZero -- the same 'surfSlabZero'
  // record the slab wizard's bit question reads, so the
  // question arms next time), and the flow steps straight
  // to capturing Point 1.
  surfSlabSaveZero();
  surfMeasureStep = 0;
  surfMeasureRender();
  surfMeasureMsg("Z zero: you said Z was already zeroed off the wasteboard - nothing was sent to the machine. Press Move there when you are ready, then Set each height.");
}
'''

SLAB_AFFIRM_FUNC = r'''
function surfSlabZeroAlready() {
  // SBL (v3.1.12, Dec 12 2026): the already-zeroed door on
  // THIS dialogue's zero step -- the same door the Cup
  // Setup measure dialogue got (surfMeasureZeroAlready),
  // for the same reason: a zero set outside this wizard
  // (main window, earlier session) lives on the controller
  // and arms no record, so without the door the zero step
  // could not be passed without zeroing again on the spot.
  // His word stands in for the zero: nothing is sent to
  // the machine, the record is written (so the bit
  // question arms on the next open), and capturing starts.
  surfSlabZeroed = true;
  surfSlabZeroFromStore = true;
  surfSlabZeroAffirmed = true;
  surfSlabSaveZero();
  surfSlabRender();
  surfSlabMsg("Z zero: you said Z was already zeroed off the wasteboard - nothing was sent to the machine. Capture away.");
}
'''

patch(src/'surfacing-v27.js', [
    # (1) Cup Setup measure dialogue: the zero step gains
    # the door -- wording + button.
    ('''      "<p>Every height in this wizard is measured up from the <b>wasteboard</b> - so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab, not on it), then press <b>Set Z zero here</b>. There is deliberately no skip button: a zero taken anywhere else silently ruins every measurement that follows.</p>" +''',
     '''      "<p>Every height in this wizard is measured up from the <b>wasteboard</b> - so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab, not on it), then press <b>Set Z zero here</b>. Already zeroed off the wasteboard - in the main window, or earlier? Press <b>I already zeroed off the wasteboard</b> instead: nothing is sent to the machine, and measuring starts from the zero already on the controller. That button is your word the zero was taken off the wasteboard - a zero taken anywhere else silently ruins every measurement that follows.</p>" +''', 1),
    ('''      "<p><button class='button primary' onclick='surfMeasureSetZero()'>Set Z zero here</button></p>"''',
     '''      "<p><button class='button primary' onclick='surfMeasureSetZero()'>Set Z zero here</button> <button class='button' onclick='surfMeasureZeroAlready()'>I already zeroed off the wasteboard</button></p>"''', 1),
    # (2) the measure affirm function, right after
    # surfMeasureZeroDone (whose auto-move it deliberately
    # does NOT reuse -- the affirm sends no motion either)
    ('''function surfMeasureZeroDone() {
  surfMeasureStep = 0;
  surfMeasureRender();
  surfMeasureMove();
}''',
     '''function surfMeasureZeroDone() {
  surfMeasureStep = 0;
  surfMeasureRender();
  surfMeasureMove();
}
''' + MEASURE_AFFIRM_FUNC, 1),
    # (3) the affirmed flag joins the stored-zero state
    ('''var surfSlabZeroStored = null;
var surfSlabZeroAsked = false;
var surfSlabZeroFromStore = false;''',
     '''var surfSlabZeroStored = null;
var surfSlabZeroAsked = false;
var surfSlabZeroFromStore = false;
// SBL (v3.1.12): surfSlabZeroAffirmed marks that this
// session's zero came through the already-zeroed door
// (surfSlabZeroAlready) rather than the bit question --
// the capture screens' note (surfSlabZeroNote) word it
// differently, so what he actually said is what shows.
var surfSlabZeroAffirmed = false;''', 1),
    # (4) the note learns the affirmed wording; the
    # bit-question wording is untouched
    ('''function surfSlabZeroNote() {
  // Shown on the capture screens while this session runs on
  // the stored zero, so it is never a silent assumption.
  if (!surfSlabZeroFromStore || !surfSlabZeroStored) { return ""; }
  return "<p><b>Z zero: using the stored wasteboard zero</b> (set " + surfSlabZeroWhen() + ") - you said the bit has not changed, so the zero step was skipped.</p>";
}''',
     '''function surfSlabZeroNote() {
  // Shown on the capture screens while this session runs on
  // the stored zero, so it is never a silent assumption.
  if (!surfSlabZeroFromStore || !surfSlabZeroStored) { return ""; }
  if (surfSlabZeroAffirmed) {
    // SBL v3.1.12: the zero came through the already-zeroed
    // door -- the note says what he actually said.
    return "<p><b>Z zero: you said Z was already zeroed off the wasteboard</b> (recorded " + surfSlabZeroWhen() + ") - the zero step was skipped and nothing was sent to the machine.</p>";
  }
  return "<p><b>Z zero: using the stored wasteboard zero</b> (set " + surfSlabZeroWhen() + ") - you said the bit has not changed, so the zero step was skipped.</p>";
}''', 1),
    # (5) the slab affirm function, after the bit-changed
    # answer it complements
    ('''function surfSlabZeroBitChanged() {''',
     SLAB_AFFIRM_FUNC + '''
function surfSlabZeroBitChanged() {''', 1),
    # (6) opening the dialogue resets the affirmed flag
    # with the rest of the zero state
    ('''  surfSlabZeroed = false;
  surfSlabZeroAsked = false;
  surfSlabZeroFromStore = false;''',
     '''  surfSlabZeroed = false;
  surfSlabZeroAsked = false;
  surfSlabZeroFromStore = false;
  surfSlabZeroAffirmed = false;''', 1),
    # (7) Slab dialogue: the zero step gains the door --
    # wording + button.
    ('''      "<p><b>First: zero Z off the wasteboard.</b> Every height is measured up from the wasteboard, so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab), then press <b>Set Z zero here</b>. There is deliberately no skip button.</p>" +''',
     '''      "<p><b>First: zero Z off the wasteboard.</b> Every height is measured up from the wasteboard, so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab), then press <b>Set Z zero here</b>. Already zeroed off the wasteboard - in the main window, or earlier? Press <b>I already zeroed off the wasteboard</b>: nothing is sent to the machine, and capturing starts on the zero already on the controller.</p>" +''', 1),
    ('''      "<p><button class='button primary' onclick='surfSlabSetZero()'>Set Z zero here</button>" +''',
     '''      "<p><button class='button primary' onclick='surfSlabSetZero()'>Set Z zero here</button> <button class='button' onclick='surfSlabZeroAlready()'>I already zeroed off the wasteboard</button>" +''', 1),
    # (8) a fresh zero in the zero flow clears the affirmed
    # flag -- the session is no longer running on his word
    ('''  surfSlabZeroed = true;
  surfSlabSaveZero(); // SBL v3.1.10: record the stored zero -- the next open asks about the bit before asking for a re-zero
  surfSlabZeroFromStore = false;''',
     '''  surfSlabZeroed = true;
  surfSlabSaveZero(); // SBL v3.1.10: record the stored zero -- the next open asks about the bit before asking for a re-zero
  surfSlabZeroFromStore = false;
  surfSlabZeroAffirmed = false; // SBL v3.1.12: a fresh zero supersedes any already-zeroed affirmation''', 1),
])

# =====================================================================
# index-v30.js -- CHANGE 2: the X quits. Both hide-to-tray
# paths (the titlebar X's minimisetotray emit and the
# window close handler) run the ordinary quit instead.
# =====================================================================

patch(src/'index-v30.js', [
    ('''  socket.on("minimisetotray", function(data) {
    jogWindow.hide();
  });''',
     '''  socket.on("minimisetotray", function(data) {
    // SBL (v3.1.12, Dec 12 2026): the titlebar X button
    // emits this. It used to hide the window to the tray
    // ("Close to Tray"). Dennis (20:50 EST): "If I click
    // the X button on the main control, I do not want it
    // to minimize to the taskbar or the system panel with
    // an icon. I actually want the program to close." The
    // X now runs the ordinary quit -- the process exits
    // and the tray icon dies with it. (The button is
    // labelled "Close" in app/index.html from this
    // version; the Minimize button next to it is
    // untouched.)
    electronApp.quit();
  });''', 1),
    ('''      jogWindow.on('close', function(event) {
        if (!forceQuit) {
          jogWindow.hide();
          return false;
        }
      });''',
     '''      jogWindow.on('close', function(event) {
        // SBL (v3.1.12, Dec 12 2026): a window close QUITS
        // (Dennis, 20:50 EST -- see the minimisetotray note
        // above). Stock CONTROL intercepted the close and
        // hid the window to the system tray, so the program
        // looked closed while it kept running -- the
        // recurring "pretty sure I closed it" uncertainty
        // on deploy nights. Now the close is held
        // (preventDefault) and the ordinary quit runs
        // instead: before-quit sets forceQuit, this window
        // then closes for real, and will-quit destroys the
        // tray icon as the process exits. The tray itself
        // is unchanged while the app runs -- its Open GUI /
        // Quit menu work exactly as before.
        if (!forceQuit) {
          event.preventDefault();
          electronApp.quit();
        }
      });''', 1),
])

# =====================================================================
# main-v29.js -- build label only.
# =====================================================================

patch(src/'main-v29.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.11";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.12";', 1),
])

# =====================================================================
# app-index-v45.html -- stamps + the X button's title.
# =====================================================================

patch(root/'app-index-v45.html', [
    ('      <!-- SBL (app-index-v44, v3.1.11, Dec 12 2026): the lightning\n           flash overlay. main-v28 fires it at the exact moment',
     '      <!-- SBL (app-index-v45, v3.1.12, Dec 12 2026): the lightning\n           flash overlay. main-v29 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.11 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.12 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.11</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.12</span>', 1),
    ('        <!-- SBL (app-index-v44, v3.1.11, Dec 12 2026): the startup',
     '        <!-- SBL (app-index-v45, v3.1.12, Dec 12 2026): the startup', 1),
    ('      <!-- SBL (app-index-v44, v3.1.11, Dec 12 2026): the Buy Me a',
     '      <!-- SBL (app-index-v45, v3.1.12, Dec 12 2026): the Buy Me a', 1),
    # SBL v3.1.12: the X is a close now, not a hide -- the
    # title says so (the emit name is unchanged; the
    # server's minimisetotray handler quits, index-v30).
    ('<span title="Close to Tray" class="btn-custom" onclick="socket.emit(\'minimisetotray\')">',
     '<span title="Close" class="btn-custom" onclick="socket.emit(\'minimisetotray\')">', 1),
])

# =====================================================================
# package-v3.1.12.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.12.json', [
    ('  "version": "3.1.11",', '  "version": "3.1.12",', 1),
])

for f in ('surfacing-v27.js', 'index-v30.js', 'main-v29.js', 'package-v3.1.12.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v45.html').read_bytes()
print('app-index-v45.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V3112-OK')
