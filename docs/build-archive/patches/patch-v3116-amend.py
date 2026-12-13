import pathlib, sys

# SBL CONTROL v3.1.16 AMENDMENT (items 4-5), applied on
# top of patch-v3116.py's output. Source: Dennis's
# narrated video review, Dec 13, 2026
# (20261213_100008.mp4; transcript at
# ~/workspace/control-video-review/transcript.txt).
# Frame-verified: the Cupped U and Cupped n buttons are
# NOT cross-wired -- both open the same Cup Setup
# dialogue. What Dennis flagged is structural: two
# spots on the Stage 2 kind screen measured the same
# six heights. His fix, verbatim: "Don't need 2 spots
# on that screen for slab flattening and dimensioning"
# and, over the capture screen, "Maybe put U or n
# cupping in the middle here." Plus: "Finish the
# height and finish the thickness is the same, so
# there's no need to have two inputs."
#
# What this patch does:
#  4. ONE measuring path. The kind screen loses the
#     Cupped section (its two buttons + its side
#     dropdown); the capture screen gains a profile
#     selector in its middle (No cup / U / n). A U or n
#     profile builds with the cup pass math, fed by the
#     six captured heights: surfSlabSyncCupFromPoints
#     writes them into the cup form fields with the
#     exact conversion a Cup Setup Set press used, and
#     persists them through item 1's verified save.
#     The Cup Setup dialogue's code stays (its
#     persistence machinery is shared and harness-
#     covered) but no control on any screen opens it.
#  5. ONE side input. The single Which-side dropdown
#     (surviving wording: "flipped, finish to height")
#     writes BOTH side holders; the finish-height
#     inputs likewise write both finish holders.
# Stage 1 is untouched (Dennis, in the video:
# "absolutely perfect the way that it came up").

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
root = pathlib.Path('/home/hatch/workspace/openbuilds/src')
p = root / 'surfacing-v31.js'
text = p.read_text(encoding='utf-8')

