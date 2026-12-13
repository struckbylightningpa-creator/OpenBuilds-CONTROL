import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.13 (Dec 12 2026) -- THE TWO-STAGE WIZARD. Dennis,
# live on v3.1.12 (21:11-21:19 EST), redesigned the
# Surfacing / Flattening Wizard's flow on the spot:
#
# (21:11) "Once I've put [in] the units, the surfacing
# bit diameter, step over, feed rate, spindle RPM, width,
# length, grain direction, cut depth per pass and final
# cut depth -- in inches -- nothing else should be shown
# below, only a proceed."
# (21:13, correcting Goat's read-back, which kept the
# Slab Profile selector as "the switch") "Nope, no, no."
# -- "The only thing that should be shown on the initial
# post [screen] is the bit diameter, step over, feed
# rate, spindle RPM, width, length, grain direction, cut
# depth per pass and final cut [depth]." -- "In inches."
# -- "Not even with flat selected."
# (21:14) "When I hit proceed that is when everything
# gets stored. And then we can check what kind of [slab]
# we're working with with the slab." -- "They will also
# be saved."
# (21:15) "On the next screen when we hit proceed, you
# need to make sure, hey, did you zero?"
# (21:19) "The next build I need that fixed." / "Get it
# going. Get it deployed." / "Top priority."
#
# THE BUILD:
# STAGE 1 -- the wizard's initial screen is the pure
# flat-surfacing form: Units + his nine fields, over
# Cancel / Proceed. NO Slab Profile selector, NO Cup
# side, NO red wasteboard note, NO cup height fields --
# no profile concept on the screen in any state. The
# removed controls' VALUES stay in the wizard as hidden
# holders (type="hidden" inputs in a display:none block):
# Stage 2 writes them, the dialogues read and write them,
# the generators collect them -- remove CONTROLS, not
# data or paths. Coolant / Framing ride along as hidden
# holders too (not on his list; their saved values and
# the generation paths are untouched).
# PROCEED commits the full form (surfFormSaveNow -- the
# v3.1.11 write; save-as-you-go stays under the hood as
# mishap protection, Proceed is the visible commit) and
# advances to Stage 2. It no longer generates directly.
# STAGE 2 -- a second dialogue. It OPENS WITH THE ZERO
# GATE: with a stored-zero record on file, the v3.1.10
# bit question is the front door ("Has the bit been
# changed?" -- No: the stored zero stands, zero G-code;
# Yes: the zero flow). With no record, Dennis's question
# in his words: "Did you zero?" -- "I already zeroed off
# the wasteboard" affirms (the v3.1.12 door's behavior:
# record written, ZERO G-code), "Not yet" runs the zero
# flow right there (jog pad + Set Z zero here, which also
# writes the record). Once the gate settles, the dialogue
# asks WHAT KIND OF SLAB: Flat builds at once; Cupped
# (U or n) opens the Cup Setup measure dialogue; Slab
# opens the Slab Flattening dialogue. The kind screen
# also carries the cup Side + finished-height and slab
# Side choices the old form held (the dialogues never
# collected those), and every Stage 2 entry saves through
# the same store ("They will also be saved"). When Stage
# 2 has settled the zero, the measure / slab dialogues
# open PAST their own zero steps -- the gate is the front
# door now; asking twice would be a bug, not a safety
# feature. Their gates still stand for an unsettled
# session, and the v3.1.10 / v3.1.12 behavior inside them
# is untouched.
# Generation is untouched: createSurfaceGcode and
# createSlabFlattenGcode collect the same values (now
# from the hidden holders where the form used to show
# them) and the flat / cup / slab outputs are
# byte-identical for identical inputs -- the harness
# proves it against the real v3.1.12 generator.
#
# New sources: surfacing-v28.js / main-v30.js /
# app-index-v46.html / package-v3.1.13.json. main is the
# build label only; index-v30.js is unchanged and NOT in
# this deploy; websocket-v21.js and jog-v4.js untouched.
# Full spec: feature-backlog.md, the v3.1.13 entry.
copy(src/'surfacing-v27.js', src/'surfacing-v28.js')
copy(src/'main-v29.js', src/'main-v30.js')
copy(root/'app-index-v45.html', root/'app-index-v46.html')
copy(src/'package-v3.1.12.json', src/'package-v3.1.13.json')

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

