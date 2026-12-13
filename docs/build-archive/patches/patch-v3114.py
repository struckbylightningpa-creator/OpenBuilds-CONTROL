import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.14 (Dec 12 2026) -- FIVE fixes, all from Dennis at
# the machine on the live v3.1.13, in his priority order:
#
# (1) THE DEAD "n" BUTTON (21:48 EST, live bug, FIRST).
# On Stage 2's kind screen he clicked "Cupped - n (high
# middle) - measure the slab" and NOTHING happened -- Cup
# Setup never opened. His path: Stage 1 -> Proceed -> bit
# question -> "No - same bit, use the stored zero" -> kind
# screen -> click n -> dead. ROOT CAUSE: Metro's
# dialog.create defaults to removeOnClose: true -- a
# dialogue's DOM is DESTROYED when it closes. Stage 1's
# Proceed action carried js-dialog-close, so clicking
# Proceed removed the entire Stage 1 dialogue from the
# page -- the whole wizard form with it, hidden holders
# and all. Stage 2 then ran against a form that no longer
# existed: surfMeasureOpen -> surfMeasureBuildPoints read
# #surfaceDiameter / #surfaceX / #surfaceY, got nothing,
# and bailed silently (its complaint goes to the main-
# window log, hidden behind Stage 2). The kind screen
# still RENDERED because it only reads fields whose
# absence renders as defaults. The same dead form broke
# the U button, both "Build the job" buttons, the Flat
# pick and slab generation after capture -- every route
# that collects from the form. The v3.1.13 harness missed
# it because its $ stub keeps field values in a map that
# survives "removal" -- it never modelled Metro destroying
# the DOM. In v3.1.12 the wizard stayed open under the
# dialogues (its Measure button had no js-dialog-close),
# so the form was always there. FIX: Proceed no longer
# carries js-dialog-close -- Stage 1 stays open underneath
# Stage 2, the pre-v3.1.13 arrangement; surfStage2Build
# closes Stage 1 explicitly once a job is built (the
# loaded job is what Dennis sees). Stage 2's own Close
# now returns to Stage 1, so a wrong field can be fixed
# and Proceed pressed again.
#
# (2) WIDTH (21:45 EST): "no need for a scroll bar on
# bottom. make width the expand." The wizard dialogues
# showed a horizontal scrollbar: Metro's grid rows carry
# -12px side margins, the content wrapper's 6px right
# padding absorbed only half the poke, and the dialogues'
# fixed % widths left no room to grow. FIX: the five
# interactive wizard dialogues size to their content
# (width: 'fit-content' + the sbl-dialog-fit class, which
# caps them at 98vw in app-index), every wizard content
# wrapper clips horizontal overflow, and a recenter helper
# re-centres a dialogue after renders that change its
# width (Metro centres once, at create). No field, label,
# diagram or vertical layout changes.
#
# (3) KIND ORDER (21:47 EST): "this is wonky. flat should
# be last choice." Stage 2's kind screen now presents
# Cupped, then Slab Flattening, then Flat LAST -- the
# three sections byte-identical, only their order changed.
#
# (4) CAPTURE DIALOGUE FIT + CIRCLE-SIDE Z (21:50-21:51
# EST): the Slab capture dialogue overflowed vertically
# and the manual-entry block -- the stuck-mouse fallback
# -- sat below the fold, its button half-clipped. FIX:
# the capture and Cup Setup measure dialogues' bodies no
# longer scroll at all; the dialogues grow in height to
# fit (the app's dialog max-height + dialog-level scroll
# remain as the outer backstop near 98vh). AND, his
# refinement ("maybe next to 1 red circle have input
# box?" -> "or z capture?", settled Z-only): beside the
# ACTIVE point's red circle on the slab diagram sits one
# height (Z) box + Add. The circle's place on the diagram
# IS the point's X/Y (the layout grid over the entered
# Width x Length, inset by the bit radius exactly as Cup
# Setup's measuring grid), so the stored point pairs the
# typed height with the layout X/Y and lands through the
# same push as the column block -- identical store,
# identical plan. The column block stays, fully visible,
# for free-form X/Y/height rebuilds; using both for one
# point is two writes, last wins.
#
# (5) CORNERS CONFIRM (21:53 EST, picked from an option
# box): when the sixth point lands in the Slab capture
# dialogue, a confirm step shows the four CORNER points
# joined as the locked quadrilateral -- the slab's true
# outline -- each corner labelled with its height (the
# two middle points ride the edges as dots; they count
# in the plan but are not corners). Confirm proceeds to
# the review / plan exactly as before; Back returns to
# the points with all six intact (and undoing + landing a
# new sixth re-arms the gate). Presentation + gate only:
# the plan after confirming is byte-identical to today's
# for the same six points -- the harness proves it.
# Cup Setup's flow is unchanged.
#
# Generation is untouched: flat / cup / slab G-code stays
# byte-identical to v3.1.13 for identical inputs (harness
# section BA proves it against the real v28 generator).
#
# New sources: surfacing-v29.js / main-v31.js /
# app-index-v47.html / package-v3.1.14.json. main is the
# build label only; index-v30.js is unchanged and NOT in
# this deploy. Full spec: feature-backlog.md, v3.1.14.
copy(src/'surfacing-v28.js', src/'surfacing-v29.js')
copy(src/'main-v30.js', src/'main-v31.js')
copy(root/'app-index-v46.html', root/'app-index-v47.html')
copy(src/'package-v3.1.13.json', src/'package-v3.1.14.json')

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
# FIX 1 -- the dead-n bug: Stage 1 stays open under Stage 2.
# =====================================================================

