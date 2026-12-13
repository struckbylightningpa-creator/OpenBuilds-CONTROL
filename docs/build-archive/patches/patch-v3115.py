import hashlib, pathlib, shutil, sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = pathlib.Path('/home/hatch/workspace/openbuilds')
src = root / 'src'

def copy(a, b):
    shutil.copyfile(a, b)
    print('copied', a, '->', b)

# v3.1.15 (Dec 12 2026) -- ONE fix, from Dennis at the
# machine on the live v3.1.14 (22:09 EST, screenshot):
# he clicked Cupped - n and Cup Setup OPENED correctly
# at Point 1 of 6 -- the v3.1.14 dead-n fix verified
# live -- but the measure dialogue's six points are a
# read-only list whose heights can ONLY be set by
# jogging the bit to a touch and pressing Set. His
# order, verbatim: "need an input field in case of
# crash for each of the 6 points."
#
# THE FIX: every row of the measure dialogue's points
# list now carries an editable numeric height box,
# pre-filled with the point's recorded height (the same
# wizard-form field Set writes). Typing a height and
# leaving the box records it through the new
# surfMeasureTypeHeight -- down the EXACT path Set
# uses: the same form field, the same surfFmt format,
# the same surfCupSaveHeights() persistence -- so a
# typed height is indistinguishable from a touched one
# in the plan, the saved state and the finish flow.
# This is crash-recovery parity: the Slab capture
# dialogue has had typed entry since v3.1.8 precisely
# so a crash cannot take the session (re-type the six
# points from your notes and the plan rebuilds); Cup
# Setup gets the same. Typing never moves the machine
# and never advances the step -- it records the point
# whose box was typed in, any row, any order. All six
# boxes ride the rows the dialogue already renders, so
# all six are visible without scrolling (the v3.1.14
# no-scroll treatment stands). Nothing else changes:
# the walk-to / Set flow, the jog pad, the STOP and
# generation are untouched -- flat / cup / slab G-code
# stays byte-identical to v3.1.14 for identical inputs
# (harness section BB proves typed == Set).
#
# New sources: surfacing-v30.js / main-v32.js /
# app-index-v48.html / package-v3.1.15.json. main is
# the build label only; app-index is stamps only;
# index-v30.js is unchanged and NOT in this deploy.
# Full spec: feature-backlog.md, v3.1.15.
copy(src/'surfacing-v29.js', src/'surfacing-v30.js')
copy(src/'main-v31.js', src/'main-v32.js')
copy(root/'app-index-v47.html', root/'app-index-v48.html')
copy(src/'package-v3.1.14.json', src/'package-v3.1.15.json')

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
# THE FIX -- editable height boxes on the measure rows,
# and the typed-entry recorder beside surfMeasureRecord.
# =====================================================================

ROWS_OLD = '''function surfMeasureRows() {
  var rows = "";
  for (var i = 0; i < surfMeasurePoints.length; i++) {
    var v = $(surfMeasurePoints[i].field).val();
    var cur = surfMeasureStep == i;
    rows += (cur ? "<b>&#9654; " : "&nbsp;&nbsp;&nbsp;") + surfMeasurePoints[i].label + ": <b>" + (v === "" || v === undefined ? "-" : v) + "</b>" + (cur ? "</b>" : "") + "<br>";
  }
  return rows;
}'''

ROWS_NEW = '''function surfMeasureRows() {
  // SBL (v3.1.15): every row carries an editable height
  // box beside the point's name -- the crash-recovery
  // entry Dennis ordered (Dec 12 2026, 22:09 EST: "need
  // an input field in case of crash for each of the 6
  // points"). The box pre-fills with the point's recorded
  // height -- the same wizard-form field Set writes --
  // and typing a height into it records through
  // surfMeasureTypeHeight, down the very path Set uses.
  // The rows ride both measure screens (capture and
  // all-six-recorded), so all six boxes are always on
  // screen together, no scrolling (v3.1.14 treatment).
  var unit = surfCurrentUnits == "in" ? "in" : "mm";
  var rows = "";
  for (var i = 0; i < surfMeasurePoints.length; i++) {
    var v = $(surfMeasurePoints[i].field).val();
    var cur = surfMeasureStep == i;
    rows += (cur ? "<b>&#9654; " : "&nbsp;&nbsp;&nbsp;") + surfMeasurePoints[i].label + ": " +
      "<input id='surfMeasureIn" + i + "' type='number' style='width:96px;' value='" + (v === "" || v === undefined ? "" : v) + "' onchange='surfMeasureTypeHeight(" + i + ")'> " + unit + "<br>";
  }
  return rows;
}'''