def splice(path, start_anchor, end_anchor, replacement):
    # Replace the span [start_anchor .. end_anchor] (both
    # anchors inclusive, each required to occur, the end
    # anchor searched for AFTER the start anchor) with
    # replacement. Used for the two long template spans
    # whose full text would be unwieldy as literals.
    text = path.read_text(encoding='utf-8')
    if text.count(start_anchor) != 1:
        print(f'FAIL splice {path.name}: start anchor not unique: {start_anchor[:70]!r}')
        sys.exit(1)
    i = text.index(start_anchor)
    j = text.index(end_anchor, i)
    if j < 0:
        print(f'FAIL splice {path.name}: end anchor not found after start: {end_anchor[:70]!r}')
        sys.exit(1)
    text = text[:i] + replacement + text[j + len(end_anchor):]
    path.write_text(text, encoding='utf-8')
    print('spliced', path.name)

# =====================================================================
# surfacing-v28.js -- template surgery first (splices),
# then exact substitutions.
# =====================================================================

HIDDEN_BLOCK = '''          <!-- SBL (v3.1.13, Dec 12 2026): Stage 1 shows ONLY
               Dennis's ten fields -- the two-stage wizard (see
               surfWizardProceed). The cup / slab / coolant /
               framing values still live in the wizard, as
               hidden holders, not controls: Stage 2 writes
               them, the measure + slab dialogues read and
               write them, and the generators collect them
               exactly as before. Remove CONTROLS, not data. -->
          <div style="display:none;">
            <input type="hidden" id="surfaceCupMode" value="flat">
            <input type="hidden" id="surfaceCupSide" value="1">
            <input type="hidden" id="surfaceCupE1S1" value="0">
            <input type="hidden" id="surfaceCupE1M" value="0">
            <input type="hidden" id="surfaceCupE1S2" value="0">
            <input type="hidden" id="surfaceCupE2S1" value="0">
            <input type="hidden" id="surfaceCupE2M" value="0">
            <input type="hidden" id="surfaceCupE2S2" value="0">
            <input type="hidden" id="surfaceCupFinished" value="0">
            <input type="hidden" id="surfaceSlabSide" value="1">
            <input type="hidden" id="surfaceSlabFinish" value="0">
            <input type="hidden" id="surfaceCoolant" value="enabled">
            <input type="hidden" id="surfaceFraming" value="enabled">
            <div id="surfaceSlabSummaryRow" style="display:none;"><div id="surfaceSlabSummary"></div></div>
          </div>
'''

# (A) every visible row from Slab Profile through
# Coolant / Framing leaves Stage 1.
splice(src/'surfacing-v28.js',
    '          <div class="row mb-2">\n            <label class="cell-sm-6">Slab Profile</label>',
    '              <select id="surfaceFraming" data-role="input" data-clear-button="false">\n                <option value="enabled" selected>Enabled</option>\n                <option value="disabled">Disabled</option>\n              </select>\n            </div>\n          </div>',
    HIDDEN_BLOCK.rstrip('\n'))

# (B) the right column's cup / slab explainer paragraphs
# go -- Stage 2 carries the guidance now, in the flow.
splice(src/'surfacing-v28.js',
    "          <small class=\"dark\">Cupped slab? Zero Z off the wasteboard and enter the slab's height at six points under Slab Profile:",
    'flattens to exactly that thickness.</small>\n          <hr>',
    "          <small class=\"dark\">Fill in the tool and the cut, then press <b>Proceed</b>. The next screen makes sure Z is zeroed off the wasteboard first, then asks what kind of slab you are working with - flat, cupped, or a slab to flatten - and walks that job from there.</small>\n          <hr>")

# (C) the cup diagrams go with their paragraphs (the
# flat diagram stays; the dialogues carry their own
# pictures).
splice(src/'surfacing-v28.js',
    '            <div id="surfDiagramU" style="display:none;">',
    '</svg>\n            </div>\n          </center>',
    '          </center>')