HELPERS_AFTER_STAGE2CLOSE = '''
function surfStage1Close() {
  // SBL (v3.1.14): after a build, Stage 1 closes too --
  // the loaded job is what Dennis should see (the
  // v3.1.13 rule for Stage 2, extended to the screen
  // underneath it). Best-effort, like surfStage2Close:
  // the element is one of Stage 1's own form fields.
  try {
    var el = document.getElementById("surfaceDiameter");
    if (el && el.closest) {
      var d = el.closest(".dialog");
      if (d && typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.close) {
        Metro.dialog.close(d);
      }
    }
  } catch (e) {}
}

function surfDialogRecenter(bodyId) {
  // SBL (v3.1.14): the wizard dialogues size to their
  // content now (fit-content), and their screens change
  // width as they render -- Metro centres a dialogue
  // once, at create, so a screen that renders wider or
  // narrower than the create-time screen would sit
  // off-centre. Re-centre horizontally after a render.
  // Horizontal only, best-effort: any failure leaves the
  // dialogue exactly where Metro put it.
  try {
    var el = document.getElementById(bodyId);
    if (el && el.closest) {
      var d = el.closest(".dialog");
      if (d && d.offsetWidth) {
        var vw = (typeof window !== "undefined" && window.innerWidth) ? window.innerWidth : 0;
        if (vw > 0) {
          d.style.left = Math.max(0, Math.round((vw - d.offsetWidth) / 2)) + "px";
        }
      }
    }
  } catch (e) {}
}
'''