TYPEHEIGHT_FN = '''
function surfMeasureTypeHeight(i) {
  // SBL (v3.1.15, Dec 12 2026): TYPE A HEIGHT INSTEAD OF
  // TOUCHING IT -- Dennis, live on v3.1.14 with Cup Setup
  // open (22:09 EST): "need an input field in case of
  // crash for each of the 6 points." The Slab capture
  // dialogue has had typed entry since v3.1.8 precisely
  // so a crash cannot take the session -- he re-types
  // the six points from his notes and the plan rebuilds.
  // Cup Setup's six heights could only be Set from a
  // live readout; this closes that gap. The typed value
  // lands EXACTLY where Set lands: the same wizard-form
  // field, formatted by the same surfFmt, persisted by
  // the same surfCupSaveHeights() call -- so downstream
  // (the plan math, the saved state, the finish flow) a
  // typed height is indistinguishable from a touched
  // one. Typing never moves the machine and never
  // advances the step: it records the point whose box
  // was typed in, whichever row that is, so after a
  // crash all six can be re-typed from notes in any
  // order, right where they sit.
  var p = surfMeasurePoints[i];
  if (!p) { return; }
  var el = document.getElementById("surfMeasureIn" + i);
  var v = el ? parseFloat(el.value) : NaN;
  var unitWord = surfCurrentUnits == "in" ? " in" : " mm";
  if (!isFinite(v)) {
    surfMeasureRender();
    surfMeasureMsg("That box needs a number -- the height of " + p.label + ", in" + unitWord + ", measured up from the wasteboard. Nothing was recorded.");
    return;
  }
  var disp = surfFmt(v, 3);
  $(p.field).val(disp);
  surfCupSaveHeights(); // SBL v3.1.8's write, the same one Set makes: the height persists at once
  var mm = surfCurrentUnits == "in" ? v * 25.4 : v;
  var warn = mm <= 0.05 ? " <b class='fg-red'>That height is ~0 -- is it measured up from the WASTEBOARD?</b>" : "";
  surfMeasureMsg("Typed " + p.label + " = " + disp + unitWord + " -- recorded, exactly as if you had touched it and pressed Set." + warn);
}
'''

patch(src/'surfacing-v30.js', [
    # the rows gain their input boxes.
    (ROWS_OLD, ROWS_NEW, 1),
    # the recorder lands right after surfMeasureRecord.
    ('''  } else {
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn);
  }
}''',
     '''  } else {
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn);
  }
}''' + TYPEHEIGHT_FN, 1),
    # the capture screen says typing is an option, in
    # the intro line and the footnote.
    ('''    "<p>The carriage moves to the point by itself. Jog Z down until the bit just touches the slab, then hit <b>Set</b>.</p>" +''',
     '''    "<p>The carriage moves to the point by itself. Jog Z down until the bit just touches the slab, then hit <b>Set</b> -- or type the height into the point's box instead.</p>" +''', 1),
    ('''    "<p><small>Heights are in " + unit + ", pulled from the machine readout. Z is zeroed off the wasteboard.</small></p>"''',
     '''    "<p><small>Heights are in " + unit + ": <b>Set</b> pulls the height from the machine readout, or type one into a point's box -- after a crash, type all six back from your notes and the plan rebuilds. Z is zeroed off the wasteboard.</small></p>"''', 1),
])

# =====================================================================
# main-v32.js -- build label only.
# =====================================================================

patch(src/'main-v32.js', [
    ('var SBL_BUILD_LABEL = "Struck By Lightning v3.1.14";',
     'var SBL_BUILD_LABEL = "Struck By Lightning v3.1.15";', 1),
])

# =====================================================================
# app-index-v48.html -- stamps only.
# =====================================================================

patch(root/'app-index-v48.html', [
    ('      <!-- SBL (app-index-v47, v3.1.14, Dec 12 2026): the lightning\n           flash overlay. main-v31 fires it at the exact moment',
     '      <!-- SBL (app-index-v48, v3.1.15, Dec 12 2026): the lightning\n           flash overlay. main-v32 fires it at the exact moment', 1),
    ('title="Struck By Lightning build v3.1.14 - based on OpenBuilds CONTROL v1.0.390"',
     'title="Struck By Lightning build v3.1.15 - based on OpenBuilds CONTROL v1.0.390"', 1),
    ('<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.14</span>',
     '<span class="title" id="windowtitle" style="padding-left: 10px;">Struck By Lightning v3.1.15</span>', 1),
    ('        <!-- SBL (app-index-v47, v3.1.14, Dec 12 2026): the startup',
     '        <!-- SBL (app-index-v48, v3.1.15, Dec 12 2026): the startup', 1),
    ('      <!-- SBL (app-index-v47, v3.1.14, Dec 12 2026): the Buy Me a',
     '      <!-- SBL (app-index-v48, v3.1.15, Dec 12 2026): the Buy Me a', 1),
])

# =====================================================================
# package-v3.1.15.json -- version stamp
# =====================================================================

patch(src/'package-v3.1.15.json', [
    ('  "version": "3.1.14",', '  "version": "3.1.15",', 1),
])

for f in ('surfacing-v30.js', 'main-v32.js', 'package-v3.1.15.json'):
    data = (src/f).read_bytes()
    print(f, len(data), hashlib.sha256(data).hexdigest())
data = (root/'app-index-v48.html').read_bytes()
print('app-index-v48.html', len(data), hashlib.sha256(data).hexdigest())
print('PATCH-V3115-OK')