# =====================================================================
# The Stage 2 block -- inserted before createSurfaceGcode.
# =====================================================================

STAGE2_BLOCK = r'''
// =====================================================================
// SBL (surfacing-v28, v3.1.13, Dec 12 2026): THE TWO-STAGE
// WIZARD -- Dennis, live on v3.1.12 (21:11-21:15 EST). The
// initial screen (Stage 1) is his ten fields and nothing
// else; Proceed stores everything and advances; the next
// screen (Stage 2) makes sure about the zero first --
// "hey, did you zero?" -- and only then asks what kind of
// slab we're working with. Stage 2's state:
//   surfStage2Zero: how the zero gate settled this wizard
//     session -- null (not yet), "fresh" (zeroed at the
//     gate), "affirmed" (his word at the gate), "stored"
//     (the bit question's No -- the stored zero stands).
//   surfStage2Screen: "bit" | "zero" | "zeroflow" | "kind".
// The interplay with the older gates, kept coherent on
// purpose: the v3.1.10 bit question IS Stage 2's front
// door whenever a stored-zero record exists (it refines
// the plain "did you zero?" -- a record means the wizard
// itself zeroed here before, so the only honest question
// is whether the bit changed); the v3.1.12 door is the
// No-record form of the same question, and its zeroflow
// twin lives here too. Once the gate settles, the measure
// and slab dialogues open past their own zero steps
// (surfMeasureOpen / surfSlabOpen read surfStage2Zero) --
// the gate is asked ONCE. Their in-dialogue gates remain
// for any session the gate never settled.
// =====================================================================
var surfStage2Zero = null;
var surfStage2Screen = "zero";

function surfStage2Reset() {
  surfStage2Zero = null;
  surfStage2Screen = "zero";
}

function surfWizardProceed() {
  // Stage 1's Proceed (Dennis, 21:14 EST): "When I hit
  // proceed that is when everything gets stored." The
  // commit is the v3.1.11 full-form write; the save-as-
  // you-go binding stays under the hood as mishap
  // protection, Proceed is the visible commit point.
  // Proceed does NOT generate a job anymore -- generation
  // happens on Stage 2, after the zero gate and the slab
  // check.
  surfFormSaveNow();
  surfStage2Open();
}

function surfStage2Open() {
  surfSlabLoadZero(); // the record decides the gate's first screen
  if (surfStage2Zero) {
    surfStage2Screen = "kind";
  } else if (surfSlabZeroStored) {
    surfStage2Screen = "bit";
  } else {
    surfStage2Screen = "zero";
  }
  Metro.dialog.create({
    title: "<i class='fas fa-ruler'></i> Surfacing / Flattening Wizard - The Slab",
    content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;"><div id="surfStage2Body"></div></div>',
    toTop: true,
    width: '80%',
    clsDialog: 'dark',
    actions: [{
      caption: "Close",
      cls: "js-dialog-close",
      onclick: function() { surfJogTravelStop(); } // closing cancels any running travel, as in the other dialogues
    }]
  });
  surfStage2Render();
}

function surfStage2Msg(txt) {
  if (document.getElementById("surfStage2Msg")) {
    $("#surfStage2Msg").html(txt);
  }
}

function surfStage2Close() {
  // After a build, Stage 2 has done its job -- close it
  // so the loaded job is what Dennis sees. Best-effort by
  // design: if the dialogue element cannot be found, the
  // Close button is still there and nothing breaks.
  try {
    var el = document.getElementById("surfStage2Body");
    if (el && el.closest) {
      var d = el.closest(".dialog");
      if (d && typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.close) {
        Metro.dialog.close(d);
      }
    }
  } catch (e) {}
}

function surfStage2Render() {
  var body = "";
  if (surfStage2Screen == "bit") {
    body =
      "<p style='font-size:1.15em;'><b>Has the bit been changed?</b></p>" +
      "<p>Z was already zeroed off the wasteboard in this wizard - the stored zero was set " + surfSlabZeroWhen() + " and still lives on the controller. If the same bit is still in the spindle, that zero stands and there is nothing to re-zero. If you changed the bit, its length is different - zero again.</p>" +
      "<p id='surfStage2Msg' class='fg-cyan'></p>" +
      "<p><button class='button primary' onclick='surfStage2BitSame()'>No - same bit, use the stored zero</button> " +
      "<button class='button' onclick='surfStage2BitChanged()'>Yes - bit changed, zero again</button></p>";
  } else if (surfStage2Screen == "zero") {
    body =
      "<p style='font-size:1.15em;'><b>Did you zero?</b></p>" +
      "<p>Every height in this wizard is measured up from the <b>wasteboard</b> - so before anything else, make sure: is Z zeroed off the wasteboard? Already done it - in the main window, or earlier? Say so and we roll on: nothing is sent to the machine, and your word is what gets recorded. Not yet? Zero it right here.</p>" +
      "<p id='surfStage2Msg' class='fg-cyan'></p>" +
      "<p><button class='button primary' onclick='surfStage2ZeroAlready()'>I already zeroed off the wasteboard</button> " +
      "<button class='button' onclick='surfStage2ZeroFlow()'>Not yet - zero it now</button></p>";
  } else if (surfStage2Screen == "zeroflow") {
    body =
      "<p style='font-size:1.15em;'><b>Zero Z off the wasteboard</b></p>" +
      "<p>Jog the bit down until it just touches the wasteboard (beside the slab, not on it), then press <b>Set Z zero here</b>. Already zeroed off the wasteboard after all? Press <b>I already zeroed off the wasteboard</b> instead - nothing is sent to the machine.</p>" +
      "<p id='surfStage2Msg' class='fg-cyan'></p>" +
      surfJogPad() +
      "<p><button class='button primary' onclick='surfStage2SetZero()'>Set Z zero here</button> " +
      "<button class='button' onclick='surfStage2ZeroAlready()'>I already zeroed off the wasteboard</button></p>";
  } else {
    body = surfStage2KindHtml();
  }
  $("#surfStage2Body").html(body);
}

function surfStage2KindHtml() {
  var mode = $('#surfaceCupMode').val();
  var cupSide = $('#surfaceCupSide').val();
  var slabSide = $('#surfaceSlabSide').val();
  var zeroLine = "";
  if (surfStage2Zero == "stored") {
    zeroLine = "<p><b>Z zero: using the stored wasteboard zero</b> (set " + surfSlabZeroWhen() + ") - you said the bit has not changed, so the zero step was skipped.</p>";
  } else if (surfStage2Zero == "affirmed") {
    zeroLine = "<p><b>Z zero: you said Z was already zeroed off the wasteboard</b> - nothing was sent to the machine.</p>";
  } else if (surfStage2Zero == "fresh") {
    zeroLine = "<p><b>Z zero: set off the wasteboard just now.</b></p>";
  }
  var h = zeroLine +
    "<p style='font-size:1.15em;'><b>What kind of slab are we working with?</b></p>" +
    "<p id='surfStage2Msg' class='fg-cyan'></p>" +
    "<p><b>Flat</b> - a plain surfacing pass over the Width x Length from the first screen.<br>" +
    "<button class='button success' onclick='surfStage2Pick(\"flat\")'>Flat - build the job</button></p>" +
    "<p><b>Cupped</b> - the slab cups across its width: a low middle is a U, a high middle is an n. Cup Setup walks the machine to the six measuring points and records each height with the bit itself.<br>" +
    "Which side: <select id='surfStage2CupSide' onchange='surfStage2CupSide(this.value)'>" +
    "<option value='1'" + (cupSide == "1" ? " selected" : "") + ">Side 1 - flatten first face</option>" +
    "<option value='2'" + (cupSide == "2" ? " selected" : "") + ">Side 2 - flipped, finish to thickness</option></select>" +
    (cupSide == "2" ? "<br>Finished height: <input id='surfStage2CupFinish' type='number' style='width:110px;' value='" + $('#surfaceCupFinished').val() + "' oninput='surfStage2CupFinishTyped()'> " + (surfCurrentUnits == "in" ? "in" : "mm") : "") +
    "<br><button class='button primary' onclick='surfStage2Pick(\"U\")'>Cupped - U (low middle) - measure the slab</button> " +
    "<button class='button primary' onclick='surfStage2Pick(\"n\")'>Cupped - n (high middle) - measure the slab</button> " +
    "<button class='button' onclick='surfStage2Build()'>Build the job</button></p>" +
    "<p><b>Slab Flattening</b> - jog to six points on the slab itself and capture each height; the wizard notes the highest and lowest and works the un-cupping passes out by itself." +
    (surfSlabPoints.length ? " (" + surfSlabPoints.length + " of 6 heights already captured.)" : "") + "<br>" +
    "Which side: <select id='surfStage2SlabSide' onchange='surfStage2SlabSide(this.value)'>" +
    "<option value='1'" + (slabSide == "1" ? " selected" : "") + ">Side 1 - flatten first face</option>" +
    "<option value='2'" + (slabSide == "2" ? " selected" : "") + ">Side 2 - flipped, finish to height</option></select>" +
    "<br><button class='button primary' onclick='surfStage2Pick(\"slab\")'>Slab Flattening - capture the six heights</button> " +
    "<button class='button' onclick='surfStage2Build()'>Build the job</button></p>";
  return h;
}

function surfStage2BitSame() {
  // The v3.1.10 rule at Stage 2's front door: the stored
  // zero stands. Nothing is sent to the machine -- the
  // zero lives on the controller already.
  surfStage2Zero = "stored";
  surfStage2Screen = "kind";
  surfStage2Render();
}

function surfStage2BitChanged() {
  // A changed bit means a fresh zero -- the gate's zero
  // flow runs right here.
  surfStage2Screen = "zeroflow";
  surfStage2Render();
  surfStage2Msg("Bit changed - set a fresh Z zero off the wasteboard below, same as always.");
}

function surfStage2ZeroFlow() {
  surfStage2Screen = "zeroflow";
  surfStage2Render();
}

function surfStage2ZeroAlready() {
  // The v3.1.12 door, asked as Stage 2's question: his
  // word that the wasteboard zero is already on the
  // controller. NOTHING is sent to the machine; the
  // stored-zero record is written (so the bit question
  // arms next time), and the flow rolls on to the slab.
  surfSlabSaveZero();
  surfStage2Zero = "affirmed";
  surfStage2Screen = "kind";
  surfStage2Render();
}

function surfStage2SetZero() {
  if (!surfMeasureConnected()) {
    surfStage2Msg("Not connected to the machine - connect first.");
    return;
  }
  if (surfJobRunning()) {
    surfStage2Msg("A job is running - wait for it to finish before setting zero.");
    return;
  }
  sendGcode("G21\nG10 P0 L20 Z0\n");
  surfSlabSaveZero(); // setting the zero refreshes the record (v3.1.10)
  surfStage2Zero = "fresh";
  surfStage2Screen = "kind";
  surfStage2Render();
}

function surfStage2CupSide(v) {
  // Stage 2 entries save like everything else in this
  // wizard (Dennis, 21:14 EST: "They will also be
  // saved") -- the choice lands in the wizard's saved
  // state through the same full-form write.
  $('#surfaceCupSide').val(v);
  surfFormSaveNow();
  surfStage2Render(); // Side 2 brings the finished-height field with it
}

function surfStage2CupFinishTyped() {
  $('#surfaceCupFinished').val($('#surfStage2CupFinish').val());
  surfFormSaveNow();
}

function surfStage2SlabSide(v) {
  $('#surfaceSlabSide').val(v);
  surfFormSaveNow();
}

function surfStage2Pick(mode) {
  // Picking a kind writes the profile into the wizard's
  // saved state (the hidden holder the generators read),
  // then routes: Flat builds at once; the cupped kinds
  // open Cup Setup; Slab opens the capture dialogue.
  // Stage 2 stays open underneath the dialogues, the way
  // the old wizard stayed under them -- Done returns here,
  // where Build the job waits.
  $('#surfaceCupMode').val(mode);
  surfFormSaveNow();
  if (mode == "flat") {
    surfStage2Build();
  } else if (mode == "slab") {
    surfSlabOpen();
  } else {
    surfMeasureOpen();
  }
}

function surfStage2Build() {
  // Build with the profile the hidden holder currently
  // carries -- set by a pick just now, restored from the
  // saved state, or left by the dialogues. Generation
  // itself is the untouched createSurfaceGcode.
  surfFormSaveNow();
  createSurfaceGcode();
  surfStage2Close();
}

'''