patch(src/'surfacing-v29.js', [
    # (1a) Proceed keeps Stage 1 alive: js-dialog-close
    # comes OFF. Metro destroys a closed dialogue's DOM
    # (removeOnClose), and Stage 2 + its dialogues read
    # this form -- destroying it is the dead-n bug.
    ('''      {
        caption: "Proceed",
        cls: "js-dialog-close success",
        onclick: function() {
          surfWizardProceed()
        }
      }''',
     '''      {
        caption: "Proceed",
        // SBL (v3.1.14): NO js-dialog-close on Proceed.
        // Metro DESTROYS a dialogue's content when it
        // closes (removeOnClose is Metro's default), and
        // Stage 2 -- and the Cup Setup / capture dialogues
        // it opens -- still read this form. Closing Stage 1
        // here is what killed the kind screen's buttons on
        // the live v3.1.13 (the dead-n bug). Stage 1 stays
        // open underneath, as the wizard stayed under the
        // dialogues before v3.1.13; surfStage2Build closes
        // it once a job is built.
        cls: "success",
        onclick: function() {
          surfWizardProceed()
        }
      }''', 1),
    # (1b) the Stage 1 close + recenter helpers, right
    # after their Stage 2 sibling.
    ('''      if (d && typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.close) {
        Metro.dialog.close(d);
      }
    }
  } catch (e) {}
}''',
     '''      if (d && typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.close) {
        Metro.dialog.close(d);
      }
    }
  } catch (e) {}
}''' + HELPERS_AFTER_STAGE2CLOSE, 1),
    # (1c) a build closes Stage 1 as well as Stage 2.
    ('''  surfFormSaveNow();
  createSurfaceGcode();
  surfStage2Close();
}''',
     '''  surfFormSaveNow();
  createSurfaceGcode();
  surfStage2Close();
  surfStage1Close(); // SBL (v3.1.14): Stage 1's work is done too -- the loaded job is what Dennis sees
}''', 1),
])

# =====================================================================
# FIX 2 -- width expands to fit; FIX 3 (measure) -- no
# vertical scroll either. The five dialogue creates.
# =====================================================================

patch(src/'surfacing-v29.js', [
    # Stage 1: fit-content width + the fit class + the
    # wrapper clips horizontal overflow.
    ("""content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;">' + surfacingWizardTemplate + '</div>',""",
     """content: '<div style="max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;">' + surfacingWizardTemplate + '</div>',""", 1),
    ('''    width: '90%',
    clsDialog: 'dark',''',
     '''    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',''', 1),
    # Stage 2: same treatment.
    ('''content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;"><div id="surfStage2Body"></div></div>',
    toTop: true,
    width: '80%',
    clsDialog: 'dark',''',
     '''content: '<div style="max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;"><div id="surfStage2Body"></div></div>',
    toTop: true,
    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',''', 1),
    # Cup Setup (measure): fit width AND a body that does
    # not scroll -- the dialogue grows to its content.
    ('''content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;"><div id="surfMeasureBody"></div></div>',
    toTop: true,
    width: '80%',
    clsDialog: 'dark',''',
     '''content: '<div style="overflow-x:hidden; padding-right:6px;"><div id="surfMeasureBody"></div></div>',
    toTop: true,
    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',''', 1),
    # Slab capture: fit width AND a body that does not
    # scroll -- jog pad, Capture and the whole manual-
    # entry block on screen at once, no fold.
    ('''content: '<div style="max-height:74vh; overflow-y:auto; padding-right:6px;"><div id="surfSlabBody"></div></div>',
    toTop: true,
    width: '92%',
    clsDialog: 'dark',''',
     '''content: '<div style="overflow-x:hidden; padding-right:6px;"><div id="surfSlabBody"></div></div>',
    toTop: true,
    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',''', 1),
    # The three informational prompts keep their widths
    # (text / one diagram, no grid poke) -- their wrappers
    # gain the same horizontal clip.
    ('''content: "<div style='max-height:74vh; overflow-y:auto; padding-right:6px;'>''',
     '''content: "<div style='max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;'>''', 3),
    # Recenter after renders (the fit-content widths move
    # as screens change).
    ('''  $("#surfStage2Body").html(body);
}''',
     '''  $("#surfStage2Body").html(body);
  surfDialogRecenter("surfStage2Body");
}''', 1),
    ('''onclick='surfMeasureZeroAlready()'>I already zeroed off the wasteboard</button></p>"
    );
    return;''',
     '''onclick='surfMeasureZeroAlready()'>I already zeroed off the wasteboard</button></p>"
    );
    surfDialogRecenter("surfMeasureBody");
    return;''', 1),
    ('''      "<p><button class='button' onclick='surfMeasureBack()'>Back</button></p>"
    );
    return;''',
     '''      "<p><button class='button' onclick='surfMeasureBack()'>Back</button></p>"
    );
    surfDialogRecenter("surfMeasureBody");
    return;''', 1),
    ('''    "<p><small>Heights are in " + unit + ", pulled from the machine readout. Z is zeroed off the wasteboard.</small></p>"
  );
}''',
     '''    "<p><small>Heights are in " + unit + ", pulled from the machine readout. Z is zeroed off the wasteboard.</small></p>"
  );
  surfDialogRecenter("surfMeasureBody");
}''', 1),
])