def rep(old, new, count):
    global text
    n = text.count(old)
    if n != count:
        print(f'FAIL: expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    text = text.replace(old, new)

# ------------------------------------------------ AM1
# The kind screen: one measuring section, one side
# dropdown, Flat last. Sliced replace of the header
# comment + the whole surfStage2KindHtml function.
start_marker = '// SBL (v3.1.14, Dennis 21:47 EST: "this is wonky. flat'
fn_marker = 'function surfStage2KindHtml() {'
si = text.find(start_marker)
fi = text.find(fn_marker, si)
if si < 0 or fi < 0:
    print('FAIL: kind screen markers not found')
    sys.exit(1)
ei = text.find('\n}\n', fi)
if ei < 0:
    print('FAIL: kind screen end not found')
    sys.exit(1)
new_kind = r'''// SBL (v3.1.14, Dennis 21:47 EST: "this is wonky. flat
// should be last choice."): the kind screen presented
// Cupped first, Slab Flattening second, Flat LAST.
// SBL (v3.1.16, items 4-5 -- Dennis's video review,
// Dec 13, 2026, 20261213_100008.mp4): ONE measuring
// path. The Cupped section measured the SAME six
// heights as Slab Flattening, in a second spot on the
// same screen ("Don't need 2 spots on that screen for
// slab flattening and dimensioning"), so it is gone:
// the capture screen is the single measuring path and
// carries the U / n / no-cup profile selector in its
// middle, and a cupping profile is built by the cup
// pass math from the captured heights
// (surfSlabSyncCupFromPoints). ONE Which-side dropdown
// drives both side holders, Side 2 in the surviving
// wording -- "flipped, finish to height" (his words:
// "Finish the height and finish the thickness is the
// same, so there's no need to have two inputs").
function surfStage2KindHtml() {
  var side = $('#surfaceSlabSide').val();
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
    "<p><b>Slab Flattening</b> - jog to six points on the slab itself and capture each height; on the capture screen you pick the slab's profile - no cup, or cupped (U - low middle, n - high middle) - and the wizard works the passes out by itself, un-cupping included. Flatten one side first, then flip the slab, and flatten the second side against the true face (Side 1, flip, Side 2)." +
    (surfSlabPoints.length ? " (" + surfSlabPoints.length + " of 6 heights already captured.)" : "") + "<br>" +
    "Which side: <select id='surfStage2SlabSide' onchange='surfStage2SlabSide(this.value)'>" +
    "<option value='1'" + (side == "1" ? " selected" : "") + ">Side 1 - flatten first face</option>" +
    "<option value='2'" + (side == "2" ? " selected" : "") + ">Side 2 - flipped, finish to height</option></select>" +
    (side == "2" ? "<br>Finished height: <input id='surfStage2CupFinish' type='number' style='width:110px;' value='" + $('#surfaceSlabFinish').val() + "' oninput='surfStage2CupFinishTyped()'> " + (surfCurrentUnits == "in" ? "in" : "mm") : "") +
    "<br><button class='button primary' onclick='surfStage2Pick(\"slab\")'>Slab Flattening - capture the six heights</button> " +
    "<button class='button' onclick='surfStage2Build()'>Build the job</button></p>" +
    "<p><b>Flat</b> - a plain surfacing pass over the Width x Length from the first screen.<br>" +
    "<button class='button success' onclick='surfStage2Pick(\"flat\")'>Flat - build the job</button></p>";
  return h;
}'''
text = text[:si] + new_kind + text[ei + 2:]

# ------------------------------------------------ AM2
# The one side dropdown writes BOTH side holders.
rep('''function surfStage2SlabSide(v) {
  $('#surfaceSlabSide').val(v);
  surfFormSaveNow();
}''',
'''function surfStage2SlabSide(v) {
  // SBL (v3.1.16, item 5): ONE side input on the kind
  // screen -- the choice lands in BOTH holders, because
  // the slab generator and the cup generator now read
  // the same fact from the one measuring path.
  $('#surfaceSlabSide').val(v);
  $('#surfaceCupSide').val(v);
  surfFormSaveNow();
  surfStage2Render(); // Side 2 brings the finished-height field with it
}''', 1)

# ------------------------------------------------ AM3
# The kind screen's finish input writes BOTH finish
# holders (it keeps its old id -- it now lives in the
# single measuring section).
rep('''function surfStage2CupFinishTyped() {
  $('#surfaceCupFinished').val($('#surfStage2CupFinish').val());
  surfFormSaveNow();
}''',
'''function surfStage2CupFinishTyped() {
  $('#surfaceCupFinished').val($('#surfStage2CupFinish').val());
  $('#surfaceSlabFinish').val($('#surfStage2CupFinish').val()); // SBL v3.1.16 item 5: one finish input -- both holders read the same height
  surfFormSaveNow();
}''', 1)

# ------------------------------------------------ AM4
# The capture review screen's finish input likewise.
rep('''function surfSlabFinishTyped() {
  var v = $("#surfSlabFinishIn").val();
  $("#surfaceSlabFinish").val(v);
  surfFormSaveNow(); // SBL v3.1.11: the typed finish height syncs into the form -- save it with the rest of the form''',
'''function surfSlabFinishTyped() {
  var v = $("#surfSlabFinishIn").val();
  $("#surfaceSlabFinish").val(v);
  $("#surfaceCupFinished").val(v); // SBL v3.1.16 item 5: one finish input -- the cup holder reads the same height
  surfFormSaveNow(); // SBL v3.1.11: the typed finish height syncs into the form -- save it with the rest of the form''', 1)

# ------------------------------------------------ AM5
# Build: a cupping profile picked on the capture screen
# syncs the captured heights into the cup fields first.
rep('''  surfFormSaveNow();
  createSurfaceGcode();
  surfStage2Close();''',
'''  surfFormSaveNow();
  if ($('#surfaceCupMode').val() == "U" || $('#surfaceCupMode').val() == "n") {
    // SBL (v3.1.16, item 4): a cupping profile picked
    // on the capture screen builds from the six
    // captured heights -- sync them into the cup
    // fields first, so the cup pass math reads
    // exactly what was captured.
    surfSlabSyncCupFromPoints();
  }
  createSurfaceGcode();
  surfStage2Close();''', 1)

# ------------------------------------------------ AM6
# The sync + the profile setter, ahead of
# surfSlabFinishTyped.
rep('function surfSlabFinishTyped() {',
'''function surfSlabSyncCupFromPoints() {
  // SBL (v3.1.16, items 4-5): the merged measuring
  // path. The six captured points ARE the cup grid --
  // the capture layout mirrors the old Cup Setup walk
  // point for point (End 1 edge / middle / edge, End 2
  // edge / middle / edge) -- so a U or n profile build
  // takes its heights from the captures: write them
  // into the cup form fields with the same conversion
  // a Set press used, then persist them through item
  // 1's verified save. Returns the save's verdict.
  if (surfSlabPoints.length != 6) { return false; }
  var ids = ["#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2"];
  for (var i = 0; i < 6; i++) {
    var p = surfSlabPoints[i];
    if (!p) { return false; }
    var disp = surfCurrentUnits == "in" ? surfFmt(p.z / 25.4, 3) : surfFmt(p.z, 3);
    $(ids[i]).val(disp);
  }
  return surfCupSaveHeights();
}

function surfSlabSetProfile(v) {
  // SBL (v3.1.16, item 4): the capture screen's
  // profile selector. 'slab' is no cup -- the
  // surface-aware flattening plan; 'U' / 'n' pick the
  // cupping profile, built by the cup pass math from
  // the same six captured heights.
  $('#surfaceCupMode').val(v);
  surfFormSaveNow();
  if (v == "U" || v == "n") { surfSlabSyncCupFromPoints(); }
  surfSlabRender();
}

function surfSlabFinishTyped() {''', 1)

# ------------------------------------------------ AM7
# The capture render: profile selector in the middle
# of the capture + review screens, a cup-aware plan
# line, and the NOT SAVED banner also honours the cup
# save flag (a failed profile sync must say so here).
fn_start = text.find('function surfSlabRender() {')
fn_end = text.find('\n}\n', fn_start)
if fn_start < 0 or fn_end < 0:
    print('FAIL: surfSlabRender slice not found')
    sys.exit(1)
seg = text[fn_start:fn_end]

def rep_seg(old, new, count):
    global seg
    n = seg.count(old)
    if n != count:
        print(f'FAIL(seg): expected {count} of {old[:70]!r}, found {n}')
        sys.exit(1)
    seg = seg.replace(old, new)

rep_seg('''  var side2 = $("#surfaceSlabSide").val() == "2";''',
'''  var side2 = $("#surfaceSlabSide").val() == "2";
  var surfProf = $('#surfaceCupMode').val();
  if (surfProf != "U" && surfProf != "n") { surfProf = "slab"; }
  // SBL (v3.1.16, item 4): the profile selector sits
  // in the middle of the capture screen -- Dennis,
  // over this very screen: "Maybe put U or n cupping
  // in the middle here." 'slab' is the no-cup profile.
  var surfProfRow = "<p style='text-align:center;'><b>Slab profile:</b> <select id='surfSlabProfileSel' onchange='surfSlabSetProfile(this.value)'>" +
    "<option value='slab'" + (surfProf == "slab" ? " selected" : "") + ">No cup - flat profile</option>" +
    "<option value='U'" + (surfProf == "U" ? " selected" : "") + ">Cupped - U (low middle)</option>" +
    "<option value='n'" + (surfProf == "n" ? " selected" : "") + ">Cupped - n (high middle)</option></select></p>";
  var surfPlanHtml = (surfProf == "slab") ? surfSlabPlanHtml() : "<p><b>Cupped profile " + surfProf + "</b> - Build runs the un-cupping passes from these six heights: the cupping plan, the same pass math the old Cup Setup produced. The flat-profile plan does not apply to a cupped build.</p>";''', 1)

rep_seg('(typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed)',
        '((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) || (typeof surfCupSaveFailed != "undefined" && surfCupSaveFailed))', 3)

rep_seg('''    "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
    "<div style='flex:1 1 300px; min-width:260px;'>" +
    "<center>" + surfSlabSvgPoints() + "</center>" +''',
'''    surfProfRow +
    "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
    "<div style='flex:1 1 300px; min-width:260px;'>" +
    "<center>" + surfSlabSvgPoints() + "</center>" +''', 1)

rep_seg('''      "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      "<p>Every number below is editable''',
'''      surfProfRow +
      "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      "<p>Every number below is editable''', 1)

rep_seg('''    "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfSlabPlanHtml() + "</div>" +
    "</div>" +
    "<div style='flex:0 1 340px; min-width:260px;'>" +''',
'''    "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfPlanHtml + "</div>" +
    "</div>" +
    "<div style='flex:0 1 340px; min-width:260px;'>" +''', 1)

rep_seg('''      "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfSlabPlanHtml() + "</div>" +
      "</div>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      sideBlock +''',
'''      "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfPlanHtml + "</div>" +
      "</div>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      sideBlock +''', 1)

text = text[:fn_start] + seg + text[fn_end:]

p.write_text(text, encoding='utf-8')
print('PATCH-V3116-AMEND-OK')