patch(src/'surfacing-v28.js', [
    # (1) the wizard's actions: Cancel / Proceed only --
    # the "Measure the slab" button is superseded by the
    # Proceed -> Stage 2 flow, and Proceed commits +
    # advances instead of generating.
    ('''    actions: [{
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          //
        }
      }, {
        caption: "Measure the slab",
        cls: "primary",
        onclick: function() {
          surfMeasureButton();
        }
      },
      {
        caption: "Proceed",
        cls: "js-dialog-close success",
        onclick: function() {
          createSurfaceGcode()
        }
      }''',
     '''    actions: [{
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          //
        }
      },
      {
        caption: "Proceed",
        cls: "js-dialog-close success",
        onclick: function() {
          surfWizardProceed()
        }
      }''', 1),
    # (2) the mode-pick handler dies with the selector it
    # served -- Stage 2's picks do its routing now.
    ('''function surfCupModePicked() {
  surfCupModeChanged();
  var m = $("#surfaceCupMode").val();
  if (m == "U" || m == "n") {
    surfMeasureOpen();
  } else if (m == "slab") {
    surfSlabOpen();
  }
}

''', '', 1),
    # (3) populate no longer syncs mode chrome (there is
    # none on Stage 1); opening resets the Stage 2
    # session instead.
    ('''  surfSlabLoadPoints(); // SBL v3.1.8: the dedicated capture store (saved at capture time) wins when present
  surfCupModeChanged();''',
     '''  surfSlabLoadPoints(); // SBL v3.1.8: the dedicated capture store (saved at capture time) wins when present
  // SBL (v3.1.13): no mode chrome to sync on Stage 1 --
  // the profile is a Stage 2 choice now, made after
  // Proceed. Opening the wizard resets the Stage 2
  // session instead: the zero gate runs again on every
  // Proceed, every time.
  surfStage2Reset();''', 1),
    # (4) the Stage 2 block itself, ahead of the
    # generator it advances into.
    ('function createSurfaceGcode() {',
     STAGE2_BLOCK + 'function createSurfaceGcode() {', 1),
    # (5) Cup Setup opens past its zero step when Stage
    # 2's gate already settled the zero this session.
    ('''  surfMeasureStep = -1;
  Metro.dialog.create({
    title: "<i class='fas fa-ruler'></i> Cup Setup - Measure The Slab",''',
     '''  surfMeasureStep = -1;
  // SBL (v3.1.13): Stage 2's zero gate already settled
  // the zero for this wizard session -- start at Point 1
  // instead of asking a second time.
  if (surfStage2Zero) {
    surfMeasureStep = 0;
  }
  Metro.dialog.create({
    title: "<i class='fas fa-ruler'></i> Cup Setup - Measure The Slab",''', 1),
    # (6) the measure dialogue's closing words point at
    # the new build route.
    ('''      "<p>Press <b>Done</b> - then, on Side 2, enter the finished height and generate the job.</p>" +''',
     '''      "<p>Press <b>Done</b> - then, back on the wizard's second screen, press <b>Build the job</b> (Side 2 asks for the finished height there).</p>" +''', 1),
    # (7) the old "Measure the slab" dispatch dies with
    # the button it served -- Stage 2's picks route.
    ('''function surfMeasureButton() {
  // The wizard's "Measure the slab" button: the Slab Flattening
  // profile opens its capture dialogue; the cup profiles open
  // Cup Setup, as before.
  if ($("#surfaceCupMode").val() == "slab") {
    surfSlabOpen();
  } else {
    surfMeasureOpen();
  }
}

''', '', 1),
    # (8) the slab dialogue opens past its own zero gate
    # when Stage 2 settled the zero this session.
    ('''  surfSlabZeroed = false;
  surfSlabZeroAsked = false;
  surfSlabZeroFromStore = false;
  surfSlabZeroAffirmed = false;''',
     '''  surfSlabZeroed = false;
  surfSlabZeroAsked = false;
  surfSlabZeroFromStore = false;
  surfSlabZeroAffirmed = false;
  // SBL (v3.1.13): Stage 2's zero gate is the front door
  // now -- when it already settled the zero this session,
  // the dialogue starts past its own zero step, carrying
  // how the zero was settled so the capture screens' note
  // still says what actually happened.
  if (surfStage2Zero == "stored") {
    surfSlabZeroed = true;
    surfSlabZeroFromStore = true;
  } else if (surfStage2Zero == "affirmed") {
    surfSlabZeroed = true;
    surfSlabZeroFromStore = true;
    surfSlabZeroAffirmed = true;
  } else if (surfStage2Zero == "fresh") {
    surfSlabZeroed = true;
  }''', 1),
    # (9) dialogue wording follows the new flow: the
    # build lives on Stage 2 now.
    ('''      "<p>Press <b>Done</b>, then <b>Proceed</b> on the wizard to build the job.</p>" +''',
     '''      "<p>Press <b>Done</b>, then <b>Build the job</b> on the wizard's second screen.</p>" +''', 1),
    ('''    ? "All six are in - zero Z, press Done, then Proceed on the wizard to build the job."''',
     '''    ? "All six are in - zero Z, press Done, then Build the job on the wizard's second screen."''', 1),
    ('''    return "No heights captured yet. Press <b>Measure the slab</b> and capture the six points with the bit itself.";''',
     '''    return "No heights captured yet. Capture the six points with the bit itself - Slab Flattening on the wizard's second screen walks you to them.";''', 1),
    ('''    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs all six captured heights - press 'Measure the slab' and capture them with the bit first.</span>");''',
     '''    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs all six captured heights - capture them with the bit first (Slab Flattening on the wizard's second screen).</span>");''', 1),
    # (10) the two-sided workflow statement the old form
    # carried in its slab explainer paragraph (removed
    # with the profile chrome) lives on in Stage 2's slab
    # text, where the side choice is actually made.
    ('''    "<p><b>Slab Flattening</b> - jog to six points on the slab itself and capture each height; the wizard notes the highest and lowest and works the un-cupping passes out by itself." +''',
     '''    "<p><b>Slab Flattening</b> - jog to six points on the slab itself and capture each height; the wizard notes the highest and lowest and works the un-cupping passes out by itself. Flatten one side first, then flip the slab, and flatten the second side against the true face (Side 1, flip, Side 2)." +''', 1),
])