# =====================================================================
# FIX 3 (kind order) -- Cupped, Slab Flattening, Flat LAST.
# The three sections move as blocks; every line inside
# them is byte-identical to v28.
# =====================================================================

KIND_REORDERED = r"""    "<p><b>Cupped</b> - the slab cups across its width: a low middle is a U, a high middle is an n. Cup Setup walks the machine to the six measuring points and records each height with the bit itself.<br>" +
    "Which side: <select id='surfStage2CupSide' onchange='surfStage2CupSide(this.value)'>" +
    "<option value='1'" + (cupSide == "1" ? " selected" : "") + ">Side 1 - flatten first face</option>" +
    "<option value='2'" + (cupSide == "2" ? " selected" : "") + ">Side 2 - flipped, finish to thickness</option></select>" +
    (cupSide == "2" ? "<br>Finished height: <input id='surfStage2CupFinish' type='number' style='width:110px;' value='" + $('#surfaceCupFinished').val() + "' oninput='surfStage2CupFinishTyped()'> " + (surfCurrentUnits == "in" ? "in" : "mm") : "") +
    "<br><button class='button primary' onclick='surfStage2Pick(\"U\")'>Cupped - U (low middle) - measure the slab</button> " +
    "<button class='button primary' onclick='surfStage2Pick(\"n\")'>Cupped - n (high middle) - measure the slab</button> " +
    "<button class='button' onclick='surfStage2Build()'>Build the job</button></p>" +
    "<p><b>Slab Flattening</b> - jog to six points on the slab itself and capture each height; the wizard notes the highest and lowest and works the un-cupping passes out by itself. Flatten one side first, then flip the slab, and flatten the second side against the true face (Side 1, flip, Side 2)." +
    (surfSlabPoints.length ? " (" + surfSlabPoints.length + " of 6 heights already captured.)" : "") + "<br>" +
    "Which side: <select id='surfStage2SlabSide' onchange='surfStage2SlabSide(this.value)'>" +
    "<option value='1'" + (slabSide == "1" ? " selected" : "") + ">Side 1 - flatten first face</option>" +
    "<option value='2'" + (slabSide == "2" ? " selected" : "") + ">Side 2 - flipped, finish to height</option></select>" +
    "<br><button class='button primary' onclick='surfStage2Pick(\"slab\")'>Slab Flattening - capture the six heights</button> " +
    "<button class='button' onclick='surfStage2Build()'>Build the job</button></p>" +
    "<p><b>Flat</b> - a plain surfacing pass over the Width x Length from the first screen.<br>" +
    "<button class='button success' onclick='surfStage2Pick(\"flat\")'>Flat - build the job</button></p>";"""

splice(src/'surfacing-v29.js',
    '''    "<p><b>Flat</b> - a plain surfacing pass over the Width x Length from the first screen.<br>" +''',
    '''<button class='button' onclick='surfStage2Build()'>Build the job</button></p>";''',
    KIND_REORDERED)

patch(src/'surfacing-v29.js', [
    ('function surfStage2KindHtml() {',
     '''// SBL (v3.1.14, Dennis 21:47 EST: "this is wonky. flat
// should be last choice."): the kind screen presents
// Cupped first, Slab Flattening second, Flat LAST. The
// sections themselves are unchanged -- only the order.
function surfStage2KindHtml() {''', 1),
])

# =====================================================================
# FIXES 4 + 5 -- the slab dialogue: the shared push, the
# circle-side Z entry, the corners confirm gate, and the
# render recenters.
# =====================================================================

PUSH_AND_CIRCLE = r'''
function surfSlabPushPoint(pt) {
  // SBL (v3.1.14): the ONE way a new point lands -- the
  // machine capture, the typed column block and the
  // circle-side Z box all push through here, so every
  // path saves, sums and re-renders identically, and a
  // point from one path is indistinguishable from the
  // same point from another. The push also arms the
  // corners confirm gate when the SIXTH point lands --
  // the gate fires on a landing, never on a reopen: a
  // loaded set goes straight to the review, as always.
  surfSlabPoints.push(pt);
  if (surfSlabPoints.length >= 6) {
    surfSlabConfirmStep = true;
  }
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
}

function surfSlabLayoutPoint(i) {
  // SBL (v3.1.14): the layout position of capture point
  // i (0-based) -- where its circle sits on the diagram's
  // grid over the entered Width x Length, inset by the
  // bit radius exactly as Cup Setup's measuring grid is
  // (surfMeasureBuildPoints): the two ends run along the
  // grain axis, Top / Middle / Bottom across it.
  // Millimetres, or null when the form cannot say.
  var dia = parseFloat($("#surfaceDiameter").val());
  var sx = parseFloat($("#surfaceX").val());
  var sy = parseFloat($("#surfaceY").val());
  if (surfCurrentUnits == "in") {
    dia = dia * 25.4;
    sx = sx * 25.4;
    sy = sy * 25.4;
  }
  if (!isFinite(dia) || !isFinite(sx) || !isFinite(sy)) {
    return null;
  }
  var dirX = $("#surfaceDirection").val() === "X";
  var prim = dirX ? sx : sy;
  var sec = dirX ? sy : sx;
  var p = dia / 2 + (i < 3 ? 0 : 1) * (prim - dia);
  var s = dia / 2 + [0, 0.5, 1][i % 3] * (sec - dia);
  return { x: dirX ? p : s, y: dirX ? s : p };
}

function surfSlabAddCircleZ() {
  // SBL (v3.1.14, Dennis 21:51 EST: "maybe next to 1 red
  // circle have input box?" -- "or z capture?", settled
  // Z-only): the height typed beside the active point's
  // red circle. The circle's place on the diagram IS the
  // point's X/Y (surfSlabLayoutPoint), so the stored
  // point pairs the typed height with the layout X/Y and
  // lands through the same push as the column block: a
  // point added here is identical to the same point added
  // through the block with the layout X/Y and that
  // height. Using both for one point is just two writes
  // -- the last one wins, as with the block used twice.
  if (surfSlabPoints.length >= 6) { return; }
  var z = surfSlabFieldNum("surfSlabCircleZ");
  if (!isFinite(z)) {
    surfSlabMsg("Type the height for point " + (surfSlabPoints.length + 1) + " in the little Z box beside its red circle, then Add.");
    return;
  }
  var lp = surfSlabLayoutPoint(surfSlabPoints.length);
  if (!lp) {
    surfSlabMsg("The circle entry needs the bit diameter and the slab Width / Length from the first screen filled in.");
    return;
  }
  var pt = { x: lp.x, y: lp.y, z: surfSlabToMm(z) };
  surfSlabPushPoint(pt);
  var hl = surfSlabHighLow(surfSlabPoints);
  var warn = pt.z <= 0.05 ? " <b class='fg-red'>That height is ~0 - is it measured up from the WASTEBOARD?</b>" : "";
  surfSlabMsg("Point " + surfSlabPoints.length + " typed in at its circle - height " + surfSlabFmt(pt.z) + " " + surfSlabUnitWord() + ". Highest so far " + surfSlabFmt(hl.high) + ", lowest " + surfSlabFmt(hl.low) + ". Saved." + warn);
}

'''