# =====================================================================
# main-v30.js -- build label only.
# =====================================================================

patch(src/'main-v30.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.12";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.13";', 1),
])

# =====================================================================
# app-index-v46.html -- stamps.
# =====================================================================

patch(root/'app-index-v46.html', [
    ('      <!-- SBL (app-index-v45, v3.1.12, Dec 12 2026): the lightning\n           flash overlay. main-v29 fires it at the exact moment',
     '      <!-- SBL (app-index-v46, v3.1.13, Dec 12 2026): the lightning\n           flash overlay. main-v30 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.12 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.13 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.12</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.13</span>', 1),
    ('        <!-- SBL (app-index-v45, v3.1.12, Dec 12 2026): the startup',
     '        <!-- SBL (app-index-v46, v3.1.13, Dec 12 2026): the startup', 1),
    ('      <!-- SBL (app-index-v45, v3.1.12, Dec 12 2026): the Buy Me a',
     '      <!-- SBL (app-index-v46, v3.1.13, Dec 12 2026): the Buy Me a', 1),
])

# =====================================================================
# package-v3.1.13.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.13.json', [
    ('  "version": "3.1.12",', '  "version": "3.1.13",', 1),
])

for f in ('surfacing-v28.js', 'main-v30.js', 'package-v3.1.13.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v46.html').read_bytes()
print('app-index-v46.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V3113-OK')