patch(src/'surfacing-v29.js', [
    # the confirm-gate state, beside the points it gates.
    ('''var surfSlabPoints = [];''',
     '''var surfSlabPoints = [];
var surfSlabConfirmStep = false; // SBL (v3.1.14): the corners confirm gate -- armed by the push that lands the sixth point, cleared by Confirm / Back''', 1),
    # the machine capture lands through the shared push.
    ('''  surfSlabPoints.push({ x: w.x, y: w.y, z: w.z });
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();''',
     '''  surfSlabPushPoint({ x: w.x, y: w.y, z: w.z });''', 1),
    # the typed column block lands through the same push,
    # and the push + circle-entry functions land ahead of
    # it.
    ('''  var pt = { x: surfSlabToMm(x), y: surfSlabToMm(y), z: surfSlabToMm(z) };
  surfSlabPoints.push(pt);
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();''',
     '''  var pt = { x: surfSlabToMm(x), y: surfSlabToMm(y), z: surfSlabToMm(z) };
  surfSlabPushPoint(pt);''', 1),
    ('function surfSlabAddTyped() {',
     PUSH_AND_CIRCLE.lstrip('\n') + 'function surfSlabAddTyped() {', 1),
    # the corners confirm branch, ahead of the review.
    ('''  if (surfSlabPoints.length >= 6) {
    var sideBlock = side2''',
     '''  if (surfSlabPoints.length >= 6 && surfSlabConfirmStep) {
    // SBL (v3.1.14, Dennis 21:53 EST, picked from the
    // option box): THE CORNERS CONFIRM STEP. The sixth
    // point just landed -- before the review / plan, the
    // four corners show joined as the locked
    // quadrilateral, the slab's true outline, each corner
    // labelled with its height, and the flow waits for
    // his Confirm. Presentation + gate only: the plan
    // behind Confirm is the plan this dialogue always
    // produced from these points.
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>Check the corners - this outline is your slab</b></p>" +
      surfSlabZeroNote() +
      "<p>The four corner heights, joined corner to corner, are the slab's true outline - the passes are worked from this shape. The two middle points ride the edges (the grey dots): they count in the plan, they just aren't corners. Wrong corner? Go back and fix it - not one point is lost either way.</p>" +
      "<center>" + surfSlabSvgQuad() + "</center>" +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      "<p><button class='button success' onclick='surfSlabConfirmCorners()'>Confirm - this is the slab</button> " +
      "<button class='button' onclick='surfSlabConfirmBack()'>Back - fix the points</button></p>"
    );
    surfDialogRecenter("surfSlabBody");
    return;
  }
  if (surfSlabPoints.length >= 6) {
    var sideBlock = side2''', 1),
    # render recenters on the slab dialogue's screens.
    ('''onclick='surfSlabZeroBitChanged()'>Yes - bit changed, zero again</button></p>"
    );
    return;''',
     '''onclick='surfSlabZeroBitChanged()'>Yes - bit changed, zero again</button></p>"
    );
    surfDialogRecenter("surfSlabBody");
    return;''', 1),
    ('''      surfSlabManualBlock() +
      "</div></div>"
    );
    return;''',
     '''      surfSlabManualBlock() +
      "</div></div>"
    );
    surfDialogRecenter("surfSlabBody");
    return;''', 1),
    ('''      "</div></div>"
    );
    return;
  }
  var next = surfSlabPoints.length + 1;''',
     '''      "</div></div>"
    );
    surfDialogRecenter("surfSlabBody");
    return;
  }
  var next = surfSlabPoints.length + 1;''', 1),
    ('''    surfSlabManualBlock() +
    "</div></div>"
  );
}''',
     '''    surfSlabManualBlock() +
    "</div></div>"
  );
  surfDialogRecenter("surfSlabBody");
}''', 1),
])

# =====================================================================
# The points diagram gains the circle-side Z box, and the
# corners-confirm picture + handlers land with it.
# =====================================================================

SVG_AND_CONFIRM = r'''function surfSlabSvgPoints() {
  var pos = [[52, 42], [52, 95], [52, 148], [308, 42], [308, 95], [308, 148]];
  var s = "<svg viewBox='0 0 360 204' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='30' y='20' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>";
  for (var i = 0; i < pos.length; i++) {
    var fill = i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000" : "#bbbbbb");
    s += "<circle cx='" + pos[i][0] + "' cy='" + pos[i][1] + "' r='13' fill='" + fill + "' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[i][0] - 4) + "' y='" + (pos[i][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (i + 1) + "</text>";
  }
  s += "<text x='30' y='192' font-family='sans-serif' font-size='13' fill='#222222'>Six capture points: the corners + the middle of each end</text></svg>";
  if (surfSlabPoints.length >= 6) {
    return s;
  }
  // SBL (v3.1.14): the circle-side Z box rides beside the
  // ACTIVE point's red circle and moves with it, 1 -> 6.
  // Positions are percentages of the diagram box, so the
  // box tracks its circle at any rendered size; left-end
  // points take the box on their right, right-end points
  // on their left.
  var ai = surfSlabPoints.length;
  var topPct = (pos[ai][1] / 204 * 100).toFixed(1);
  var sideCss = ai < 3
    ? "left:" + ((pos[ai][0] + 18) / 360 * 100).toFixed(1) + "%; transform:translateY(-50%);"
    : "left:" + ((pos[ai][0] - 18) / 360 * 100).toFixed(1) + "%; transform:translate(-100%,-50%);";
  var box = "<div style='position:absolute; top:" + topPct + "%; " + sideCss + " background:#ffffff; border:1px solid #8a8a8a; border-radius:4px; padding:3px 6px; font-size:13px; color:#222222; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,0.25);'>Z <input id='surfSlabCircleZ' type='number' style='width:64px;'> " + surfSlabUnitWord() + " <button class='button primary small' onclick='surfSlabAddCircleZ()'>Add</button></div>";
  return "<div style='position:relative;'>" + s + box + "</div>";
}

function surfSlabSvgQuad() {
  // SBL (v3.1.14): the corners-confirm picture -- the four
  // corner points joined as the locked quadrilateral (the
  // slab's true outline), each corner labelled with its
  // captured height. The two middle points sit on the
  // outline's edges as plain grey dots: they count in the
  // plan, they are not corners. Around the outline the
  // order runs Left Top -> Right Top -> Right Bottom ->
  // Left Bottom (points 1, 4, 6, 3).
  var pos = [[52, 42], [52, 95], [52, 148], [308, 42], [308, 95], [308, 148]];
  var corners = [0, 3, 5, 2];
  var s = "<svg viewBox='0 0 360 204' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='30' y='20' width='300' height='150' fill='#f0cd8d' stroke='#7a5518'/>" +
    "<polygon points='" + corners.map(function(ci) { return pos[ci][0] + "," + pos[ci][1]; }).join(" ") + "' fill='none' stroke='#0066cc' stroke-width='2.5'/>";
  [1, 4].forEach(function(mi) {
    s += "<circle cx='" + pos[mi][0] + "' cy='" + pos[mi][1] + "' r='6' fill='#bbbbbb' stroke='#ffffff' stroke-width='1.2'/>";
  });
  corners.forEach(function(ci) {
    var lx = ci < 3 ? pos[ci][0] + 18 : pos[ci][0] - 18;
    var anch = ci < 3 ? "start" : "end";
    s += "<circle cx='" + pos[ci][0] + "' cy='" + pos[ci][1] + "' r='13' fill='#2e9e4f' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[ci][0] - 4) + "' y='" + (pos[ci][1] + 5) + "' font-family='sans-serif' font-size='13' fill='#ffffff'>" + (ci + 1) + "</text>" +
      "<text x='" + lx + "' y='" + (pos[ci][1] + 5) + "' text-anchor='" + anch + "' font-family='sans-serif' font-size='14' font-weight='bold' fill='#222222'>" + surfSlabFmt(surfSlabPoints[ci].z) + " " + surfSlabUnitWord() + "</text>";
  });
  s += "<text x='30' y='192' font-family='sans-serif' font-size='13' fill='#222222'>The locked outline: corner to corner, with each corner's height</text></svg>";
  return s;
}

function surfSlabConfirmCorners() {
  // SBL (v3.1.14): Confirm -- on to the review / plan,
  // exactly as the flow ran before the gate existed. The
  // plan math is untouched, so the job built from here is
  // the job these points always produced.
  surfSlabConfirmStep = false;
  surfSlabRender();
}

function surfSlabConfirmBack() {
  // SBL (v3.1.14): Back -- to the points, with NOT ONE of
  // the six dropped: the review screen is the editing
  // surface (every number editable, Undo standing by).
  // Undo a point and land a new sixth, and the gate arms
  // again on the push.
  surfSlabConfirmStep = false;
  surfSlabRender();
  surfSlabMsg("Back at the points - all six are still here. Type over any number to fix it, or Undo and re-capture.");
}'''

splice(src/'surfacing-v29.js',
    'function surfSlabSvgPoints() {',
    '''Six capture points: the corners + the middle of each end</text></svg>";
  return s;
}''',
    SVG_AND_CONFIRM)

# =====================================================================
# main-v31.js -- build label only.
# =====================================================================

patch(src/'main-v31.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.13";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.14";', 1),
])

# =====================================================================
# app-index-v47.html -- stamps + the fit cap.
# =====================================================================

patch(root/'app-index-v47.html', [
    ('      <!-- SBL (app-index-v46, v3.1.13, Dec 12 2026): the lightning\n           flash overlay. main-v30 fires it at the exact moment',
     '      <!-- SBL (app-index-v47, v3.1.14, Dec 12 2026): the lightning\n           flash overlay. main-v31 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.13 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.14 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.13</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.14</span>', 1),
    ('        <!-- SBL (app-index-v46, v3.1.13, Dec 12 2026): the startup',
     '        <!-- SBL (app-index-v47, v3.1.14, Dec 12 2026): the startup', 1),
    ('      <!-- SBL (app-index-v46, v3.1.13, Dec 12 2026): the Buy Me a',
     '      <!-- SBL (app-index-v47, v3.1.14, Dec 12 2026): the Buy Me a', 1),
    # The fit cap (v3.1.14): wizard dialogues sized to
    # their content (fit-content) may not outgrow the
    # viewport on a small screen. Height stays with the
    # standing rule above (viewport minus 24px, dialog
    # scrolls as the outer backstop).
    ('''      .dialog {
        max-height: calc(100vh - 24px) !important;
        overflow-y: auto !important;
      }''',
     '''      .dialog {
        max-height: calc(100vh - 24px) !important;
        overflow-y: auto !important;
      }
      /* SBL (v3.1.14): the surfacing wizard dialogues size
         to their content (fit-content, the sbl-dialog-fit
         class) so no horizontal scrollbar ever appears;
         this cap keeps them inside the viewport on small
         screens. */
      .dialog.sbl-dialog-fit {
        max-width: 98vw;
      }''', 1),
])

# =====================================================================
# package-v3.1.14.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.14.json', [
    ('  "version": "3.1.13",', '  "version": "3.1.14",', 1),
])

for f in ('surfacing-v29.js', 'main-v31.js', 'package-v3.1.14.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v47.html').read_bytes()
print('app-index-v47.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V3114-OK')
