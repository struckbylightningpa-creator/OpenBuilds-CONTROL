// surfacing-v48.js - SBL Mission Control v3.6.0 (Dec 15 2026).
// SBL (v3.5.10, EXTENDED the same evening): NO LIFT
// ANYWHERE ON A SURFACING PASS (Dennis's ruling,
// Dec 14 2026 17:22 EST: "Extend it - no lift
// anywhere on a surfacing pass" -- his principle
// from the test videos: on a surfacing pass there
// is nothing to clear, so the Z never retracts
// mid-pass). In createSlabFlattenGcode a SURFACING
// job (Side 1) now runs EVERY stretch-to-stretch
// move at the pass depth -- sequential step-overs,
// gaps within a line over the hollow, long
// repositions and skipped lines alike, the 12.7mm
// threshold no longer applying -- and the passes
// chain at depth too: a non-final pass ends with
// no lift, the next pass travels at the finished
// pass's depth to its first stretch and plunges
// the single step down. Kept exactly: the
// job-start approach at safe height, the lift
// clear after the final pass, and the framing
// pass. SIDE 2 (dimensioning) is untouched: it
// keeps the narrow v3.5.10 rule below (sequential
// step-overs of 12.7mm or less at depth, lifts
// everywhere else) -- Dennis's ruling named
// surfacing only. The cut geometry of every job
// is unchanged; harness section BX proves it
// against v45 for both sides.
// surfacing-v46.js - SBL Mission Control v3.5.10 (Dec 14 2026).
// SBL (v3.5.10): NO LIFT AT A SEQUENTIAL STEP-OVER
// (Dennis's rulings from his live Slab Flattening
// Wizard test, Dec 14 2026 16:47-16:49 EST: "Z
// shouldn't react at every step over. It adds 4
// seconds per line" -- the fix is his: stay at
// depth, and "Only sequential lines"; "If XY need
// changing over .5 inch, the safe retractable rapid
// move"). In createSlabFlattenGcode each pass is now
// flattened into a stretch list before a word of
// G-code is written, so every transition can be
// classified. When a stretch is the LAST of its
// raster line and the next stretch is the FIRST of
// the immediately following line, and the XY change
// from this stretch's end to the next stretch's
// start measures 0.5in (12.7mm) or less in machine
// coordinates, the transition is ONE G1 at the pass
// depth straight to the next stretch's start -- no
// lift to safe height, no rapid, no plunge. Past
// 0.5in the transition keeps the safe-height travel
// exactly as before. Everything else is untouched:
// the pass still opens at safe height, gaps WITHIN
// a line still lift (never a cutting sweep over the
// hollow), a jump to a line that is not the next one
// still lifts, the pass still ends on the lift after
// its final stretch, the framing pass is unchanged,
// and the serpentine (fwd flips per stretch) is
// exactly as it was -- the cut geometry of every job
// is unchanged; only the travel between sequential
// lines changed (harness section BX proves it).
// surfacing-v45.js - SBL Mission Control v3.5.9 (Dec 14 2026).
// SBL (v3.5.9): the Dimension Wizard's MAX-RECTANGLE
// COUNTER-OFFER (Dennis's rulings, Dec 14 2026
// ~03:29-03:38 EST). When the squared frame cannot
// seat the size asked for -- a blank whose corner 1
// runs acute (the 82-degree sketch) refuses every
// anchored ask -- the wizard no longer refuses bare:
// it computes the LARGEST true rectangle the
// measured quadrilateral gives in the squared frame
// (surfSlabMaxRect, fully general over arbitrary
// measured quads, corner 1 the focal point of the
// sizing) and offers it in the wizard's refusal
// voice: the max rectangular piece you can get from
// this blank is X by Y. Taking the offer runs the
// job at that size with the rectangle's own corner 1
// as the new true 0,0, re-anchored and stored
// through the existing 0,0 chain. Plain flattening,
// every ask that fits anchored, manual Set and the
// Probe behavior are unchanged -- the jobs are
// byte-identical to v3.5.8 (harness section BW).
// surfacing-v44.js - SBL Mission Control v3.5.8 (Dec 14 2026).
// SBL (v3.5.8): the Dimension Wizard's AUTO-SQUARING
// plus the FINAL DIMENSIONS (Dennis's rulings, Dec 14
// 2026 ~03:09-03:10 EST). (1) Squaring: when the
// captured corners show the slab skewed, the
// dimension-to frame is squared to a TRUE RECTANGLE
// -- corner 1 stays the anchor, the front edge
// (corner 1 -> corner 4) is the reference line, the
// side axis is that edge's own perpendicular, so
// opposite sides come out parallel and every corner
// a right angle; width and length reported are the
// rectangle's side lengths, and the fit is still
// judged against the real measured quad -- a
// rectangle that pokes off the wood refuses, with
// the counter-offer, exactly as before. (2) The
// raster: when the front edge does not run along the
// machine's X, the slab job is generated in the
// front edge's own frame and every emitted
// coordinate rotated back into machine space, so
// the passes run parallel to the front edge; Z
// handling is untouched. (3) Final dimensions: the
// review's dimension-to row takes a finished
// thickness beside the width and depth -- Side 1
// planes to exactly that thickness, and a thickness
// above the slab's lowest measured point refuses
// out loud and builds nothing. A slab already square
// and axis-aligned takes every path exactly as
// v3.5.7 did -- the jobs are byte-identical (harness
// section BV). Manual Set and the v3.5.7 Probe
// behavior are unchanged.
// surfacing-v43.js - SBL Mission Control v3.5.7 (Dec 14 2026).
// v3.5.7: PROBE-DRIVEN CAPTURE (Dennis's idea, dictated Dec 14 2026 ~02:04-02:05 EST; build-ahead approved ~02:05 EST, staged only). Foil tape on the slab's edges + the probe clip on the bit turns every capture point into an electrical touch: each of the fourteen readings in the per-box panel gains a Probe button beside its Set -- jog near the point, press Probe, and the machine makes the final approach itself (a bounded G38.2, 10 mm at 25 mm/min, in the reading's own direction off the locked corner map) and the reading lands from GRBL's own [PRB:] report, converted into the work frame and written through the very stores a Set writes. Guards, all refusing out loud and capturing nothing: the touch test before a session's first probe (the program must SEE the pin trigger), an already-triggered pin, and a no-contact move; the panel states the spindle stays OFF. Manual Set, the corner map, the loop and all cutting math are byte-untouched.
// surfacing-v42.js - SBL Mission Control v3.5.6 (Dec 13 2026).
// v3.5.6: THE TWO RULED VIDEO ITEMS (2026-12-13_17-37-50, ruled ~18:53-18:54 EST). (a) Capture-screen placement: the corner set boxes now sit AT their corners of the drawing and track the dialog on resize -- the overlay wrapper is locked to the drawing's own box (max-width:680px, centred) instead of spanning the dialog, every anchor is recomputed from the drawing geometry, the back Y boxes hang above the back edge so they can never cover the back X labels (the Y2 overlap), and the Z entry rides 24 units clear of the active circle (never over Z1). (b) The Width / Length boxes are REMOVED from the first screen: the six captured points determine the size -- the layout is a pure schematic grid, corner targets derive from captured state only, a height Set with no target lands at the machine's live position, and the flat/cup extents derive from the captured points' datum frame (no captured set, no size: the build refuses and says why). The slab generator and all cutting math are byte-untouched.
// surfacing-v41.js - SBL Mission Control v3.5.5 (Dec 13 2026).
// v3.5.5: EVERY reading box gets its own Set (Dennis, Dec 13 2026 ~17:51 EST) -- the marked per-box Set block before surfSlabLoopPanelHtml; the walk's Set also refuses while the startup lock is on. Plus the video fixes (session video 2026-12-13_17-37-50): the two diagram builders' no-layout fallback now mirrors the end-B flip, so Z4/Z6 never draw swapped when Width/Length are blank; the circle-Z button and its message say Set (was Add); the review grid's columns name each point's own readings (X1 - Y1 - Z1). Corner spec and all cutting math are untouched.
var surfacingWizardTemplate = `
    <form>
      <p id="surfStage1Msg" class="fg-cyan"></p>
      <div class="row mb-2">
        <div class="cell-sm-7">
          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Units</label>
            <div class="cell-sm-6">
              <select id="surfaceUnits" data-role="input" data-clear-button="false" onchange="surfUnitsChanged()">
                <option value="mm" selected>Millimeters</option>
                <option value="in">Inches</option>
              </select>
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6" id="surfDiameterLabel">Surfacing Bit Diameter (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceDiameter" type="number" step="any" data-role="input" data-clear-button="false" value="22" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Stepover</label>
            <div class="cell-sm-6">
              <input id="surfaceStepover" type="number" step="any" data-role="input" data-append="%" data-clear-button="false" value="40" data-editable="true">
            </div>
          </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Feedrate (<span class="surf-feed-unit">mm/min</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceFeedrate" type="number" step="any" maxlength="5" data-role="input" data-clear-button="false" value="800" data-editable="true"
                oninput="javascript: if (this.value.length > this.maxLength) this.value = this.value.slice(0, this.maxLength); surfFeedTouched = true;">
            </div>
          </div>

          <div class="row mb-2 pb-2  border-bottom bd-gray">
            <label class="cell-sm-6">Spindle RPM</label>
            <div class="cell-sm-6">
              <input id="surfaceRPM" type="number" step="any" data-role="input" data-append="RPM" data-clear-button="false" value="1000" data-editable="true">
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6">Tool Setup<br> <small class="dark">Pick a bit and a wood - your tool setup sets Feedrate, RPM and Bit Diameter for your machine</small></label>
            <div class="cell-sm-6">
              <select id="surfLibBit" onchange="surfFeedTouched = false;"></select>
              <select id="surfLibWood" style="margin-top:4px;" onchange="surfFeedTouched = false;"></select>
              <select id="surfLibFlutes" style="margin-top:4px;" onchange="surfFeedTouched = false; surfLibAsk();"></select>
              <button type="button" class="button primary small" style="margin-top:4px;" onclick="surfLibAsk()">Use my tool setup</button>
              <div id="surfLibAnswer" style="margin-top:4px;"></div>
            </div>
          </div>
          <!-- SBL (v3.5.6, Dec 13 2026): the Width and
               Length boxes are REMOVED -- Dennis's ruling on
               the 17-37-50 video ("that'll determine our
               width and length... So that's going to be
               removed"): the six captured points measure
               the slab, and every size in this wizard now
               derives from them. There is deliberately NO
               hidden holder for the old fields: a size
               nobody measured must never size a cut. The
               saved-state plumbing tolerates their absence
               (its writers skip missing values). -->

          <div class="row mb-2 pb-2 border-bottom bd-gray">
           <label class="cell-sm-6">Grain Direction</label>
           <div class="cell-sm-6">
             <select id="surfaceDirection" data-role="input" data-clear-button="false">
               <option value="X" selected>Along X-Axis</option>
               <option value="Y">Along Y-Axis</option>
             </select>
           </div>
         </div>

          <div class="row mb-2">
            <label class="cell-sm-6">Cut Depth per Pass (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceDepth" type="number" step="any" data-role="input" data-clear-button="false" value="2" data-editable="true" onchange="surfSlabSummaryUpdate()">
            </div>
          </div>

          <div class="row mb-2 pb-2 border-bottom bd-gray">
            <label class="cell-sm-6  mb-2">Final Cut Depth (<span class="surf-len-unit">mm</span>)</label>
            <div class="cell-sm-6">
              <input id="surfaceFinalDepth" type="number" step="any" data-role="input" data-clear-button="false" value="2" data-editable="true">
            </div>
          </div>

          <!-- SBL (v3.1.13, Dec 12 2026): Stage 1 shows ONLY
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
            <input type="hidden" id="surfaceSlabTargetX" value="0">
            <input type="hidden" id="surfaceSlabTargetY" value="0">
            <input type="hidden" id="surfaceSlabFinalDepth" value="0">
            <input type="hidden" id="surfaceSlabOriginX" value="0">
            <input type="hidden" id="surfaceSlabOriginY" value="0">
            <input type="hidden" id="surfaceCoolant" value="enabled">
            <input type="hidden" id="surfaceFraming" value="enabled">
            <div id="surfaceSlabSummaryRow" style="display:none;"><div id="surfaceSlabSummary"></div></div>
          </div>

        </div>
        <div class="cell-sm-5">
          <small class="dark" id="surfTramNote">NB: make sure your spindle is 100% perpendicular (trammed) to your bed, before running a Surfacing operation. Incorrectly trammed spindles will cause uneven machining of the surface, leading to pitting and
            uneven surface finish
          </small>
          <hr>

          <small class="dark" id="surfProceedNote">Fill in the tool and the cut, then press <b>Proceed</b>. The next screen makes sure Z is zeroed off the wasteboard first, then asks what kind of slab you are working with - flat, cupped, or a slab to flatten - and walks that job from there.</small>
          <hr>

          <small class="dark" id="surfExplainer">You can use the Surfacing / Flattening Wizard to
            <ul class="dark">
              <li>Prepare / flatten your spoilboard</li>
              <li>Level off stock</li>
            </ul></small>
          <hr>
          <center>
            <div id="surfDiagramFlat"><!-- SBL v3.5.4 intro diagram BEGIN --><svg viewBox='0 0 520 300' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'><polygon data-part='face-front' points='110,210 370,210 370,228 110,228' fill='#d9d9d9' stroke='#333333'/><polygon data-part='face-right' points='370,210 430,110 430,128 370,228' fill='#bfbfbf' stroke='#333333'/><polygon data-part='slab-top' points='110,210 370,210 430,110 170,110' fill='#ffffff' stroke='#333333'/><polygon data-part='raster-frame' points='130,198 356,198 408,122 186,122' fill='none' stroke='#d40000' stroke-opacity='0.5'/><g stroke='#d40000' stroke-width='2'><line x1='139' y1='185' x2='365' y2='185'/><line x1='149' y1='173' x2='373' y2='173'/><line x1='158' y1='160' x2='382' y2='160'/><line x1='167' y1='147' x2='391' y2='147'/><line x1='177' y1='135' x2='399' y2='135'/></g><rect data-part='bit-shank' x='263' y='116' width='14' height='26' fill='#c0c0c0' stroke='#666666'/><circle data-part='bit-body' cx='270' cy='150' r='14' fill='#b8860b' stroke='#7a5518'/><circle cx='270' cy='150' r='5' fill='#8a8a8a'/><text data-part='text-bit' x='118' y='42' font-family='sans-serif' font-size='15' fill='#222222'>Bit Diameter</text><line data-part='leader-bit' x1='238' y1='40' x2='274' y2='120' stroke='#222222' stroke-width='1'/><text data-part='text-fcd' x='8' y='94' font-family='sans-serif' font-size='15' fill='#222222'>Final Cut Depth</text><line data-part='leader-fcd' x1='128' y1='92' x2='140' y2='160' stroke='#222222' stroke-width='1'/><text data-part='text-dpp' x='8' y='134' font-family='sans-serif' font-size='15' fill='#222222'>Depth per Pass</text><line data-part='leader-dpp' x1='122' y1='132' x2='152' y2='168' stroke='#222222' stroke-width='1'/><line data-part='ext-width-l' x1='110' y1='232' x2='110' y2='258' stroke='#8a8a8a' stroke-width='1'/><line data-part='ext-width-r' x1='370' y1='232' x2='370' y2='258' stroke='#8a8a8a' stroke-width='1'/><line data-part='dim-width' x1='110' y1='254' x2='370' y2='254' stroke='#222222' stroke-width='1.2'/><polygon data-part='dim-width-arrow' points='370,254 359,250 359,258' fill='#222222'/><text data-part='text-width' x='148' y='284' font-family='sans-serif' font-size='15' fill='#222222'>Width</text><line data-part='leader-width' x1='196' y1='276' x2='228' y2='256' stroke='#222222' stroke-width='1'/><line data-part='ext-length-l' x1='374' y1='212' x2='398' y2='214' stroke='#8a8a8a' stroke-width='1'/><line data-part='ext-length-r' x1='434' y1='112' x2='458' y2='114' stroke='#8a8a8a' stroke-width='1'/><line data-part='dim-length' x1='394' y1='216' x2='454' y2='116' stroke='#222222' stroke-width='1.2'/><polygon data-part='dim-length-arrow' points='454,116 445,122 452,127' fill='#222222'/><text data-part='text-length' x='452' y='170' font-family='sans-serif' font-size='15' fill='#222222'>Length</text><line data-part='leader-length' x1='448' y1='162' x2='430' y2='156' stroke='#222222' stroke-width='1'/><text data-part='text-000' x='428' y='266' font-family='sans-serif' font-size='15' fill='#222222'>0,0,0</text><line data-part='leader-000' x1='424' y1='258' x2='370' y2='210' stroke='#222222' stroke-width='1.2'/><circle data-part='origin-dot' cx='370' cy='210' r='3.5' fill='#d40000'/></svg><!-- SBL v3.5.4 intro diagram END --></div>
          </center>
        </div>
      </div>
    </form>`

var surfCurrentUnits = "mm";
var surfLengthFields = ["#surfaceDiameter", "#surfaceX", "#surfaceY", "#surfaceDepth", "#surfaceFinalDepth", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2", "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished", "#surfaceSlabFinish", "#surfaceSlabTargetX", "#surfaceSlabTargetY", "#surfaceSlabFinalDepth", "#surfaceSlabOriginX", "#surfaceSlabOriginY"];

function surfFmt(v, dec) {
  var s = v.toFixed(dec);
  if (s.indexOf(".") > -1) {
    s = s.replace(/0+$/, "").replace(/\.$/, "");
  }
  return (s === "" || s === "-") ? "0" : s;
}

function surfSetUnitLabels() {
  var len = surfCurrentUnits == "in" ? "in" : "mm";
  var feed = surfCurrentUnits == "in" ? "in/min" : "mm/min";
  $(".surf-len-unit").text(len);
  $(".surf-feed-unit").text(feed);
}

// SBL (v3.6.0 amend 13): the full-precision value
// behind each converted field's rounded display,
// keyed by field selector, in the units the display
// currently shows -- see surfUnitsChanged (audit
// B-N2). Emptied by populateSurfaceToolForm on every
// open, before its inches-on-open conversion.
var surfUnitCarry = {};

function surfUnitsChanged() {
  // SBL (v3.6.0 amend 13): the carry stands declared
  // beside this function; create it on the spot if a
  // caller ever arrives without it, so a conversion
  // can never throw for its absence.
  if (typeof surfUnitCarry != "object" || surfUnitCarry === null) { surfUnitCarry = {}; }
  var newUnits = $("#surfaceUnits").val();
  if (newUnits == surfCurrentUnits) {
    return;
  }
  var factor = newUnits == "in" ? (1 / 25.4) : 25.4;
  var fields = surfLengthFields.concat(["#surfaceFeedrate"]);
  for (var i = 0; i < fields.length; i++) {
    var dec = fields[i] == "#surfaceFeedrate" ? 2 : 3;
    var shown = $(fields[i]).val();
    var v = parseFloat(shown);
    if (isFinite(v)) {
      // SBL (v3.6.0 amend 13): the FULL-PRECISION
      // value rides behind the rounded display (audit
      // B-N2). A conversion writes the display at 3
      // places (2 for the feedrate) -- 22 mm showed as
      // 0.866 in, and converting THAT back gave
      // 21.996 mm; 800 mm/min came back 800.1. The
      // unrounded product is kept per field instead:
      // when the box still shows exactly what the
      // last conversion wrote, the kept value is the
      // source, so a round trip lands back on the
      // number the operator typed. A box the operator
      // has typed over reads as typed -- the typed
      // text is its own full precision. Display only:
      // the store and the generators read the same
      // displayed strings they always read; only the
      // conversion's source is no longer rounded.
      var carry = surfUnitCarry[fields[i]];
      var src = (typeof carry == "number" && isFinite(carry) && surfFmt(carry, dec) == shown) ? carry : v;
      var full = src * factor;
      surfUnitCarry[fields[i]] = full;
      $(fields[i]).val(surfFmt(full, dec));
    } else {
      delete surfUnitCarry[fields[i]];
    }
  }
  surfCurrentUnits = newUnits;
  surfSetUnitLabels();
  if ($("#surfaceCupMode").val() == "slab") {
    surfSlabSummaryUpdate();
  }
}

function surfCupModeChanged() {
  var surfMode = $("#surfaceCupMode").val();
  var cup = surfMode == "U" || surfMode == "n";
  var slab = surfMode == "slab";
  $("#surfaceCupSide, #surfaceCupE1S1, #surfaceCupE1M, #surfaceCupE1S2, #surfaceCupE2S1, #surfaceCupE2M, #surfaceCupE2S2").prop("disabled", !cup);
  $("#surfaceCupFinished").prop("disabled", !(cup && $("#surfaceCupSide").val() == "2"));
  // In cup mode the depth fields do not apply (Dennis, Dec 7 2026):
  // passes step down by the cup depth and the last pass lands on the
  // target height (Side 1: the low point; Side 2: the finished height).
  // In slab mode (Dennis, Dec 12 2026) Cut Depth per Pass DOES
  // apply - it is the stepdown the automatic pass calculation
  // uses - while Final Cut Depth is set by the lowest captured
  // point (Side 1) or the finish height (Side 2) instead.
  $("#surfaceDepth").prop("disabled", cup);
  $("#surfaceFinalDepth").prop("disabled", cup || slab);
  $("#surfaceSlabSide").prop("disabled", !slab);
  $("#surfaceSlabFinish").prop("disabled", !(slab && $("#surfaceSlabSide").val() == "2"));
  $("#surfDiagramFlat").toggle(surfMode == "flat" || slab);
  $("#surfDiagramU").toggle(surfMode == "U");
  $("#surfDiagramN").toggle(surfMode == "n");
  $("#surfaceSlabSummaryRow").toggle(slab);
  if (slab) {
    surfSlabSummaryUpdate();
  }
}

function populateSurfaceToolForm() {
  $("#gcode").empty();

  Metro.dialog.create({
    // SBL (v3.6.0 amend, Dec 15 2026): Stage 1 carries
    // the title of the tool that OPENED it -- the same
    // surfToolMode ternary the later stages already use.
    // Entered from the Dimension Wizard button, the
    // first screen is the Dimension Wizard's from the
    // start; from the Flattener it stays as it was.
    // Separate tools, separate titles (Dennis's rule).
    title: (typeof surfToolMode != "undefined" && surfToolMode == "dimensioning") ? "<i class='fas fa-ruler'></i> Dimension Wizard" : "<i class='fas fa-exchange-alt'></i> Surfacing / Flattening Wizard",
    content: '<div style="max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;">' + surfacingWizardTemplate + '</div>', 
    toTop: true,
    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',
    actions: [{
        caption: "Cancel",
        cls: "js-dialog-close",
        onclick: function() {
          //
        }
      },
      {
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
      }
      // {
      //   caption: "Cancel",
      //   cls: "js-dialog-close",
      //   onclick: function() {
      //     // do nothing
      //   }
      // }
    ]
  });

  // SBL (v3.6.0 amend 8): the shared form's bit label
  // names the tool that opened it, on the same
  // surfToolMode as the title above (audit B-N4) --
  // Dimensioning Bit Diameter in the Dimension
  // Wizard, Surfacing Bit Diameter in the Flattener.
  // The unit span is rebuilt with the label, and
  // surfSetUnitLabels keeps it current from here.
  var surfDiaLabelEl = $("#surfDiameterLabel");
  if (surfDiaLabelEl && typeof surfDiaLabelEl.html == "function") {
    surfDiaLabelEl.html(((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning") ? "Dimensioning" : "Surfacing") + " Bit Diameter (<span class=\"surf-len-unit\">" + (surfCurrentUnits == "in" ? "in" : "mm") + "</span>)");
  }

  // SBL (v3.6.0 amend 10): the shared form's
  // right-hand explainer names the tool that opened
  // it too, on the same surfToolMode (Dennis: "Make
  // the explainer mode-driven too"). In surfacing
  // mode the rewrite writes the template's own
  // words back word for word -- the Flattener's
  // explainer does not change by a character. In
  // dimensioning mode the explainer is
  // Dimensioning's own: the six-point walk fixing
  // the slab's true size and squared frame with
  // corner 1 becoming 0,0, and the Side 2 pass
  // cutting the flipped slab to its finished size
  // and height with the tool and cut set on this
  // very form.
  var surfExplEl = $("#surfExplainer");
  if (surfExplEl && typeof surfExplEl.html == "function") {
    surfExplEl.html((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning")
      ? "You can use the Dimension Wizard to\n            <ul class=\"dark\">\n              <li>Walk the slab's six points and fix its true size and squared frame - corner 1 becomes 0,0</li>\n              <li>Dimension the flipped slab (Side 2) to its finished size and height with the tool and cut set above</li>\n            </ul>"
      : "You can use the Surfacing / Flattening Wizard to\n            <ul class=\"dark\">\n              <li>Prepare / flatten your spoilboard</li>\n              <li>Level off stock</li>\n            </ul>");
  }

  // SBL (v3.6.0 amend 12): the form's last two
  // static right-column texts go mode-driven on the
  // same surfToolMode (Dennis: "Make those two
  // mode-driven too" -- the pair amend 10's sweep
  // flagged). The tramming note is the same spindle
  // advice in both tools -- a trammed spindle
  // matters for the dimensioning cut exactly as for
  // surfacing -- so only the operation it names
  // changes. The Proceed paragraph describes the
  // flow ahead: in the Flattener, the kind screen's
  // flat / cupped / slab-to-flatten kinds; in the
  // Dimension Wizard, the same wasteboard zero gate,
  // then the kind screen's two offers -- capture the
  // six points or Build the job (no Flat) -- and the
  // six-stop walk behind the capture. In surfacing
  // mode both rewrites write the template's own
  // words back, byte for byte, as in amends 8/10.
  var surfTramEl = $("#surfTramNote");
  if (surfTramEl && typeof surfTramEl.html == "function") {
    surfTramEl.html((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning")
      ? "NB: make sure your spindle is 100% perpendicular (trammed) to your bed, before running a Dimensioning operation. Incorrectly trammed spindles will cause uneven machining of the surface, leading to pitting and\n            uneven surface finish\n          "
      : "NB: make sure your spindle is 100% perpendicular (trammed) to your bed, before running a Surfacing operation. Incorrectly trammed spindles will cause uneven machining of the surface, leading to pitting and\n            uneven surface finish\n          ");
  }

  var surfProceedEl = $("#surfProceedNote");
  if (surfProceedEl && typeof surfProceedEl.html == "function") {
    surfProceedEl.html((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning")
      ? "Fill in the tool and the cut, then press <b>Proceed</b>. The next screen makes sure Z is zeroed off the wasteboard first, then offers the capture or the build: pick <b>Dimensioning - capture the six points</b> to walk the slab's six stops - at every stop you set that stop's own X, Y and height - then <b>Build the job</b> dimensions the piece from there."
      : "Fill in the tool and the cut, then press <b>Proceed</b>. The next screen makes sure Z is zeroed off the wasteboard first, then asks what kind of slab you are working with - flat, cupped, or a slab to flatten - and walks that job from there.");
  }

  if (localStorage.getItem("lastSurfacingTool")) {
    var data = JSON.parse(localStorage.getItem("lastSurfacingTool"));
  } else {
    var data = {
      surfaceDiameter: 22,
      surfaceStepover: 40,
      surfaceFeedrate: 800,
      surfaceX: 200,
      surfaceY: 300,
      surfaceDepth: 3,
      surfaceFinalDepth: 3,
      surfaceCoolant: "enabled",
      surfaceFraming: "enabled",
      surfaceRPM: 1000,
      surfaceDirection: "X",
      surfaceCupMode: "flat",
      surfaceCupSide: "1",
      surfaceCupE1S1: 0,
      surfaceCupE1M: 0,
      surfaceCupE1S2: 0,
      surfaceCupE2S1: 0,
      surfaceCupE2M: 0,
      surfaceCupE2S2: 0,
      surfaceCupFinished: 0,
      surfaceSlabSide: "1",
      surfaceSlabFinish: 0,
      surfaceSlabTargetX: 0,
      surfaceSlabTargetY: 0,
      surfaceSlabFinalDepth: 0,
      surfaceSlabOriginX: 0,
      surfaceSlabOriginY: 0,
      surfaceSlabPoints: []
    };
  }
  $("#surfaceDiameter").val(data.surfaceDiameter);
  $("#surfaceStepover").val(data.surfaceStepover);
  $("#surfaceFeedrate").val(data.surfaceFeedrate);
  $("#surfaceX").val(data.surfaceX);
  $("#surfaceY").val(data.surfaceY);
  $("#surfaceDepth").val(data.surfaceDepth);
  if (data.surfaceFinalDepth != undefined) {
    data.surfaceFinalDepth = data.surfaceFinalDepth;
    $("#surfaceFinalDepth").val(data.surfaceFinalDepth);
  } else {
    $("#surfaceFinalDepth").val(data.surfaceDepth);
  }
  if (data.surfaceCoolant != undefined) {
    $('#surfaceCoolant').val(data.surfaceCoolant)
  }
  if (data.surfaceFraming != undefined) {
    $('#surfaceFraming').val(data.surfaceFraming)
  }

  $('#surfaceRPM').val(data.surfaceRPM)
  var $radios = $("input:radio[name=surfaceType]");
  $radios.filter("[value=" + data.surfaceType + "]").prop("checked", true);
  //Metro.dialog.open("#surfacingDialog");

  if (data.surfaceDirection != undefined) {
    $('#surfaceDirection').val(data.surfaceDirection); // Restore surface direction
  }

  if (data.surfaceCupMode != undefined) {
    $('#surfaceCupMode').val(data.surfaceCupMode);
  }
  if (data.surfaceCupSide != undefined) {
    $('#surfaceCupSide').val(data.surfaceCupSide);
  }
  if (data.surfaceCupE1S1 != undefined) { $("#surfaceCupE1S1").val(data.surfaceCupE1S1); }
  if (data.surfaceCupE1M != undefined) { $("#surfaceCupE1M").val(data.surfaceCupE1M); }
  if (data.surfaceCupE1S2 != undefined) { $("#surfaceCupE1S2").val(data.surfaceCupE1S2); }
  if (data.surfaceCupE2S1 != undefined) { $("#surfaceCupE2S1").val(data.surfaceCupE2S1); }
  if (data.surfaceCupE2M != undefined) { $("#surfaceCupE2M").val(data.surfaceCupE2M); }
  if (data.surfaceCupE2S2 != undefined) { $("#surfaceCupE2S2").val(data.surfaceCupE2S2); }
  // SBL (v3.1.16): MIRROR RESTORE -- when the form
  // store's six cup heights are all zero/absent but the
  // verified mirror ('surfCupHeights', written by every
  // verified surfCupSaveHeights) holds heights, the
  // mirror is the surviving copy: restore the fields
  // from it. Canonical mm here, like every value in
  // this block; the display conversion below handles
  // inches as usual.
  try {
    var pmKeys = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
    var pmZero = true;
    for (var pi2 = 0; pi2 < pmKeys.length; pi2++) {
      var pv2 = parseFloat(data[pmKeys[pi2]]);
      if (isFinite(pv2) && Math.abs(pv2) > 1e-12) { pmZero = false; }
    }
    if (pmZero) {
      var pmRaw = localStorage.getItem("surfCupHeights");
      var pmData = pmRaw ? JSON.parse(pmRaw) : null;
      if (pmData && pmData.values) {
        for (var pj2 = 0; pj2 < pmKeys.length; pj2++) {
          var mv2 = parseFloat(pmData.values[pmKeys[pj2]]);
          if (isFinite(mv2) && Math.abs(mv2) > 1e-12) { $("#" + pmKeys[pj2]).val(surfFmt(mv2, 3)); }
        }
      }
    }
  } catch (e) {}
  if (data.surfaceCupFinished != undefined) { $("#surfaceCupFinished").val(data.surfaceCupFinished); }
  if (data.surfaceSlabSide != undefined) { $('#surfaceSlabSide').val(data.surfaceSlabSide); }
  if (data.surfaceSlabFinish != undefined) { $("#surfaceSlabFinish").val(data.surfaceSlabFinish); }
  if (data.surfaceSlabTargetX != undefined) { $("#surfaceSlabTargetX").val(data.surfaceSlabTargetX); }
  if (data.surfaceSlabTargetY != undefined) { $("#surfaceSlabTargetY").val(data.surfaceSlabTargetY); }
  if (data.surfaceSlabFinalDepth != undefined) { $("#surfaceSlabFinalDepth").val(data.surfaceSlabFinalDepth); }
  if (data.surfaceSlabOriginX != undefined) { $("#surfaceSlabOriginX").val(data.surfaceSlabOriginX); }
  if (data.surfaceSlabOriginY != undefined) { $("#surfaceSlabOriginY").val(data.surfaceSlabOriginY); }
  surfSlabPoints = (data.surfaceSlabPoints && data.surfaceSlabPoints.length) ? data.surfaceSlabPoints : [];
  surfSlabLoadPoints(); // SBL v3.1.8: the dedicated capture store (saved at capture time) wins when present
  // SBL (v3.1.13): no mode chrome to sync on Stage 1 --
  // the profile is a Stage 2 choice now, made after
  // Proceed. Opening the wizard resets the Stage 2
  // session instead: the zero gate runs again on every
  // Proceed, every time.
  surfStage2Reset();

  // Values above are canonical millimeters; convert the display
  // for the unit the wizard opens in. SBL v3.1.9 (Dennis, Dec 12
  // 2026, 20:13 EST): "when I open this slab flattening wizard
  // have it default to inches" -- EVERY open starts in inches,
  // whatever unit was in use last time. The saved values stay
  // canonical millimeters, and he can still switch to mm inside
  // the wizard; the choice is no longer restored on open.
  surfCurrentUnits = "mm";
  // SBL (v3.6.0 amend 13): the values this open is
  // about to write come fresh from the canonical
  // store, so the unit carry (surfUnitsChanged,
  // amend 13) starts empty -- the inches conversion
  // below builds it from these values, and no
  // precision from an earlier form can leak in.
  surfUnitCarry = {};
  surfSetUnitLabels();
  $('#surfaceUnits').val("in");
  surfUnitsChanged();

  // SBL v3.1.11: save-as-you-go -- from here on, every
  // change to a wizard field writes the saved state at
  // once (surfFormSaveNow), so values set without
  // generating a job are still there on the next open.
  surfFormBindSave();
  if (typeof surfLibFill == "function") { surfLibFill(); }
  // SBL (v3.6.0 amend 4): Stage 1 is where a wizard
  // chain STARTS -- the stage-geometry slot resets
  // here, so nothing from an earlier run can leak
  // into this one, and this dialog's opened geometry
  // is noted for the Proceed capture (the carry-over
  // block sits beside surfDialogRecenter, below).
  if (typeof surfStageChainReset == "function") { surfStageChainReset(); }
}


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

function surfStage1Msg(txt) {
  if (document.getElementById("surfStage1Msg")) {
    $("#surfStage1Msg").html(txt);
  }
}

function surfStage1Validate() {
  // SBL (v3.6.0 amend 13): the build path's checks on
  // Stage 1's own two cut-defining inputs, lifted to
  // Proceed (audit B-N6) -- the same tests, in the
  // same order, with the same words createSlabFlatten-
  // Gcode refuses with at Build. Only these two: they
  // are the only refusals in either generator that
  // read nothing but this form (every other refusal
  // waits on Stage 2's captured points, which do not
  // exist yet at Proceed). The tests are unit-blind --
  // the generate path converts inches to millimeters
  // before testing, and a value that is blank, not a
  // number, or not above zero fails identically in
  // either unit -- so the form's raw entries are
  // tested as they stand. Returns the refusal text,
  // or "" when Stage 1 may proceed.
  var dia = parseFloat($("#surfaceDiameter").val());
  if (!isFinite(dia) || dia <= 0) {
    return "Slab Flattening needs the bit diameter.";
  }
  var depth = parseFloat($("#surfaceDepth").val());
  if (!isFinite(depth) || depth <= 0) {
    return "Slab Flattening needs a Cut Depth per Pass above zero - the passes are calculated from it.";
  }
  return "";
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
  // SBL (v3.6.0 amend 13): Proceed VALIDATES first
  // (audit B-N6). Until now a blank bit diameter or a
  // negative depth rode through Proceed in silence and
  // the first word came at Build -- two screens later,
  // in the log, with the wizard already open on top of
  // it. The refusal is printed in the log exactly as
  // the generator would print it AND said on Stage 1's
  // own message line, and the wizard STAYS on Stage 1:
  // nothing is stored and Stage 2 never opens. A pass
  // falls through to the commit below, unchanged, and
  // Build keeps every check it ever had -- this is an
  // earlier word, never a weaker one.
  var s1Refusal = (typeof surfStage1Validate == "function") ? surfStage1Validate() : "";
  if (s1Refusal) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>" + s1Refusal + "</span>");
    if (typeof surfStage1Msg == "function") { surfStage1Msg(s1Refusal); }
    return;
  }
  surfFormSaveNow();
  // SBL (v3.6.0 amend 4): Stage 2 inherits Stage 1's
  // place if Dennis moved Stage 1 -- the capture runs
  // before the open (see the carry-over block below).
  if (typeof surfStageCaptureFrom == "function") { surfStageCaptureFrom("surfaceDiameter"); }
  surfStage2Open();
}

var surfToolMode = "surfacing";
function surfOpenFlattener() {
  // The Flattener's own entry (its top-level ribbon
  // button, and the Wizards & Tools menu item): the
  // surfacing tool, titled as itself.
  surfToolMode = "surfacing";
  populateSurfaceToolForm();
}
function surfOpenDimensioning() {
  // The Dimension Wizard's own entry: a SEPARATE tool
  // (Dennis's standing rule -- the two wizards are their
  // own animals, with their own names, titles and
  // capture). Dimensioning is the Side 2 pass, so the
  // entry presets the side holders to Side 2 before the
  // flow starts; the capture that follows is the
  // dimensioning walk, not the surfacing loop.
  surfToolMode = "dimensioning";
  populateSurfaceToolForm();
  try {
    $("#surfaceSlabSide").val("2");
    $("#surfaceCupSide").val("2");
    if (typeof surfFormSaveNow == "function") { surfFormSaveNow(); }
  } catch (eDimOpen) {}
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
    title: "<i class='fas fa-ruler'></i> " + ((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning") ? "Dimension Wizard - The Slab" : "Surfacing / Flattening Wizard - The Slab"),
    content: '<div style="max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;"><div id="surfStage2Body"></div></div>',
    toTop: true,
    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',
    actions: [{
      caption: "Close",
      cls: "js-dialog-close",
      onclick: function() { surfJogTravelStop(); } // closing cancels any running travel, as in the other dialogues
    }]
  });
  surfStage2Render();
  // SBL (v3.6.0 amend 4): take the carried geometry
  // if Stage 1 was moved, and note this dialog's
  // opened geometry for the next capture.
  if (typeof surfStageApplyTo == "function") { surfStageApplyTo("surfStage2Body"); }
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

// =====================================================================
// SBL (v3.6.0 amend 4, Dec 15 2026): STAGE GEOMETRY
// CARRY-OVER -- Dennis, on the laptop: dragging a
// wizard pop-up aside and advancing the flow brought
// the NEXT pop-up back in the centre at a different
// size -- "the entire window shrinks." The rig proved
// the drag itself innocent (its size pin holds); the
// shrink he saw is the stage change: every stage is a
// fresh dialog create, re-centred and sized to its
// own content (Stage 1 at 1568x790 in the rig, the
// next stage at 1310x285). Now the chain remembers.
// When a stage dialog opens, its settled geometry is
// noted on the element; at a stage change, if the
// outgoing dialog no longer sits at that noted
// geometry -- Dennis dragged or resized it -- or it
// was itself carried in, its inline left, top, width
// and height go into the slot below, and the incoming
// stage opens at exactly that place and size instead
// of re-centring at its own content size. A stage
// never moved keeps the fresh-open behaviour,
// untouched. Stage 1 always opens fresh (its
// first-open sizing is preserved) and resets the
// slot: a new chain never inherits an old run's
// place. The drag and dock machinery in the main
// file is a different subsystem; none of this
// touches it.
// =====================================================================
var surfStageGeomSlot = null; // the carried geometry: inline-style strings, or null

function surfStageGeomOf(dlg) {
  if (!dlg || !dlg.style) { return null; }
  return {
    left: dlg.style.left || '', top: dlg.style.top || '',
    width: dlg.style.width || '', height: dlg.style.height || ''
  };
}

function surfStageGeomSame(a, b) {
  return !!a && !!b && a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
}

function surfStageDialogOf(el) {
  // The stage dialogues are found the way the two
  // stage-close helpers already find them: from a form
  // field or body element up through closest.
  try {
    if (el && el.closest) { return el.closest('.dialog'); }
  } catch (e) {}
  return null;
}

function surfStageNoteOpened(dlg) {
  // Note a freshly opened stage dialog's settled
  // geometry on the element itself. Per-open state,
  // like the minimize state in the main file: a
  // reopened dialog is noted again.
  if (!dlg) { return; }
  try { dlg.__surfStageGeom0 = surfStageGeomOf(dlg); } catch (e) {}
}

function surfStageOperatorPlaced(dlg) {
  // True when the operator has put this dialog where
  // it is: it was carried in from the previous stage,
  // or its geometry no longer matches the geometry
  // noted when it opened -- he dragged or resized it.
  if (!dlg) { return false; }
  if (dlg.__surfStageCarried) { return true; }
  var opened = dlg.__surfStageGeom0 || null;
  if (!opened) { return false; }
  return !surfStageGeomSame(surfStageGeomOf(dlg), opened);
}

function surfStageCaptureFrom(bodyId) {
  // Stage change, outgoing side: fill the slot from
  // the outgoing stage dialog (found from its body or
  // form element) -- but only if the operator placed
  // it. Never moved, or not found: the slot clears and
  // the next stage opens fresh, exactly as before.
  surfStageGeomSlot = null;
  var el = (typeof document != "undefined") ? document.getElementById(bodyId) : null;
  var dlg = surfStageDialogOf(el);
  if (!dlg || !surfStageOperatorPlaced(dlg)) { return; }
  var cur = surfStageGeomOf(dlg);
  if (cur) { surfStageGeomSlot = cur; }
}

function surfStageApplyTo(bodyId) {
  // Stage change, incoming side: if the slot carries
  // geometry, the new stage dialog takes it -- place
  // AND size -- and is marked carried, so the place
  // survives its own renders (the recenter helper
  // below leaves an operator-placed dialog alone) and
  // a further stage change carries it onward. Either
  // way, the dialog's opened geometry is noted for
  // the next capture.
  var el = (typeof document != "undefined") ? document.getElementById(bodyId) : null;
  var dlg = surfStageDialogOf(el);
  if (!dlg) { return; }
  if (surfStageGeomSlot) {
    dlg.style.left = surfStageGeomSlot.left;
    dlg.style.top = surfStageGeomSlot.top;
    dlg.style.width = surfStageGeomSlot.width;
    dlg.style.height = surfStageGeomSlot.height;
    dlg.__surfStageCarried = true;
  }
  surfStageNoteOpened(dlg);
}

function surfStageChainReset() {
  // A wizard chain starts at Stage 1: the slot resets
  // (no stale place from an earlier run), and Stage
  // 1's own opened geometry is noted for the Proceed
  // capture. Stage 1 itself never takes the slot --
  // its first-open sizing is preserved.
  surfStageGeomSlot = null;
  var el = (typeof document != "undefined") ? document.getElementById("surfaceDiameter") : null;
  surfStageNoteOpened(surfStageDialogOf(el));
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
      // SBL (v3.6.0 amend 4): an operator-PLACED dialog
      // (carried in from the previous stage, or dragged
      // from where it opened) is never re-centred out
      // from under him -- the re-centre below is only
      // for a dialog still sitting where the program
      // put it. And when the re-centre does move a
      // dialog, the noted opened geometry follows it:
      // the program moving its own dialog is not the
      // operator placing it (see the carry-over block
      // above), so a screen change that widens the
      // dialog never reads as a drag at the next stage.
      if (d && typeof surfStageOperatorPlaced == "function" && surfStageOperatorPlaced(d)) {
        return;
      }
      if (d && d.offsetWidth) {
        var vw = (typeof window !== "undefined" && window.innerWidth) ? window.innerWidth : 0;
        if (vw > 0) {
          d.style.left = Math.max(0, Math.round((vw - d.offsetWidth) / 2)) + "px";
          if (typeof surfStageNoteOpened == "function") { surfStageNoteOpened(d); }
        }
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
  surfDialogRecenter("surfStage2Body");
}

// SBL (v3.1.14, Dennis 21:47 EST: "this is wonky. flat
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
  // SBL (v3.6.0 amend 8): the kind screen speaks for
  // the tool that opened it, on the same surfToolMode
  // the capture pick below already keys on (audit
  // B-N3/B-N4; Dennis: "Fix the Dimension wording --
  // mode-driven like the title"). The surfacing
  // wording is the old text, byte for byte. In
  // dimensioning mode the first section is
  // Dimensioning's own -- the six-stop walk, X/Y/
  // height at every stop, corner 1 becoming 0,0 --
  // and the Flat section is not offered at all: the
  // flat build is the surfacing tool's plain pass
  // (createSurfaceGcode's non-slab branch reads
  // neither the dimensioned frame nor the stored
  // 0,0, and never looks at the side holder), so
  // inside the Dimension Wizard it would build a
  // surfacing job and call it dimensioning.
  var dimMode = (typeof surfToolMode != "undefined" && surfToolMode == "dimensioning");
  var h = zeroLine +
    "<p style='font-size:1.15em;'><b>What kind of slab are we working with?</b></p>" +
    "<p id='surfStage2Msg' class='fg-cyan'></p>" +
    (dimMode
      ? "<p><b>Dimensioning</b> - walk the slab once and set six points: at every stop you set that stop's own X, Y and height, and the middles carry X and Y of their own, so a bowed edge is measured where it bows. The six points fix the slab's true size and its squared frame - corner 1 becomes 0,0 - and the build dimensions the piece from there. This is the Side 2 pass: the flipped slab, finished to height against the true face Side 1 left."
      : "<p><b>Slab Flattening</b> - jog to six points on the slab itself and capture each height; on the capture screen you pick the slab's profile - no cup, or cupped (U - low middle, n - high middle) - and the wizard works the passes out by itself, un-cupping included. Flatten one side first, then flip the slab, and flatten the second side against the true face (Side 1, flip, Side 2).") +
    (surfSlabPoints.length ? " (" + surfSlabPoints.length + " of 6 " + (dimMode ? "points" : "heights") + " already captured.)" : "") + "<br>" +
    "Which side: <select id='surfStage2SlabSide' onchange='surfStage2SlabSide(this.value)'>" +
    "<option value='1'" + (side == "1" ? " selected" : "") + ">Side 1 - flatten first face</option>" +
    "<option value='2'" + (side == "2" ? " selected" : "") + ">Side 2 - flipped, finish to height</option></select>" +
    (side == "2" ? "<br>Finished height: <input id='surfStage2CupFinish' type='number' step='any' style='width:110px;' value='" + $('#surfaceSlabFinish').val() + "' oninput='surfStage2CupFinishTyped()'> " + (surfCurrentUnits == "in" ? "in" : "mm") : "") +
    "<br><button class='button primary' onclick='surfStage2Pick(\"slab\")'>" + ((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning") ? "Dimensioning - capture the six points" : "Slab Flattening - capture the six heights") + "</button> " +
    "<button class='button' onclick='surfStage2Build()'>Build the job</button></p>" +
    (dimMode ? "" :
    "<p><b>Flat</b> - a plain surfacing pass over the slab the six captured points measure - their size, corner to corner. Capture the points first (Slab Flattening above); with no points captured there is no size to build over.<br>" +
    "<button class='button success' onclick='surfStage2Pick(\"flat\")'>Flat - build the job</button></p>");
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
  $('#surfaceSlabFinish').val($('#surfStage2CupFinish').val()); // SBL v3.1.16 item 5: one finish input -- both holders read the same height
  surfFormSaveNow();
}

function surfStage2SlabSide(v) {
  // SBL (v3.1.16, item 5): ONE side input on the kind
  // screen -- the choice lands in BOTH holders, because
  // the slab generator and the cup generator now read
  // the same fact from the one measuring path.
  $('#surfaceSlabSide').val(v);
  $('#surfaceCupSide').val(v);
  surfFormSaveNow();
  surfStage2Render(); // Side 2 brings the finished-height field with it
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
  // SBL (v3.6.0 amend 4): the capture dialogues
  // inherit Stage 2's place if Dennis moved it. The
  // flat pick builds at once -- no next stage, so
  // nothing to capture for it.
  if (mode != "flat" && typeof surfStageCaptureFrom == "function") { surfStageCaptureFrom("surfStage2Body"); }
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
  if ($('#surfaceCupMode').val() == "U" || $('#surfaceCupMode').val() == "n") {
    // SBL (v3.1.16, item 4): a cupping profile picked
    // on the capture screen builds from the six
    // captured heights -- sync them into the cup
    // fields first, so the cup pass math reads
    // exactly what was captured.
    surfSlabSyncCupFromPoints();
  }
  // SBL (v3.6.0 amend 6): a REFUSED build keeps the
  // wizard open. Until now this closed both stages
  // unconditionally, so a refusal like "capture the
  // six points first" landed in the log while the
  // very screens it sends the operator back to
  // vanished (audit B BUG-1). The generators now
  // answer true/false; only a built job closes up.
  if (createSurfaceGcode() === false) {
    surfStage2Msg("The job was NOT built - the reason is in the log. Fix it, then press Build the job again.");
    return;
  }
  surfStage2Close();
  surfStage1Close(); // SBL (v3.1.14): Stage 1's work is done too -- the loaded job is what Dennis sees
}

function createSurfaceGcode() {
  var data = {
    surfaceDiameter: $("#surfaceDiameter").val(),
    surfaceStepover: $("#surfaceStepover").val(),
    surfaceFeedrate: $("#surfaceFeedrate").val(),
    surfaceX: $("#surfaceX").val(),
    surfaceY: $("#surfaceY").val(),
    surfaceDepth: parseFloat($("#surfaceDepth").val()),
    surfaceFinalDepth: parseFloat($("#surfaceFinalDepth").val()),
    surfaceType: $("input[name='surfaceType']:checked").val(),
    surfaceRPM: $('#surfaceRPM').val(),
    surfaceCoolant: $('#surfaceCoolant').val(),
    surfaceFraming: $('#surfaceFraming').val(),
    surfaceDirection: $('#surfaceDirection').val(), // New dropdown value
    surfaceCupMode: $('#surfaceCupMode').val(),
    surfaceCupSide: $('#surfaceCupSide').val(),
    surfaceCupE1S1: parseFloat($('#surfaceCupE1S1').val()),
    surfaceCupE1M: parseFloat($('#surfaceCupE1M').val()),
    surfaceCupE1S2: parseFloat($('#surfaceCupE1S2').val()),
    surfaceCupE2S1: parseFloat($('#surfaceCupE2S1').val()),
    surfaceCupE2M: parseFloat($('#surfaceCupE2M').val()),
    surfaceCupE2S2: parseFloat($('#surfaceCupE2S2').val()),
    surfaceCupFinished: parseFloat($('#surfaceCupFinished').val()),
    surfaceSlabSide: $('#surfaceSlabSide').val(),
    surfaceSlabFinish: parseFloat($('#surfaceSlabFinish').val()),
    surfaceSlabFinalDepth: parseFloat($('#surfaceSlabFinalDepth').val()),
    surfaceSlabPoints: surfSlabPoints
  };

  // The form may be showing inches; everything below (and the saved
  // last-used values) works in canonical millimeters.
  data.surfaceUnits = surfCurrentUnits;
  if (surfCurrentUnits == "in") {
    data.surfaceCupE1S1 = data.surfaceCupE1S1 * 25.4;
    data.surfaceCupE1M = data.surfaceCupE1M * 25.4;
    data.surfaceCupE1S2 = data.surfaceCupE1S2 * 25.4;
    data.surfaceCupE2S1 = data.surfaceCupE2S1 * 25.4;
    data.surfaceCupE2M = data.surfaceCupE2M * 25.4;
    data.surfaceCupE2S2 = data.surfaceCupE2S2 * 25.4;
    data.surfaceCupFinished = data.surfaceCupFinished * 25.4;
    data.surfaceSlabFinish = data.surfaceSlabFinish * 25.4;
    data.surfaceSlabFinalDepth = data.surfaceSlabFinalDepth * 25.4;
    data.surfaceDiameter = parseFloat(data.surfaceDiameter) * 25.4;
    data.surfaceFeedrate = Math.round(parseFloat(data.surfaceFeedrate) * 25.4);
    data.surfaceX = parseFloat(data.surfaceX) * 25.4;
    data.surfaceY = parseFloat(data.surfaceY) * 25.4;
    data.surfaceDepth = data.surfaceDepth * 25.4;
    data.surfaceFinalDepth = data.surfaceFinalDepth * 25.4;
  }

  // SBL (v3.5.6, Dec 13 2026): THE SIZE COMES FROM THE
  // POINTS -- the Width / Length boxes are gone (Dennis's
  // ruling on the 17-37-50 video), so when a full set of
  // six points is captured, the flat and cup passes below
  // take their extents from the captured slab itself: the
  // datum frame of the true (half-cutter compensated)
  // points -- the same measured size the review plan
  // reports. With no captured set and no size to read, a
  // flat/cup build refuses and says why, in the open: a
  // pass is never sized by a number nobody measured. The
  // slab path (next block) never used the form sizes and
  // is untouched.
  if (surfSlabPoints && surfSlabPoints.length == 6) {
    var tpSize = surfSlabTruePoints(surfSlabPoints, parseFloat(data.surfaceDiameter));
    var frSize = (tpSize && tpSize.length == 6) ? surfSlabDatumFrame(tpSize) : null;
    if (frSize) {
      data.surfaceX = frSize.measW;
      data.surfaceY = frSize.measL;
    }
  }
  if (data.surfaceCupMode != "slab") {
    var sxSize = parseFloat(data.surfaceX), sySize = parseFloat(data.surfaceY);
    if (!isFinite(sxSize) || !isFinite(sySize) || sxSize <= 0 || sySize <= 0) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>No size to build over: the Width / Length boxes are gone - capture the six points first (Slab Flattening on the kind screen). Their measurements are the size now.</span>");
      return false;
    }
  }

  console.log(data);

  // Slab Flattening (Dennis, Dec 12 2026): its own generator -
  // the flat and cup paths below are untouched.
  if (data.surfaceCupMode == "slab") {
    return createSlabFlattenGcode(data);
  }

  // Cupped-slab model (Dennis, Dec 7 2026): Z is zeroed off the
  // wasteboard, so the readings are slab heights above it at six points:
  // the four corners and the middle of each end (End 1 = primary-axis
  // start). Each end gets a parabola across the stepover axis through
  // (edge1, middle, edge2); between the ends the surface blends
  // linearly, so the shallowest point of any pass line is at one of its
  // ends. Depth of a point below the slab's top: s = top - h. At a
  // given pass plane, a line whose shallowest surface point sits
  // at/below the plane is all air and is skipped. Pass planes are
  // emitted as absolute heights (top - depth); the last plane is
  // exactly the finished height.
  var cupActive = data.surfaceCupMode == "U" || data.surfaceCupMode == "n";
  var cupTop = 0, cupSurfMax = 0, cupFinished = 0;
  var cupSE1 = [0, 0, 0], cupSE2 = [0, 0, 0];
  if (cupActive) {
    var hs = [data.surfaceCupE1S1, data.surfaceCupE1M, data.surfaceCupE1S2,
              data.surfaceCupE2S1, data.surfaceCupE2M, data.surfaceCupE2S2];
    var hf = data.surfaceCupFinished;
    var badNums = (data.surfaceCupSide == "2") ? !isFinite(hf) : false;
    for (var hi = 0; hi < hs.length; hi++) { if (!isFinite(hs[hi])) { badNums = true; } }
    if (badNums) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Cup mode needs all six height readings (and a finished height on Side 2).</span>");
      return false;
    }
    if (data.surfaceCupMode == "U" && !(hs[1] <= hs[0] && hs[1] <= hs[2] && hs[4] <= hs[3] && hs[4] <= hs[5])) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>U cup: the middle height at each end must be the lowest of that end's three.</span>");
      return false;
    }
    if (data.surfaceCupMode == "n" && !(hs[1] >= hs[0] && hs[1] >= hs[2] && hs[4] >= hs[3] && hs[4] >= hs[5])) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>n cup: the middle height at each end must be the highest of that end's three.</span>");
      return false;
    }
    cupTop = Math.max.apply(null, hs);
    var cupLow = Math.min.apply(null, hs);
    var cupSide2 = data.surfaceCupSide == "2";
    if (cupSide2) {
      // Side 2 (after the flip): the finished height rules.
      if (!(hf > 0) || hf > cupLow) {
        printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finished height must be above zero and no higher than the slab's lowest point (" + cupLow.toFixed(2) + "mm here).</span>");
        return false;
      }
      if (hf >= cupTop) {
        printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finished height leaves nothing to cut.</span>");
        return false;
      }
      cupFinished = hf;
    } else {
      // Side 1: flatten the first face only, down to its lowest point.
      // No finished height yet - that comes after the flip.
      cupFinished = cupLow;
    }
    cupSE1 = [cupTop - hs[0], cupTop - hs[1], cupTop - hs[2]];
    cupSE2 = [cupTop - hs[3], cupTop - hs[4], cupTop - hs[5]];
    cupSurfMax = cupTop - cupLow;
    data.surfaceFinalDepth = cupTop - cupFinished; // total removal, top -> target plane
  }
  function cupParabola(sArr, t) {
    // parabola through (0, sArr[0]), (0.5, sArr[1]), (1, sArr[2]), clamped
    var a = 2 * (sArr[0] + sArr[2] - 2 * sArr[1]);
    var b = sArr[2] - sArr[0] - a;
    var s = a * t * t + b * t + sArr[0];
    if (s < 0) { s = 0; }
    if (s > cupSurfMax) { s = cupSurfMax; }
    return s;
  }
  function cupLineMinDepth(t) {
    var s1 = cupParabola(cupSE1, t), s2 = cupParabola(cupSE2, t);
    return s1 < s2 ? s1 : s2;
  }
  var safeZ = cupActive ? (cupTop + 10) : 10;

  if (!cupActive) {
    if (data.surfaceFinalDepth > data.surfaceDepth) {
      console.log("multipass");
    } else if (data.surfaceFinalDepth == data.surfaceDepth || data.surfaceFinalDepth < data.surfaceDepth) {
      console.log("singlepass");
      data.surfaceFinalDepth = data.surfaceDepth;
    }
  }
  // Cup mode stepdown: the cup depth itself (highest minus lowest
  // reading); a zero cup falls back to a single pass to the target.
  var stepDown = data.surfaceDepth;
  if (cupActive) {
    stepDown = cupSurfMax > 0 ? cupSurfMax : data.surfaceFinalDepth;
  }

  localStorage.setItem("lastSurfacingTool", JSON.stringify(data));

  var startpoint, endpoint, primaryAxis, secondaryAxis;
  if (data.surfaceDirection === "X") {
    primaryAxis = "X";
    secondaryAxis = "Y";
    startpoint = {
      primary: 0 + data.surfaceDiameter / 2,
      secondary: 0 + data.surfaceDiameter / 2
    };
    endpoint = {
      primary: data.surfaceX - data.surfaceDiameter / 2,
      secondary: data.surfaceY - data.surfaceDiameter / 2
    };
  } else {
    primaryAxis = "Y";
    secondaryAxis = "X";
    startpoint = {
      primary: 0 + data.surfaceDiameter / 2,
      secondary: 0 + data.surfaceDiameter / 2
    };
    endpoint = {
      primary: data.surfaceY - data.surfaceDiameter / 2,
      secondary: data.surfaceX - data.surfaceDiameter / 2
    };
  }

  var lineOver = data.surfaceDiameter * (data.surfaceStepover / 100);

  var gcode =
    `; Surfacing / Flattening Operation
; Endmill Diameter: ` +
    data.surfaceDiameter +
    `mm
; Stepover: ` +
    data.surfaceStepover +
    `%, Feedrate: ` +
    data.surfaceFeedrate +
    `mm/min
; ` + primaryAxis + `: ` +
    (primaryAxis === "X" ? data.surfaceX : data.surfaceY) +
    `, ` + secondaryAxis + `: ` +
    (secondaryAxis === "X" ? data.surfaceX : data.surfaceY) +
    `, Z: ` +
    data.surfaceDepth +
    `
G54; Work Coordinates
G21; mm-mode
G90; Absolute Positioning
M3 S` + data.surfaceRPM + `; Spindle On
` + (cupActive ? ("; Slab profile: " + data.surfaceCupMode + " cup, side " + data.surfaceCupSide + ", zeroed off the wasteboard - end1 heights " + data.surfaceCupE1S1.toFixed(2) + "/" + data.surfaceCupE1M.toFixed(2) + "/" + data.surfaceCupE1S2.toFixed(2) + "mm, end2 heights " + data.surfaceCupE2S1.toFixed(2) + "/" + data.surfaceCupE2M.toFixed(2) + "/" + data.surfaceCupE2S2.toFixed(2) + "mm, finished height " + cupFinished.toFixed(2) + "mm\n") : "");

  if (data.surfaceCoolant == "enabled") {
    gcode += `M8 ;  Coolant On
`;
  }

  gcode += `G4 P1.8; Wait for spindle to come up to speed
G0 Z` + safeZ + ` ; Move to Safe Height
G0 ` + primaryAxis + `0 ` + secondaryAxis + `0; Move to origin position
G1 F` +
    data.surfaceFeedrate + ` ; Set feedrate\n`;

  // Stepover line positions across the secondary axis
  var linePositions = [];
  for (i = startpoint.secondary; i.toFixed(4) < endpoint.secondary; i += lineOver) {
    linePositions.push(i);
  }
  var secondarySize = data.surfaceDirection === "X" ? data.surfaceY : data.surfaceX;

  // MULTIPASS
  for (q = stepDown; q < data.surfaceFinalDepth + stepDown; q += stepDown) {
    var planeDepth = q > data.surfaceFinalDepth ? data.surfaceFinalDepth : q;
    var zval = cupActive ? (cupTop - planeDepth) : -planeDepth;
    console.log(q, zval);

    // Cup mode: at this plane, keep only the lines whose surface is above
    // the plane - the rest would cut nothing but air.
    var activeLines = linePositions;
    if (cupActive) {
      activeLines = [];
      for (var li = 0; li < linePositions.length; li++) {
        if (cupLineMinDepth(linePositions[li] / secondarySize) < planeDepth + 0.01) {
          activeLines.push(linePositions[li]);
        }
      }
    }
    var passStartSecondary = activeLines.length ? activeLines[0] : startpoint.secondary;

    gcode += `\nG0 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + passStartSecondary.toFixed(4) + ` Z` + safeZ + ` ; Move to start Position
`;
    gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + passStartSecondary.toFixed(4) + ` Z` + zval + `; Plunge\n`;

    var reverse = false;

    for (var lj = 0; lj < activeLines.length; lj++) {
      i = activeLines[lj];
      if (!reverse) {
        gcode += `G1 ` + secondaryAxis + i.toFixed(4) + `\n`;
        gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        gcode += `G1 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        reverse = true;
      } else {
        gcode += `G1 ` + secondaryAxis + i.toFixed(4) + `\n`;
        gcode += `G1 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + i.toFixed(4) + ` Z` + zval + `\n`;
        reverse = false;
      }
    }

    gcode += `G0 Z` + safeZ + `; Pass complete, lifting to Z Safe height\n`;

    // Framing Pass (cup mode: final pass only - earlier planes would
    // frame through air over the low side)
    if (data.surfaceFraming == "enabled" && (!cupActive || planeDepth >= data.surfaceFinalDepth - 1e-9)) {
      gcode += `; Framing pass\n`;
      gcode += `G0 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + startpoint.secondary.toFixed(4) + ` Z` + safeZ + `\n`; // position at start point
      gcode += `G1 Z` + zval + `\n`; // plunge
      gcode += `G1 ` + primaryAxis + startpoint.primary.toFixed(4) + ` ` + secondaryAxis + endpoint.secondary.toFixed(4) + ` Z` + zval + `\n`; // Cut side
      gcode += `G0 Z` + safeZ + `\n`;
      gcode += `G0 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + endpoint.secondary.toFixed(4) + `\n`; // position at start point
      gcode += `G1 Z` + zval + `\n`; // plunge
      gcode += `G1 ` + primaryAxis + endpoint.primary.toFixed(4) + ` ` + secondaryAxis + startpoint.secondary.toFixed(4) + ` Z` + zval + `\n`; // Cut side
      gcode += `G0 Z` + safeZ + `\n`;
      gcode += `G0 ` + primaryAxis + `0 ` + secondaryAxis + `0\n`;
    }
  }

  gcode += `M5 S0\n`;

  if (data.surfaceCoolant == "enabled") {
    gcode += `M9 ;  Coolant Off`;
  }

  editor.session.setValue(gcode);
  parseGcodeInWebWorker(gcode);
  if (cupActive && data.surfaceCupSide != "2") {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-green'>Side 1 job loaded. When it finishes: flip the piece over, re-measure the six heights, and run Side 2 with the finished height.</span>");
    if (typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.create) {
      Metro.dialog.create({
        title: "<i class='fas fa-sync-alt'></i> Side 1 - Flatten First Face",
        content: "<div style='max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;'><p>This job flattens the first face only.</p><p>When it finishes: <b>flip the piece over</b>, measure the six heights again off the wasteboard, reopen this wizard, choose <b>Side 2</b>, and enter the <b>finished height</b>. Side 2 flattens to exactly that thickness.</p></div>",
        toTop: true,
        width: '70%',
        clsDialog: 'dark',
        actions: [{
          caption: "Got it",
          cls: "js-dialog-close success",
          onclick: function() {}
        }]
      });
    }
  }
  loadedFileName = "Surfacing/Flattening Wizard Job"
  printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-green'>GCODE Loaded</span>");
  return true;
}


// Cup Setup dialogue (Dennis, Dec 7 2026): picking a cupped profile
// opens this dialogue, which walks the whole setup at the machine:
//   Step 0: zero Z off the wasteboard (the dialogue can set it).
//   Steps 1-6: the carriage moves to each measuring point in turn,
//   in Dennis's grid - down the left end (Left Top, Left Middle,
//   Left Bottom), then down the right end (Right Top, Right Middle,
//   Right Bottom). The operator jogs Z down to a touch and hits Set;
//   the height is pulled from the live readout (status.machine
//   .position.work - the same values the DRO shows) and the carriage
//   moves on by itself. Heights land in the wizard fields as taken.
var surfMeasurePoints = [];
var surfMeasureStep = 0;

function surfMeasureMsg(txt) {
  if (document.getElementById("surfMeasureMsg")) {
    $("#surfMeasureMsg").html(txt);
  }
}

function surfStatus() {
  // SBL FIX (v17): the frontend's live status object is `laststatus`
  // (websocket.js). There is no global `status` in the app window, so the
  // v16 check was false forever - the dialogue always claimed "not
  // connected" and Move/Set were dead. Fall back to `status` if present.
  if (typeof laststatus != "undefined" && laststatus) return laststatus;
  if (typeof status != "undefined" && status) return status;
  return null;
}

function surfMeasureConnected() {
  // SBL FIX (v3.1.6, Dec 12 2026): the main window's own rule
  // (ui.js setJogPanel) disables its jog buttons ONLY at
  // connectionStatus 0 -- "not connected". The server enum
  // (index.js) is 0 = not connected, 1 = opening, 2 = connected,
  // 3 = playing, 4 = paused, 5 = alarm, 6 = firmware upgrade.
  // The old wizard check demanded == 3 -- PLAYING -- so at the
  // machine, connected and idle (2), every wizard jog, zero and
  // capture claimed "not connected"; and in the one state that
  // passed (3) the job lockout blocked the jog anyway. The
  // wizard pad could never move the carriage. Dennis hit this
  // live testing the slab wizard (Dec 12 2026, 19:08) while
  // main-window jogging worked fine. Now the wizard reads the
  // SAME broadcast state (laststatus, via surfStatus) the SAME
  // way the main window does: connected is anything but 0.
  // Whether a job is running is a separate question --
  // surfJobRunning() -- with its own message, unchanged.
  var st = surfStatus();
  return !!(st && st.comms && st.comms.connectionStatus > 0);
}

// SBL (v17): jog pad state + helper. The Cup Setup dialogue is modal, so the
// main jog panel is unreachable while it is up - Dennis asked for arrows in
// the popup itself that actually move the carriage.
var surfJogStepIn = 0.01; // inches when units are in; mm steps below otherwise
var surfJogStepMm = 0.25;

function surfJogStepVal() {
  return surfCurrentUnits == "in" ? surfJogStepIn * 25.4 : surfJogStepMm;
}

function surfJogSetStep(v) {
  if (surfCurrentUnits == "in") surfJogStepIn = v; else surfJogStepMm = v;
  surfMeasureRender();
}

function surfJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfStartupLocked()) {
    surfMeasureMsg("Machine is locked - click Unlock & Home in the red banner at the top of the main window first.");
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
// SBL (v3.6.0, BUG-ROOT-CAUSES fix 3): segmented travel
// state -- a press no longer sends ONE $J of up to
// 1000 mm riding on a single release event. Travel is
// sent in short segments while the press is physically
// held; the press state and the segment timer live here.
var surfJogSegState = null;
var surfJogSegTimer = null;
var surfJogLastPtrAt = 0;
var SURF_JOG_SEGMENT_MM = 25;
var SURF_JOG_SEG_MS = 90;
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
var surfJogContFam = "slab";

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

function surfJogClampDistance(axis, sign) {
  // How far a move in this direction may run before the
  // soft limit, in mm -- the main window's own clamp
  // (jog.js): GRBL space is all negative, so a negative
  // move can run (travel + position) and a positive move
  // can run (-position), less 1 mm of margin either way.
  // No soft limits (or no live position): the full 1000.
  // At the limit: a value under 1.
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
      if (sign < 0) { distance = (maxTravel + posNow) - 1; } else { distance = (0 - posNow) - 1; }
    }
  }
  return distance;
}

function surfJogSendSegment() {
  // One segment of a held travel: a $J of at most
  // SURF_JOG_SEGMENT_MM, clamped to the soft limit from
  // the LIVE position, so a held direction eases up to
  // the limit and stops there instead of erroring.
  if (!surfJogContRunning || !surfJogSegState) { return; }
  var s = surfJogSegState;
  var room = surfJogClampDistance(s.axis, s.sign);
  if (room < 1) {
    surfJogTravelStop();
    surfJogFamilyMsg(s.fam, "That jog would hit the " + s.direction + " soft limit - move the other way first.");
    return;
  }
  var dist = Math.min(SURF_JOG_SEGMENT_MM, room);
  sendGcode("$J=G91 G21 " + s.direction + dist.toFixed(3) + " F" + s.feed + "\n");
}

function surfJogTravelStart(fam, axis, sign) {
  if (surfJogContRunning) { return; }
  if (!surfMeasureConnected()) {
    surfJogFamilyMsg(fam, "Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfStartupLocked()) {
    surfJogFamilyMsg(fam, "Machine is locked - click Unlock & Home in the red banner at the top of the main window first.");
    return;
  }
  if (surfJobRunning()) {
    surfJogFamilyMsg(fam, "A job is running - jogging is locked out until it finishes.");
    return;
  }
  var direction = axis + (sign < 0 ? "-" : "");
  if (surfJogClampDistance(axis, sign) < 1) {
    surfJogFamilyMsg(fam, "That jog would hit the " + direction + " soft limit - move the other way first.");
    return;
  }
  // SBL (v3.6.0, BUG-ROOT-CAUSES fix 3): the travel is
  // SEGMENTED -- the press sends one short $J segment
  // now and another every SURF_JOG_SEG_MS for exactly
  // as long as the press is held (surfJogPress captured
  // the pointer, so the release reaches the button even
  // if the pointer slides off it; the window-level
  // pointerup in surfJogSafetyInit is the backstop).
  // Release stops the segments and fires the jog
  // cancel, which also dumps any segment still queued
  // on the server -- motion left after a release is at
  // most the one segment already moving, never a
  // 1000 mm commitment riding on one event.
  surfJogSegState = { fam: fam, axis: axis, sign: sign, direction: direction, feed: surfJogFeedFor(axis) };
  surfJogContRunning = true;
  surfJogContFam = fam;
  surfJogSendSegment();
  if (surfJogSegTimer) { clearInterval(surfJogSegTimer); }
  surfJogSegTimer = setInterval(function() { surfJogSendSegment(); }, SURF_JOG_SEG_MS);
  // SBL v3.1.8: arm the runaway cap -- a direction held
  // past 30 s (a stuck button, a stuck mouse) stops itself.
  if (surfJogHoldTimer) { clearTimeout(surfJogHoldTimer); }
  surfJogHoldTimer = setTimeout(function() {
    surfJogHoldTimer = null;
    if (surfJogContRunning) {
      surfJogTravelStop();
      surfJogFamilyMsg(surfJogContFam, "Jog stopped on its own - a direction was held for the full 30 seconds. That is the runaway limit: if a button or the mouse sticks, the carriage stops itself.");
    }
  }, surfJogMaxHoldMs);
  if (typeof continuousJogRunning != "undefined") { continuousJogRunning = true; }
  if (typeof waitingForStatus != "undefined") { waitingForStatus = true; }
}

function surfJogTravelStop() {
  if (surfJogSegTimer) { clearInterval(surfJogSegTimer); surfJogSegTimer = null; }
  surfJogSegState = null;
  if (!surfJogContRunning) { return; }
  surfJogContRunning = false;
  if (surfJogHoldTimer) { clearTimeout(surfJogHoldTimer); surfJogHoldTimer = null; }
  // The main window's own cancel (jog.js cancelJog): the jog
  // stop emit -- the server turns it into GRBL's jog-cancel
  // real-time byte -- and it clears the shared running flag.
  if (typeof cancelJog == "function") { cancelJog(); return; }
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
  if (surfJogSegTimer) { clearInterval(surfJogSegTimer); surfJogSegTimer = null; }
  surfJogSegState = null;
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
      // SBL (v3.6.0): the release backstop -- a pointer
      // released ANYWHERE ends a held travel, even if the
      // button's own release event was somehow lost.
      window.addEventListener("pointerup", function() { surfJogRelease(); });
      window.addEventListener("pointercancel", function() { surfJogRelease(); });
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
  // SBL (v3.1.16): VERIFIED WRITE + MIRROR. The Dec 12
  // 2026 loss -- three Set points gone, never on the
  // laptop's disk -- went silently because this write
  // was fire-and-forget inside an empty catch: nothing
  // read the store back, so a write that never landed
  // looked exactly like one that did. Now the write
  // counts only when it READS BACK byte-identical, a
  // second copy is mirrored to its own key
  // ('surfCupHeights') for the restore paths in
  // populateSurfaceToolForm and surfMeasureOpen, and a
  // failed write raises surfCupSaveFailed -- the
  // measure screens and the recorders say NOT SAVED
  // out loud instead of letting the operator trust a
  // point that will not survive closing the program.
  // Returns true only on a verified landing.
  var okWrite = false;
  try {
    var raw = localStorage.getItem("lastSurfacingTool");
    var data = raw ? JSON.parse(raw) : {};
    var flds = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
    for (var i = 0; i < flds.length; i++) {
      var v = parseFloat($("#" + flds[i]).val());
      if (isFinite(v)) { data[flds[i]] = surfCurrentUnits == "in" ? v * 25.4 : v; }
    }
    data.surfaceUnits = surfCurrentUnits;
    var payload = JSON.stringify(data);
    localStorage.setItem("lastSurfacingTool", payload);
    okWrite = localStorage.getItem("lastSurfacingTool") === payload;
    if (okWrite) {
      try {
        var mir = {};
        for (var m = 0; m < flds.length; m++) { mir[flds[m]] = (typeof data[flds[m]] == "number" && isFinite(data[flds[m]])) ? data[flds[m]] : 0; }
        localStorage.setItem("surfCupHeights", JSON.stringify({ values: mir, savedAt: Date.now() }));
      } catch (e) {}
    }
  } catch (e) { okWrite = false; }
  surfCupSaveFailed = !okWrite;
  if (!okWrite && typeof printLog == "function") {
    try { printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>A Cup Setup height could NOT be saved on this computer - it will be lost if the program closes. Keep the wizard open and tell Goat.</span>"); } catch (e) {}
  }
  return okWrite;
}

function surfFormSaveNow() {
  // SBL (v3.1.11, Dec 12 2026): SAVE-AS-YOU-GO -- Dennis
  // (20:46 EST): "Is there a way to store the input from
  // the surfacing wizard? Because I'm tired of constantly
  // changing my bit diameter and depth of cut and this
  // and that." Until now the wizard's saved state
  // ('lastSurfacingTool') was only WRITTEN when a job was
  // generated: open the wizard, change the bit diameter
  // or the depth of cut, close without generating, and
  // the changes were gone -- the next open restored the
  // stale set from the last generated job. This collects
  // the form exactly as createSurfaceGcode collects it
  // (same fields, same canonical-millimeter storage,
  // same conversions when the form is showing inches)
  // and writes the store NOW, the moment a field
  // changes -- the same pattern as the v3.1.8 points
  // store (surfSlabSavePoints on every mutation). The
  // generate-time writes stay as they are.
  // Two deliberate differences from the generate path,
  // both about what a FORM store should hold: a numeric
  // field that is momentarily blank or half-typed keeps
  // its previously stored value instead of being saved
  // as null, and the cup path's derived surfaceFinalDepth
  // (a plan artifact createSurfaceGcode computes during
  // generation) is not replicated -- the store holds the
  // Final Cut Depth the operator actually sees in the
  // field; generation re-derives its own value as
  // before, so plan output is unchanged.
  try {
    var raw = localStorage.getItem("lastSurfacingTool");
    var data = raw ? JSON.parse(raw) : {};
    if (!data || typeof data != "object") { data = {}; }
    var inch = surfCurrentUnits == "in";
    function putStr(key, v) { if (v != undefined) { data[key] = v; } }
    function putNum(key, v, isFeed) {
      if (!isFinite(v)) { return; }
      if (inch) { v = isFeed ? Math.round(v * 25.4) : v * 25.4; }
      data[key] = v;
    }
    // String-valued fields first, exactly as the
    // generate path stores them (raw field values); the
    // inch conversions below then turn the length and
    // feed values numeric, again exactly as it does.
    putStr("surfaceDiameter", $("#surfaceDiameter").val());
    putStr("surfaceStepover", $("#surfaceStepover").val());
    putStr("surfaceFeedrate", $("#surfaceFeedrate").val());
    putStr("surfaceX", $("#surfaceX").val());
    putStr("surfaceY", $("#surfaceY").val());
    putStr("surfaceType", $("input[name='surfaceType']:checked").val());
    putStr("surfaceRPM", $('#surfaceRPM').val());
    putStr("surfaceCoolant", $('#surfaceCoolant').val());
    putStr("surfaceFraming", $('#surfaceFraming').val());
    putStr("surfaceDirection", $('#surfaceDirection').val());
    putStr("surfaceCupMode", $('#surfaceCupMode').val());
    putStr("surfaceCupSide", $('#surfaceCupSide').val());
    putStr("surfaceSlabSide", $('#surfaceSlabSide').val());
    if (inch) {
      putNum("surfaceDiameter", parseFloat($("#surfaceDiameter").val()), false);
      putNum("surfaceFeedrate", parseFloat($("#surfaceFeedrate").val()), true);
      putNum("surfaceX", parseFloat($("#surfaceX").val()), false);
      putNum("surfaceY", parseFloat($("#surfaceY").val()), false);
    }
    putNum("surfaceDepth", parseFloat($("#surfaceDepth").val()), false);
    putNum("surfaceFinalDepth", parseFloat($("#surfaceFinalDepth").val()), false);
    putNum("surfaceCupE1S1", parseFloat($('#surfaceCupE1S1').val()), false);
    putNum("surfaceCupE1M", parseFloat($('#surfaceCupE1M').val()), false);
    putNum("surfaceCupE1S2", parseFloat($('#surfaceCupE1S2').val()), false);
    putNum("surfaceCupE2S1", parseFloat($('#surfaceCupE2S1').val()), false);
    putNum("surfaceCupE2M", parseFloat($('#surfaceCupE2M').val()), false);
    putNum("surfaceCupE2S2", parseFloat($('#surfaceCupE2S2').val()), false);
    putNum("surfaceCupFinished", parseFloat($('#surfaceCupFinished').val()), false);
    putNum("surfaceSlabFinish", parseFloat($('#surfaceSlabFinish').val()), false);
    putNum("surfaceSlabTargetX", parseFloat($('#surfaceSlabTargetX').val()), false);
    putNum("surfaceSlabTargetY", parseFloat($('#surfaceSlabTargetY').val()), false);
    putNum("surfaceSlabFinalDepth", parseFloat($('#surfaceSlabFinalDepth').val()), false);
    putNum("surfaceSlabOriginX", parseFloat($('#surfaceSlabOriginX').val()), false);
    putNum("surfaceSlabOriginY", parseFloat($('#surfaceSlabOriginY').val()), false);
    data.surfaceSlabPoints = surfSlabPoints;
    data.surfaceUnits = surfCurrentUnits;
    localStorage.setItem("lastSurfacingTool", JSON.stringify(data));
  } catch (e) {}
}

function surfFormBindSave() {
  // SBL (v3.1.11): wire save-as-you-go into the wizard
  // form -- every field the generate path saves writes
  // the store on 'change' AND on 'input' (typing counts;
  // the write is a few hundred bytes). Bound at the end
  // of populateSurfaceToolForm, AFTER the restore and
  // the inches-on-open conversion, so opening the wizard
  // writes nothing: restore behavior is unchanged.
  try {
    var ids = ["#surfaceUnits", "#surfaceDiameter", "#surfaceStepover", "#surfaceFeedrate", "#surfaceRPM",
      "#surfaceX", "#surfaceY", "#surfaceDirection", "#surfaceDepth", "#surfaceFinalDepth",
      "#surfaceCupMode", "#surfaceCupSide", "#surfaceCupE1S1", "#surfaceCupE1M", "#surfaceCupE1S2",
      "#surfaceCupE2S1", "#surfaceCupE2M", "#surfaceCupE2S2", "#surfaceCupFinished",
      "#surfaceSlabSide", "#surfaceSlabFinish", "#surfaceSlabTargetX", "#surfaceSlabTargetY", "#surfaceSlabFinalDepth", "#surfaceSlabOriginX", "#surfaceSlabOriginY", "#surfaceCoolant", "#surfaceFraming"];
    $(ids.join(", ")).on("change input", function() { surfFormSaveNow(); });
    $("input[name='surfaceType']").on("change input", function() { surfFormSaveNow(); });
  } catch (e) {}
}

function surfJogPress(fam, axis, sign, ev) {
  if (ev && ev.which && ev.which > 1) { return; }
  // SBL (v3.6.0): one physical press, one action -- a
  // pointer press is followed by compatibility mouse /
  // touch events for the same press; the pointer event
  // is the one that counts, the rest are ignored.
  if (ev && ev.type && ev.type != "pointerdown") {
    if (surfJogLastPtrAt && (Date.now() - surfJogLastPtrAt) < 600) { return; }
  }
  if (ev && ev.preventDefault) { ev.preventDefault(); }
  if (ev && ev.type == "pointerdown") {
    surfJogLastPtrAt = Date.now();
    // Pointer capture: the button keeps the pointer for
    // the whole press, so sliding off the button cannot
    // lose the release (BUG-ROOT-CAUSES fix 3).
    try { if (ev.target && ev.target.setPointerCapture && typeof ev.pointerId != "undefined") { ev.target.setPointerCapture(ev.pointerId); } } catch (eCap) {}
  }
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
    "<button class='button alert' style='margin:4px 0;' onmousedown='surfJogStopNow(event)'>&#9632; STOP - stop the carriage now</button><br>" +
    (on ? "<span>Continuous is ON: press and hold a direction button to travel at full jog feed; let go to stop. A hold past 30 seconds stops on its own - the runaway limit.</span><br>" : "");
}

function surfJogBtn(fam, axis, sign, label, style) {
  var press = "surfJogPress(\"" + fam + "\",\"" + axis + "\"," + sign + ",event)";
  return "<button class='button' style='" + style + "' onpointerdown='" + press + "' onpointerup='surfJogRelease(event)' onpointercancel='surfJogRelease(event)' onmousedown='" + press + "' onmouseup='surfJogRelease(event)' onmouseleave='surfJogRelease()' ontouchstart='" + press + "' ontouchend='surfJogRelease(event)'>" + label + "</button>";
}

function surfJogPad() {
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
  return "<div style='margin:8px 0;' onmouseleave='surfJogRelease()'><b>Jog the carriage:</b><br>" +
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
}

function surfMeasureBuildPoints() {
  var dia = parseFloat($("#surfaceDiameter").val());
  var sx = parseFloat($("#surfaceX").val());
  var sy = parseFloat($("#surfaceY").val());
  if (surfCurrentUnits == "in") {
    dia = dia * 25.4;
    sx = sx * 25.4;
    sy = sy * 25.4;
  }
  if (!isFinite(dia) || !isFinite(sx) || !isFinite(sy) || dia <= 0 || sx <= 0 || sy <= 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Cup Setup needs the bit diameter filled in, and the slab measured first - the six captured points are its size now.</span>");
    return false;
  }
  var dirX = $("#surfaceDirection").val() === "X";
  var prim = dirX ? sx : sy;
  var sec = dirX ? sy : sx;
  function pt(endPrim, t, field, label) {
    var p = dia / 2 + endPrim * (prim - dia);
    var s = dia / 2 + t * (sec - dia);
    return { field: field, label: label, x: dirX ? p : s, y: dirX ? s : p };
  }
  // Left/Right = the two ends of the slab; Top/Middle/Bottom = across
  // it. Field mapping: Left = End 1, Right = End 2; Top = Edge 1,
  // Bottom = Edge 2 (the parabola samples of the wizard model).
  surfMeasurePoints = [
    pt(0, 0, "#surfaceCupE1S1", "Left Top"),
    pt(0, 0.5, "#surfaceCupE1M", "Left Middle"),
    pt(0, 1, "#surfaceCupE1S2", "Left Bottom"),
    pt(1, 0, "#surfaceCupE2S1", "Right Top"),
    pt(1, 0.5, "#surfaceCupE2M", "Right Middle"),
    pt(1, 1, "#surfaceCupE2S2", "Right Bottom")
  ];
  return true;
}

function surfMeasureOpen() {
  if ($("#surfaceCupMode").val() == "flat") {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Cup Setup works with a cupped Slab Profile (U or n), not Flat.</span>");
    return;
  }
  if (!surfMeasureBuildPoints()) {
    return;
  }
  // SBL (v3.1.16): MIRROR RESTORE -- if the form's six
  // cup fields are all blank/zero but the verified
  // mirror ('surfCupHeights') holds heights, the form
  // store lost a copy the mirror kept: put the heights
  // back into the fields before the rows render, so
  // Cup Setup opens showing the saved measurements.
  try {
    var cmRaw = localStorage.getItem("surfCupHeights");
    var cmData = cmRaw ? JSON.parse(cmRaw) : null;
    if (cmData && cmData.values) {
      var cmFlds = ["surfaceCupE1S1", "surfaceCupE1M", "surfaceCupE1S2", "surfaceCupE2S1", "surfaceCupE2M", "surfaceCupE2S2"];
      var cmBlank = true;
      for (var ci3 = 0; ci3 < cmFlds.length; ci3++) {
        var cv3 = parseFloat($("#" + cmFlds[ci3]).val());
        if (isFinite(cv3) && Math.abs(cv3) > 1e-12) { cmBlank = false; }
      }
      if (cmBlank) {
        for (var cj3 = 0; cj3 < cmFlds.length; cj3++) {
          var mv3 = parseFloat(cmData.values[cmFlds[cj3]]);
          if (isFinite(mv3) && Math.abs(mv3) > 1e-12) {
            $("#" + cmFlds[cj3]).val(surfCurrentUnits == "in" ? surfFmt(mv3 / 25.4, 3) : surfFmt(mv3, 3));
          }
        }
      }
    }
  } catch (e) {}
  surfMeasureStep = -1;
  // SBL (v3.1.13): Stage 2's zero gate already settled
  // the zero for this wizard session -- start at Point 1
  // instead of asking a second time.
  if (surfStage2Zero) {
    surfMeasureStep = 0;
  }
  Metro.dialog.create({
    title: "<i class='fas fa-ruler'></i> Cup Setup - Measure The Slab",
    content: '<div style="overflow-x:hidden; padding-right:6px;"><div id="surfMeasureBody"></div></div>',
    toTop: true,
    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',
    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() { surfJogTravelStop(); } // SBL v3.1.8: closing the dialogue cancels any running travel
    }]
  });
  surfMeasureRender();
  // SBL (v3.6.0 amend 4): take the carried geometry
  // if Stage 2 was moved, and note this dialog's
  // opened geometry like every stage in the chain.
  if (typeof surfStageApplyTo == "function") { surfStageApplyTo("surfMeasureBody"); }
}

function surfMeasureRows() {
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
}

function surfMeasureRender() {
  var unit = surfCurrentUnits == "in" ? "in" : "mm";
  if (surfMeasureStep == -1) {
    $("#surfMeasureBody").html(
      "<p style='font-size:1.15em;'><b>First: zero Z off the wasteboard</b></p>" +
      "<p>Every height in this wizard is measured up from the <b>wasteboard</b> - so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab, not on it), then press <b>Set Z zero here</b>. Already zeroed off the wasteboard - in the main window, or earlier? Press <b>I already zeroed off the wasteboard</b> instead: nothing is sent to the machine, and measuring starts from the zero already on the controller. That button is your word the zero was taken off the wasteboard - a zero taken anywhere else silently ruins every measurement that follows.</p>" +
      "<p id='surfMeasureMsg' class='fg-cyan'></p>" +
      surfJogPad() +
      "<p><button class='button primary' onclick='surfMeasureSetZero()'>Set Z zero here</button> <button class='button' onclick='surfMeasureZeroAlready()'>I already zeroed off the wasteboard</button></p>"
    );
    surfDialogRecenter("surfMeasureBody");
    return;
  }
  if (surfMeasureStep >= 6) {
    $("#surfMeasureBody").html(
      "<p style='font-size:1.15em;'><b>All six heights recorded</b></p>" + ((typeof surfCupSaveFailed != "undefined" && surfCupSaveFailed) ? "<p class='fg-red'><b>NOT SAVED:</b> a height here did not reach storage - it will be lost if the program closes. Keep this window open, note the numbers, and tell Goat.</p>" : "") +
      "<p>" + surfMeasureRows() + "</p>" +
      "<p id='surfMeasureMsg' class='fg-cyan'></p>" +
      "<p>Press <b>Done</b> - then, back on the wizard's second screen, press <b>Build the job</b> (Side 2 asks for the finished height there).</p>" +
      "<p><button class='button' onclick='surfMeasureBack()'>Back</button></p>"
    );
    surfDialogRecenter("surfMeasureBody");
    return;
  }
  var p = surfMeasurePoints[surfMeasureStep];
  $("#surfMeasureBody").html(
    "<p style='font-size:1.15em;'>Point <b>" + (surfMeasureStep + 1) + " of 6</b> - <b>" + p.label + "</b></p>" + ((typeof surfCupSaveFailed != "undefined" && surfCupSaveFailed) ? "<p class='fg-red'><b>NOT SAVED:</b> a height here did not reach storage - it will be lost if the program closes. Keep this window open, note the numbers, and tell Goat.</p>" : "") +
    "<p>The carriage moves to the point by itself. Jog Z down until the bit just touches the slab, then hit <b>Set</b> -- or type the height into the point's box instead.</p>" +
    "<p>" + surfMeasureRows() + "</p>" +
    "<p id='surfMeasureMsg' class='fg-cyan'></p>" +
    surfJogPad() +
    "<p><button class='button success' onclick='surfMeasureRecord()'>Set</button> " +
    "<button class='button primary' onclick='surfMeasureMove()'>Move there</button> " +
    "<button class='button' onclick='surfMeasureBack()'>Back</button></p>" +
    "<p><small>Heights are in " + unit + ": <b>Set</b> pulls the height from the machine readout, or type one into a point's box -- after a crash, type all six back from your notes and the plan rebuilds. Z is zeroed off the wasteboard.</small></p>"
  );
  surfDialogRecenter("surfMeasureBody");
}

function surfMeasureBack() {
  if (surfMeasureStep > -1) {
    surfMeasureStep--;
  }
  surfMeasureRender();
  if (surfMeasureStep >= 0) {
    surfMeasureMove();
  }
}

function surfMeasureSetZero() {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first.");
    return;
  }
  sendGcode("G21\nG10 P0 L20 Z0\n");
  surfMeasureZeroDone();
}

function surfMeasureZeroDone() {
  surfMeasureStep = 0;
  surfMeasureRender();
  surfMeasureMove();
}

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


function surfMeasureMove() {
  if (!surfMeasureConnected()) {
    surfMeasureMsg("Not connected to the machine - connect first, then Move there.");
    return;
  }
  if (surfStartupLocked()) {
    surfMeasureMsg("Machine is locked - click Unlock & Home in the red banner at the top of the main window first.");
    return;
  }
  var p = surfMeasurePoints[surfMeasureStep];
  sendGcode("G53 G0 Z-2\n");
  sendGcode("G21 G90 G0 X" + p.x.toFixed(2) + " Y" + p.y.toFixed(2) + "\n");
  surfMeasureMsg("Moving to " + p.label + ". Jog Z down to touch, then Set.");
}

function surfMeasureRecord() {
  var st = surfStatus();
  if (!st || !st.machine || !st.machine.position || !st.machine.position.work) {
    surfMeasureMsg("No position reading from the machine yet.");
    return;
  }
  var z = st.machine.position.work.z;
  if (!isFinite(z)) {
    surfMeasureMsg("No position reading from the machine yet.");
    return;
  }
  var p = surfMeasurePoints[surfMeasureStep];
  var disp = surfCurrentUnits == "in" ? surfFmt(z / 25.4, 3) : surfFmt(z, 3);
  $(p.field).val(disp);
  var cupSaved = surfCupSaveHeights(); // SBL v3.1.8: the recorded height persists at once, not only at job generation; SBL v3.1.16: the write is VERIFIED -- a height that did not land says NOT SAVED below
  var warn = z <= 0.05 ? " <b class='fg-red'>That reading is ~0 - is Z zeroed on the WASTEBOARD and the bit touching the slab?</b>" : "";
  var saveWarn = cupSaved ? "" : " <b class='fg-red'>NOT SAVED - that height did not reach storage and will be lost if the program closes. Keep this window open and tell Goat.</b>";
  var unitWord = surfCurrentUnits == "in" ? " in" : " mm";
  surfMeasureStep++;
  surfMeasureRender();
  if (surfMeasureStep <= 5) {
    var n = surfMeasurePoints[surfMeasureStep];
    surfMeasureMove();
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn + saveWarn + " Moving to " + n.label + " - jog Z down and Set.");
  } else {
    surfMeasureMsg("Recorded " + p.label + " = " + disp + unitWord + "." + warn + saveWarn);
  }
}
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
  var cupSaved = surfCupSaveHeights(); // SBL v3.1.8's write, the same one Set makes: the height persists at once; SBL v3.1.16: verified, like Set
  var mm = surfCurrentUnits == "in" ? v * 25.4 : v;
  var warn = mm <= 0.05 ? " <b class='fg-red'>That height is ~0 -- is it measured up from the WASTEBOARD?</b>" : "";
  surfMeasureMsg("Typed " + p.label + " = " + disp + unitWord + " -- recorded, exactly as if you had touched it and pressed Set." + warn + (cupSaved ? "" : " <b class='fg-red'>NOT SAVED - that height did not reach storage and will be lost if the program closes. Keep this window open and tell Goat.</b>"));
}


// =====================================================================
// SBL (surfacing-v20, v3.1.4, Dec 12 2026): SLAB FLATTENING profile.
// Dennis dictated this at the machine while setting up to flatten
// Jsea's cupped-and-bowed crest blank (slab-flattening-design.md):
//   - Set bit diameter + depth of cut per pass (the wizard fields).
//   - Zero off the wasteboard - one path only, no skip.
//   - Jog to each of six positions ON the slab and CAPTURE the Z
//     height from the live readout. The capture dialogue carries
//     its own X/Y/Z jog buttons: the operator never exits the
//     wizard to move the carriage. Jogging goes through the same
//     sendGcode("$J=G91 G21 ...") path as the main window's jog
//     buttons, and is locked out while a job is running.
//   - The wizard NOTES the highest and lowest captured heights and
//     works the passes out by itself: total depth = highest -
//     lowest, pass count = ceil(total / depth-per-pass), levels
//     step down from the highest point and the final pass lands
//     exactly on the lowest point. No pass starts above the
//     highest point (no air carving) and none goes below the
//     lowest - and never below wasteboard zero.
//   - v3.1.4 (Dennis, 18:27-18:30 EST): the passes are SURFACE-
//     AWARE. The wizard shapes the slab's surface from the six
//     captures (each end's corner-middle-corner profile, blended
//     along the length) and trims every pass to the stretches
//     where wood actually stands above that pass - "skip the
//     air, cut only where wood is". The four CORNER captures lock
//     in the territory: the region is the quadrilateral through
//     them (inset by the bit radius), so a tapered slab - 13 in
//     at one end, 15 in at the other - is followed edge to edge
//     instead of being swept as a bounding box.
//   - Un-cupping is a two-sided job and the wizard says so, with
//     pictures: flatten one side, FLIP the slab, flatten the other
//     side against the true face. On Side 2 the wizard prompts
//     "What is your finish height?" and the passes run from the
//     flipped slab's captured heights down to that finish height.
//   - v3.1.10 (Dennis, 20:35 EST): STORED-ZERO REUSE. If a
//     wasteboard zero was already set in this wizard and is
//     on record, opening the wizard asks "Has the bit been
//     changed?" first -- bit unchanged, the stored zero
//     stands and the zero step is skipped; bit changed, the
//     fresh zero flow runs as always. The pass-direction
//     field is also labelled "Grain Direction" from this
//     version (Dennis, 20:33 EST) -- label only.
// =====================================================================

var surfSlabPoints = [];
// SBL (v3.1.17, item 1): hand-typed corner targets for
// corners not yet captured -- the capture diagram's
// corner boxes write here (surfSlabEditCorner), and
// surfSlabCornerTarget lays them over the layout grid,
// so a corner whose true X/Y Dennis types in is the
// corner the circle-side Z entry lands on. Session
// state only: once a corner is captured, its X/Y live
// in surfSlabPoints under the verified save, like
// every other point.
var surfSlabCornerEdits = {};
// SBL (v3.5.0, Dec 13 2026): THE UNIFIED LOOP WALK state --
// Dennis's one trip around the slab (dimensioning-and-
// machine-design.md, LOCKED spec): at each stop the user
// sets everything that belongs to that stop, in the order
// the loop meets it. Session state only, exactly like the
// corner edits: X/Y sets write INTO surfSlabCornerEdits and
// Z sets land INTO surfSlabPoints, so the walk produces the
// same corner + point state typed entry produces -- no
// parallel state, and everything downstream (the half-
// cutter compensation, dimension-to, the plan, the stored
// 0,0) works unchanged. surfSlabLoopLanded remembers which
// point indices THIS walk landed, so a later X/Y set in the
// same walk can refit a height set earlier in the loop
// (Z3 is set before its own corner's X2/Y2) onto its corner.
var surfSlabLoopStep = 0; // 0 = not walking, 1..14 = the set being made, 15 = the loop is complete
var surfSlabLoopLanded = {}; // point index -> true, for points this walk landed
var surfSlabLoopSets = [
  null,
  { label: "Y1", kind: "y", corner: 0, point: -1, title: "Corner 1 of 4 - the FRONT-LEFT corner: set Y1, the front edge", body: "Jog to the front-left corner. For Y1, touch the front edge - the edge closest to you: the cutter in front of the slab, the BACK side of the cutter just kissing that edge - then press Set Y1. This edge is Y0." },
  { label: "X1", kind: "x", corner: 0, point: -1, title: "Corner 1 of 4 - the FRONT-LEFT corner: set X1, the left edge", body: "Now the left edge, at the same corner: the cutter left of the slab, the RIGHT side of the cutter just kissing the slab's left edge - then press Set X1." },
  { label: "Z1", kind: "z", corner: 0, point: 0, title: "Corner 1 of 4 - the FRONT-LEFT corner: set Z1, its height", body: "Bring the bit over the front-left corner and lower it to a touch on the top face - then press Set Z1." },
  { label: "Z2", kind: "z", corner: -1, point: 1, title: "Middle of the left end: set Z2", body: "Move along the left end to its middle and lower the bit to a touch - then press Set Z2." },
  { label: "Z3", kind: "z", corner: 2, point: 2, title: "Corner 2 of 4 - the BACK-LEFT corner: set Z3, its height", body: "At the back-left corner, lower the bit to a touch on the top face - then press Set Z3. This corner's X and Y come next; the height you set here is refitted onto them when they land." },
  { label: "X2", kind: "x", corner: 2, point: -1, title: "Corner 2 of 4 - the BACK-LEFT corner: set X2, the left edge", body: "The left edge again, at its back end: the RIGHT side of the cutter just kissing the slab's left edge - then press Set X2." },
  { label: "Y2", kind: "y", corner: 2, point: -1, title: "Corner 2 of 4 - the BACK-LEFT corner: set Y2, the back edge", body: "Now the back edge at this corner: the cutter behind the slab, the FRONT side of the cutter just kissing the back edge - then press Set Y2." },
  { label: "Y3", kind: "y", corner: 3, point: -1, title: "Corner 3 of 4 - the BACK-RIGHT corner: set Y3, the back edge", body: "Across the back to the back-right corner: the FRONT side of the cutter just kissing the back edge - then press Set Y3." },
  { label: "X3", kind: "x", corner: 3, point: -1, title: "Corner 3 of 4 - the BACK-RIGHT corner: set X3, the right edge", body: "Now the right edge at this corner: the LEFT side of the cutter just kissing the slab's right edge - then press Set X3. This edge is where X = 0 comes from." },
  { label: "Z4", kind: "z", corner: 3, point: 3, title: "Corner 3 of 4 - the BACK-RIGHT corner: set Z4, its height", body: "Bring the bit over the back-right corner and lower it to a touch - then press Set Z4." },
  { label: "Z5", kind: "z", corner: -1, point: 4, title: "Middle of the right end: set Z5", body: "Move along the right end to its middle and lower the bit to a touch - then press Set Z5." },
  { label: "X4", kind: "x", corner: 5, point: -1, title: "Corner 4 of 4 - the FRONT-RIGHT corner: set X4, the right edge", body: "Down the right side to the front-right corner: the LEFT side of the cutter just kissing the slab's right edge - then press Set X4." },
  { label: "Y4", kind: "y", corner: 5, point: -1, title: "Corner 4 of 4 - the FRONT-RIGHT corner: set Y4, the front edge", body: "Now the front edge at this corner: the BACK side of the cutter just kissing the front edge - then press Set Y4." },
  { label: "Z6", kind: "z", corner: 5, point: 5, title: "Corner 4 of 4 - the FRONT-RIGHT corner: set Z6, its height", body: "Bring the bit over the front-right corner and lower it to a touch - then press Set Z6. That is the whole loop: four corners, six heights, one trip." }
];
// SBL (v3.5.0, item I, Dennis Dec 13 2026 ~15:58 EST):
// the Mini DRO rides the walk. "When moving to get X1,
// Y1, etc., mini DRO should be displayed" -- in the
// 14:54 video the DRO was hidden during the guided
// measuring. The walk shows it for the whole trip and
// hands it back exactly as it found it: the server
// already speaks openMiniDro / closeMiniDro and reports
// the window's state on every status broadcast
// (laststatus.miniDroOpen, index-v33); the mini DRO is
// its own always-on-top window, so the wizard dialog
// can never cover it. surfSlabLoopDroPrior records the
// state the walk found: true = it was already up (the
// walk leaves it up), false = the walk raised it (the
// walk puts it away at the end), null = no walk.
var surfSlabLoopDroPrior = null;
function surfSlabLoopDroShow() {
  try {
    var st = (typeof laststatus != "undefined") ? laststatus : null;
    surfSlabLoopDroPrior = !!(st && st.miniDroOpen);
    if (!surfSlabLoopDroPrior && (typeof socket != "undefined") && socket) { socket.emit('openMiniDro'); }
  } catch (loopDroErr) {}
}
function surfSlabLoopDroRestore() {
  try {
    if (surfSlabLoopDroPrior === false && (typeof socket != "undefined") && socket) { socket.emit('closeMiniDro'); }
  } catch (loopDroErr2) {}
  surfSlabLoopDroPrior = null;
}
var surfSlabConfirmStep = false; // SBL (v3.1.14): the corners confirm gate -- armed by the push that lands the sixth point, cleared by Confirm / Back
// SBL (v3.2.1, Item 4 -- Dennis's ruling, Dec 13 2026): a
// COMPLETE set restored from storage at open is re-confirmed
// before it is used -- "Is this the same slab?"
// surfSlabRestoredSet marks that the six on screen came from
// storage on this open (not from captures landed this
// session); surfSlabSlabAsked marks that the question has
// been answered on this open, so it fires once per open.
var surfSlabRestoredSet = false;
var surfSlabSlabAsked = false;
var surfSlabZeroed = false;

// SBL (v3.1.10, Dec 12 2026): STORED-ZERO REUSE state -- see
// surfSlabSaveZero below. surfSlabZeroStored holds the
// record ({ setAt: epoch ms }) when a wasteboard zero was
// set in this wizard's zero flow; surfSlabZeroAsked marks
// that Dennis has answered "bit changed" on this open (so
// the zero flow shows); surfSlabZeroFromStore marks that
// this session is running on the stored zero (the capture
// screens say so).
var surfSlabZeroStored = null;
var surfSlabZeroAsked = false;
var surfSlabZeroFromStore = false;
// SBL (v3.1.12): surfSlabZeroAffirmed marks that this
// session's zero came through the already-zeroed door
// (surfSlabZeroAlready) rather than the bit question --
// the capture screens' note (surfSlabZeroNote) word it
// differently, so what he actually said is what shows.
var surfSlabZeroAffirmed = false;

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
// v3.1.10 refines that rule (Dennis, 20:35 EST): when a
// stored wasteboard zero is on record, the wizard asks
// about the bit first, and an unchanged bit keeps the
// stored zero -- see surfSlabSaveZero / surfSlabLoadZero.
var SURF_SLAB_POINTS_KEY = "surfSlabPoints";

// SBL (v3.1.16): the save-failed flags. A verified save
// (surfSlabSavePoints / surfCupSaveHeights) that does
// not read back landed sets its flag; the capture and
// measure screens render a red NOT SAVED banner while
// the flag stands, and the next verified save clears
// it. Declared here so the flag is a real wizard
// global, not a state the screens have to guess at.
var surfSlabSaveFailed = false;
var surfCupSaveFailed = false;

function surfSlabSavePoints() {
  // SBL (v3.1.16): VERIFIED WRITE + MIRROR -- see the
  // v3.1.16 note at surfCupSaveHeights. Until now this
  // was fire-and-forget inside an empty catch: on
  // Dec 12 2026 the slab points (and the Cup heights)
  // were lost without a trace and without a word --
  // the 'surfSlabPoints' key was never on the laptop's
  // disk at all. Now the write counts only when it
  // READS BACK byte-identical; the same points are
  // mirrored into lastSurfacingTool.surfaceSlabPoints
  // (the fallback the loader has always documented);
  // and a write that does not land sets
  // surfSlabSaveFailed, which the capture screens show
  // as a red NOT SAVED banner. Returns true only on a
  // verified landing.
  var okWrite = false;
  var payload = null;
  try { payload = JSON.stringify(surfSlabPoints); } catch (e) { payload = null; }
  if (payload !== null) {
    try {
      localStorage.setItem(SURF_SLAB_POINTS_KEY, payload);
      okWrite = localStorage.getItem(SURF_SLAB_POINTS_KEY) === payload;
    } catch (e) { okWrite = false; }
    if (okWrite) {
      try {
        var rawM = localStorage.getItem("lastSurfacingTool");
        var dataM = rawM ? JSON.parse(rawM) : {};
        if (dataM && typeof dataM == "object") {
          dataM.surfaceSlabPoints = surfSlabPoints;
          localStorage.setItem("lastSurfacingTool", JSON.stringify(dataM));
        }
      } catch (e) {}
    }
  }
  surfSlabSaveFailed = !okWrite;
  if (!okWrite && typeof printLog == "function") {
    try { printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>A captured point could NOT be saved on this computer - it will be lost if the program closes. Keep the wizard open and tell Goat.</span>"); } catch (e) {}
  }
  return okWrite;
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
  // SBL (v3.1.16): FALLBACK -- the form store's copy.
  // surfSlabSavePoints mirrors every capture into
  // lastSurfacingTool.surfaceSlabPoints as it writes
  // the dedicated key; if the dedicated key is missing
  // (the Dec 12 2026 loss: the key was never on the
  // laptop at all), the mirror is the second chance --
  // the same fallback populateSurfaceToolForm has
  // always applied on open, now honoured by the
  // loader itself.
  try {
    var raw2 = localStorage.getItem("lastSurfacingTool");
    var data2 = raw2 ? JSON.parse(raw2) : null;
    var arr2 = data2 && data2.surfaceSlabPoints;
    if (arr2 && Object.prototype.toString.call(arr2) === "[object Array]") {
      var out2 = [];
      for (var j2 = 0; j2 < arr2.length && out2.length < 6; j2++) {
        var q2 = arr2[j2];
        if (q2 && isFinite(parseFloat(q2.x)) && isFinite(parseFloat(q2.y)) && isFinite(parseFloat(q2.z))) {
          out2.push({ x: parseFloat(q2.x), y: parseFloat(q2.y), z: parseFloat(q2.z) });
        }
      }
      if (out2.length) { surfSlabPoints = out2; return true; }
    }
  } catch (e) {}
  return false;
}


// SBL (v3.1.10, Dec 12 2026): STORED-ZERO REUSE -- Dennis,
// live at the machine on v3.1.9 (20:35 EST): if Z was
// already zeroed off the wasteboard and that zero is stored,
// then when the flattening wizard opens it should ask "Has
// the bit been changed?" Bit NOT changed -> revert to the
// stored zero, skip the zeroing step, proceed on the stored
// Z0. Bit changed -> the fresh zero-off-the-wasteboard flow
// runs, as now. This REFINES the earlier standing rule ("Z
// is always re-zeroed first"): re-zeroing is forced only
// when the bit changed.
// The record kept here is only the FACT and the MOMENT a
// wasteboard zero was set in this wizard's zero flow -- the
// work zero itself lives in the controller's EEPROM, exactly
// as today (G10 P0 L20 Z0). Nothing is sent to the machine
// when the stored zero is reused: there is nothing to send.
// "Clear all captured points" deliberately does NOT clear
// this record: the points belong to a slab, the zero belongs
// to the bit in the spindle -- clearing one must never
// silently drop the other.
var SURF_SLAB_ZERO_KEY = "surfSlabZero";

function surfSlabSaveZero() {
  surfSlabZeroStored = { setAt: Date.now() };
  try { localStorage.setItem(SURF_SLAB_ZERO_KEY, JSON.stringify(surfSlabZeroStored)); } catch (e) {}
}

function surfSlabLoadZero() {
  surfSlabZeroStored = null;
  var raw = null;
  try { raw = localStorage.getItem(SURF_SLAB_ZERO_KEY); } catch (e) {}
  if (!raw) { return false; }
  var rec = null;
  try { rec = JSON.parse(raw); } catch (e) { return false; }
  if (rec && isFinite(parseFloat(rec.setAt))) {
    surfSlabZeroStored = { setAt: parseFloat(rec.setAt) };
    return true;
  }
  return false;
}

function surfSlabZeroWhen() {
  if (!surfSlabZeroStored || !isFinite(surfSlabZeroStored.setAt)) { return "earlier"; }
  try { return new Date(surfSlabZeroStored.setAt).toLocaleString(); } catch (e) { return "earlier"; }
}

function surfSlabZeroNote() {
  // Shown on the capture screens while this session runs on
  // the stored zero, so it is never a silent assumption.
  if (!surfSlabZeroFromStore || !surfSlabZeroStored) { return ""; }
  if (surfSlabZeroAffirmed) {
    // SBL v3.1.12: the zero came through the already-zeroed
    // door -- the note says what he actually said.
    return "<p><b>Z zero: you said Z was already zeroed off the wasteboard</b> (recorded " + surfSlabZeroWhen() + ") - the zero step was skipped and nothing was sent to the machine.</p>";
  }
  return "<p><b>Z zero: using the stored wasteboard zero</b> (set " + surfSlabZeroWhen() + ") - you said the bit has not changed, so the zero step was skipped.</p>";
}

function surfSlabZeroUseStored() {
  // The NO answer: the bit has NOT changed -- the stored
  // wasteboard zero stands. No G-code is sent (the zero
  // lives in the controller already); the flow proceeds
  // straight to capturing on the stored Z0.
  surfSlabZeroed = true;
  surfSlabZeroFromStore = true;
  surfSlabRender();
  surfSlabMsg("Using the stored wasteboard zero (set " + surfSlabZeroWhen() + ") - the bit has not changed, so there was nothing to re-zero. Capture away.");
}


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

function surfSlabZeroBitChanged() {
  // The YES answer: a changed bit means a fresh zero -- the
  // zero flow runs exactly as it always has, and setting
  // the new zero refreshes the stored record
  // (surfSlabSetZero -> surfSlabSaveZero).
  surfSlabZeroAsked = true;
  surfSlabRender();
  surfSlabMsg("Bit changed - set a fresh Z zero off the wasteboard below, same as always.");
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

// --- SBL (v3.2.2, Dec 13 2026): HALF-CUTTER COMPENSATION,
// DIMENSION-TO, AND THE STORED DIMENSIONED 0,0 ---------
// Dennis's principle, dictated Dec 13 2026 ~13:47-13:53
// EST: the user sets each edge by touching the cutter's
// FLANK to the slab's edge -- left flank to the slab's
// right side, right flank to the left side, the back
// flank to the operator-side front edge (Y0), the front
// flank to the back edge. Every recorded spindle-center
// reading therefore sits half a bit diameter OUTSIDE the
// true edge, and the true width / length is the
// spindle-to-spindle distance MINUS one full bit
// diameter. His ruling (~13:54 EST, tapped): "Yes --
// take the half-cutter out of the corner readings."
// Only after that compensation is the slab's true 0,0
// defined -- "No guessing where 0,0 would ever be again
// for those without a probe."
//
// Governing principle (Dennis, ~13:56 EST): "Everything
// based off initial coordinates set." surfSlabTruePoints
// is the ONE compensation point: it derives the true
// set from the readings, and everything downstream --
// the locked quadrilateral, the printed set positions,
// the dimensions, the dimension-to rectangle, the plan,
// and the stored dimensioned 0,0 -- derives from that
// set and nothing else. No second origin is ever
// established. The pass generation's own radius inset
// (surfSlabInsetQuad) is NOT touched: it operates on
// the now-true outline as designed, so the bit's edge
// just reaches the slab's real edges -- the cutter is
// compensated exactly once, here. Z is untouched:
// heights are captured with the bit over the point, no
// flank offset.
function surfSlabFormDiaMm() {
  var d = parseFloat($("#surfaceDiameter").val());
  return surfCurrentUnits == "in" ? d * 25.4 : d;
}

function surfSlabTruePoints(points, diaMm) {
  // The compensated ("true") set for a set of readings.
  // Corners take their vertices from the readings'
  // quadrilateral inset by the bit radius -- exact for a
  // skewed quad, where a per-axis shift would misplace a
  // slanted edge's corner. Each end middle shifts by the
  // mean of its own end's two corner shifts (its end is
  // its two nearest corners, the surface model's own
  // rule). When the layout does not classify, or the
  // inset collapses, the fallback is per-axis extremes:
  // a reading on an axis extreme moves in by the radius,
  // an interior reading stands. Z is copied unchanged.
  if (!points || !points.length) { return []; }
  var out = [];
  for (var i = 0; i < points.length; i++) {
    out.push({ x: points[i].x, y: points[i].y, z: points[i].z });
  }
  var r = diaMm / 2;
  if (!isFinite(r) || r <= 0) { return out; }
  if (points.length == 6) {
    var cls = surfSlabCorners(points);
    if (cls) {
      var rawQuad = surfSlabOrderQuad(cls.corners);
      var trueQuad = surfSlabInsetQuad(rawQuad, r);
      if (trueQuad) {
        // Snap the compensated coordinates to 1e-6 mm:
        // the inset intersections carry floating-point
        // noise at the 1e-13 level, and the surface
        // model downstream is threshold-sensitive at
        // its boundary lines -- a nanometre snap keeps
        // the true set clean without moving anything a
        // machine could feel.
        var r6 = function(v) { return Math.round(v * 1e6) / 1e6; };
        var shifts = [];
        for (var c = 0; c < 4; c++) {
          var cnr = cls.corners[c];
          var pos = rawQuad.indexOf(cnr);
          var ci2 = points.indexOf(cnr);
          out[ci2].x = r6(trueQuad[pos].x);
          out[ci2].y = r6(trueQuad[pos].y);
          shifts.push({ x: out[ci2].x - cnr.x, y: out[ci2].y - cnr.y });
        }
        for (var mIdx = 0; mIdx < cls.middles.length; mIdx++) {
          var mp = cls.middles[mIdx];
          var dists = [];
          for (var c3 = 0; c3 < 4; c3++) {
            var ddx = cls.corners[c3].x - mp.x, ddy = cls.corners[c3].y - mp.y;
            dists.push({ i: c3, d: ddx * ddx + ddy * ddy });
          }
          dists.sort(function(aa, bb) { return aa.d - bb.d; });
          var sh1 = shifts[dists[0].i], sh2 = shifts[dists[1].i];
          var mi2 = points.indexOf(mp);
          out[mi2].x = r6(mp.x + (sh1.x + sh2.x) / 2);
          out[mi2].y = r6(mp.y + (sh1.y + sh2.y) / 2);
        }
        return out;
      }
    }
  }
  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, j;
  for (j = 0; j < points.length; j++) {
    if (points[j].x < minX) { minX = points[j].x; }
    if (points[j].x > maxX) { maxX = points[j].x; }
    if (points[j].y < minY) { minY = points[j].y; }
    if (points[j].y > maxY) { maxY = points[j].y; }
  }
  var tol = Math.max(1, r);
  for (j = 0; j < out.length; j++) {
    if (Math.abs(out[j].x - minX) <= tol) { out[j].x += r; }
    else if (Math.abs(out[j].x - maxX) <= tol) { out[j].x -= r; }
    if (Math.abs(out[j].y - minY) <= tol) { out[j].y += r; }
    else if (Math.abs(out[j].y - maxY) <= tol) { out[j].y -= r; }
  }
  return out;
}

function surfSlabDatumFrame(truePts) {
  // The datum frame of the true set: the front edge is
  // the locked quadrilateral's edge with the lowest
  // midpoint Y (the operator side -- Y0, touched by the
  // cutter's back flank); TRUE 0,0 is that edge's
  // max-X endpoint (the slab's right side, touched by
  // the cutter's left flank -- the first X edge touched
  // is the X datum). uW runs from 0,0 along the front
  // edge; uL runs from 0,0 along the other edge there.
  // measW / measL are the measured extents of the true
  // quad along those axes. Null when the corners do not
  // classify.
  var cls = surfSlabCorners(truePts);
  if (!cls) { return null; }
  var quad = surfSlabOrderQuad(cls.corners);
  var bestEdge = -1, bestMid = Infinity, i;
  for (i = 0; i < 4; i++) {
    var midY = (quad[i].y + quad[(i + 1) % 4].y) / 2;
    if (midY < bestMid) { bestMid = midY; bestEdge = i; }
  }
  var ea = quad[bestEdge], eb = quad[(bestEdge + 1) % 4];
  var origin = ea.x >= eb.x ? ea : eb;
  var other = origin === ea ? eb : ea;
  var wLen = Math.sqrt((other.x - origin.x) * (other.x - origin.x) + (other.y - origin.y) * (other.y - origin.y));
  if (!(wLen > 1e-9)) { return null; }
  var uW = { x: (other.x - origin.x) / wLen, y: (other.y - origin.y) / wLen };
  var lPt = origin === ea ? quad[(bestEdge + 3) % 4] : quad[(bestEdge + 2) % 4];
  var lLen = Math.sqrt((lPt.x - origin.x) * (lPt.x - origin.x) + (lPt.y - origin.y) * (lPt.y - origin.y));
  if (!(lLen > 1e-9)) { return null; }
  var uL = { x: (lPt.x - origin.x) / lLen, y: (lPt.y - origin.y) / lLen };
  var measW = 0, measL = 0;
  for (i = 0; i < 4; i++) {
    var dw = (quad[i].x - origin.x) * uW.x + (quad[i].y - origin.y) * uW.y;
    var dl = (quad[i].x - origin.x) * uL.x + (quad[i].y - origin.y) * uL.y;
    if (dw > measW) { measW = dw; }
    if (dl > measL) { measL = dl; }
  }
  return { quad: quad, origin: { x: origin.x, y: origin.y }, uW: uW, uL: uL, measW: measW, measL: measL };
}

function surfSlabPointInQuad(pt, quad) {
  // Inside-or-on test against the ACTUAL locked
  // quadrilateral (CCW): the point must sit on the
  // interior side of every edge. A general quad -- a
  // trapezoid included -- never a bounding box.
  for (var i = 0; i < 4; i++) {
    var p = quad[i], q = quad[(i + 1) % 4];
    var cr = (q.x - p.x) * (pt.y - p.y) - (q.y - p.y) * (pt.x - p.x);
    if (cr < -1e-6) { return false; }
  }
  return true;
}

function surfSlabMaxT(origin, dir, quad) {
  // How far a ray from an inside point can travel along
  // dir before it leaves the convex locked quad
  // (Cyrus-Beck against the four edges).
  var tMax = Infinity;
  for (var i = 0; i < 4; i++) {
    var p = quad[i], q = quad[(i + 1) % 4];
    var ex = q.x - p.x, ey = q.y - p.y;
    var c0 = ex * (origin.y - p.y) - ey * (origin.x - p.x);
    var cd = ex * dir.y - ey * dir.x;
    if (Math.abs(cd) < 1e-12) {
      if (c0 < -1e-9) { return 0; }
      continue;
    }
    var t = -c0 / cd;
    if (cd < 0 && t < tMax) { tMax = t; }
  }
  return isFinite(tMax) ? Math.max(tMax, 0) : 0;
}

function surfSlabMaxRect(fr) {
  // SBL (v3.5.9, Dec 14 2026): THE MAX RECTANGLE
  // (Dennis's ruling, ~03:29-03:38 EST). The largest
  // true rectangle that fits inside the measured
  // quadrilateral, worked in the squared frame
  // surfSlabTargetRect builds -- front edge the
  // reference line, the side axis its perpendicular,
  // corner 1 the focal point: the rectangle's sides
  // run along the frame axes and it seats where the
  // slant leaves room, never behind corner 1 along
  // either axis. Fully general -- any measured
  // quadrilateral, any slant direction: the width
  // the wood gives at a seat is read off the quad's
  // own edges, and the seat / depth search walks
  // every height the corners define (Dennis's worked
  // example is the reference case: an edge planting
  // upward at 15 degrees across a 15-inch blank
  // climbs h = 15 x tan(15 deg), about 4.02 in, and
  // the rectangle seats where the slant has climbed
  // to -- its corner 1 offset from corner 1 by that
  // same h along the frame). Returns { w, l, a, b }:
  // the size, and the seat as offsets from corner 1
  // (a along the front edge, b up the side axis).
  // Null when the quad gives no rectangle worth the
  // name.
  var quad = fr.quad, O = fr.origin, uW = fr.uW, uL = fr.uL;
  var fp = [], i, j;
  for (i = 0; i < 4; i++) {
    fp.push({ w: (quad[i].x - O.x) * uW.x + (quad[i].y - O.y) * uW.y, l: (quad[i].x - O.x) * uL.x + (quad[i].y - O.y) * uL.y });
  }
  var lMax = 0;
  for (i = 0; i < 4; i++) { if (fp[i].l > lMax) { lMax = fp[i].l; } }
  if (!(lMax > 0.01)) { return null; }
  // The cross-section at frame height l: the width
  // interval the wood gives there, read off the four
  // edges (a corner exactly on the line counts).
  function spanAt(l) {
    var lo = Infinity, hi = -Infinity;
    for (var e = 0; e < 4; e++) {
      var p = fp[e], q = fp[(e + 1) % 4];
      var dp = p.l - l, dq = q.l - l;
      if (Math.abs(dp) < 1e-12) { if (p.w < lo) { lo = p.w; } if (p.w > hi) { hi = p.w; } }
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        var w = p.w + (q.w - p.w) * (dp / (dp - dq));
        if (w < lo) { lo = w; }
        if (w > hi) { hi = w; }
      }
    }
    return isFinite(lo) ? [lo, hi] : null;
  }
  // The fit at seat b for depth L: cross-sections
  // bend only at corner heights, so the span's ends
  // and the corner heights inside it decide -- the
  // left offset is the furthest the wood's left edge
  // reaches into the frame over the span (never
  // behind corner 1), the width what the narrowest
  // right edge leaves of it.
  function fitAt(b, L) {
    var hs = [b, b + L], k;
    for (k = 0; k < 4; k++) { if (fp[k].l > b && fp[k].l < b + L) { hs.push(fp[k].l); } }
    var loMax = -Infinity, hiMin = Infinity;
    for (var m = 0; m < hs.length; m++) {
      var sp = spanAt(hs[m]);
      if (!sp) { return { a: 0, w: 0 }; }
      if (sp[0] > loMax) { loMax = sp[0]; }
      if (sp[1] < hiMin) { hiMin = sp[1]; }
    }
    var a = Math.max(loMax, 0);
    return { a: a, w: hiMin - a };
  }
  // The best width at a given depth: for fixed L the
  // width is piecewise linear in the seat and bends
  // only where the span's ends cross a corner
  // height, so those seats decide. Ties go to the
  // seat nearest corner 1 -- corner 1 is the focal
  // point.
  function bestAtDepth(L) {
    var bs = [0, lMax - L], k;
    for (k = 0; k < 4; k++) {
      if (fp[k].l >= 0 && fp[k].l <= lMax - L) { bs.push(fp[k].l); }
      var bb = fp[k].l - L;
      if (bb >= 0 && bb <= lMax - L) { bs.push(bb); }
    }
    var best = null;
    for (var n = 0; n < bs.length; n++) {
      var f = fitAt(bs[n], L);
      if (!(f.w > 0)) { continue; }
      if (!best || f.w > best.w + 1e-9) { best = { w: f.w, a: f.a, b: bs[n] }; continue; }
      if (Math.abs(f.w - best.w) <= 1e-9 && (bs[n] < best.b - 1e-9 || (Math.abs(bs[n] - best.b) <= 1e-9 && f.a < best.a - 1e-9))) { best = { w: f.w, a: f.a, b: bs[n] }; }
    }
    return best;
  }
  // Depths worth testing: every corner height, every
  // difference of corner heights, and what each
  // leaves of the full depth -- the width's shape
  // can only change there. Between two of them the
  // area is a single smooth curve, so a ternary
  // polish of each stretch finds its peak.
  var evs = [lMax];
  for (i = 0; i < 4; i++) {
    if (fp[i].l > 0) { evs.push(fp[i].l); }
    for (j = 0; j < 4; j++) { var dd = fp[i].l - fp[j].l; if (dd > 0) { evs.push(dd); } }
    var d2 = lMax - fp[i].l; if (d2 > 0) { evs.push(d2); }
  }
  evs.sort(function(x, y) { return x - y; });
  var depths = [];
  for (i = 0; i < evs.length; i++) {
    if (evs[i] > 1e-9 && evs[i] <= lMax + 1e-9 && (depths.length === 0 || evs[i] - depths[depths.length - 1] > 1e-9)) { depths.push(Math.min(evs[i], lMax)); }
  }
  var best = null;
  function consider(L) {
    if (!(L > 0) || L > lMax) { return; }
    var f = bestAtDepth(L);
    if (!f) { return; }
    var area = f.w * L;
    if (!best || area > best.area + 1e-9 || (Math.abs(area - best.area) <= 1e-9 && (f.b < best.b - 1e-9 || (Math.abs(f.b - best.b) <= 1e-9 && f.a < best.a - 1e-9)))) {
      best = { w: f.w, l: L, a: f.a, b: f.b, area: area };
    }
  }
  for (i = 0; i < depths.length; i++) { consider(depths[i]); }
  var bounds = [0].concat(depths);
  for (i = 0; i + 1 < bounds.length; i++) {
    var lo = bounds[i], hi = bounds[i + 1];
    for (var it = 0; it < 60; it++) {
      var m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
      var g1 = bestAtDepth(m1), g2 = bestAtDepth(m2);
      var a1 = g1 ? g1.w * m1 : 0, a2 = g2 ? g2.w * m2 : 0;
      if (a1 < a2) { lo = m1; } else { hi = m2; }
    }
    consider((lo + hi) / 2);
  }
  if (!best || !(best.w > 0.01) || !(best.l > 0.01)) { return null; }
  return { w: best.w, l: best.l, a: best.a, b: best.b };
}

function surfSlabTargetRect(truePts, wMm, lMm, diaMm) {
  // DIMENSION-TO (Dennis, Dec 13 2026 ~13:55-13:59 EST):
  // the finished rectangle, anchored at true 0,0 on BOTH
  // axes -- width along the front (Y0) edge, length from
  // Y0 along the datum side edge ("And then parallel
  // for y height"). An axis with no target takes its
  // measured extent. The rectangle must FIT inside the
  // actual locked quadrilateral as anchored: the set
  // points are the truth, and when they do not contain
  // the requested size the answer is a refusal with a
  // counter-offer -- never invented material, never a
  // shifted anchor, never a quietly shrunk request.
  var fr = surfSlabDatumFrame(truePts);
  if (!fr) { return { refusal: true, best: null, origin: null, askedW: wMm, askedL: lMm }; }
  // SBL (v3.5.1, Dec 13 2026): ITEM D AS RULED (Dennis,
  // ~16:31 EST: "Anchor 0,0 at corner 1 -- X1, Y1
  // becomes X0, Y0 as I designed it"). The dimension-to
  // rectangle -- and with it the stored dimensioned
  // 0,0 -- anchors at CORNER 1, the compensated
  // position of the front-left corner (X1/Y1), not at
  // the datum frame's own origin (the front edge's
  // max-X end). The frame is rebuilt from the same
  // locked quadrilateral: corner 1 is the front edge's
  // other endpoint; uW runs back along the front edge;
  // uL runs along corner 1's own side edge; the extents
  // are the same honest projections, taken from corner
  // 1. Everything downstream in this function -- the
  // fit test, the territory, the counter-offer -- works
  // in the rebuilt frame exactly as it worked in the
  // datum frame. The datum frame itself is untouched:
  // the difference is exactly this anchoring (the
  // v3.5.0 gate record measured it; harness BN proves
  // the ruled side).
  var c1Quad = fr.quad;
  var c1Edge = -1, c1Mid = Infinity, ci;
  for (ci = 0; ci < 4; ci++) {
    var c1MidY = (c1Quad[ci].y + c1Quad[(ci + 1) % 4].y) / 2;
    if (c1MidY < c1Mid) { c1Mid = c1MidY; c1Edge = ci; }
  }
  var c1Ea = c1Quad[c1Edge], c1Eb = c1Quad[(c1Edge + 1) % 4];
  // The datum frame took the front edge's max-X end as
  // its origin (and returns that origin as a copy, so
  // it cannot be recognised by reference): corner 1 is
  // the same edge's other end, by the frame's own
  // discriminator. Its side neighbour is the quad
  // vertex beside it that is not the front edge's far
  // end -- all comparisons here stay inside the quad's
  // own vertex objects.
  var c1Pt = (c1Ea.x < c1Eb.x) ? c1Ea : c1Eb;
  var c1Mate = (c1Pt === c1Ea) ? c1Eb : c1Ea;
  var c1Pos = c1Quad.indexOf(c1Pt);
  var c1NA = c1Quad[(c1Pos + 1) % 4], c1NB = c1Quad[(c1Pos + 3) % 4];
  var c1Side = (c1NA === c1Mate) ? c1NB : c1NA;
  var c1LLen = Math.sqrt((c1Side.x - c1Pt.x) * (c1Side.x - c1Pt.x) + (c1Side.y - c1Pt.y) * (c1Side.y - c1Pt.y));
  if (!(c1LLen > 1e-9)) { return { refusal: true, best: null, origin: null, askedW: wMm, askedL: lMm }; }
  var c1UW = { x: -fr.uW.x, y: -fr.uW.y };
  var c1UL = { x: (c1Side.x - c1Pt.x) / c1LLen, y: (c1Side.y - c1Pt.y) / c1LLen };
  // SBL (v3.5.8, Dec 14 2026): AUTO-SQUARING --
  // Dennis's ruling (~03:09-03:10 EST: right angles
  // at the corners, the front edge the reference).
  // The frame is squared to a TRUE RECTANGLE: the
  // side axis is the front edge's own perpendicular,
  // not the slab's possibly-slanted side edge, so
  // opposite sides come out parallel and every
  // corner a right angle, and the width/length this
  // frame reports are the rectangle's side lengths.
  // The measured quad still judges the fit below --
  // a rectangle that pokes off the real wood refuses
  // with the counter-offer, exactly as before. On a
  // slab whose side edge already stands square to
  // its front edge the perpendicular IS that edge
  // (bit for bit on an axis-aligned capture), so
  // squared and unsquared frames agree there and
  // the jobs do not change. The guard keeps the
  // measured edge if the geometry ever ran the
  // other way (the frame's established handedness
  // says it cannot).
  var c1Perp = { x: -c1UW.y, y: c1UW.x };
  if (c1Perp.x * c1UL.x + c1Perp.y * c1UL.y > 0) { c1UL = c1Perp; }
  var c1MeasW = 0, c1MeasL = 0;
  for (ci = 0; ci < 4; ci++) {
    var c1Dw = (c1Quad[ci].x - c1Pt.x) * c1UW.x + (c1Quad[ci].y - c1Pt.y) * c1UW.y;
    var c1Dl = (c1Quad[ci].x - c1Pt.x) * c1UL.x + (c1Quad[ci].y - c1Pt.y) * c1UL.y;
    if (c1Dw > c1MeasW) { c1MeasW = c1Dw; }
    if (c1Dl > c1MeasL) { c1MeasL = c1Dl; }
  }
  fr = { quad: c1Quad, origin: { x: c1Pt.x, y: c1Pt.y }, uW: c1UW, uL: c1UL, measW: c1MeasW, measL: c1MeasL };
  var W = (isFinite(wMm) && wMm > 0) ? wMm : fr.measW;
  var L = (isFinite(lMm) && lMm > 0) ? lMm : fr.measL;
  var O = fr.origin;
  function ptAt(w, l) { return { x: O.x + w * fr.uW.x + l * fr.uL.x, y: O.y + w * fr.uW.y + l * fr.uL.y }; }
  // CCW order (the inset machinery walks CCW quads):
  // from 0,0 up the datum side first, then across.
  // SBL (v3.5.1): in the corner-1 frame the axis pair
  // is left-handed (its cross product is positive,
  // where the datum frame's is negative), so there
  // the same listing would run clockwise -- list the
  // width side first instead. Same four corners.
  var rect = (fr.uW.x * fr.uL.y - fr.uW.y * fr.uL.x) > 0
    ? [ptAt(0, 0), ptAt(W, 0), ptAt(W, L), ptAt(0, L)]
    : [ptAt(0, 0), ptAt(0, L), ptAt(W, L), ptAt(W, 0)];
  var fits = true, i;
  for (i = 0; i < 4; i++) {
    if (!surfSlabPointInQuad(rect[i], fr.quad)) { fits = false; }
  }
  if (fits) {
    var terr = surfSlabInsetQuad(rect, diaMm / 2);
    if (!terr) {
      return { refusal: true, best: null, origin: { x: O.x, y: O.y }, askedW: W, askedL: L, bitTooWide: true };
    }
    return { rect: rect, territory: terr, origin: { x: O.x, y: O.y }, w: W, l: L };
  }
  // The counter-offer (Dennis, ~14:02 EST): "The best we
  // can make this piece is xx wide and yy long." Width
  // and length trade off in a trapezoid, so the best
  // pair is computed honestly from the quad: prefer
  // keeping the requested LENGTH and maximising width;
  // when the length itself cannot stand as anchored,
  // keep the width and maximise length; when neither
  // stands alone, take the full length the datum edge
  // gives and the width that stands at that length.
  var best = null;
  var pL = ptAt(0, L), pW = ptAt(W, 0);
  if (surfSlabPointInQuad(pL, fr.quad)) {
    best = { w: Math.min(W, surfSlabMaxT(O, fr.uW, fr.quad), surfSlabMaxT(pL, fr.uW, fr.quad)), l: L, kept: "length" };
  } else if (surfSlabPointInQuad(pW, fr.quad)) {
    best = { w: W, l: Math.min(L, surfSlabMaxT(O, fr.uL, fr.quad), surfSlabMaxT(pW, fr.uL, fr.quad)), kept: "width" };
  } else {
    var l0 = surfSlabMaxT(O, fr.uL, fr.quad);
    var pL0 = ptAt(0, l0);
    best = { w: Math.min(surfSlabMaxT(O, fr.uW, fr.quad), surfSlabMaxT(pL0, fr.uW, fr.quad)), l: l0, kept: "neither" };
  }
  if (best && (!(best.w > 0.01) || !(best.l > 0.01))) { best = null; }
  // SBL (v3.5.9, Dec 14 2026): THE MAX-RECTANGLE
  // COUNTER-OFFER (Dennis's ruling, ~03:29-03:38 EST:
  // "Program could say max rectangular piece you can
  // get from this trapezoidal blank is X by Y
  // inches"). The anchored frame cannot always seat
  // a rectangle -- an acute corner at corner 1 (the
  // 82-degree sketch) refuses every anchored ask, and
  // the kept-dimension offer above dies with it -- so
  // the counter-offer is now the LARGEST true
  // rectangle the measured quad gives in the squared
  // frame, corner 1 the focal point of the sizing.
  // When the ask IS that rectangle (the accept path
  // stores the offered size, floored a hair under,
  // and asks again), the job seats on the rectangle
  // itself: its own corner 1 is the origin -- "New
  // corner 1 becomes 0,0" -- and the datum
  // re-anchors there through the same chain as any
  // dimension-to.
  var maxR = surfSlabMaxRect(fr);
  if (maxR) {
    var seatO = { x: O.x + maxR.a * fr.uW.x + maxR.b * fr.uL.x, y: O.y + maxR.a * fr.uW.y + maxR.b * fr.uL.y };
    if (W <= maxR.w + 1e-6 && L <= maxR.l + 1e-6 && W >= maxR.w - 0.03 && L >= maxR.l - 0.03) {
      var ptAtS = function(w, l) { return { x: seatO.x + w * fr.uW.x + l * fr.uL.x, y: seatO.y + w * fr.uW.y + l * fr.uL.y }; };
      var sRect = (fr.uW.x * fr.uL.y - fr.uW.y * fr.uL.x) > 0
        ? [ptAtS(0, 0), ptAtS(W, 0), ptAtS(W, L), ptAtS(0, L)]
        : [ptAtS(0, 0), ptAtS(0, L), ptAtS(W, L), ptAtS(W, 0)];
      var sTerr = surfSlabInsetQuad(sRect, diaMm / 2);
      if (!sTerr) {
        return { refusal: true, best: null, origin: seatO, askedW: W, askedL: L, bitTooWide: true };
      }
      return { rect: sRect, territory: sTerr, origin: seatO, w: W, l: L, seated: true };
    }
    best = { w: maxR.w, l: maxR.l, kept: "max", maxRect: true };
    return { refusal: true, askedW: W, askedL: L, best: best, origin: { x: O.x, y: O.y }, maxRect: { origin: seatO, a: maxR.a, b: maxR.b } };
  }
  return { refusal: true, askedW: W, askedL: L, best: best, origin: { x: O.x, y: O.y } };
}

function surfSlabTargetsMm() {
  var x = parseFloat($("#surfaceSlabTargetX").val());
  var y = parseFloat($("#surfaceSlabTargetY").val());
  return {
    x: isFinite(x) ? surfSlabToMm(x) : 0,
    y: isFinite(y) ? surfSlabToMm(y) : 0
  };
}

function surfSlabFinalDepthMm() {
  // The typed finished thickness (the FINAL
  // DIMENSIONS' third number), canonical mm; 0 when
  // unset -- no target, Side 1 planes to the lowest
  // point exactly as before.
  var d = parseFloat($("#surfaceSlabFinalDepth").val());
  return isFinite(d) ? surfSlabToMm(d) : 0;
}

function surfSlabFormFinalDepthMm() {
  // The same value read the way the plan reads the
  // finish height (the holder rides in display
  // units; surfSlabFormFinishMm's pattern).
  var f = parseFloat($("#surfaceSlabFinalDepth").val());
  return surfCurrentUnits == "in" ? f * 25.4 : f;
}

function surfSlabTargetDisp(sel) {
  var v = parseFloat($(sel).val());
  return (isFinite(v) && v > 0) ? $(sel).val() : "";
}

function surfSlabStoredOriginMm() {
  // The stored dimensioned 0,0 (Dennis, ~14:05 EST:
  // "when the piece is dimensional to user spec say 15
  // x 20 rectangle, 0,0 is now recalculate and
  // stored"). It is a recorded derivation from the
  // initial compensated coordinates set -- persisted in
  // the form store the way the points are, read back on
  // every reopen -- never a second origin.
  var x = parseFloat($("#surfaceSlabOriginX").val());
  var y = parseFloat($("#surfaceSlabOriginY").val());
  if (!isFinite(x) || !isFinite(y)) { return null; }
  return { x: surfSlabToMm(x), y: surfSlabToMm(y) };
}

function surfSlabUpdateStoredOrigin() {
  // Recalculate the dimensioned 0,0 from the initial
  // compensated coordinates set and store it. With a
  // dimension-to target it is the target rectangle's
  // anchor corner; without one it is the true datum
  // corner itself. Returns the origin (mm) or null.
  if (!surfSlabPoints || surfSlabPoints.length != 6) { return null; }
  var dia = surfSlabFormDiaMm();
  if (!isFinite(dia) || dia <= 0) { return null; }
  var truePts = surfSlabTruePoints(surfSlabPoints, dia);
  var tg = surfSlabTargetsMm();
  var origin = null;
  if (tg && (tg.x > 0 || tg.y > 0)) {
    var tr = surfSlabTargetRect(truePts, tg.x, tg.y, dia);
    if (tr && tr.origin) { origin = tr.origin; }
  } else {
    var fr = surfSlabDatumFrame(truePts);
    if (fr) { origin = fr.origin; }
  }
  if (!origin) { return null; }
  $("#surfaceSlabOriginX").val(surfFmt(surfSlabToDisp(origin.x), 3));
  $("#surfaceSlabOriginY").val(surfFmt(surfSlabToDisp(origin.y), 3));
  surfFormSaveNow();
  return origin;
}

function surfSlabTargetTyped() {
  // The review's dimension-to inputs, mirroring
  // surfSlabFinishTyped: the typed values land in the
  // hidden holders, the form saves, the dimensioned 0,0
  // is recalculated and stored, and the plan reworks.
  var x = surfSlabFieldNum("surfSlabTargetXIn");
  var y = surfSlabFieldNum("surfSlabTargetYIn");
  $("#surfaceSlabTargetX").val(isFinite(x) ? surfFmt(x, 3) : "0");
  $("#surfaceSlabTargetY").val(isFinite(y) ? surfFmt(y, 3) : "0");
  surfFormSaveNow();
  surfSlabUpdateStoredOrigin();
  surfSlabPlanUpdate();
  surfSlabSummaryUpdate();
}

function surfSlabFinalDepthTyped() {
  // The review's finished-thickness input,
  // mirroring surfSlabTargetTyped: the typed value
  // lands in the hidden holder, the form saves, and
  // the plan reworks. The thickness moves no origin
  // -- 0,0 belongs to the width and depth -- so
  // there is no stored-origin recalculation here.
  var d = surfSlabFieldNum("surfSlabFinalDepthIn");
  $("#surfaceSlabFinalDepth").val(isFinite(d) ? surfFmt(d, 3) : "0");
  // SBL (v3.6.0): ONE finish input -- the same typed
  // number lands in the finish holders too, so the
  // Side 2 finish height and the dimension-to finished
  // thickness can never be two different numbers again.
  $("#surfaceSlabFinish").val(isFinite(d) ? surfFmt(d, 3) : "0");
  $("#surfaceCupFinished").val(isFinite(d) ? surfFmt(d, 3) : "0");
  surfFormSaveNow();
  surfSlabPlanUpdate();
  surfSlabSummaryUpdate();
}

function surfSlabTargetAccept() {
  // The counter-offer's one action: take the best size
  // the set points give, in place of retyping. The best
  // numbers land in the holders, the form saves, the
  // dimensioned 0,0 is recalculated and stored, and the
  // review reworks at the accepted size.
  var dia = surfSlabFormDiaMm();
  if (!isFinite(dia) || dia <= 0) { return; }
  var truePts = surfSlabTruePoints(surfSlabPoints, dia);
  var tg = surfSlabTargetsMm();
  var tr = surfSlabTargetRect(truePts, tg.x, tg.y, dia);
  if (tr && tr.refusal && tr.best) {
    // The accepted numbers are floored to the displayed
    // precision, never rounded up: an accept must never
    // store a size a hair ABOVE what the set points
    // give, or the reworked plan would refuse its own
    // counter-offer.
    var flr = function(mmV) { var d = surfSlabToDisp(mmV); return surfFmt(Math.floor(d * 1000) / 1000, 3); };
    $("#surfaceSlabTargetX").val(flr(tr.best.w));
    $("#surfaceSlabTargetY").val(flr(tr.best.l));
    surfFormSaveNow();
    surfSlabUpdateStoredOrigin();
    surfSlabRender();
    if (tr.best.maxRect) {
      var orgA = surfSlabStoredOriginMm();
      surfSlabMsg("Max size set - " + surfSlabFmt(tr.best.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(tr.best.l) + " " + surfSlabUnitWord() + " deep. Its corner 1 is the new true 0,0" + (orgA ? " (stored at X " + surfSlabFmt(orgA.x) + ", Y " + surfSlabFmt(orgA.y) + ")" : "") + ". The plan above is reworked at that size.");
    } else {
      surfSlabMsg("Best size set - " + surfSlabFmt(tr.best.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(tr.best.l) + " " + surfSlabUnitWord() + " deep, anchored at true 0,0. The plan above is reworked at that size.");
    }
    return;
  }
  if (tr && !tr.refusal) {
    surfSlabUpdateStoredOrigin();
    surfSlabRender();
  }
}
// --- SBL (v3.2.2) compensation / dimension-to END ------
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
  surfSlabMsg("Point " + (i + 1) + " updated by hand - height " + surfSlabFmt(surfSlabPoints[i].z) + " " + surfSlabUnitWord() + ". Highest " + surfSlabFmt(hl.high) + ", lowest " + surfSlabFmt(hl.low) + ((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? ". NOT SAVED - see the red warning above." : ". Saved - it survives closing the wizard."));
}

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
  surfSlabRestoredSet = false; // SBL (v3.2.1, Item 4): a point landed this session -- the set on screen is no longer the restored one
  if (surfSlabPoints.length >= 6) {
    surfSlabConfirmStep = true;
  }
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
}

function surfSlabLayoutPoint(i) {
  // SBL (v3.5.6, Dec 13 2026): THE LAYOUT IS A SCHEMATIC
  // GRID, nothing more. It used to place the points over
  // the entered Width x Length, inset by the bit radius;
  // Dennis's ruling on the 17-37-50 video removed those
  // boxes ("that'll determine our width and length" --
  // the six captured points), so the layout now returns
  // the point's place on the fixed grid as plain 0..1
  // fractions in machine space -- the two ends run along
  // the grain axis, Top / Middle / Bottom across it, and
  // end B runs BACK to FRONT (the v3.5.0 loop order:
  // corner 3, back-right, is point 4; corner 4, front-
  // right, is point 6). These are exactly the fractions
  // the diagram fallbacks and surfSlabCornerOf always
  // used when no layout could be read. The diagrams
  // normalize the fractions onto the drawing and the
  // corner mapping reads them; no target, pass or cut is
  // ever sized from them -- real positions come from
  // captured points and corner readings only
  // (surfSlabCornerTarget).
  var dirX = true;
  try { dirX = $("#surfaceDirection").val() === "X"; } catch (eDir2) {}
  var prim = i < 3 ? 0 : 1;
  var sec = (i % 3) * 0.5;
  if (i >= 3) { sec = 1 - sec; }
  return dirX ? { x: prim, y: sec } : { x: sec, y: prim };
}

function surfSlabCornerTarget(ci) {
  // SBL (v3.5.6, Dec 13 2026): the corner's current
  // target, derived from CAPTURED STATE only -- the
  // Width / Length boxes are gone, so there is no
  // nominal grid to fall back to, and inventing one
  // would size cuts from numbers nobody measured. A
  // captured corner's target is its captured point,
  // with any hand-typed corner-box edit laid over it.
  // An uncaptured corner has a target only when BOTH
  // of its readings were set by hand -- one reading is
  // not a position. Anything else returns null: the
  // capture diagram shows "-" in that corner's boxes,
  // and a height Set for it lands where the cutter
  // actually is (surfSlabLiveXY) -- the operator is
  // standing at the point to make the set. This is the
  // position the capture diagram prefills an
  // uncaptured corner's boxes from, and the position
  // the circle-side Z entry captures that corner at.
  var edits = (typeof surfSlabCornerEdits != "undefined") ? surfSlabCornerEdits : null;
  if (ci < surfSlabPoints.length) {
    var pt = surfSlabPoints[ci];
    var out = { x: pt.x, y: pt.y };
    var ovC = edits ? edits[ci] : null;
    if (ovC) {
      if (isFinite(ovC.x)) { out.x = ovC.x; }
      if (isFinite(ovC.y)) { out.y = ovC.y; }
    }
    return out;
  }
  var ov = edits ? edits[ci] : null;
  if (ov && isFinite(ov.x) && isFinite(ov.y)) {
    return { x: ov.x, y: ov.y };
  }
  return null;
}

function surfSlabCornerOf(ci) {
  // SBL (v3.5.0, Dec 13 2026): which corner of the slab a
  // layout corner index IS, in Dennis's confirmed mapping
  // (dimensioning-and-machine-design.md, LOCKED): corners
  // count around the slab from the front-left -- 1 front-
  // left, 2 back-left, 3 back-right, 4 front-right -- and
  // a corner's X box and Y box share its number. Read off
  // the layout grid in machine space, so it holds for
  // either grain direction. The middle points return 0.
  if (ci != 0 && ci != 2 && ci != 3 && ci != 5) { return 0; }
  function posOf(j) {
    var p = surfSlabLayoutPoint(j);
    if (p) { return p; }
    // No layout (the form cannot say): fall back to the
    // index's own grid fractions, in machine space.
    var dirX = true;
    try { dirX = $("#surfaceDirection").val() === "X"; } catch (eDir) {}
    var prim = j < 3 ? 0 : 1;
    var sec = [0, 0.5, 1][j % 3];
    if (j >= 3) { sec = 1 - sec; }
    return dirX ? { x: prim, y: sec } : { x: sec, y: prim };
  }
  var lp = posOf(ci);
  var cornerIdxs = [0, 2, 3, 5];
  var mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, j, q;
  for (j = 0; j < cornerIdxs.length; j++) {
    q = posOf(cornerIdxs[j]);
    if (q.x < mnx) { mnx = q.x; }
    if (q.x > mxx) { mxx = q.x; }
    if (q.y < mny) { mny = q.y; }
    if (q.y > mxy) { mxy = q.y; }
  }
  var leftSide = lp.x <= (mnx + mxx) / 2;
  var frontSide = lp.y <= (mny + mxy) / 2;
  return frontSide ? (leftSide ? 1 : 4) : (leftSide ? 2 : 3);
}

function surfSlabPointTarget(i) {
  // SBL (v3.5.0, Dec 13 2026): where a capture point
  // belongs, from the corner state as it stands -- a
  // corner point at its own corner target; a MIDDLE point
  // at the middle of its own end (the mean of that end's
  // two corner targets). This is where the loop walk's Z
  // sets land, and where the circle-side Z entry lands:
  // one definition, so a point from any path sits where
  // the same point from any other path sits.
  if (i == 1 || i == 4) {
    var endCorners = i == 1 ? [0, 2] : [3, 5];
    var ta = surfSlabCornerTarget(endCorners[0]);
    var tb = surfSlabCornerTarget(endCorners[1]);
    if (ta && tb) { return { x: (ta.x + tb.x) / 2, y: (ta.y + tb.y) / 2 }; }
    // SBL (v3.5.6): no layout fallback any more -- with
    // an end's corners not yet known, the middle has no
    // derived place; a Set for it lands at the live
    // position instead (surfSlabLiveXY).
    return null;
  }
  return surfSlabCornerTarget(i);
}

function surfSlabEditCorner(ci, axis) {
  // SBL (v3.1.17, item 1): a corner box on the capture
  // diagram, typed over by hand. A CAPTURED corner edits
  // the point itself and lands through the v3.1.16
  // VERIFIED save (surfSlabSavePoints -- the write counts
  // only when it reads back byte-identical, and a miss
  // raises the red NOT SAVED banner), exactly as the
  // review rows edit a point. An UNCAPTURED corner has
  // nothing in storage yet: the typed value becomes that
  // corner's target for this session, and the point
  // lands there when its height is captured.
  // SBL (v3.5.0, Dec 13 2026): the box's label is the
  // corner's own number in Dennis's confirmed mapping --
  // corner 1 front-left X1/Y1, 2 back-left X2/Y2, 3
  // back-right X3/Y3, 4 front-right X4/Y4.
  var cnr = surfSlabCornerOf(ci);
  if (!cnr) { return; }
  var label = (axis == "x" ? "X" : "Y") + cnr;
  var v = surfSlabFieldNum("surfSlabCnr" + label);
  if (!isFinite(v)) {
    surfSlabRender();
    surfSlabMsg("Corner " + label + " was NOT changed - it needs a number.");
    return;
  }
  var mm = surfSlabToMm(v);
  if (ci < surfSlabPoints.length && surfSlabPoints.length >= 6) {
    // SBL (v3.2.2): on a complete set the corner boxes
    // show TRUE positions (the half-cutter taken out),
    // so a typed value is a true position too: put the
    // half-cutter back before it is stored as a
    // reading -- a max-side reading sits a radius
    // beyond its true edge, a min-side reading a
    // radius before it.
    var diaEc = surfSlabFormDiaMm();
    if (isFinite(diaEc) && diaEc > 0) {
      // SBL (v3.6.0, BUG-ROOT-CAUSES fix 1): the side
      // comes from the corner's OWN place on the locked
      // map -- corner 1 front-left (X min side, Y min
      // side), 2 back-left (X min, Y max), 3 back-right
      // (X max, Y max), 4 front-right (X max, Y min).
      // A max-side reading sits a radius BEYOND its true
      // edge, a min-side reading a radius BEFORE it.
      var maxSideEc = (axis == "x") ? (cnr == 3 || cnr == 4) : (cnr == 2 || cnr == 3);
      mm = maxSideEc ? mm + diaEc / 2 : mm - diaEc / 2;
    }
  }
  if (ci < surfSlabPoints.length) {
    surfSlabPoints[ci][axis] = mm;
    surfSlabSavePoints();
    surfSlabSummaryUpdate();
    surfSlabRender();
    surfSlabMsg("Corner " + label + " updated by hand - point " + (ci + 1) + " now sits at X " + surfSlabFmt(surfSlabPoints[ci].x) + ", Y " + surfSlabFmt(surfSlabPoints[ci].y) + " " + surfSlabUnitWord() + ((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? ". NOT SAVED - see the red warning above." : ". Saved - it survives closing the wizard."));
    return;
  }
  if (!surfSlabCornerEdits[ci]) { surfSlabCornerEdits[ci] = {}; }
  surfSlabCornerEdits[ci][axis] = mm;
  surfSlabRender();
  var tp = surfSlabCornerTarget(ci);
  if (tp) {
    surfSlabMsg("Corner " + label + " set by hand - point " + (ci + 1) + " will be captured at X " + surfSlabFmt(tp.x) + ", Y " + surfSlabFmt(tp.y) + " " + surfSlabUnitWord() + ". Jog there (or type its height in the little Z box beside its circle) when its turn comes.");
  } else {
    // SBL (v3.5.6): one reading is not a position -- the
    // corner has no target until its other reading is in
    // too (v3.5.5 laid the typed value over the form's
    // Width / Length grid; those boxes are gone).
    surfSlabMsg("Corner " + label + " set by hand - point " + (ci + 1) + " still needs its other reading before it has a target of its own. Set that too, or jog to the point when its turn comes and its height Set will take the machine's live position.");
  }
}


// SBL (v3.5.0, Dec 13 2026): THE UNIFIED LOOP WALK -- the
// wizard's primary capture is ONE walk around the slab
// (Dennis, dictated Dec 13 2026 ~15:34 EST; the locked
// spec in dimensioning-and-machine-design.md). At each
// stop the user sets everything that belongs to that
// stop, in the order the loop meets it: corner 1 (front-
// left) Y1, X1, Z1; middle left Z2; corner 2 (back-left)
// Z3, X2, Y2; corner 3 (back-right) Y3, X3, Z4; middle
// right Z5; corner 4 (front-right) X4, Y4, Z6. (The
// front-right order is the one piece Dennis did not
// dictate -- it follows the loop's travel: the right edge
// is met first coming down the right side, then the front
// edge, then the height.) Every Set reads the machine
// position exactly like a capture does, under the same
// guards; X/Y sets write the corner edits typed entry
// writes, Z sets land points through the same stores --
// so the walked set IS the typed set, and review,
// dimension-to and generation downstream are untouched.
function surfSlabLoopStart() {
  surfSlabLoopStep = 1;
  surfSlabLoopDroShow();
  surfSlabRender();
}
function surfSlabLoopStop() {
  surfSlabLoopStep = 0;
  surfSlabLoopDroRestore();
  surfSlabRender();
}
function surfSlabLoopBack() {
  if (surfSlabLoopStep >= 2 && surfSlabLoopStep <= 15) { surfSlabLoopStep = surfSlabLoopStep - 1; }
  surfSlabRender();
}
function surfSlabLoopPointTarget(pi) {
  // Where a WALK point belongs: a corner height at its
  // OWN corner's target (the corner-edit store is keyed
  // by point index everywhere since the v3.6.0 slot fix
  // -- BUG-ROOT-CAUSES fix 1: through v3.5.10 the sets
  // table carried corner 3's readings under slot 5 and
  // corner 4's under slot 3, and this lookup mirrored
  // the swap so the walk landed right while the diagram
  // read the store straight and showed each of those
  // corners wearing the other's readings). A middle
  // height follows its end's middle, as
  // surfSlabPointTarget already derives it.
  if (pi == 0 || pi == 2 || pi == 3 || pi == 5) {
    return surfSlabCornerTarget(pi);
  }
  return surfSlabPointTarget(pi);
}
function surfSlabLoopRefit() {
  // A corner's X or Y just landed: any point THIS walk
  // already set that depends on that corner (its own
  // corner's height -- Z3 is set before X2/Y2 -- and its
  // end's middle height) is refitted onto the corner
  // state as it now stands: its X/Y follow the
  // measurements, its height is untouched. Points from
  // any other path are never refitted -- their X/Y are
  // the machine positions they were captured at.
  var changed = false;
  for (var piKey in surfSlabLoopLanded) {
    var idx = parseInt(piKey, 10);
    var pt = surfSlabPoints[idx];
    if (!pt) { continue; }
    var t = surfSlabLoopPointTarget(idx);
    if (t && isFinite(t.x) && isFinite(t.y) && (Math.abs(t.x - pt.x) > 1e-9 || Math.abs(t.y - pt.y) > 1e-9)) {
      pt.x = t.x; pt.y = t.y; changed = true;
    }
  }
  if (changed) { surfSlabSavePoints(); surfSlabSummaryUpdate(); }
}
function surfSlabLiveXY() {
  // SBL (v3.5.6, Dec 13 2026): the machine's live X/Y,
  // or null when there is no reading to take. A height
  // Set whose point has no target yet lands HERE: the
  // operator jogged to the point to touch its top, so
  // the live position is the point's position, read
  // exactly as a capture reads it. (Typed entry does
  // NOT use this -- a typed height is not a claim about
  // where the cutter is standing.)
  try {
    var st = (typeof surfStatus == "function") ? surfStatus() : null;
    var w = (st && st.machine && st.machine.position) ? st.machine.position.work : null;
    if (w && isFinite(w.x) && isFinite(w.y)) { return { x: w.x, y: w.y }; }
  } catch (eLive) {}
  return null;
}
function surfSlabLoopLandZ(pi, zMm) {
  // A Z set in the walk: the point lands at its target
  // (its corner's target, or its end's middle) with the
  // height read off the machine, through the same push a
  // capture uses. A point already landed (a resumed walk,
  // or Back + Set again) is updated in place -- the walk
  // never makes a seventh point.
  var t = surfSlabLoopPointTarget(pi);
  if (!t) { t = surfSlabLiveXY(); }
  if (!t) { return false; }
  if (pi < surfSlabPoints.length) {
    surfSlabPoints[pi] = { x: t.x, y: t.y, z: zMm };
    surfSlabLoopLanded[pi] = true;
    surfSlabRestoredSet = false;
    if (surfSlabPoints.length >= 6) { surfSlabConfirmStep = true; }
    surfSlabSavePoints();
    surfSlabSummaryUpdate();
    return true;
  }
  if (pi == surfSlabPoints.length && surfSlabPoints.length < 6) {
    surfSlabLoopLanded[pi] = true;
    surfSlabPushPoint({ x: t.x, y: t.y, z: zMm });
    return true;
  }
  return false;
}
function surfSlabLoopSet() {
  if (surfSlabLoopStep < 1 || surfSlabLoopStep > 14) { return; }
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg("Machine is not connected - connect before setting."); return; }
  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg("A job is running - the walk waits until it finishes."); return; }
  if ((typeof surfStartupLocked == "function") && surfStartupLocked()) { surfSlabRender(); surfSlabMsg("The machine is locked - clear the alarm and home it first (the red banner at the top of the main window walks you through it), then Set."); return; }
  var st = surfStatus();
  if (!st || !st.machine || !st.machine.position || !st.machine.position.work) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
  var def = surfSlabLoopSets[surfSlabLoopStep];
  var w = st.machine.position.work;
  if (def.kind == "z") {
    if (typeof w.z != "number" || !isFinite(w.z)) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
    if (!surfSlabLoopLandZ(def.point, w.z)) { surfSlabRender(); surfSlabMsg("That height has nowhere to land - the corner state is not ready for it."); return; }
  } else {
    var val = w[def.kind];
    if (typeof val != "number" || !isFinite(val)) { surfSlabRender(); surfSlabMsg("No position from the machine yet - try again."); return; }
    if (!surfSlabCornerEdits[def.corner]) { surfSlabCornerEdits[def.corner] = {}; }
    surfSlabCornerEdits[def.corner][def.kind] = val;
    surfSlabLoopRefit();
  }
  var done = surfSlabLoopStep >= 14;
  surfSlabLoopStep = done ? 15 : surfSlabLoopStep + 1;
  if (done) { surfSlabLoopDroRestore(); }
  // SBL (v3.4.1, carried into the loop): a Set lands --
  // continuous jog goes OFF before the next set. In
  // Dennis's video (~7:20) continuous travel was still
  // armed while he crept up on an edge: "that was almost
  // bad." Any travel still running stops, the shared mode
  // flag clears (the wizard pad re-renders unchecked), and
  // he re-arms it deliberately if he wants it for the next
  // leg of the loop.
  if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
    if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
    if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
  }
  surfSlabRender();
  if (done) { surfSlabMsg("The loop is walked - all four corners and all six heights are in, from one trip around the slab."); }
}

function surfSlabEnterCommit(ev) {
  // SBL (v3.6.0, RULING 3): Enter COMMITS a typed
  // coordinate. The wizard's typed boxes commit on
  // 'change' (which a blur fires); Enter is the commit
  // gesture Dennis asked for -- it blurs the box, the
  // change fires, and the value lands through the very
  // handler the box already carries. An invalid value
  // is refused out loud by that handler, as always.
  if (ev && (ev.key == "Enter" || ev.keyCode == 13)) {
    if (ev.preventDefault) { ev.preventDefault(); }
    if (ev.target && ev.target.blur) { ev.target.blur(); }
  }
}

function surfSlabLoopTyped() {
  // SBL (v3.6.0, RULING 3): the walk stop's typed entry.
  // The value lands through the SAME stores the walk's
  // own Set writes (the corner edits for X/Y, the landed
  // point for Z), then the walk advances exactly as a
  // Set advances it -- a typed set and a live set of the
  // same reading are the same capture.
  var step = (typeof surfSlabLoopStep != "undefined") ? surfSlabLoopStep : 0;
  if (step < 1 || step > 14 || typeof surfSlabLoopSets == "undefined") { return; }
  var def = surfSlabLoopSets[step];
  if (!def) { return; }
  var raw = surfSlabFieldNum("surfSlabLoopVal");
  if (!isFinite(raw)) {
    surfSlabRender();
    surfSlabMsg(def.label + " was NOT set - that is not a number. Type the reading (in " + surfSlabUnitWord() + ") and press Enter. Nothing was captured.");
    return;
  }
  var mm = surfSlabToMm(raw);
  if (def.kind == "z") {
    if (!surfSlabLoopLandZ(def.point, mm)) { surfSlabRender(); surfSlabMsg(def.label + " was NOT set - that height has nowhere to land yet. Set this point's corner readings first, then its height."); return; }
  } else {
    if (!surfSlabCornerEdits[def.corner]) { surfSlabCornerEdits[def.corner] = {}; }
    surfSlabCornerEdits[def.corner][def.kind] = mm;
    surfSlabLoopRefit();
    surfSlabSavePoints();
    surfSlabSummaryUpdate();
  }
  var done = step >= 14;
  surfSlabLoopStep = done ? 15 : step + 1;
  if (done) { surfSlabLoopDroRestore(); }
  if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
    if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
    if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
  }
  surfSlabRender();
  if (done) { surfSlabMsg("The loop is walked - all four corners and all six heights are in, from one trip around the slab."); }
  else { surfSlabMsg(def.label + " set from your typing - its reading is now " + surfSlabFmt(mm) + " " + surfSlabUnitWord() + ". Nothing else changed."); }
}
function surfSlabLoopKey(ev) {
  if (ev && (ev.key == "Enter" || ev.keyCode == 13)) {
    if (ev.preventDefault) { ev.preventDefault(); }
    surfSlabLoopTyped();
  }
}

// --- SBL Live DRO in the wizard (surfacing-v48, v3.6.0) BEGIN ---
// RULING 4 (Dennis, Dec 14 2026): a live DRO inside the
// wizard. The capture and review screens carry the
// machine's live work position in the Set column, kept
// fresh by a light timer while the capture dialogue is
// open; the timer puts itself away once the dialogue's
// element is gone (the dialogue closed), so nothing
// polls a closed wizard.
var surfSlabDroTimer = null;
var surfSlabDroMisses = 0;
function surfSlabDroText() {
  var st = (typeof surfStatus == "function") ? surfStatus() : null;
  var w = (st && st.machine && st.machine.position) ? st.machine.position.work : null;
  if (!w || !isFinite(w.x) || !isFinite(w.y) || !isFinite(w.z)) { return "<b>Machine:</b> no position reading yet"; }
  return "<b>Machine:</b> X " + surfSlabFmt(w.x) + " &middot; Y " + surfSlabFmt(w.y) + " &middot; Z " + surfSlabFmt(w.z) + " " + surfSlabUnitWord();
}
function surfSlabDroHtml() {
  return "<div id='surfSlabDro' style='border:1px solid #888; border-radius:6px; padding:6px 8px; margin:0 0 10px; font-size:1.05em;'>" + surfSlabDroText() + "</div>";
}
function surfSlabDroTick() {
  var el = document.getElementById("surfSlabDro");
  if (!el) {
    surfSlabDroMisses++;
    if (surfSlabDroMisses >= 8 && surfSlabDroTimer) { clearInterval(surfSlabDroTimer); surfSlabDroTimer = null; }
    return;
  }
  surfSlabDroMisses = 0;
  el.innerHTML = surfSlabDroText();
}
function surfSlabDroWatch() {
  if (surfSlabDroTimer) { return; }
  surfSlabDroMisses = 0;
  surfSlabDroTimer = setInterval(function() { try { surfSlabDroTick(); } catch (eDro) {} }, 250);
}
// --- SBL Live DRO in the wizard (surfacing-v48, v3.6.0) END -----

// --- SBL Dimensioning walk (surfacing-v48, v3.6.0, Dec 15 2026) BEGIN ---
// THE DIMENSIONING WALK -- the Dimension Wizard's own
// capture, a SEPARATE tool from the surfacing loop walk
// (Dennis's standing rule, Dec 14 2026 20:45 EST:
// "surface flattened and dimensioner are their own
// animal"). Six stops in the dimensioning order of the
// LOCKED spec (dimensioning-and-machine-design.md, as
// amended by Dennis's Dec 14 2026 rulings): 1 front-left
// corner, 2 left middle, 3 back-left corner, 4 back-
// right corner, 5 right middle, 6 front-right corner --
// and EVERY stop sets its own Xn, Yn and Zn right there
// (the dimensioning renumbering: a stop's readings carry
// the STOP's number, so the middles have X and Y of
// their own -- a bowed edge is measured where it bows,
// never assumed onto the corner line). Corner stops
// also write the shared corner-edit store (their slot
// is their point index, as everywhere since the slot
// fix), so the review, the dimension-to math and the
// generator downstream read a dimensioning capture
// exactly like any other capture.
// Each reading at a stop can be Set from the live
// position, typed (Enter commits), or Probed: corner
// readings probe their edges off the locked map, and a
// middle's X probes its side edge -- the bowed-edge
// measurement itself. A middle's Y is where the
// operator points the bit along the edge, so it carries
// no probe: there is no edge across that travel to
// touch, and the panel says so.
// THE BIT-EDGE OFFSET: at a machine travel limit the
// bit's CENTRE cannot always reach the line (Dennis,
// Dec 14 2026: he set Y1 = -0.576 with the bit's edge
// on the line because the centre could go no further).
// With "I am entering the bit's edge" ticked, an X/Y
// reading is taken as the bit EDGE's position and the
// stored reading is moved half a bit diameter toward
// the slab's inside -- the centre position the program
// works from.
var surfDimStep = 0;
var surfDimReadings = {};
var surfDimEdgeMode = false;
var surfDimStops = [null,
  { n: 1, point: 0, cornerSlot: 0, name: "front-left corner", xSide: -1, ySide: -1 },
  { n: 2, point: 1, cornerSlot: -1, name: "left middle", xSide: -1, ySide: 0 },
  { n: 3, point: 2, cornerSlot: 2, name: "back-left corner", xSide: -1, ySide: 1 },
  { n: 4, point: 3, cornerSlot: 3, name: "back-right corner", xSide: 1, ySide: 1 },
  { n: 5, point: 4, cornerSlot: -1, name: "right middle", xSide: 1, ySide: 0 },
  { n: 6, point: 5, cornerSlot: 5, name: "front-right corner", xSide: 1, ySide: -1 }];

function surfDimLabel(stop, kind) { return (kind == "x" ? "X" : (kind == "y" ? "Y" : "Z")) + stop.n; }
function surfDimKey(stop, kind) { return kind + stop.n; }
function surfDimReading(stop, kind) { var v = surfDimReadings[surfDimKey(stop, kind)]; return (typeof v == "number" && isFinite(v)) ? v : null; }
function surfDimStopDone(stop) { return surfDimReading(stop, "x") !== null && surfDimReading(stop, "y") !== null && surfDimReading(stop, "z") !== null; }

function surfDimAdjust(stop, kind, mm) {
  // The bit-edge offset, when it is ticked: the reading
  // handed in is where the bit's EDGE sits; the stored
  // reading is the bit CENTRE's position with the edge
  // on that same line -- half a diameter inward from
  // the side the reading belongs to.
  if (!surfDimEdgeMode || (kind != "x" && kind != "y")) { return mm; }
  var dia = surfSlabFormDiaMm();
  if (!isFinite(dia) || dia <= 0) { return mm; }
  var side = (kind == "x") ? stop.xSide : stop.ySide;
  if (!side) { return mm; }
  return mm + (side < 0 ? dia / 2 : -dia / 2);
}

function surfDimLand(stop) {
  // A stop with all three readings lands its point --
  // in walk order, through the same push a capture
  // uses; a re-set stop updates its point in place.
  if (!surfDimStopDone(stop)) { return false; }
  var pt = { x: surfDimReading(stop, "x"), y: surfDimReading(stop, "y"), z: surfDimReading(stop, "z") };
  if (stop.cornerSlot >= 0) {
    if (!surfSlabCornerEdits[stop.cornerSlot]) { surfSlabCornerEdits[stop.cornerSlot] = {}; }
    surfSlabCornerEdits[stop.cornerSlot].x = pt.x;
    surfSlabCornerEdits[stop.cornerSlot].y = pt.y;
  }
  if (stop.point < surfSlabPoints.length) {
    surfSlabPoints[stop.point] = pt;
    surfSlabRestoredSet = false;
    if (surfSlabPoints.length >= 6) { surfSlabConfirmStep = true; }
    surfSlabSavePoints();
    surfSlabSummaryUpdate();
    return true;
  }
  if (stop.point == surfSlabPoints.length && surfSlabPoints.length < 6) {
    surfSlabPushPoint(pt);
    return true;
  }
  return false;
}

function surfDimStore(stop, kind, mm, how) {
  surfDimReadings[surfDimKey(stop, kind)] = mm;
  var landed = surfDimLand(stop);
  if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
    if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
    if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
  }
  surfSlabRender();
  surfSlabMsg(surfDimLabel(stop, kind) + " set (" + how + ") - stop " + stop.n + " (" + stop.name + ") now reads " +
    (surfDimReading(stop, "x") !== null ? "X " + surfSlabFmt(surfDimReading(stop, "x")) : "X -") + ", " +
    (surfDimReading(stop, "y") !== null ? "Y " + surfSlabFmt(surfDimReading(stop, "y")) : "Y -") + ", " +
    (surfDimReading(stop, "z") !== null ? "Z " + surfSlabFmt(surfDimReading(stop, "z")) : "Z -") + " " + surfSlabUnitWord() +
    (landed ? ". The point is captured." : "."));
}

function surfDimGuards(label, verb) {
  // SBL (v3.6.0 amend 6): the guards name the action
  // that was pressed -- a Probe press was refused
  // with the Set wording ("was NOT set... then
  // Set") because both callers shared one text
  // (audit B NUANCE-8). The verb defaults to Set
  // and its three texts are byte-identical to
  // before; the probe caller passes "Probe" and
  // hears its own words, matching the per-box
  // probe guards.
  var v = verb || "Set";
  var past = (v == "Probe") ? "probed" : "set";
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg(label + " was NOT " + past + " - not connected to the machine. Connect first, then " + v + "."); return false; }
  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg(label + " was NOT " + past + " - a job is running. " + v + "s wait until it finishes."); return false; }
  if ((typeof surfStartupLocked == "function") && surfStartupLocked()) { surfSlabRender(); surfSlabMsg(label + " was NOT " + past + " - the machine is locked. Clear the alarm and home it first (the red banner at the top of the main window walks you through it), then " + v + "."); return false; }
  return true;
}

function surfDimSet(kind) {
  var stop = surfDimStops[surfDimStep];
  if (!stop) { return; }
  var label = surfDimLabel(stop, kind);
  if (!surfDimGuards(label)) { return; }
  var st = surfStatus();
  var w = (st && st.machine && st.machine.position) ? st.machine.position.work : null;
  if (!w || typeof w[kind] != "number" || !isFinite(w[kind])) { surfSlabRender(); surfSlabMsg(label + " was NOT set - no live position reading from the machine yet. Give it a moment, then Set again."); return; }
  surfDimStore(stop, kind, surfDimAdjust(stop, kind, w[kind]), "the live reading");
}

function surfDimTyped(kind) {
  var stop = surfDimStops[surfDimStep];
  if (!stop) { return; }
  var label = surfDimLabel(stop, kind);
  var raw = surfSlabFieldNum("surfDimVal" + label);
  if (!isFinite(raw)) { surfSlabRender(); surfSlabMsg(label + " was NOT set - that is not a number. Type the reading (in " + surfSlabUnitWord() + ") and press Enter. Nothing was captured."); return; }
  surfDimStore(stop, kind, surfDimAdjust(stop, kind, surfSlabToMm(raw)), "typed");
}
function surfDimKeyHandler(ev, kind) {
  if (ev && (ev.key == "Enter" || ev.keyCode == 13)) {
    if (ev.preventDefault) { ev.preventDefault(); }
    surfDimTyped(kind);
  }
}

function surfDimProbeDir(stop, kind) {
  if (kind == "z") { return { axis: "Z", dir: -1 }; }
  if (kind == "x") { return stop.xSide ? { axis: "X", dir: stop.xSide } : null; }
  if (kind == "y") { return stop.ySide ? { axis: "Y", dir: stop.ySide } : null; }
  return null;
}

function surfDimProbe(kind) {
  var stop = surfDimStops[surfDimStep];
  if (!stop) { return; }
  var label = surfDimLabel(stop, kind);
  var pd = surfDimProbeDir(stop, kind);
  if (!pd) { surfSlabRender(); surfSlabMsg(label + " has no probe - it is where you point the bit along the edge, not an edge to touch. Jog to the spot and Set it, or type it."); return; }
  if (!surfDimGuards(label, "Probe")) { return; }
  if (!surfSlabProbeTested) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - the touch test has not been passed yet in this session. Foil tape on the edge, clip on the bit, SPINDLE OFF: press Touch test in the probe panel below, then touch the bit to the foil so the program can see the circuit work. No test, no probing."); return; }
  if (surfSlabProbePending) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - the " + surfSlabProbePending.label + " probe is still running. One probe at a time; let it land first."); return; }
  if (surfSlabProbePinOn()) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - the probe already reads TRIGGERED before the move even starts. Clear that, then Probe again."); return; }
  var before = surfSlabProbeResult();
  surfSlabProbePending = {
    label: label, def: { kind: kind }, dim: { n: stop.n, kind: kind }, axis: pd.axis, dir: pd.dir,
    before: before ? { x: before.x, y: before.y, z: before.z, state: before.state } : null,
    sawPin: false, since: Date.now()
  };
  sendGcode("G21 G91 G38.2 " + pd.axis + (pd.dir * SURF_PROBE_DIST_MM).toFixed(1) + " F" + SURF_PROBE_FEED + "\nG90\n");
  surfSlabProbeWatch();
  surfSlabRender();
  surfSlabMsg("Probing " + label + " - the machine is feeling for the " + (kind == "z" ? "top face" : "edge") + ", spindle OFF. Keep clear; the reading lands the moment the bit touches the foil.");
}

function surfDimProbeLand(p, val) {
  var stop = surfDimStops[p.dim.n];
  if (!stop) { return; }
  if (typeof val != "number" || !isFinite(val)) {
    surfSlabRender();
    surfSlabMsg(p.label + " was NOT probed - the probe touched, but its position could not be read back. Nothing was captured. Probe again.");
    return;
  }
  surfDimStore(stop, p.dim.kind, surfDimAdjust(stop, p.dim.kind, val), "the probe's own reading");
}

function surfDimStart() { surfDimStep = 1; surfSlabRender(); }
function surfDimStopWalk() { surfDimStep = 0; surfSlabRender(); }
function surfDimNext() {
  if (surfDimStep >= 1 && surfDimStep < 6) { surfDimStep++; }
  else if (surfDimStep == 6) { surfDimStep = 7; }
  surfSlabRender();
}
function surfDimBack() { if (surfDimStep > 1) { surfDimStep--; } surfSlabRender(); }
function surfDimEdgeToggle(on) { surfDimEdgeMode = !!on; surfSlabRender(); }

function surfDimPanelHtml() {
  var head = "<div style='border:2px solid #2e9e4f; padding:8px; margin-bottom:8px;'>";
  if (surfDimStep == 0) {
    return head + "<b>Dimensioning - measure the slab in one walk:</b> six stops in the dimensioning order (1 front-left corner, 2 left middle, 3 back-left corner, 4 back-right corner, 5 right middle, 6 front-right corner), and at every stop you set that stop's own X, Y and height - the middles carry X and Y of their own, so a bowed edge is measured where it bows. <button class='button success' onclick='surfDimStart()'>Walk me around the slab</button></div>";
  }
  if (surfDimStep == 7) {
    return head + "<b>The dimensioning walk is walked.</b> All six stops are in - corners and middles alike, each with its own X, Y and height. <button class='button small' onclick='surfDimStart()'>Walk it again</button></div>";
  }
  var stop = surfDimStops[surfDimStep];
  var marks = "";
  for (var k = 1; k <= 6; k++) {
    marks += (k > 1 ? " &middot; " : "") + (surfDimStopDone(surfDimStops[k]) ? "<b class='fg-green'>" + k + " set</b>" : (k == surfDimStep ? "<b>" + k + "</b>" : "" + k));
  }
  var rows = "";
  ["x", "y", "z"].forEach(function(kind) {
    var label = surfDimLabel(stop, kind);
    var v = surfDimReading(stop, kind);
    var pd = surfDimProbeDir(stop, kind);
    rows += "<p style='margin:3px 0;'><b>" + label + "</b> " + ((v === null) ? "<span class='fg-gray'>not set</span>" : surfSlabFmt(v) + " " + surfSlabUnitWord()) +
      " <input id='surfDimVal" + label + "' type='number' step='any' style='width:100px;' onkeydown='surfDimKeyHandler(event, \"" + kind + "\")'>" +
      " <button class='button small' onclick='surfDimTyped(\"" + kind + "\")'>Set typed</button>" +
      " <button class='button small success' onclick='surfDimSet(\"" + kind + "\")'>Set " + label + "</button>" +
      (pd ? " <button class='button small' onclick='surfDimProbe(\"" + kind + "\")'>Probe " + label + "</button>" : " <span style='font-size:0.85em;'>(no probe - this one is where you point the bit)</span>") + "</p>";
  });
  return head +
    "<b>Dimensioning walk - stop " + stop.n + " of 6: the " + stop.name + "</b>" +
    "<p style='font-size:0.9em; margin:4px 0;'>" + marks + "</p>" +
    rows +
    "<p style='margin:4px 0;'><label style='cursor:pointer;'><input type='checkbox'" + (surfDimEdgeMode ? " checked" : "") + " onchange='surfDimEdgeToggle(this.checked)'> I am entering the bit's EDGE, not its centre</label> - at a travel limit, jog until the bit's edge is on the line and Set: the stored reading is moved half a bit diameter inward, to the centre the program works from.</p>" +
    "<p style='margin:4px 0;'>" + (surfDimStep > 1 ? "<button class='button' onclick='surfDimBack()'>Back</button> " : "") +
    "<button class='button primary' onclick='surfDimNext()'>" + (surfDimStep == 6 ? "Finish the walk" : "Next stop") + "</button> " +
    "<button class='button' onclick='surfDimStopWalk()'>Stop the walk</button></p>" +
    ((typeof surfSlabProbePanelHtml == "function") ? surfSlabProbePanelHtml() : "") +
    "</div>";
}
// --- SBL Dimensioning walk (surfacing-v48, v3.6.0, Dec 15 2026) END -----

// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) BEGIN ---
// EVERY BOX ITS OWN SET -- Dennis, at the machine on v3.5.4
// (Dec 13 2026 ~17:51 EST): "The word set is actually there.
// It's just I can't click on it and it'll actually set that
// location" -- on ANY point. His ruling: "Each of those boxes
// need to have its own set." He was right, and the code shows
// why: the word "set:" beside every reading box on the
// capture diagram (surfSlabSvgPoints) is a STATIC TEXT LABEL,
// and the box beside it takes typed numbers only -- no
// element next to any reading has a click handler that
// captures the live coordinate into that box. The only live
// capture on the screen was the walk panel's single step Set,
// which fills only the step the walk is standing on. Below:
// a panel listing all fourteen readings (the walk's own set
// order), each showing what it holds now and carrying its OWN
// Set button. A box Set captures the live machine coordinate
// for that box's axis into that box ONLY, through the very
// stores the walk itself writes (corner edits for X/Y, the
// landed point for Z), so a set made here and the same set
// made by the walk produce the same job. It never advances
// the walk, it forces continuous jog off like every Set, and
// every refusal (not connected, job running, startup lock on,
// no live reading, a height with no point to land on yet) is
// SAID on the wizard, never silent.
function surfSlabBoxSet(label) {
  if (typeof surfSlabLoopSets == "undefined") { return; }
  var def = null, i;
  for (i = 1; i < surfSlabLoopSets.length; i++) { if (surfSlabLoopSets[i] && surfSlabLoopSets[i].label == label) { def = surfSlabLoopSets[i]; break; } }
  if (!def) { return; }
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg(label + " was NOT set - not connected to the machine. Connect first, then Set."); return; }
  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg(label + " was NOT set - a job is running. Sets wait until the job is finished or stopped."); return; }
  if ((typeof surfStartupLocked == "function") && surfStartupLocked()) { surfSlabRender(); surfSlabMsg(label + " was NOT set - the machine is locked. Clear the alarm and home it first (the red banner at the top of the main window walks you through it), then Set."); return; }
  var st = surfStatus();
  var w = (st && st.machine && st.machine.position) ? st.machine.position.work : null;
  if (!w) { surfSlabRender(); surfSlabMsg(label + " was NOT set - no live position reading from the machine yet. Give it a moment, then Set again."); return; }
  // The walk's own continuous-jog force-off, mirrored
  // exactly (v3.4.1, carried into the loop): a Set lands,
  // continuous jog goes OFF before the next set.
  function boxForceJogOff() {
    if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
      if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
      if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
    }
  }
  if (def.kind == "z") {
    if (typeof w.z != "number" || !isFinite(w.z)) { surfSlabRender(); surfSlabMsg(label + " was NOT set - no live position reading from the machine yet. Give it a moment, then Set again."); return; }
    if (!surfSlabLoopLandZ(def.point, w.z)) { surfSlabRender(); surfSlabMsg(label + " was NOT set - that height has nowhere to land yet. Set this point's corner readings first (its X and Y boxes are in this same list), then Set its height."); return; }
    boxForceJogOff();
    surfSlabRender();
    surfSlabMsg(label + " set - this point's height is now " + surfSlabFmt(w.z) + " " + surfSlabUnitWord() + " (the live reading). Nothing else changed.");
    return;
  }
  var val = w[def.kind];
  if (typeof val != "number" || !isFinite(val)) { surfSlabRender(); surfSlabMsg(label + " was NOT set - no live position reading from the machine yet. Give it a moment, then Set again."); return; }
  if (!surfSlabCornerEdits[def.corner]) { surfSlabCornerEdits[def.corner] = {}; }
  surfSlabCornerEdits[def.corner][def.kind] = val;
  surfSlabLoopRefit();
  boxForceJogOff();
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg(label + " set - its reading is now " + surfSlabFmt(val) + " " + surfSlabUnitWord() + " (the live reading). Nothing else changed.");
}

function surfSlabBoxValue(def) {
  if (typeof surfSlabCornerEdits == "undefined") { return null; }
  if (def.kind == "z") {
    if (def.point >= 0 && def.point < surfSlabPoints.length) { return surfSlabPoints[def.point].z; }
    return null;
  }
  var ed = surfSlabCornerEdits[def.corner] || {};
  var v = ed[def.kind];
  return (typeof v == "number") ? v : null;
}

function surfSlabBoxPanelHtml() {
  if (typeof surfSlabLoopSets == "undefined") { return ""; }
  var rows = "";
  for (var i = 1; i < surfSlabLoopSets.length; i++) {
    var def = surfSlabLoopSets[i];
    if (!def) { continue; }
    var v = surfSlabBoxValue(def);
    rows += "<p style='margin:2px 0;'><b>" + def.label + "</b> " +
      ((v === null) ? "<span class='fg-gray'>not set</span>" : surfSlabFmt(v) + " " + surfSlabUnitWord()) +
      " <button class='button small success' onclick='surfSlabBoxSet(\"" + def.label + "\")'>Set " + def.label + "</button>" +
      " <button class='button small' onclick='surfSlabBoxProbe(\"" + def.label + "\")'>Probe " + def.label + "</button></p>";
  }
  return "<div style='border:1px solid #888; border-radius:6px; padding:8px; margin:0 0 10px;'>" +
    "<p style='margin:0 0 4px;'><b>Set any reading on its own</b></p>" +
    "<p style='margin:0 0 6px;'>Jog to the spot, then press that reading's own Set button - it takes the machine's live reading (in " + surfSlabUnitWord() + ") into that box only. The walk above is untouched: it keeps its own place.</p>" +
    rows + surfSlabProbePanelHtml() + "</div>";
}

function surfSlabProbePanelHtml() {
  // SBL (v3.5.7, Dec 14 2026): the probe block at the
  // foot of the per-box panel -- what probing is, the
  // standing spindle warning, and where the touch test
  // stands. State is read through typeof guards: this
  // panel renders inside every capture render, in every
  // context the wizard runs in.
  var pTested = (typeof surfSlabProbeTested != "undefined") ? surfSlabProbeTested : false;
  var pArmed = (typeof surfSlabProbeTestArmed != "undefined") ? surfSlabProbeTestArmed : false;
  var pPending = (typeof surfSlabProbePending != "undefined") ? surfSlabProbePending : null;
  var head = "<div style='border-top:1px solid #888; margin-top:8px; padding-top:6px;'>" +
    "<p style='margin:0 0 4px;'><b>Or probe a reading</b></p>" +
    "<p style='margin:0 0 6px;'>Foil tape on the slab's edge, the probe clip on the bit: jog close to the spot, press that reading's Probe button, and the machine makes the last of the approach itself and takes the reading off the touch. <b>The spindle stays OFF for every probe</b> - a spinning bit would shred the foil and lie about the edge.</p>";
  if (pPending) {
    head += "<p style='margin:0 0 4px;'>Probing " + pPending.label + " - the machine is feeling for the touch now.</p>";
  } else if (pArmed) {
    head += "<p style='margin:0 0 4px;'>Touch test running - touch the bit to the foil now, and hold it there a moment.</p>";
  } else if (pTested) {
    head += "<p style='margin:0 0 4px;'>Touch test passed - probing is armed for this session. <button class='button small' onclick='surfSlabProbeTouchTest()'>Run the touch test again</button></p>";
  } else {
    head += "<p style='margin:0 0 4px;'>Before the first probe of a session, the circuit has to prove itself: <button class='button small' onclick='surfSlabProbeTouchTest()'>Touch test</button> - press it, then touch the bit to the foil; the program watches for the touch. No test, no probing.</p>";
  }
  return head + "</div>";
}

function surfSlabPointNames(h) {
  // SBL v3.5.5 VIDEO FIX (session video 2026-12-13_17-37-50,
  // ~6:15 in): after Capture height landed point 1, Dennis
  // read the review grid and said the captured X "should
  // say x one and y one, but it's not" -- the column was
  // headed only "Z1". A corner point's column now names
  // all three of its readings (X1 · Y1 · Z1); the two
  // middle points have no X/Y names of their own and keep
  // their Z name alone. The names come from
  // surfSlabCornerOf -- the same corner mapping the
  // diagrams draw by -- so they cannot drift from it.
  var cn = (typeof surfSlabCornerOf == "function") ? surfSlabCornerOf(h) : null;
  return cn ? ("X" + cn + " · Y" + cn + " · Z" + (h + 1)) : ("Z" + (h + 1));
}
// --- SBL Per-box Set (surfacing-v41, v3.5.5, Dec 13 2026) END -----
// --- SBL Probe capture (surfacing-v43, v3.5.7, Dec 14 2026) BEGIN ---
// PROBE-DRIVEN CAPTURE -- Dennis's idea, dictated live
// Dec 14 2026 (~02:04-02:05 EST): foil tape on the slab's
// edges (HVAC aluminum foil tape, or copper foil tape) +
// the probe clip on the bit turns every capture point
// into an electrical touch. Each of the fourteen readings
// in the per-box panel carries a Probe button beside its
// Set: jog near the point, press Probe, and the machine
// makes the final approach itself -- a bounded G38.2 move
// in that reading's own direction (the left edges -X, the
// right edges +X, the front edge -Y, the back edge +Y,
// the heights -Z; 10 mm of search at 25 mm/min) -- and
// the reading that lands is GRBL's own probe position
// from its [PRB:] report, converted out of machine
// coordinates into the work frame the Set buttons store,
// and written through the very same stores a Set writes
// (the corner edits for X/Y, the landed point for Z). A
// probed set and a manual set of the same touch are the
// same capture; the jobs built from them do not differ.
// THE GUARDS, every one refusing OUT LOUD and capturing
// nothing:
//  - THE TOUCH TEST: the first probe of a capture
//    session (the state resets every time the slab
//    capture opens, in surfSlabOpen) is refused until
//    the operator proves the circuit: clip on the bit,
//    touch the bit to the foil, and the program must
//    SEE the probe pin trigger (the Pn: field of GRBL's
//    status, which the server already carries as
//    machine.inputs). A dead circuit can never become
//    a blind drive into the edge.
//  - ALREADY TRIGGERED: if the pin reads triggered
//    before a probe move starts, the probe is refused --
//    the clip is shorted, the foil is touching ground,
//    or the bit is already on the foil; a move from
//    there would capture a lie.
//  - NO CONTACT: if the move ends and GRBL reports the
//    probe never touched ([PRB:] success flag 0), or the
//    move finishes with no fresh report at all, the
//    failure is said out loud and nothing is captured.
//  - The panel states it plainly, over every probe
//    control: THE SPINDLE STAYS OFF during probing.
// The result arrives on the status the server already
// keeps (machine.probe, parsed from [PRB:] by the
// server); a watcher polls it while a probe or the
// touch test is outstanding.
var surfSlabProbeTested = false;
var surfSlabProbeTestArmed = false;
var surfSlabProbePending = null;
var surfSlabProbeTimer = null;
var SURF_PROBE_DIST_MM = 10;
var SURF_PROBE_FEED = 25;
var SURF_PROBE_TIMEOUT_MS = 45000;

function surfSlabProbeDir(label) {
  // The approach direction of each reading, off the
  // LOCKED corner map (corner 1 front-left, 2 back-left,
  // 3 back-right, 4 front-right): the left edges are
  // probed travelling -X, the right edges +X, the front
  // edge -Y, the back edge +Y, and every height comes
  // down -Z onto the foil on the top face. Keyed by the
  // reading's label -- the label IS the corner, whichever
  // way the grain runs.
  var map = {
    X1: { axis: "X", dir: -1 }, X2: { axis: "X", dir: -1 },
    X3: { axis: "X", dir: 1 }, X4: { axis: "X", dir: 1 },
    Y1: { axis: "Y", dir: -1 }, Y4: { axis: "Y", dir: -1 },
    Y2: { axis: "Y", dir: 1 }, Y3: { axis: "Y", dir: 1 },
    Z1: { axis: "Z", dir: -1 }, Z2: { axis: "Z", dir: -1 },
    Z3: { axis: "Z", dir: -1 }, Z4: { axis: "Z", dir: -1 },
    Z5: { axis: "Z", dir: -1 }, Z6: { axis: "Z", dir: -1 }
  };
  return map[label] || null;
}

function surfSlabProbePinOn() {
  // The probe pin's live state: GRBL reports it in the
  // Pn: field of every status report, and the server
  // carries it as machine.inputs (an array of pin
  // letters; P is the probe). No status or no inputs
  // field: not on.
  var st = surfStatus();
  var inp = (st && st.machine && st.machine.inputs) ? st.machine.inputs : null;
  if (!inp) { return false; }
  for (var i = 0; i < inp.length; i++) { if (inp[i] == "P") { return true; } }
  return false;
}

function surfSlabProbeResult() {
  // GRBL's last probe report, as the server parsed it
  // from [PRB:]: the contact position in MACHINE
  // coordinates, and the success flag (1 = contact,
  // 0 = the move ended with no contact, -1 = no probe
  // has reported yet). The values arrive as strings;
  // read them as numbers, in mm -- when the firmware
  // reports in inches the server scales positions to mm
  // but leaves the probe report raw, so scale it here
  // the same way it scales a position.
  var st = surfStatus();
  var pr = (st && st.machine && st.machine.probe) ? st.machine.probe : null;
  if (!pr) { return null; }
  var f = (st.machine.firmware && st.machine.firmware.reportInches) ? 25.4 : 1;
  var out = { x: parseFloat(pr.x) * f, y: parseFloat(pr.y) * f, z: parseFloat(pr.z) * f, state: parseInt(pr.state, 10) };
  if (!isFinite(out.x) || !isFinite(out.y) || !isFinite(out.z) || !isFinite(out.state)) { return null; }
  return out;
}

function surfSlabProbeWorkValue(axisLower) {
  // The probe report is in machine coordinates; the Set
  // buttons store WORK coordinates (position.work --
  // machine minus the work offset). Convert the one
  // probed axis the same way the server builds
  // position.work, so a probed reading and a set reading
  // of the same touch are the same number in the store.
  var st = surfStatus();
  var pr = surfSlabProbeResult();
  if (!st || !pr) { return null; }
  var off = (st.machine && st.machine.position && st.machine.position.offset) ? st.machine.position.offset[axisLower] : null;
  if (typeof off != "number" || !isFinite(off)) { return null; }
  var v = pr[axisLower] - off;
  return isFinite(v) ? v : null;
}

function surfSlabProbeWatch() {
  // The watcher: a light timer that polls the live
  // status while a touch test or a probe is outstanding,
  // and puts itself away when neither is.
  if (surfSlabProbeTimer) { return; }
  surfSlabProbeTimer = setInterval(function() {
    try { surfSlabProbePoll(); } catch (ePoll) {}
    if (!surfSlabProbePending && !surfSlabProbeTestArmed) {
      clearInterval(surfSlabProbeTimer);
      surfSlabProbeTimer = null;
    }
  }, 250);
}

function surfSlabProbeTouchTest() {
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg("Touch test NOT started - not connected to the machine. Connect first, then run the test."); return; }
  if (surfSlabProbePinOn()) {
    surfSlabRender();
    surfSlabMsg("Touch test NOT started - the probe already reads TRIGGERED with nothing touching it. The clip is shorted, the foil is touching something grounded, or the bit is already resting on the foil. Clear that first, then run the test.");
    return;
  }
  surfSlabProbeTested = false;
  surfSlabProbeTestArmed = true;
  surfSlabProbeWatch();
  surfSlabRender();
  surfSlabMsg("Touch test running: clip on the bit, SPINDLE OFF - now touch the bit to the foil on the slab and hold it there a moment. The program is watching the probe pin; when it sees the touch, probing is armed.");
}

function surfSlabBoxProbe(label) {
  if (typeof surfSlabLoopSets == "undefined") { return; }
  var def = null, i;
  for (i = 1; i < surfSlabLoopSets.length; i++) { if (surfSlabLoopSets[i] && surfSlabLoopSets[i].label == label) { def = surfSlabLoopSets[i]; break; } }
  if (!def) { return; }
  if (!surfMeasureConnected()) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - not connected to the machine. Connect first, then Probe."); return; }
  if (surfJobRunning()) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - a job is running. Probes wait until the job is finished or stopped."); return; }
  if ((typeof surfStartupLocked == "function") && surfStartupLocked()) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - the machine is locked. Clear the alarm and home it first (the red banner at the top of the main window walks you through it), then Probe."); return; }
  var st = surfStatus();
  var w = (st && st.machine && st.machine.position) ? st.machine.position.work : null;
  if (!w) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - no live position reading from the machine yet. Give it a moment, then Probe again."); return; }
  if (!surfSlabProbeTested) {
    surfSlabRender();
    surfSlabMsg(label + " was NOT probed - the touch test has not been passed yet in this session. Foil tape on the edge, clip on the bit, SPINDLE OFF: press Touch test in the probe panel below, then touch the bit to the foil so the program can see the circuit work. No test, no probing - a dead circuit must never become a blind drive into the edge.");
    return;
  }
  if (surfSlabProbePending) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - the " + surfSlabProbePending.label + " probe is still running. One probe at a time; let it land first."); return; }
  if (surfSlabProbePinOn()) {
    surfSlabRender();
    surfSlabMsg(label + " was NOT probed - the probe already reads TRIGGERED before the move even starts. The clip is shorted, the foil is touching something grounded, or the bit is already on the foil. Clear that, then Probe again - a reading taken from here would be a lie.");
    return;
  }
  var pd = surfSlabProbeDir(label);
  if (!pd) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - this reading has no probe direction."); return; }
  var before = surfSlabProbeResult();
  surfSlabProbePending = {
    label: label, def: def, axis: pd.axis, dir: pd.dir,
    before: before ? { x: before.x, y: before.y, z: before.z, state: before.state } : null,
    sawPin: false, since: Date.now()
  };
  // The probe move: a bounded G38.2 in the reading's own
  // direction -- 10 mm of search at 25 mm/min, relative,
  // in mm, with absolute mode restored behind it. GRBL
  // stops the move itself the instant the foil is
  // touched, and reports the contact position in [PRB:].
  sendGcode("G21 G91 G38.2 " + pd.axis + (pd.dir * SURF_PROBE_DIST_MM).toFixed(1) + " F" + SURF_PROBE_FEED + "\nG90\n");
  surfSlabProbeWatch();
  surfSlabRender();
  surfSlabMsg("Probing " + label + " - the machine is feeling for the " + (def.kind == "z" ? "top face" : "edge") + ", spindle OFF. Keep clear; the reading lands the moment the bit touches the foil.");
}

function surfSlabProbeCapture(p, val) {
  // A probe made contact: land its reading through the
  // SAME stores the reading's own Set button writes --
  // the corner edit for X/Y, the landed point for Z --
  // with the same continuous-jog force-off, save and
  // summary tail a Set runs. A probed set and a manual
  // set of the same touch are the same capture, and
  // build the same job.
  if (p.dim) { surfDimProbeLand(p, val); return; }
  var def = p.def, label = p.label;
  function probeForceJogOff() {
    if (typeof surfJogContinuousOn == "function" && surfJogContinuousOn()) {
      if (typeof surfJogTravelStop == "function") { surfJogTravelStop(); }
      if (typeof surfJogSetContinuous == "function") { surfJogSetContinuous("slab", false); }
    }
  }
  if (typeof val != "number" || !isFinite(val)) {
    surfSlabRender();
    surfSlabMsg(label + " was NOT probed - the probe touched, but its position could not be read back. Nothing was captured. Probe again.");
    return;
  }
  if (def.kind == "z") {
    if (!surfSlabLoopLandZ(def.point, val)) { surfSlabRender(); surfSlabMsg(label + " was NOT probed - that height has nowhere to land yet. Set this point's corner readings first (its X and Y boxes are in this same list), then Probe its height."); return; }
    probeForceJogOff();
    surfSlabRender();
    surfSlabMsg(label + " probed - this point's height is now " + surfSlabFmt(val) + " " + surfSlabUnitWord() + " (the probe's own reading, off the foil). Nothing else changed.");
    return;
  }
  if (!surfSlabCornerEdits[def.corner]) { surfSlabCornerEdits[def.corner] = {}; }
  surfSlabCornerEdits[def.corner][def.kind] = val;
  surfSlabLoopRefit();
  probeForceJogOff();
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg(label + " probed - its reading is now " + surfSlabFmt(val) + " " + surfSlabUnitWord() + " (the probe's own reading, off the foil). Nothing else changed.");
}

function surfSlabProbePoll() {
  // The watcher body: drives the touch test and any
  // probe in flight off the live status. The timer calls
  // it in the program; every decision it can make is
  // here, in the open.
  if (surfSlabProbeTestArmed) {
    if (surfSlabProbePinOn()) {
      surfSlabProbeTestArmed = false;
      surfSlabProbeTested = true;
      surfSlabRender();
      surfSlabMsg("Touch test PASSED - the program saw the bit touch the foil, so the circuit is proven. Probing is armed for this session. The spindle stays OFF for every probe.");
    }
    return;
  }
  var p = surfSlabProbePending;
  if (!p) { return; }
  if (surfSlabProbePinOn()) { p.sawPin = true; }
  var res = surfSlabProbeResult();
  var changed = false;
  if (res) {
    if (!p.before) { changed = res.state >= 0; }
    else { changed = (res.x != p.before.x || res.y != p.before.y || res.z != p.before.z || res.state != p.before.state); }
  }
  if (changed && res.state == 1) {
    surfSlabProbePending = null;
    surfSlabProbeCapture(p, surfSlabProbeWorkValue(p.axis.toLowerCase()));
    return;
  }
  if (changed && res.state == 0) {
    surfSlabProbePending = null;
    surfSlabRender();
    surfSlabMsg(p.label + " was NOT probed - the bit travelled the full search distance and never touched the foil. Nothing was captured. Jog closer to the " + (p.def.kind == "z" ? "top face" : "edge") + ", check the foil and the clip, then Probe again.");
    return;
  }
  var st = surfStatus();
  var run = (st && st.comms) ? st.comms.runStatus : null;
  if (run == "Idle" && (Date.now() - p.since > 2000)) {
    // The move is over and no fresh report arrived: the
    // report on file either IS this contact (the pin
    // fired, and the bit re-touched the exact spot a
    // previous probe already recorded -- the same edge,
    // probed twice), or the move ended dry and GRBL's
    // answer never made it onto the status.
    surfSlabProbePending = null;
    if (p.sawPin && res && res.state == 1) {
      surfSlabProbeCapture(p, surfSlabProbeWorkValue(p.axis.toLowerCase()));
    } else {
      surfSlabRender();
      surfSlabMsg(p.label + " was NOT probed - the bit travelled the full search distance and never touched the foil. Nothing was captured. Jog closer to the " + (p.def.kind == "z" ? "top face" : "edge") + ", check the foil and the clip, then Probe again.");
    }
    return;
  }
  if (Date.now() - p.since > SURF_PROBE_TIMEOUT_MS) {
    surfSlabProbePending = null;
    surfSlabRender();
    surfSlabMsg(p.label + " was NOT probed - no answer came back from the probe. Nothing was captured. Check the connection and the probe wiring, then Probe again.");
  }
}
// --- SBL Probe capture (surfacing-v43, v3.5.7, Dec 14 2026) END -----


function surfSlabLoopPanelHtml() {
  var step = (typeof surfSlabLoopStep != "undefined") ? surfSlabLoopStep : 0;
  if (step >= 1 && step <= 14 && typeof surfSlabLoopSets != "undefined" && surfSlabLoopSets[step]) {
    var def = surfSlabLoopSets[step];
    var marks = "";
    for (var k = 1; k < surfSlabLoopSets.length; k++) {
      marks += (k > 1 ? " &middot; " : "") + (k < step ? "<b class='fg-green'>" + surfSlabLoopSets[k].label + " set</b>" : (k == step ? "<b>" + surfSlabLoopSets[k].label + "</b>" : surfSlabLoopSets[k].label));
    }
    return "<div style='border:2px solid #d40000; padding:8px; margin-bottom:8px;'>" +
      "<b>Walking the slab - " + def.title + "</b>" +
      "<p>" + def.body + "</p>" +
      "<p style='font-size:0.9em;'>" + marks + "</p>" +
      "<p><button class='button success' onclick='surfSlabLoopSet()'>Set " + def.label + "</button> " +
      "<button class='button' onclick='surfSlabBoxProbe(\"" + def.label + "\")'>Probe " + def.label + "</button> " +
      (step > 1 ? "<button class='button' onclick='surfSlabLoopBack()'>Back</button> " : "") +
      "<button class='button' onclick='surfSlabLoopStop()'>Stop the walk</button></p>" +
      "<p style='margin:4px 0;'>Or type " + def.label + " and press Enter: <input id='surfSlabLoopVal' type='number' step='any' style='width:110px;' onkeydown='surfSlabLoopKey(event)'> " + surfSlabUnitWord() + " <button class='button small' onclick='surfSlabLoopTyped()'>Set typed " + def.label + "</button></p></div>";
  }
  if (step == 15) {
    return "<div style='border:2px solid #2e9e4f; padding:8px; margin-bottom:8px;'><b>The loop is walked.</b> All four corners and all six heights came in on one trip around the slab. <button class='button small' onclick='surfSlabLoopStart()'>Walk it again</button></div>";
  }
  if (typeof surfSlabPoints != "undefined" && surfSlabPoints.length < 6) {
    return "<div style='border:2px solid #2e9e4f; padding:8px; margin-bottom:8px;'><b>Measure the slab in one walk:</b> the wizard walks you once around the slab - at each stop you set the corner positions and the height that belong there, in the order you meet them. No guessing where 0,0 is, ever. <button class='button success' onclick='surfSlabLoopStart()'>Walk me around the slab</button><p style='font-size:0.9em;'>Or type the corners below, the way it has always worked.</p></div>";
  }
  return "";
}
var surfFeedTouched = false;
// SBL (v3.3.0, Dec 13 2026): the Tool Setup pick on Stage 1 --
// the lists come from the setup data (main program), and Ask
// fills Feedrate and RPM with the setup's answer for THIS
// machine. Typing stays exactly as it was.
function surfLibFill() {
  try {
    if (typeof sblLibLoad != "function" || typeof sblById != "function") { return; }
    var lib = sblLibLoad();
    if (!lib || !lib.bits || !lib.woods) { return; }
    var bitOpts = "", woodOpts = "", i;
    for (i = 0; i < lib.bits.length; i++) { bitOpts += "<option value='" + lib.bits[i].id + "'>" + lib.bits[i].name + "</option>"; }
    for (i = 0; i < lib.woods.length; i++) { woodOpts += "<option value='" + lib.woods[i].id + "'>" + lib.woods[i].name + "</option>"; }
    var curBit = $("#surfLibBit").val();
    var curWood = $("#surfLibWood").val();
    $("#surfLibBit").html(bitOpts);
    $("#surfLibWood").html(woodOpts);
    if (curBit && sblById(lib.bits, curBit)) { $("#surfLibBit").val(curBit); }
    if (curWood && sblById(lib.woods, curWood)) { $("#surfLibWood").val(curWood); }
    // SBL (v3.6.0): the flutes pick rides beside the bit
    // pick -- O-flute (the letter O, one cutting edge in
    // the math) through 4. It opens on the picked bit's
    // own flute count; changing it re-runs Ask at once,
    // so feed and RPM follow the flutes live.
    var flBit = sblById(lib.bits, $("#surfLibBit").val());
    var flOpts = "";
    ["O", "1", "2", "3", "4"].forEach(function(f) { flOpts += "<option value='" + f + "'>" + (f == "O" ? "O-flute" : (f + (f == "1" ? " flute" : " flutes"))) + "</option>"; });
    $("#surfLibFlutes").html(flOpts);
    if (flBit) { $("#surfLibFlutes").val(flBit.fluteO ? "O" : String(flBit.flutes || 2)); }
  } catch (e) {}
}
function surfLibAsk() {
  function say(t) { $("#surfLibAnswer").html(t); }
  if (typeof sblLibAdvice != "function" || typeof sblLibLoad != "function" || typeof sblMachineLoad != "function") {
    say("The tool setup lives in the main program - it is not loaded here."); return;
  }
  var lib = sblLibLoad();
  var prof = sblMachineLoad();
  if (!prof) { say("Tell the program your machine first - Wizards &amp; Tools, This Is My Machine - then your tool setup can speak to it."); return; }
  var flVal = $("#surfLibFlutes").val();
  var flOverride = null;
  if (flVal == "O") { flOverride = 1; }
  else if (flVal) { var flN = parseInt(flVal, 10); if (isFinite(flN) && flN >= 1 && flN <= 4) { flOverride = flN; } }
  var adv = sblLibAdvice(prof, lib, $("#surfLibBit").val(), $("#surfLibWood").val(), flOverride);
  if (!adv) { say("The tool setup has no answer for that pick yet."); return; }
  var feedDisp = (typeof surfCurrentUnits != "undefined" && surfCurrentUnits == "in") ? adv.feedIpm : Math.round(adv.feedIpm * 25.4);
  // SBL (v3.6.0, evening-video fix): a feedrate Dennis
  // TYPED is his override and it PERSISTS -- Ask never
  // overwrites it (on the Dec 14 test his typed 120
  // in/min fell back to the setup's 80 when the flow
  // re-ran Ask). The setup's answer still shows in the
  // line below, and RPM still fills in.
  var feedKept = (typeof surfFeedTouched != "undefined" && surfFeedTouched);
  if (!feedKept) { $("#surfaceFeedrate").val(feedDisp); }
  $("#surfaceRPM").val(adv.rpm);
  // SBL (v3.6.0 amend 5, Dec 15 2026): the picked
  // bit's DIAMETER rides along with the feed and
  // RPM. Until now Ask filled those two and left
  // the Bit Diameter box holding whatever was
  // typed or restored, so picking the 1-1/4 in
  // surfacing bit over a box still saying 0.25
  // generated the job from the STALE diameter --
  // the raster spacing, stepover and depth math
  // all key off that field -- while feed and RPM
  // followed the new bit, with nothing on screen
  // flagging the mismatch (Finding 4 of the
  // 20261214_180113 video analysis; Dennis's go,
  // Dec 15 2026 ~16:12 EST: "Start building").
  // The library record stores diaMm; the box
  // shows the screen's units, formatted the way
  // the length fields are formatted on a unit
  // switch (surfFmt, 3 places). The write sits
  // ahead of the form save below, so the store
  // keeps it exactly as it keeps the feed and
  // RPM. And because the flutes pick's onchange
  // re-runs this very function, the diameter --
  // which does not depend on the flutes -- is
  // rewritten on that path too: once a bit is
  // picked and Ask has run, it can never be
  // left stale.
  var libBit = (typeof sblById == "function") ? sblById(lib.bits, $("#surfLibBit").val()) : null;
  if (libBit && typeof libBit.diaMm == "number" && isFinite(libBit.diaMm) && libBit.diaMm > 0) {
    var diaDisp = (typeof surfCurrentUnits != "undefined" && surfCurrentUnits == "in") ? libBit.diaMm / 25.4 : libBit.diaMm;
    $("#surfaceDiameter").val(surfFmt(diaDisp, 3));
  }
  if (typeof surfFormSaveNow == "function") { surfFormSaveNow(); }
  say("<b>" + adv.text + "</b> " + (feedKept ? "Your typed feedrate stands - Ask did not overwrite it. RPM and bit diameter are filled in above." : "Feedrate, RPM and bit diameter are filled in above - change them if you know better."));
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
    surfSlabMsg("Type the height for point " + (surfSlabPoints.length + 1) + " in the little Z box beside its red circle, then Set.");
    return;
  }
  var lp = surfSlabPointTarget(surfSlabPoints.length);
  if (!lp) {
    surfSlabMsg("That point has no place to land yet - set its corner's X and Y readings first (the corner boxes around the outline, or the walk), then type its height here.");
    return;
  }
  var pt = { x: lp.x, y: lp.y, z: surfSlabToMm(z) };
  surfSlabPushPoint(pt);
  var hl = surfSlabHighLow(surfSlabPoints);
  var warn = pt.z <= 0.05 ? " <b class='fg-red'>That height is ~0 - is it measured up from the WASTEBOARD?</b>" : "";
  surfSlabMsg("Point " + surfSlabPoints.length + " typed in at its circle - height " + surfSlabFmt(pt.z) + " " + surfSlabUnitWord() + ". Highest so far " + surfSlabFmt(hl.high) + ", lowest " + surfSlabFmt(hl.low) + ((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? ". NOT SAVED - see the red warning above." : ". Saved.") + warn);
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
  surfSlabPushPoint(pt);
  var hl2 = surfSlabHighLow(surfSlabPoints);
  var warn = pt.z <= 0.05 ? " <b class='fg-red'>That height is ~0 - is it measured up from the WASTEBOARD?</b>" : "";
  surfSlabMsg("Point " + surfSlabPoints.length + " typed in by hand - height " + surfSlabFmt(pt.z) + " " + surfSlabUnitWord() + ". Highest so far " + surfSlabFmt(hl2.high) + ", lowest " + surfSlabFmt(hl2.low) + ((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? ". NOT SAVED - see the red warning above." : ". Saved.") + warn);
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
    ? "All six are in - zero Z, press Done, then Build the job on the wizard's second screen."
    : "Zero Z, then carry on at Point " + (n + 1) + " - nothing needs re-measuring.";
  return "<p><b>Saved points: " + n + " of 6 are already in.</b> They are kept on this machine and survive closing the wizard and the program. " + next + " A wrong number can be fixed right here - type over it:</p>" +
    "<p>" + surfSlabRows() + "</p>";
}
var surfSlabJogStepIn = 0.1;
var surfSlabJogStepMm = 5;

// SBL-SLAB-PURE-BEGIN
function surfSlabHighLow(points) {
  if (!points || !points.length) {
    return null;
  }
  var high = -Infinity, low = Infinity;
  for (var i = 0; i < points.length; i++) {
    if (points[i].z > high) { high = points[i].z; }
    if (points[i].z < low) { low = points[i].z; }
  }
  return { high: high, low: low };
}

function surfSlabLevels(highZ, floorZ, depthPerPass) {
  // The automatic pass calculation (Dennis, Dec 12 2026): total
  // depth = highest - floor; pass count = ceil(total / depth per
  // pass); levels step down from the highest point and the final
  // pass lands EXACTLY on the floor (Side 1: the lowest captured
  // point; Side 2: the finish height). The floor is clamped at
  // wasteboard zero - no pass ever cuts below Z0. Returns [] when
  // there is nothing to cut (highest at/below the floor).
  var floor = Math.max(floorZ, 0);
  if (!isFinite(highZ) || !isFinite(floor) || !isFinite(depthPerPass) || depthPerPass <= 0) {
    return [];
  }
  var total = highZ - floor;
  if (total <= 1e-9) {
    return [];
  }
  var count = Math.ceil(total / depthPerPass - 1e-9);
  var levels = [];
  for (var k = 1; k <= count; k++) {
    var z = highZ - k * depthPerPass;
    if (z < floor) { z = floor; }
    levels.push(z);
  }
  return levels;
}

function surfSlabRegion(points, diaMm) {
  // The raster covers the region spanned by the captured points;
  // the tool centre travels inset by the bit radius so the bit
  // itself covers the full span (the wizard's existing convention).
  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (var i = 0; i < points.length; i++) {
    if (points[i].x < minX) { minX = points[i].x; }
    if (points[i].x > maxX) { maxX = points[i].x; }
    if (points[i].y < minY) { minY = points[i].y; }
    if (points[i].y > maxY) { maxY = points[i].y; }
  }
  var r = diaMm / 2;
  var x0 = minX + r, x1 = maxX - r, y0 = minY + r, y1 = maxY - r;
  if (x1 < x0) { x0 = x1 = (minX + maxX) / 2; }
  if (y1 < y0) { y0 = y1 = (minY + maxY) / 2; }
  return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, x0: x0, x1: x1, y0: y0, y1: y1 };
}

function surfSlabPlan(points, depthMm, floorMm) {
  // floorMm null -> the floor is the lowest captured point (Side 1).
  if (!points || !points.length || !isFinite(depthMm) || depthMm <= 0) {
    return null;
  }
  var hl = surfSlabHighLow(points);
  if (!hl) {
    return null;
  }
  var floor = (floorMm === null || floorMm === undefined) ? hl.low : floorMm;
  var levels = surfSlabLevels(hl.high, floor, depthMm);
  return { high: hl.high, low: hl.low, floor: Math.max(floor, 0), levels: levels };
}

function surfSlabCorners(points) {
  // Classifies the six captures into Dennis's layout (four corners
  // + the middle of each end) WITHOUT relying on capture order: a
  // corner is the extreme capture in one of the four diagonal
  // directions; the two captures that are never a diagonal extreme
  // are the end middles. Returns { corners, middles } or null when
  // the layout does not classify (callers fall back to the plain
  // bounding-box behaviour of v3.1.3).
  if (!points || points.length != 6) {
    return null;
  }
  var dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  var picked = [];
  for (var d = 0; d < 4; d++) {
    var best = -1, bestVal = -Infinity;
    for (var i = 0; i < points.length; i++) {
      var v = points[i].x * dirs[d][0] + points[i].y * dirs[d][1];
      if (v > bestVal) { bestVal = v; best = i; }
    }
    picked.push(best);
  }
  var seen = {};
  for (var p = 0; p < 4; p++) {
    if (seen[picked[p]]) { return null; }
    seen[picked[p]] = true;
  }
  var corners = [], middles = [];
  for (var j = 0; j < points.length; j++) {
    if (seen[j]) { corners.push(points[j]); } else { middles.push(points[j]); }
  }
  if (corners.length != 4 || middles.length != 2) {
    return null;
  }
  return { corners: corners, middles: middles };
}

function surfSlabOrderQuad(pts) {
  // Orders four corner points counter-clockwise around their
  // centroid (positive signed area), so polygon walks (inset,
  // clip, framing) all agree on the winding.
  var cx = 0, cy = 0, i;
  for (i = 0; i < pts.length; i++) { cx += pts[i].x; cy += pts[i].y; }
  cx /= pts.length; cy /= pts.length;
  var arr = pts.slice();
  arr.sort(function(a, b) {
    return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx);
  });
  var area = 0;
  for (i = 0; i < arr.length; i++) {
    var p = arr[i], q = arr[(i + 1) % arr.length];
    area += p.x * q.y - q.x * p.y;
  }
  if (area < 0) { arr.reverse(); }
  return arr;
}

function surfSlabInsetQuad(quad, r) {
  // Offsets each edge of the (CCW, convex) corner quadrilateral
  // inward by r and intersects neighbouring offset lines: the
  // tool-centre territory, so the bit's edge just reaches the
  // slab's real edges. Returns null when the inset collapses
  // (bit too wide for the slab) - the caller falls back.
  if (!(r > 0)) { return quad.slice(); }
  var lines = [], i;
  for (i = 0; i < 4; i++) {
    var p = quad[i], q = quad[(i + 1) % 4];
    var ex = q.x - p.x, ey = q.y - p.y;
    var el = Math.sqrt(ex * ex + ey * ey);
    if (!(el > 1e-9)) { return null; }
    // CCW polygon: the interior lies left of each edge, so the
    // inward normal is (-ey, ex) / el.
    lines.push({ px: p.x + (-ey / el) * r, py: p.y + (ex / el) * r, dx: ex, dy: ey });
  }
  var verts = [];
  for (i = 0; i < 4; i++) {
    var l1 = lines[(i + 3) % 4], l2 = lines[i];
    var cross = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(cross) < 1e-12) { return null; }
    var t = ((l2.px - l1.px) * l2.dy - (l2.py - l1.py) * l2.dx) / cross;
    verts.push({ x: l1.px + t * l1.dx, y: l1.py + t * l1.dy });
  }
  var area = 0, j, k, e;
  for (j = 0; j < 4; j++) {
    var a = verts[j], b = verts[(j + 1) % 4];
    area += a.x * b.y - b.x * a.y;
  }
  if (!(area > 1e-9)) { return null; }
  for (k = 0; k < 4; k++) {
    for (e = 0; e < 4; e++) {
      var ep = quad[e], eq = quad[(e + 1) % 4];
      var cr = (eq.x - ep.x) * (verts[k].y - ep.y) - (eq.y - ep.y) * (verts[k].x - ep.x);
      if (cr < -1e-9) { return null; }
    }
  }
  return verts;
}

function surfSlabQuad(points, diaMm) {
  // The pass territory (v3.1.4, Dennis 18:29-18:30 EST): the
  // quadrilateral through the four locked corner captures, inset
  // by the bit radius - NOT a bounding box of all six points, so
  // a tapered slab (13 in at one end, 15 in at the other) is
  // followed edge to edge and no pass sweeps air outside the
  // slab's real outline. When the corners cannot be classified
  // or the inset collapses, falls back to the v3.1.3 behaviour:
  // the bounding box of all six captures, inset the same way.
  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, i;
  var cls = surfSlabCorners(points);
  if (cls) {
    var raw = surfSlabOrderQuad(cls.corners);
    var inset = surfSlabInsetQuad(raw, diaMm / 2);
    if (inset) {
      for (i = 0; i < 4; i++) {
        if (inset[i].x < minX) { minX = inset[i].x; }
        if (inset[i].x > maxX) { maxX = inset[i].x; }
        if (inset[i].y < minY) { minY = inset[i].y; }
        if (inset[i].y > maxY) { maxY = inset[i].y; }
      }
      return { verts: inset, raw: raw, fromCorners: true, minX: minX, maxX: maxX, minY: minY, maxY: maxY };
    }
  }
  var rg = surfSlabRegion(points, diaMm);
  var rect = [
    { x: rg.x0, y: rg.y0 }, { x: rg.x1, y: rg.y0 },
    { x: rg.x1, y: rg.y1 }, { x: rg.x0, y: rg.y1 }
  ];
  return { verts: rect, raw: rect, fromCorners: false, minX: rg.x0, maxX: rg.x1, minY: rg.y0, maxY: rg.y1 };
}

function surfSlabProfileZ(nodes, u) {
  // One end's three-point profile (corner - middle - corner,
  // sorted across the width): the height at normalised width u
  // (0..1 across that end's own span), piecewise linear through
  // the three captures.
  var span = nodes[2].v - nodes[0].v;
  var v = nodes[0].v + u * span;
  if (v <= nodes[1].v) {
    var d1 = nodes[1].v - nodes[0].v;
    return d1 > 1e-9 ? nodes[0].z + (nodes[1].z - nodes[0].z) * (v - nodes[0].v) / d1 : nodes[0].z;
  }
  var d2 = nodes[2].v - nodes[1].v;
  return d2 > 1e-9 ? nodes[1].z + (nodes[2].z - nodes[1].z) * (v - nodes[1].v) / d2 : nodes[2].z;
}

function surfSlabSurfaceModel(points) {
  // The slab's surface as a ruled blend of its two end profiles
  // (v3.1.4): each end (its two corners + its middle) is a
  // three-point profile across the slab's width; the surface
  // blends the two profiles along the slab's length. It passes
  // through the captures and can never predict wood above the
  // highest capture or below the lowest, so the trimming stays
  // honest. Returns null when the layout does not classify.
  var cls = surfSlabCorners(points);
  if (!cls) { return null; }
  var hl = surfSlabHighLow(points);
  var endIdx = [], m, c;
  for (m = 0; m < 2; m++) {
    var mid = cls.middles[m];
    var dists = [];
    for (c = 0; c < 4; c++) {
      var dx = cls.corners[c].x - mid.x, dy = cls.corners[c].y - mid.y;
      dists.push({ i: c, d: dx * dx + dy * dy });
    }
    dists.sort(function(a, b) { return a.d - b.d; });
    endIdx.push([dists[0].i, dists[1].i]);
  }
  var claimed = {};
  for (m = 0; m < 2; m++) {
    for (c = 0; c < 2; c++) {
      if (claimed[endIdx[m][c]]) { return null; }
      claimed[endIdx[m][c]] = true;
    }
  }
  function buildEnd(idxs, midPoint) {
    var ptsE = [cls.corners[idxs[0]], cls.corners[idxs[1]], midPoint];
    var cx = (ptsE[0].x + ptsE[1].x + ptsE[2].x) / 3;
    var cy = (ptsE[0].y + ptsE[1].y + ptsE[2].y) / 3;
    return { cx: cx, cy: cy, pts: ptsE };
  }
  var eA = buildEnd(endIdx[0], cls.middles[0]);
  var eB = buildEnd(endIdx[1], cls.middles[1]);
  var lx = eB.cx - eA.cx, ly = eB.cy - eA.cy;
  var len = Math.sqrt(lx * lx + ly * ly);
  if (!(len > 1e-9)) { return null; }
  var ex = lx / len, ey = ly / len;
  var wx = -ey, wy = ex;
  function profileOf(end) {
    var nodes = [];
    for (var i = 0; i < 3; i++) {
      nodes.push({
        v: (end.pts[i].x - end.cx) * wx + (end.pts[i].y - end.cy) * wy,
        z: end.pts[i].z
      });
    }
    nodes.sort(function(a, b) { return a.v - b.v; });
    return nodes;
  }
  var profA = profileOf(eA), profB = profileOf(eB);
  return {
    ax: eA.cx, ay: eA.cy, ex: ex, ey: ey, wx: wx, wy: wy, len: len,
    profA: profA, profB: profB,
    aMin: profA[0].v, aMax: profA[2].v, bMin: profB[0].v, bMax: profB[2].v,
    low: hl.low, high: hl.high
  };
}

function surfSlabSurfaceZ(model, x, y) {
  // The modelled surface height at (x, y): project onto the
  // slab's length axis for the blend factor t, measure the width
  // fraction u against the width span interpolated between the
  // two ends (this is what lets a tapered slab - 13 in at one
  // end, 15 in at the other - read correctly), then blend the
  // two end profiles.
  var rx = x - model.ax, ry = y - model.ay;
  var t = (rx * model.ex + ry * model.ey) / model.len;
  if (t < 0) { t = 0; }
  if (t > 1) { t = 1; }
  var qx = x - (model.ax + t * model.len * model.ex);
  var qy = y - (model.ay + t * model.len * model.ey);
  var v = qx * model.wx + qy * model.wy;
  var vMin = model.aMin + t * (model.bMin - model.aMin);
  var vMax = model.aMax + t * (model.bMax - model.aMax);
  var u = (vMax - vMin) > 1e-9 ? (v - vMin) / (vMax - vMin) : 0.5;
  if (u < 0) { u = 0; }
  if (u > 1) { u = 1; }
  return (1 - t) * surfSlabProfileZ(model.profA, u) + t * surfSlabProfileZ(model.profB, u);
}

function surfSlabClipSpan(verts, s, dirX) {
  // Clips one raster line (at secondary coordinate s) to the
  // inset corner quadrilateral (Cyrus-Beck against the convex
  // quad): returns [a0, a1] in primary coordinates, or null when
  // the line misses the territory entirely. On a tapered slab
  // the span follows the quad's slanted edges - the pass is only
  // as wide as the slab really is at that line.
  var lo = Infinity, hi = -Infinity, i;
  for (i = 0; i < verts.length; i++) {
    var pv = dirX ? verts[i].x : verts[i].y;
    if (pv < lo) { lo = pv; }
    if (pv > hi) { hi = pv; }
  }
  var ax = dirX ? lo : s, ay = dirX ? s : lo;
  var bx = dirX ? hi : s, by = dirX ? s : hi;
  var dx = bx - ax, dy = by - ay;
  var t0 = 0, t1 = 1;
  for (i = 0; i < verts.length; i++) {
    var p = verts[i], q = verts[(i + 1) % verts.length];
    var exx = q.x - p.x, eyy = q.y - p.y;
    var c0 = exx * (ay - p.y) - eyy * (ax - p.x);
    var cd = exx * dy - eyy * dx;
    if (Math.abs(cd) < 1e-12) {
      if (c0 < 0) { return null; }
      continue;
    }
    var t = -c0 / cd;
    if (cd > 0) { if (t > t0) { t0 = t; } } else { if (t < t1) { t1 = t; } }
    if (t0 > t1) { return null; }
  }
  var pa = dirX ? ax : ay, pd = dirX ? dx : dy;
  var a0 = pa + t0 * pd, a1 = pa + t1 * pd;
  if (a1 < a0) { var tmp = a0; a0 = a1; a1 = tmp; }
  return [a0, a1];
}

function surfSlabLineSegments(model, level, a0, a1, s, dirX, diaMm) {
  // The stretches of one raster line where the slab's surface
  // stands ABOVE this pass level - the only places the bit cuts
  // (v3.1.4: "skip the air, cut only where wood is"). Crossings
  // are found by marching the modelled surface along the line
  // and bisecting each crossing. Two safety biases, both erring
  // toward cutting (a missed skim is worse than a short air
  // crossing): segment ends are padded outward by a quarter of
  // the bit diameter, and gaps narrower than half the bit are
  // merged rather than lifted over.
  if (!(a1 > a0)) { return []; }
  // At or below the lowest captured height the surface stands at
  // or above the level everywhere along the line, so the final
  // pass covers the whole line - the face comes out flat.
  if (level <= model.low + 1e-9) { return [[a0, a1]]; }
  function surfAt(a) {
    return dirX ? surfSlabSurfaceZ(model, a, s) : surfSlabSurfaceZ(model, s, a);
  }
  function inside(a) { return surfAt(a) > level; }
  var len = a1 - a0;
  var steps = Math.ceil(len / 1.0);
  if (steps < 16) { steps = 16; }
  if (steps > 512) { steps = 512; }
  var step = len / steps;
  var raw = [];
  var prevIn = inside(a0);
  var segStart = prevIn ? a0 : null;
  for (var i = 1; i <= steps; i++) {
    var a = a0 + step * i;
    var curIn = inside(a);
    if (curIn != prevIn) {
      var blo = a - step, bhi = a;
      for (var it = 0; it < 32; it++) {
        var mid = (blo + bhi) / 2;
        if (inside(mid) == prevIn) { blo = mid; } else { bhi = mid; }
      }
      var cross = (blo + bhi) / 2;
      if (prevIn) { raw.push([segStart, cross]); segStart = null; }
      else { segStart = cross; }
      prevIn = curIn;
    }
  }
  if (segStart !== null) { raw.push([segStart, a1]); }
  var pad = diaMm / 4;
  var merged = [];
  for (var j = 0; j < raw.length; j++) {
    var seg = [Math.max(a0, raw[j][0] - pad), Math.min(a1, raw[j][1] + pad)];
    if (merged.length && seg[0] - merged[merged.length - 1][1] < diaMm / 2) {
      if (seg[1] > merged[merged.length - 1][1]) { merged[merged.length - 1][1] = seg[1]; }
    } else {
      merged.push(seg);
    }
  }
  var out = [];
  for (var k = 0; k < merged.length; k++) {
    if (merged[k][1] - merged[k][0] > 0.25) { out.push(merged[k]); }
  }
  return out;
}

// SBL-SLAB-PURE-END

function surfJobRunning() {
  // True while the machine is running / holding a job. The server
  // broadcasts GRBL states ("Run", "Hold:0", "Door:0") and app
  // states ("Running", "Paused", "Resuming") in comms.runStatus.
  var st = surfStatus();
  if (!st || !st.comms || !st.comms.runStatus) {
    return false;
  }
  var rs = "" + st.comms.runStatus;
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
}

function surfSlabFmt(mmVal) {
  return surfCurrentUnits == "in" ? surfFmt(mmVal / 25.4, 3) : surfFmt(mmVal, 2);
}

function surfSlabUnitWord() {
  return surfCurrentUnits == "in" ? "in" : "mm";
}

function surfSlabFormDepthMm() {
  var d = parseFloat($("#surfaceDepth").val());
  return surfCurrentUnits == "in" ? d * 25.4 : d;
}

function surfSlabFormFinishMm() {
  var f = parseFloat($("#surfaceSlabFinish").val());
  return surfCurrentUnits == "in" ? f * 25.4 : f;
}

function surfSlabPlanHtml() {
  var n = surfSlabPoints.length;
  if (n == 0) {
    return "No heights captured yet. Capture the six points with the bit itself - Slab Flattening on the wizard's second screen walks you to them.";
  }
  var hl = surfSlabHighLow(surfSlabPoints);
  var head = "Captured <b>" + n + " of 6</b> points - Highest <b>" + surfSlabFmt(hl.high) + " " + surfSlabUnitWord() + "</b>, Lowest <b>" + surfSlabFmt(hl.low) + " " + surfSlabUnitWord() + "</b>.";
  if (n < 6) {
    return head;
  }
  // SBL (v3.2.2): the TRUE size line -- the half-cutter
  // taken out of the readings, true 0,0 at the datum
  // corner of the initial coordinates set. With a
  // dimension-to target, the plan reports the
  // dimensioned size and the stored dimensioned 0,0 --
  // or the counter-offer refusal when the set points
  // do not give the requested size.
  var diaPl = surfSlabFormDiaMm();
  if (isFinite(diaPl) && diaPl > 0) {
    var tpPl = surfSlabTruePoints(surfSlabPoints, diaPl);
    var frPl = surfSlabDatumFrame(tpPl);
    if (frPl) {
      head += "<br>True size (half-cutter taken out of the readings): <b>" + surfSlabFmt(frPl.measW) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(frPl.measL) + " " + surfSlabUnitWord() + " deep</b> - true 0,0 at X " + surfSlabFmt(frPl.origin.x) + ", Y " + surfSlabFmt(frPl.origin.y) + ".";
      var tgPl = surfSlabTargetsMm();
      if (tgPl.x > 0 || tgPl.y > 0) {
        var trPl = surfSlabTargetRect(tpPl, tgPl.x, tgPl.y, diaPl);
        if (trPl && !trPl.refusal) {
          var soPl = surfSlabStoredOriginMm() || trPl.origin;
          head += "<br>Dimensioned to <b>" + surfSlabFmt(trPl.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.l) + " " + surfSlabUnitWord() + " deep</b>, anchored at true 0,0 - dimensioned 0,0 stored at X " + surfSlabFmt(soPl.x) + ", Y " + surfSlabFmt(soPl.y) + ".";
        } else if (trPl && trPl.best && trPl.best.maxRect) {
          head += "<br><span class='fg-red'>Your dimensions will not be sufficient for this piece. You asked for " + surfSlabFmt(trPl.askedW) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.askedL) + " " + surfSlabUnitWord() + " deep, but the set points do not give that from true 0,0. The max rectangular piece you can get from this blank is <b>" + surfSlabFmt(trPl.best.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.best.l) + " " + surfSlabUnitWord() + " deep</b> - take it, and its corner 1 becomes the new true 0,0.</span> <button class='button primary' onclick='surfSlabTargetAccept()'>Use the best size</button>";
        } else if (trPl && trPl.best) {
          head += "<br><span class='fg-red'>Your dimensions will not be sufficient for this piece. You asked for " + surfSlabFmt(trPl.askedW) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.askedL) + " " + surfSlabUnitWord() + " deep, but the set points do not give that from true 0,0. The best we can make this piece is <b>" + surfSlabFmt(trPl.best.w) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(trPl.best.l) + " " + surfSlabUnitWord() + " deep</b> (keeping your " + trPl.best.kept + ").</span> <button class='button primary' onclick='surfSlabTargetAccept()'>Use the best size</button>";
        } else {
          head += "<br><span class='fg-red'>Your dimensions will not be sufficient for this piece. You asked for " + surfSlabFmt(tgPl.x > 0 ? tgPl.x : frPl.measW) + " " + surfSlabUnitWord() + " wide x " + surfSlabFmt(tgPl.y > 0 ? tgPl.y : frPl.measL) + " " + surfSlabUnitWord() + " deep, but the set points do not give that from true 0,0.</span>";
        }
      }
    }
  }
  var side2 = $("#surfaceSlabSide").val() == "2";
  var depthMm = surfSlabFormDepthMm();
  if (!isFinite(depthMm) || depthMm <= 0) {
    return head + "<br>Set a <b>Cut Depth per Pass</b> above zero and the wizard works the passes out.";
  }
  var floorMm = null;
  if (!side2) {
    // SBL (v3.5.8, Dec 14 2026): the FINAL
    // DIMENSIONS' finished thickness, when one is
    // typed, is Side 1's floor -- validated against
    // the measured slab in the wizard's refusal
    // style: a piece cannot finish thicker than its
    // thinnest measured point.
    var fdPl = surfSlabFormFinalDepthMm();
    if (isFinite(fdPl) && fdPl > 0) {
      if (fdPl > hl.low + 1e-9) {
        return head + "<br><span class='fg-red'>Your dimensions will not be sufficient for this piece. The finished thickness you asked for (" + surfSlabFmt(fdPl) + " " + surfSlabUnitWord() + ") is above the slab's lowest measured point (" + surfSlabFmt(hl.low) + " " + surfSlabUnitWord() + ") - the piece cannot finish thicker than the thinnest wood the set points give.</span>";
      }
      floorMm = fdPl;
    }
  }
  if (side2) {
    floorMm = surfSlabFormFinishMm();
    if (!isFinite(floorMm) || floorMm <= 0) {
      return head + "<br><b>What is your finish height?</b> Enter it and the wizard works the Side 2 passes out.";
    }
    if (floorMm > hl.low + 1e-9) {
      return head + "<br><span class='fg-red'>The finish height (" + surfSlabFmt(floorMm) + " " + surfSlabUnitWord() + ") is above the flipped slab's lowest point (" + surfSlabFmt(hl.low) + " " + surfSlabUnitWord() + ") - it must be at or below it, or the low spots never clean up.</span>";
    }
  }
  var plan = surfSlabPlan(surfSlabPoints, depthMm, floorMm);
  if (!plan || !plan.levels.length) {
    return head + "<br>The six readings are level with the target - nothing to flatten on this side.";
  }
  var lines = "";
  for (var k = 0; k < plan.levels.length; k++) {
    var above = k == 0 ? plan.high : plan.levels[k - 1];
    lines += "Pass " + (k + 1) + ": cut " + surfSlabFmt(above - plan.levels[k]) + " " + surfSlabUnitWord() + " deep, at Z " + surfSlabFmt(plan.levels[k]) + " " + surfSlabUnitWord() + "<br>";
  }
  var floorWord = side2 ? "the finish height" : (floorMm !== null ? "the finished thickness" : "the lowest point");
  return head + "<br>Total depth <b>" + surfSlabFmt(plan.high - plan.floor) + " " + surfSlabUnitWord() + "</b> in <b>" + plan.levels.length + (plan.levels.length == 1 ? " pass" : " passes") + "</b> at " + surfSlabFmt(depthMm) + " " + surfSlabUnitWord() + " per pass:<br>" + lines + "The final pass lands exactly on <b>" + floorWord + "</b> (Z " + surfSlabFmt(plan.floor) + " " + surfSlabUnitWord() + "). No pass starts above the highest point, and every pass is trimmed to the wood - the bit cuts only where the slab stands above that pass, never sweeping over the hollow. The four corners set the territory, so a tapered slab does not sweep air off its edges either.";
}

function surfSlabSummaryUpdate() {
  var el = document.getElementById("surfaceSlabSummary");
  if (!el) {
    return;
  }
  if ($("#surfaceCupMode").val() != "slab") {
    return;
  }
  el.innerHTML = surfSlabPlanHtml();
}

function surfSlabPlanUpdate() {
  var el = document.getElementById("surfSlabPlan");
  if (el) {
    el.innerHTML = surfSlabPlanHtml();
  }
}

// --- Pictures (schematic, same inline-SVG style as the cup diagrams)

function surfSlabSvgCup() {
  return "<svg viewBox='0 0 360 196' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<rect x='20' y='152' width='320' height='14' fill='#c9c9c9' stroke='#8a8a8a'/>" +
    "<path d='M 40,84 Q 180,150 320,84 L 320,108 Q 180,174 40,108 Z' fill='#dda952' stroke='#7a5518'/>" +
    "<line x1='30' y1='84' x2='330' y2='84' stroke='#d40000' stroke-width='1.4' stroke-dasharray='5,3'/>" +
    "<text x='30' y='72' font-family='sans-serif' font-size='13' fill='#d40000'>Highest - the corners</text>" +
    "<line x1='180' y1='120' x2='180' y2='146' stroke='#0066cc' stroke-width='1.4' stroke-dasharray='4,2'/>" +
    "<text x='190' y='142' font-family='sans-serif' font-size='13' fill='#0066cc'>Lowest - the middle</text>" +
    "<text x='30' y='186' font-family='sans-serif' font-size='13' fill='#222222'>Z zero = wasteboard</text>" +
    "</svg>";
}

function surfSlabSvgPoints() {
  // SBL (v3.5.0, Dec 13 2026): THE ISOMETRIC DIAGRAM --
  // Dennis's ruling (~15:33-15:36 EST; locked spec): the
  // capture diagram is a proper isometric rendering of
  // the slab in OPERATOR VIEW (the front edge toward the
  // operator), drawn with the SELECTED PROFILE's shape --
  // a cupped slab shows the cup, with the points riding
  // on that shaped surface (flat draws flat, high-middle
  // draws its hump). A point's location on the drawing
  // NEVER changes: the spots are a fixed function of each
  // point's place on the layout grid -- profile and state
  // change the surface and the colors, never where a
  // point sits. Inside the outline: the six Z circles
  // under the traffic-light rule (captured GREEN, the
  // active point RED with its Z box beside it, the rest
  // grey). Outside it: the four corners' X and Y SET
  // positions as editable input boxes, labelled by
  // Dennis's confirmed mapping -- corner 1 front-left
  // X1/Y1, corner 2 back-left X2/Y2, corner 3 back-right
  // X3/Y3, corner 4 front-right X4/Y4 (the names table
  // below is indexed by the corner's number, read off
  // surfSlabCornerOf). A captured corner's boxes show its
  // real captured X/Y (bold) -- with the set complete, its
  // TRUE positions, the half-cutter taken out; before
  // capture they show the corner's target in grey.
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  // The drawing's fixed geometry: the top face is the
  // parallelogram FL -> FR -> BR -> BL (the front edge at
  // the bottom, toward the operator), standing on a front
  // face and a right face TH tall.
  var FL = [96, 196], FR = [356, 196], BR = [404, 108], BL = [144, 108], TH = 20;
  var lpAll = [], mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, i, lp;
  for (i = 0; i < 6; i++) {
    lp = (typeof surfSlabLayoutPoint == "function") ? surfSlabLayoutPoint(i) : null;
    lpAll.push(lp);
    if (lp) {
      if (lp.x < mnx) { mnx = lp.x; }
      if (lp.x > mxx) { mxx = lp.x; }
      if (lp.y < mny) { mny = lp.y; }
      if (lp.y > mxy) { mxy = lp.y; }
    }
  }
  function spot(i2) {
    var p = lpAll[i2];
    var u = p ? ((mxx > mnx) ? (p.x - mnx) / (mxx - mnx) : 0) : (i2 < 3 ? 0 : 1);
    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : (i2 < 3 ? [0, 0.5, 1][i2 % 3] : [1, 0.5, 0][i2 % 3]); // SBL v3.5.5 video fix: fallback mirrors the end-B flip -- Z4 back-right, Z6 front-right, always
    var uu = 0.08 + 0.84 * u, vv = 0.10 + 0.80 * v;
    return [FL[0] + uu * (FR[0] - FL[0]) + vv * (BL[0] - FL[0]), FL[1] + uu * (FR[1] - FL[1]) + vv * (BL[1] - FL[1])];
  }
  var pos = [];
  for (i = 0; i < 6; i++) { pos.push(spot(i)); }
  // The selected profile bows the surface: flat 0, U
  // (low middle) sags down-screen, n (high middle) humps.
  var prof = "slab";
  try { prof = $("#surfaceCupMode").val(); } catch (eProf) {}
  var bow = prof == "U" ? 13 : (prof == "n" ? -13 : 0);
  function qPt(a, b, off) { return [Math.round(((a[0] + b[0]) / 2) * 10) / 10, Math.round(((a[1] + b[1]) / 2 + off) * 10) / 10]; }
  var topPath = "M" + FL[0] + "," + FL[1] +
    " Q" + qPt(FL, FR, bow * 2)[0] + "," + qPt(FL, FR, bow * 2)[1] + " " + FR[0] + "," + FR[1] +
    " L" + BR[0] + "," + BR[1] +
    " Q" + qPt(BL, BR, bow * 2)[0] + "," + qPt(BL, BR, bow * 2)[1] + " " + BL[0] + "," + BL[1] + " Z";
  var s = "<svg viewBox='0 0 500 300' style='display:block; width:100%; max-width:680px; background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<polygon points='" + FR[0] + "," + FR[1] + " " + BR[0] + "," + BR[1] + " " + BR[0] + "," + (BR[1] + TH) + " " + FR[0] + "," + (FR[1] + TH) + "' fill='#c9a35f' stroke='#7a5518'/>" +
    "<polygon points='" + FL[0] + "," + FL[1] + " " + FR[0] + "," + FR[1] + " " + FR[0] + "," + (FR[1] + TH) + " " + FL[0] + "," + (FL[1] + TH) + "' fill='#dcb877' stroke='#7a5518'/>" +
    "<path d='" + topPath + "' fill='#f0cd8d' stroke='#7a5518'/>";
  // The profile line across the surface, through the two
  // middle points -- the cup (or the hump) they ride on.
  if (bow !== 0) {
    s += "<path d='M" + pos[1][0] + "," + pos[1][1] + " Q" + qPt(pos[1], pos[4], bow * 2)[0] + "," + qPt(pos[1], pos[4], bow * 2)[1] + " " + pos[4][0] + "," + pos[4][1] + "' fill='none' stroke='#b98d4f' stroke-width='2'/>";
  }
  // The loop walk marks the corner being set: its two
  // top-face edges light up; a corner whose sets are both
  // in keeps a quieter mark. (Neither colour is the
  // traffic-light green or red -- those belong to the
  // points alone.)
  var loopStep = (typeof surfSlabLoopStep != "undefined") ? surfSlabLoopStep : 0;
  if (loopStep >= 1 && loopStep <= 14 && typeof surfSlabLoopSets != "undefined" && surfSlabLoopSets[loopStep]) {
    var cornerEdges = { 1: [[FL, FR], [FL, BL]], 2: [[FL, BL], [BL, BR]], 3: [[BL, BR], [FR, BR]], 4: [[FR, BR], [FL, FR]] };
    var doneAxes = {}, k2, d2;
    for (k2 = 1; k2 < loopStep; k2++) {
      d2 = surfSlabLoopSets[k2];
      if (d2 && d2.corner >= 0 && d2.kind != "z") {
        if (!doneAxes[d2.corner]) { doneAxes[d2.corner] = {}; }
        doneAxes[d2.corner][d2.kind] = true;
      }
    }
    for (var cn2 in doneAxes) {
      var ciDone = parseInt(cn2, 10);
      if (doneAxes[ciDone].x && doneAxes[ciDone].y) {
        var numDone = surfSlabCornerOf(ciDone);
        if (numDone && cornerEdges[numDone]) {
          for (var e2 = 0; e2 < 2; e2++) {
            s += "<line x1='" + cornerEdges[numDone][e2][0][0] + "' y1='" + cornerEdges[numDone][e2][0][1] + "' x2='" + cornerEdges[numDone][e2][1][0] + "' y2='" + cornerEdges[numDone][e2][1][1] + "' stroke='#66bb6a' stroke-width='4' data-loop-set='" + cornerNames[numDone - 1][0] + "'/>";
          }
        }
      }
    }
    var actDef = surfSlabLoopSets[loopStep];
    if (actDef && actDef.corner >= 0) {
      var numAct = surfSlabCornerOf(actDef.corner);
      if (numAct && cornerEdges[numAct]) {
        for (var e3 = 0; e3 < 2; e3++) {
          s += "<line x1='" + cornerEdges[numAct][e3][0][0] + "' y1='" + cornerEdges[numAct][e3][0][1] + "' x2='" + cornerEdges[numAct][e3][1][0] + "' y2='" + cornerEdges[numAct][e3][1][1] + "' stroke='#ff7043' stroke-width='5' data-loop-active='" + actDef.label + "'/>";
        }
      }
    }
  }
  for (i = 0; i < pos.length; i++) {
    var fill = i < surfSlabPoints.length ? "#2e9e4f" : (i == surfSlabPoints.length ? "#d40000" : "#bbbbbb");
    s += "<circle cx='" + pos[i][0] + "' cy='" + pos[i][1] + "' r='13' fill='" + fill + "' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[i][0] - 8) + "' y='" + (pos[i][1] + 4) + "' font-family='sans-serif' font-size='11' fill='#ffffff'>" + "Z" + (i + 1) + "</text>";
  }
  s += "</svg>";
  // The corner boxes: HTML over the picture, ANCHORED
  // TO THEIR CORNERS of the drawing (v3.5.6 -- the
  // 17-37-50 video: the boxes floated split from their
  // corners, the Y2 box covered the "X2 set:" label,
  // and a resize scattered them, because the % anchors
  // were read against a wrapper wider than the 680px
  // drawing; the wrapper is now locked to the drawing's
  // own box, below). Geometry (viewBox 500x300): FL
  // (96,196), BL (144,108), BR (404,108), FR (356,196).
  // Each X box sits just OUTSIDE its corner's edge,
  // vertically centred on the corner; each Y box is
  // centred on its corner's x -- the front pair hangs
  // below the front face, and the back pair hangs from
  // a BOTTOM-edge anchor at 29.3% (88 units: above the
  // back edge, its whole box clear of the back X boxes'
  // band at 36.0% +/- half a box), so no box can ever
  // cover another box's label. Because every anchor is
  // a % of the drawing's box, resizing the dialog moves
  // every box with its corner.
  var boxPos = {
    1: { x: "left:17.2%; top:65.3%; transform:translate(-100%,-50%);", y: "left:19.2%; top:74.0%; transform:translateX(-50%);" },
    2: { x: "left:26.8%; top:36.0%; transform:translate(-100%,-50%);", y: "left:28.8%; top:29.3%; transform:translate(-50%,-100%);" },
    3: { x: "left:82.8%; top:36.0%; transform:translateY(-50%);", y: "left:80.8%; top:29.3%; transform:translate(-50%,-100%);" },
    4: { x: "left:73.2%; top:65.3%; transform:translateY(-50%);", y: "left:71.2%; top:74.0%; transform:translateX(-50%);" }
  };
  var boxes = "";
  var truePtsSvg = surfSlabPoints.length >= 6 ? surfSlabTruePoints(surfSlabPoints, surfSlabFormDiaMm()) : null;
  var cornerIdxs = [0, 2, 3, 5];
  for (var c = 0; c < cornerIdxs.length; c++) {
    var ci = cornerIdxs[c];
    var cn = surfSlabCornerOf(ci);
    if (!cn) { continue; }
    var captured = ci < surfSlabPoints.length;
    var cp = captured ? (truePtsSvg ? truePtsSvg[ci] : surfSlabPoints[ci]) : (typeof surfSlabCornerTarget == "function" ? surfSlabCornerTarget(ci) : null);
    var xv = cp ? surfSlabFmt(cp.x) : "-";
    var yv = cp ? surfSlabFmt(cp.y) : "-";
    var inStyle = captured ? "width:104px; font-size:13px; font-weight:bold; color:#222222;" : "width:104px; font-size:13px; color:#8a8a8a;";
    boxes += "<div style='position:absolute; " + boxPos[cn].x + " font-size:13px; color:#222222; white-space:nowrap;'>" + "<b style='font-size:15px;'>" + cornerNames[cn - 1][0] + "</b> set: <input id='surfSlabCnr" + cornerNames[cn - 1][0] + "' type='number' style='" + inStyle + "' value='" + xv + "' onchange='surfSlabEditCorner(" + ci + ", \"x\")' onkeydown='surfSlabEnterCommit(event)'></div>";
    boxes += "<div style='position:absolute; " + boxPos[cn].y + " font-size:13px; color:#222222; white-space:nowrap;'>" + "<b style='font-size:15px;'>" + cornerNames[cn - 1][1] + "</b> set: <input id='surfSlabCnr" + cornerNames[cn - 1][1] + "' type='number' style='" + inStyle + "' value='" + yv + "' onchange='surfSlabEditCorner(" + ci + ", \"y\")' onkeydown='surfSlabEnterCommit(event)'></div>";
  }
  // SBL (v3.4.1): the two caption lines ride UNDER the
  // picture as ordinary HTML -- body size, wrapped, clear
  // of the boxes.
  var capHtml = "<p style='font-size:13px; color:#222222; text-align:center; margin:4px 0 0 0;'>Six capture points: the corners + the middle of each end</p>" +
    "<p style='font-size:13px; color:#222222; text-align:center; margin:2px 0 0 0;'>Corner X/Y set positions (" + surfSlabUnitWord() + ") in the boxes around the outline - type over one to fix it</p>";
  if (surfSlabPoints.length >= 6) {
    return "<div style='position:relative; width:100%; max-width:680px; margin:0 auto;'>" + s + boxes + "</div>" + capHtml;
  }
  // The circle-side Z box rides beside the ACTIVE point's
  // red circle and moves with it, 1 -> 6.
  var ai = surfSlabPoints.length;
  var topPct = (pos[ai][1] / 300 * 100).toFixed(1);
  // SBL (v3.5.6): the Z entry rides 24 viewBox units
  // clear of the active circle (radius 13) -- in the
  // 17-37-50 video it sat ON the slab's left edge, half
  // covering the red Z1 marker.
  var sideCss = ai < 3
    ? "left:" + ((pos[ai][0] + 24) / 500 * 100).toFixed(1) + "%; transform:translateY(-50%);"
    : "left:" + ((pos[ai][0] - 24) / 500 * 100).toFixed(1) + "%; transform:translate(-100%,-50%);";
  var box = "<div style='position:absolute; top:" + topPct + "%; " + sideCss + " background:#ffffff; border:1px solid #8a8a8a; border-radius:4px; padding:3px 6px; font-size:13px; color:#222222; white-space:nowrap; box-shadow:0 1px 4px rgba(0,0,0,0.25);'>Z <input id='surfSlabCircleZ' type='number' style='width:64px;'> " + surfSlabUnitWord() + " <button class='button primary small' onclick='surfSlabAddCircleZ()'>Set</button></div>";
  if (loopStep >= 1 && loopStep <= 14) {
    // While the loop walk runs, the circle-side Z entry
    // stays CLOSED -- the walk owns the screen; the Z box
    // returns when the walk stops or completes.
    return "<div style='position:relative; width:100%; max-width:680px; margin:0 auto;'>" + s + boxes + "</div>" + capHtml;
  }
  return "<div style='position:relative; width:100%; max-width:680px; margin:0 auto;'>" + s + boxes + box + "</div>" + capHtml;
}

function surfSlabSvgQuad() {
  // SBL (v3.5.0, Dec 13 2026): the corners-confirm
  // picture in the same isometric operator view as the
  // capture diagram -- the four corner points joined as
  // the locked quadrilateral over the profile-shaped top
  // face, each corner labelled with its captured height
  // inside and its TRUE X/Y outside, in Dennis's
  // confirmed corner numbering (the names table is
  // indexed by the corner's number, read off
  // surfSlabCornerOf). The two middle points ride the
  // outline's end edges as plain grey dots: they count in
  // the plan, they are not corners. Read-only here: this
  // is the verify-and-Confirm picture; the boxes on the
  // capture diagram (and Back) are where corners change.
  var cornerNames = [["X1", "Y1"], ["X2", "Y2"], ["X3", "Y3"], ["X4", "Y4"]];
  var FL = [96, 196], FR = [356, 196], BR = [404, 108], BL = [144, 108], TH = 20;
  var lpAll = [], mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, i, lp;
  for (i = 0; i < 6; i++) {
    lp = (typeof surfSlabLayoutPoint == "function") ? surfSlabLayoutPoint(i) : null;
    lpAll.push(lp);
    if (lp) {
      if (lp.x < mnx) { mnx = lp.x; }
      if (lp.x > mxx) { mxx = lp.x; }
      if (lp.y < mny) { mny = lp.y; }
      if (lp.y > mxy) { mxy = lp.y; }
    }
  }
  function spot(i2) {
    var p = lpAll[i2];
    var u = p ? ((mxx > mnx) ? (p.x - mnx) / (mxx - mnx) : 0) : (i2 < 3 ? 0 : 1);
    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : (i2 < 3 ? [0, 0.5, 1][i2 % 3] : [1, 0.5, 0][i2 % 3]); // SBL v3.5.5 video fix: fallback mirrors the end-B flip -- Z4 back-right, Z6 front-right, always
    var uu = 0.08 + 0.84 * u, vv = 0.10 + 0.80 * v;
    return [FL[0] + uu * (FR[0] - FL[0]) + vv * (BL[0] - FL[0]), FL[1] + uu * (FR[1] - FL[1]) + vv * (BL[1] - FL[1])];
  }
  var pos = [];
  for (i = 0; i < 6; i++) { pos.push(spot(i)); }
  var prof = "slab";
  try { prof = $("#surfaceCupMode").val(); } catch (eProf) {}
  var bow = prof == "U" ? 13 : (prof == "n" ? -13 : 0);
  function qPt(a, b, off) { return [Math.round(((a[0] + b[0]) / 2) * 10) / 10, Math.round(((a[1] + b[1]) / 2 + off) * 10) / 10]; }
  var topPath = "M" + FL[0] + "," + FL[1] +
    " Q" + qPt(FL, FR, bow * 2)[0] + "," + qPt(FL, FR, bow * 2)[1] + " " + FR[0] + "," + FR[1] +
    " L" + BR[0] + "," + BR[1] +
    " Q" + qPt(BL, BR, bow * 2)[0] + "," + qPt(BL, BR, bow * 2)[1] + " " + BL[0] + "," + BL[1] + " Z";
  // The locked outline, corner to corner in operator
  // order: front-left -> front-right -> back-right ->
  // back-left.
  var cornerIdxs = [0, 2, 3, 5];
  var byPos = {};
  cornerIdxs.forEach(function(ci) {
    var p = lpAll[ci];
    var u = p ? ((mxx > mnx) ? (p.x - mnx) / (mxx - mnx) : 0) : 0;
    var v = p ? ((mxy > mny) ? (p.y - mny) / (mxy - mny) : 0) : 0;
    byPos[(v < 0.5 ? "F" : "B") + (u < 0.5 ? "L" : "R")] = ci;
  });
  var order = [byPos.FL, byPos.FR, byPos.BR, byPos.BL];
  if (order.some(function(ci) { return typeof ci != "number"; })) {
    // The layout could not tell the corners apart (a
    // degenerate form): use the drawing grid, the same
    // fallback spot() uses -- end A on the left of the
    // drawing, its points running front to back.
    order = [0, 3, 5, 2];
  }
  var s = "<svg viewBox='0 0 500 300' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<polygon points='" + FR[0] + "," + FR[1] + " " + BR[0] + "," + BR[1] + " " + BR[0] + "," + (BR[1] + TH) + " " + FR[0] + "," + (FR[1] + TH) + "' fill='#c9a35f' stroke='#7a5518'/>" +
    "<polygon points='" + FL[0] + "," + FL[1] + " " + FR[0] + "," + FR[1] + " " + FR[0] + "," + (FR[1] + TH) + " " + FL[0] + "," + (FL[1] + TH) + "' fill='#dcb877' stroke='#7a5518'/>" +
    "<path d='" + topPath + "' fill='#f0cd8d' stroke='#7a5518'/>" +
    "<polygon points='" + order.map(function(ci) { return pos[ci][0] + "," + pos[ci][1]; }).join(" ") + "' fill='none' stroke='#0066cc' stroke-width='2.5'/>";
  [1, 4].forEach(function(mi) {
    s += "<circle cx='" + pos[mi][0] + "' cy='" + pos[mi][1] + "' r='6' fill='#bbbbbb' stroke='#ffffff' stroke-width='1.2'/>";
  });
  order.forEach(function(ci) {
    var leftHalf = pos[ci][0] < 250;
    var lx = leftHalf ? pos[ci][0] + 18 : pos[ci][0] - 18;
    var anch = leftHalf ? "start" : "end";
    s += "<circle cx='" + pos[ci][0] + "' cy='" + pos[ci][1] + "' r='13' fill='#2e9e4f' stroke='#ffffff' stroke-width='1.6'/>" +
      "<text x='" + (pos[ci][0] - 8) + "' y='" + (pos[ci][1] + 4) + "' font-family='sans-serif' font-size='11' fill='#ffffff'>" + "Z" + (ci + 1) + "</text>" +
      "<text x='" + lx + "' y='" + (pos[ci][1] + 5) + "' text-anchor='" + anch + "' font-family='sans-serif' font-size='14' font-weight='bold' fill='#222222'>" + surfSlabFmt(surfSlabPoints[ci].z) + " " + surfSlabUnitWord() + "</text>";
  });
  // The outside labels print the TRUE corner coordinates
  // -- the half-cutter taken out (v3.2.2, carried over).
  var truePtsQuad = surfSlabTruePoints(surfSlabPoints, surfSlabFormDiaMm());
  cornerIdxs.forEach(function(ci) {
    var cn = surfSlabCornerOf(ci);
    if (!cn) { return; }
    var qp = truePtsQuad[ci];
    var leftHalf = pos[ci][0] < 250;
    var tx = leftHalf ? pos[ci][0] - 14 : pos[ci][0] + 14;
    var anch2 = leftHalf ? "end" : "start";
    s += "<text x='" + tx + "' y='" + (pos[ci][1] + 5) + "' text-anchor='" + anch2 + "' font-family='sans-serif' font-size='15' font-weight='bold' fill='#222222'>" + cornerNames[cn - 1][0] + " " + surfSlabFmt(qp.x) + "</text>";
    var ty = (cn == 1 || cn == 4) ? pos[ci][1] + 40 : pos[ci][1] - 14;
    s += "<text x='" + pos[ci][0] + "' y='" + ty + "' text-anchor='middle' font-family='sans-serif' font-size='15' font-weight='bold' fill='#222222'>" + cornerNames[cn - 1][1] + " " + surfSlabFmt(qp.y) + "</text>";
  });
  s += "<text x='250' y='262' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>The locked outline: corner to corner,</text>" +
    "<text x='250' y='278' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>with each corner's height</text></svg>";
  return s;
}

var surfSlabReviewBack = false;
function surfSlabBackToCapture() {
  // SBL (v3.6.0, evening-video fix): THE ROAD BACK from
  // the review. The Dec 14 test dead-ended here -- a
  // wrong point on the review had no way back to the
  // capture screen short of Undo. Back keeps every
  // point; the capture screen renders with the set
  // standing, and Back to the review returns.
  surfSlabReviewBack = true;
  surfSlabConfirmStep = false;
  surfSlabRender();
  surfSlabMsg("Back at the points - fix what is wrong, then Back to the review. Not one point is lost.");
}
function surfSlabBackToReview() {
  surfSlabReviewBack = false;
  surfSlabRender();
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
}

function surfSlabSvgFlip() {
  return "<svg viewBox='0 0 360 176' style='max-width: calc(100% - 10px); background:#ffffff; border-radius:4px;' xmlns='http://www.w3.org/2000/svg'>" +
    "<text x='16' y='30' font-family='sans-serif' font-size='13' fill='#222222'>Side 1: flatten</text>" +
    "<path d='M 16,64 Q 76,100 136,64 L 136,80 Q 76,116 16,80 Z' fill='#dda952' stroke='#7a5518'/>" +
    "<rect x='10' y='120' width='132' height='10' fill='#c9c9c9' stroke='#8a8a8a'/>" +
    "<path d='M 158,88 Q 180,52 202,88' fill='none' stroke='#222222' stroke-width='2'/>" +
    "<polygon points='202,90 191,83 194,95' fill='#222222'/>" +
    "<text x='162' y='140' font-family='sans-serif' font-size='13' fill='#222222'>FLIP</text>" +
    "<text x='279' y='30' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>Side 2: to finish height</text>" +
    "<path d='M 218,66 Q 279,34 340,66 L 340,82 L 218,82 Z' fill='#dda952' stroke='#7a5518'/>" +
    "<line x1='212' y1='52' x2='346' y2='52' stroke='#d40000' stroke-width='1.4' stroke-dasharray='5,3'/>" +
    "<rect x='212' y='120' width='134' height='10' fill='#c9c9c9' stroke='#8a8a8a'/>" +
    "<line x1='218' y1='82' x2='218' y2='120' stroke='#8a8a8a' stroke-width='1.2'/>" +
    "<line x1='340' y1='82' x2='340' y2='120' stroke='#8a8a8a' stroke-width='1.2'/>" +
    "<text x='180' y='160' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#222222'>Flat face down, on the wasteboard</text>" +
    "</svg>";
}

// --- Capture dialogue

function surfSlabMsg(txt) {
  if (document.getElementById("surfSlabMsg")) {
    $("#surfSlabMsg").html(txt);
  }
}

function surfSlabJogStepVal() {
  // SBL (v3.6.0, evening-video fix): ONE step setting
  // for the whole wizard. Through v3.5.10 the slab pad
  // and the measure/zero pads kept SEPARATE step state
  // (surfSlabJogStepIn vs surfJogStepIn, with different
  // defaults), so a 0.01 in step chosen on one pad was
  // a 0.100 in step on the other -- the Dec 14 video's
  // "0.01 travelled ~0.100" defect. Both pads now read
  // and write the ONE setting (surfJogStepVal /
  // surfJogStepIn / surfJogStepMm).
  return surfJogStepVal();
}

function surfSlabJogSetStep(v) {
  if (surfCurrentUnits == "in") { surfJogStepIn = v; } else { surfJogStepMm = v; }
  surfSlabRender();
}

function surfSlabJog(axis, sign) {
  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first, then jog.");
    return;
  }
  if (surfStartupLocked()) {
    surfSlabMsg("Machine is locked - click Unlock & Home in the red banner at the top of the main window first.");
    return;
  }
  if (surfJobRunning()) {
    surfSlabMsg("A job is running - jogging is locked out until it finishes.");
    return;
  }
  var rate = axis == "Z" ? parseFloat(typeof jogRateZ != "undefined" ? jogRateZ : NaN) : parseFloat(typeof jogRateX != "undefined" ? jogRateX : NaN);
  if (!isFinite(rate)) { rate = axis == "Z" ? 2000 : 4000; }
  var d = surfSlabJogStepVal() * sign;
  sendGcode("$J=G91 G21 " + axis + d.toFixed(3) + " F" + rate.toFixed(0) + "\n");
}

function surfSlabJogPad() {
  var steps = surfCurrentUnits == "in" ? [1, 0.1, 0.01, 0.001] : [25, 5, 0.5, 0.05];
  var cur = surfCurrentUnits == "in" ? surfJogStepIn : surfJogStepMm;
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
  return "<div style='margin:8px 0;' onmouseleave='surfJogRelease()'><b>Jog the carriage - right here, no leaving the wizard:</b><br>" +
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
}

function surfSlabRows() {
  // SBL (v3.1.8): every captured point is shown as EDITABLE
  // fields -- X, Y and height -- so a dimension can be
  // re-typed by hand if a capture is lost, wrong, or the
  // session was interrupted. Editing feeds the same plan
  // math as capturing (surfSlabEditPoint).
  // SBL (v3.1.17, item 4 -- Dennis, Dec 13 2026: "I would
  // like that like X, one X two, X three on one line. Y
  // you know what I'm saying?"): the review no longer
  // stacks six tall X/Y/height rows that made him scroll
  // -- it is ONE compact grid: a column per point, the X
  // values on one line, the Y values on the next, the
  // heights on the third, all six points on screen at
  // once. Same fields, same ids, same editor -- only the
  // arrangement changed.
  if (!surfSlabPoints.length) { return ""; }
  var rows = "<table style='border-collapse:collapse; font-size:13px;'><tr><td style='padding:1px 4px;'></td>";
  for (var h = 0; h < surfSlabPoints.length; h++) {
    rows += "<td style='padding:1px 3px; text-align:center;'><b>" + ((typeof surfSlabPointNames == "function") ? surfSlabPointNames(h) : ("Z" + (h + 1))) + "</b></td>"; // SBL v3.5.5 video fix: the column names the readings of the point (X1 - Y1 - Z1)
  }
  rows += "</tr>";
  var axes = [["X", "X"], ["Y", "Y"], ["Z", "Height (" + surfSlabUnitWord() + ")"]];
  for (var a = 0; a < axes.length; a++) {
    rows += "<tr><td style='padding:1px 4px;'><b>" + axes[a][1] + "</b></td>";
    for (var i = 0; i < surfSlabPoints.length; i++) {
      var p = surfSlabPoints[i];
      var val = axes[a][0] == "X" ? p.x : (axes[a][0] == "Y" ? p.y : p.z);
      rows += "<td style='padding:1px 3px;'><input id='surfSlabPt" + i + axes[a][0] + "' type='number' step='any' style='width:104px;' value='" + surfSlabFmt(val) + "' onchange='surfSlabEditPoint(" + i + ")' onkeydown='surfSlabEnterCommit(event)'></td>"; // SBL (v3.4.1): 104px, matching the diagram set boxes -- 7-character values in full
    }
    rows += "</tr>";
  }
  rows += "</table>";
  return rows;
}

function surfSlabOpen() {
  surfSlabLoadPoints(); // SBL v3.1.8: pick up the saved captures - the flow resumes at the first missing point
  surfSlabLoadZero(); // SBL v3.1.10: a stored wasteboard zero changes the first screen -- the wizard asks about the bit
  // SBL (v3.2.1, Item 4): a complete set just loaded from
  // storage is re-confirmed on this open (the same-slab
  // question in surfSlabRender); a partial set resumes at
  // the first missing point, as always, with no question.
  surfSlabRestoredSet = surfSlabPoints.length >= 6;
  surfSlabLoopStep = 0;
  surfSlabLoopLanded = {};
  surfDimStep = 0;
  surfDimReadings = {};
  surfSlabReviewBack = false;
  // SBL (v3.5.7, Dec 14 2026): a new capture session
  // starts unproven -- the probe touch test must be
  // passed again before the first probe of THIS
  // session (a new slab means new foil, and the circuit
  // proves itself per session, never once for all).
  surfSlabProbeTested = false;
  surfSlabProbeTestArmed = false;
  surfSlabProbePending = null;
  surfSlabSlabAsked = false;
  surfJogTravelStop(); // SBL v3.1.8: opening the dialogue never leaves a travel running
  surfSlabZeroed = false;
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
  }
  Metro.dialog.create({
    title: "<i class='fas fa-ruler'></i> " + ((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning") ? "Dimension Wizard - Capture The Six Points" : "Slab Flattening - Capture The Six Heights"),
    content: '<div style="overflow-x:hidden; padding-right:6px;"><div id="surfSlabBody"></div></div>',
    toTop: true,
    width: 'fit-content',
    clsDialog: 'dark sbl-dialog-fit',
    actions: [{
      caption: "Done",
      cls: "js-dialog-close success",
      onclick: function() { surfJogTravelStop(); } // SBL v3.1.8: closing the dialogue cancels any running travel
    }]
  });
  surfSlabRender();
  surfSlabDroWatch();
  // SBL (v3.6.0 amend 4): take the carried geometry
  // if Stage 2 was moved, and note this dialog's
  // opened geometry like every stage in the chain.
  if (typeof surfStageApplyTo == "function") { surfStageApplyTo("surfSlabBody"); }
}

function surfSlabRender() {
  var side2 = $("#surfaceSlabSide").val() == "2";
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
  var surfPlanHtml = (surfProf == "slab") ? surfSlabPlanHtml() : "<p><b>Cupped profile " + surfProf + "</b> - Build runs the un-cupping passes from these six heights: the cupping plan, the same pass math the old Cup Setup produced. The flat-profile plan does not apply to a cupped build.</p>";
  if (!surfSlabZeroed && surfSlabZeroStored && !surfSlabZeroAsked) {
    // SBL v3.1.10: a stored wasteboard zero is on record --
    // Dennis's question comes FIRST, before any zero step:
    // "Has the bit been changed?" Same bit -> the stored
    // zero stands and the zero step is skipped; bit changed
    // -> the fresh zero flow below, exactly as always.
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>" + (side2 ? "Side 2 - the slab is flipped" : "Side 1 - flatten the first face") + "</b></p>" +
      "<p style='font-size:1.15em;'><b>Has the bit been changed?</b></p>" +
      "<p>Z was already zeroed off the wasteboard in this wizard - the stored zero was set " + surfSlabZeroWhen() + " and still lives on the controller. If the same bit is still in the spindle, that zero stands and there is nothing to re-zero. If you changed the bit, its length is different - zero again.</p>" +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      "<p><button class='button primary' onclick='surfSlabZeroUseStored()'>No - same bit, use the stored zero</button> " +
      "<button class='button' onclick='surfSlabZeroBitChanged()'>Yes - bit changed, zero again</button></p>"
    );
    surfDialogRecenter("surfSlabBody");
    return;
  }
  if (!surfSlabZeroed) {
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>" + (side2 ? "Side 2 - the slab is flipped" : "Side 1 - flatten the first face") + "</b></p>" +
      "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
      "<div style='flex:1 1 300px; min-width:260px;'><center>" + surfSlabSvgCup() + "</center></div>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      "<p>Un-cupping is a two-sided job: <b>flatten one side first, then flip the slab and flatten the other side against the true face.</b> " +
      (side2 ? "The flat face Side 1 made now sits on the wasteboard, so this side's heights are honest." : "This pass makes one true face; the flip comes after it.") + "</p>" +
      "<p><b>First: zero Z off the wasteboard.</b> Every height is measured up from the wasteboard, so Z zero lives there, not on the slab. Jog the bit down until it just touches the wasteboard (beside the slab), then press <b>Set Z zero here</b>. Already zeroed off the wasteboard - in the main window, or earlier? Press <b>I already zeroed off the wasteboard</b>: nothing is sent to the machine, and capturing starts on the zero already on the controller.</p>" +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      surfSlabJogPad() +
      "<p><button class='button primary' onclick='surfSlabSetZero()'>Set Z zero here</button> <button class='button' onclick='surfSlabZeroAlready()'>I already zeroed off the wasteboard</button>" +
      (surfSlabPoints.length ? " <button class='button' onclick='surfSlabClear()'>Clear all captured points (" + surfSlabPoints.length + ")</button>" : "") + "</p>" +
      surfSlabSavedBlock() +
      surfSlabManualBlock() +
      "</div></div>"
    );
    surfDialogRecenter("surfSlabBody");
    return;
  }
  if (surfSlabPoints.length >= 6 && surfSlabRestoredSet && !surfSlabSlabAsked) {
    // SBL (v3.2.1, Item 4 -- Dennis's ruling, Dec 13
    // 2026): THE SAME-SLAB QUESTION. A complete set was
    // restored from storage at open: before those heights
    // are used, the wizard asks -- in the same style as
    // the bit question above -- whether this is the same
    // slab they were captured on. Same slab -> the review
    // (with the capture diagram, Item 3). Different slab
    // -> the set is cleared (the clear is saved, like
    // every clear) and the flow goes to the capture
    // screen for fresh measuring. A partial restored set
    // never sees this screen: it resumes at the first
    // missing point, as always.
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>" + (side2 ? "Side 2 - the slab is flipped" : "Side 1 - flatten the first face") + "</b></p>" +
      "<p style='font-size:1.15em;'><b>Is this the same slab?</b></p>" +
      "<p>All six heights from an earlier measuring session are on record. If the slab on the wasteboard is the one those heights were captured on, they stand and you go straight to the review. If a different slab is on the wasteboard now, the old heights do not belong to it - clear them and measure fresh.</p>" +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      "<p><button class='button primary' onclick='surfSlabSameSlab()'>Yes - same slab, use these heights</button> " +
      "<button class='button' onclick='surfSlabDifferentSlab()'>No - different slab, measure fresh</button></p>"
    );
    surfDialogRecenter("surfSlabBody");
    return;
  }
  if (surfSlabPoints.length >= 6 && surfSlabConfirmStep) {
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
      surfSlabZeroNote() + (((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) || (typeof surfCupSaveFailed != "undefined" && surfCupSaveFailed)) ? "<p class='fg-red'><b>NOT SAVED:</b> the last change to these points did not reach storage - it will be lost if the program closes. Keep this window open, note the numbers, and tell Goat.</p>" : "") +
      "<p>The four corner heights, joined corner to corner, are the slab's true outline - the passes are worked from this shape. The two middle points ride the edges (the grey dots): they count in the plan, they just aren't corners. Wrong corner? Go back and fix it - not one point is lost either way.</p>" +
      "<center>" + surfSlabSvgQuad() + "</center>" +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      "<p><button class='button success' onclick='surfSlabConfirmCorners()'>Confirm - this is the slab</button> " +
      "<button class='button' onclick='surfSlabConfirmBack()'>Back - fix the points</button></p>"
    );
    surfDialogRecenter("surfSlabBody");
    return;
  }
  // SBL (v3.2.1, Item 3 -- Dennis's order, Dec 13 2026,
  // "Put the capture in this window"): the REVIEW below
  // carries the capture diagram above the grid -- with
  // six points surfSlabSvgPoints renders all six circles
  // green, the X1-X4 / Y1-Y4 set boxes outside the
  // outline, no red, no Z box. The capture screen itself
  // is unchanged.
  if (surfSlabPoints.length >= 6 && !surfSlabReviewBack) {
    var sideBlock = side2
      ? "<p><b>What is your finish height?</b> Side 1 is true and on the wasteboard by now, so Side 2 can be flattened to an exact final thickness. Finish height and finished thickness are the same number (Dennis's ruling), so there is ONE input for it: the <b>Finished thickness</b> in the dimension-to line on the left. The passes below are worked out from the flipped slab's heights down to that height, in your Cut Depth per Pass.</p>"
      : "<center>" + surfSlabSvgFlip() + "</center>" +
        "<p>When this job finishes: <b>flip the slab over</b>, put the flat face down, reopen this wizard, choose <b>Side 2</b>, capture the six heights again, and tell it the finish height. That is the whole un-cupping job: Side 1, flip, Side 2.</p>";
    $("#surfSlabBody").html(
      "<p style='font-size:1.15em;'><b>All six heights captured</b></p>" +
      surfSlabZeroNote() + (((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) || (typeof surfCupSaveFailed != "undefined" && surfCupSaveFailed)) ? "<p class='fg-red'><b>NOT SAVED:</b> the last change to these points did not reach storage - it will be lost if the program closes. Keep this window open, note the numbers, and tell Goat.</p>" : "") +
      surfProfRow +
      "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;'>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      "<center>" + surfSlabSvgPoints() + "</center>" +
      "<p><b>Finished size (dimension to)</b> - anchored at true 0,0, worked from the initial coordinates set: Width <input id='surfSlabTargetXIn' type='number' step='any' style='width:90px;' value='" + surfSlabTargetDisp("#surfaceSlabTargetX") + "' oninput='surfSlabTargetTyped()'> x Deep <input id='surfSlabTargetYIn' type='number' step='any' style='width:90px;' value='" + surfSlabTargetDisp("#surfaceSlabTargetY") + "' oninput='surfSlabTargetTyped()'> x Finished thickness <input id='surfSlabFinalDepthIn' type='number' step='any' style='width:90px;' value='" + surfSlabTargetDisp("#surfaceSlabFinalDepth") + "' oninput='surfSlabFinalDepthTyped()'> " + surfSlabUnitWord() + " - leave blank for the measured size. When a size is entered, 0,0 is recalculated for the dimensioned piece and stored. A finished thickness planes the piece down to exactly that thickness; a size the measured slab cannot give is refused out loud.</p>" +
      "<p>Every number below is editable - type over any of them and the plan is reworked from what you typed.</p>" +
      "<p>" + surfSlabRows() + "</p>" +
      "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfPlanHtml + "</div>" +
      "</div>" +
      "<div style='flex:1 1 300px; min-width:260px;'>" +
      surfSlabDroHtml() +
      sideBlock +
      "<p id='surfSlabMsg' class='fg-cyan'></p>" +
      "<p>Press <b>Done</b>, then <b>Build the job</b> on the wizard's second screen.</p>" +
      "<p><button class='button primary' onclick='surfSlabBackToCapture()'>Back - fix the points</button> <button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Clear all captured points</button></p>" +
      "</div></div>"
    );
    surfDialogRecenter("surfSlabBody");
    return;
  }
  var next = surfSlabPoints.length + 1;
  $("#surfSlabBody").html(
    (surfSlabPoints.length >= 6 ? "<p style='font-size:1.15em;'><b>Fixing the points</b> - back from the review; every number here is live. <button class='button primary' onclick='surfSlabBackToReview()'>Back to the review</button></p>" : "<p style='font-size:1.15em;'>Point <b>" + next + " of 6</b> - jog the carriage to the point, lower the bit to a touch, then Capture. The height is pulled from the machine readout.</p>") +
    surfSlabZeroNote() + (((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) || (typeof surfCupSaveFailed != "undefined" && surfCupSaveFailed)) ? "<p class='fg-red'><b>NOT SAVED:</b> the last change to these points did not reach storage - it will be lost if the program closes. Keep this window open, note the numbers, and tell Goat.</p>" : "") +
    surfProfRow +
    "<div style='display:flex; flex-wrap:wrap; gap:16px; align-items:stretch;'>" +
    "<div style='flex:1 1 300px; min-width:260px;'>" +
    "<center>" + surfSlabSvgPoints() + "</center>" +
    (surfSlabPoints.length ? "<p>Captured so far - every number is editable, type over any of them:</p><p>" + surfSlabRows() + "</p>" : "") +
    "<div id='surfSlabPlan' style='margin:8px 0;'>" + surfPlanHtml + "</div>" +
    "</div>" +
    "<div style='flex:0 1 320px; min-width:260px; border-left:1px solid #555; padding-left:12px;'>" +
    surfSlabDroHtml() +
    ((typeof surfToolMode != "undefined" && surfToolMode == "dimensioning") ? surfDimPanelHtml() : (((typeof surfSlabLoopPanelHtml == "function") ? surfSlabLoopPanelHtml() : "") + ((typeof surfSlabBoxPanelHtml == "function") ? surfSlabBoxPanelHtml() : ""))) +
    "</div>" +
    "<div style='flex:0 1 300px; min-width:260px;'>" +
    "<p id='surfSlabMsg' class='fg-cyan'></p>" +
    surfSlabJogPad() +
    ((typeof surfSlabLoopStep != "undefined" && surfSlabLoopStep >= 1 && surfSlabLoopStep <= 14) ? "" : ("<p><button class='button success' onclick='surfSlabCapture()'>Capture height</button> " +
    (surfSlabPoints.length ? "<button class='button' onclick='surfSlabUndo()'>Undo last point</button> <button class='button' onclick='surfSlabClear()'>Clear all captured points</button>" : "") + "</p>" +
    surfSlabManualBlock())) +
    "</div></div>"
  );
  surfDialogRecenter("surfSlabBody");
}

function surfSlabSetZero() {
  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first.");
    return;
  }
  if (surfJobRunning()) {
    surfSlabMsg("A job is running - wait for it to finish before setting zero.");
    return;
  }
  sendGcode("G21\nG10 P0 L20 Z0\n");
  surfSlabZeroed = true;
  surfSlabSaveZero(); // SBL v3.1.10: record the stored zero -- the next open asks about the bit before asking for a re-zero
  surfSlabZeroFromStore = false;
  surfSlabZeroAffirmed = false; // SBL v3.1.12: a fresh zero supersedes any already-zeroed affirmation
  surfSlabRender();
  surfSlabMsg("Z zero set on the wasteboard. Now capture the six heights.");
}

function surfSlabCapture() {
  if (surfSlabPoints.length >= 6) { surfSlabMsg("All six points are already in - Undo the last one or Clear them all if one is wrong."); return; }
  if (!surfMeasureConnected()) {
    surfSlabMsg("Not connected to the machine - connect first, then capture.");
    return;
  }
  if (surfJobRunning()) {
    surfSlabMsg("A job is running - capturing is locked out until it finishes.");
    return;
  }
  var st = surfStatus();
  if (!st || !st.machine || !st.machine.position || !st.machine.position.work) {
    surfSlabMsg("No position reading from the machine yet.");
    return;
  }
  var w = st.machine.position.work;
  if (!isFinite(w.x) || !isFinite(w.y) || !isFinite(w.z)) {
    surfSlabMsg("No position reading from the machine yet.");
    return;
  }
  surfSlabPushPoint({ x: w.x, y: w.y, z: w.z });
  var hl = surfSlabHighLow(surfSlabPoints);
  var warn = w.z <= 0.05 ? " <b class='fg-red'>That reading is ~0 - is Z zeroed on the WASTEBOARD and the bit touching the slab?</b>" : "";
  surfSlabMsg("Captured point " + surfSlabPoints.length + " - height " + surfSlabFmt(w.z) + " " + surfSlabUnitWord() + ". Highest so far " + surfSlabFmt(hl.high) + ", lowest " + surfSlabFmt(hl.low) + "." + warn + ((typeof surfSlabSaveFailed != "undefined" && surfSlabSaveFailed) ? " <b class='fg-red'>NOT SAVED - see the red warning above.</b>" : ""));
}

function surfSlabUndo() {
  if (surfSlabPoints.length) {
    surfSlabPoints.pop();
  }
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  // SBL (v3.6.0 amend 6): Undo SPEAKS, like every
  // other capture action -- it was the one silent
  // button on these screens (audit B NUANCE-5).
  surfSlabMsg("Undid the last point - the list is one shorter, and the change is saved.");
}

function surfSlabClear() {
  // The deliberate reset (v3.1.8): one click, obviously
  // labelled "Clear all captured points" on every screen --
  // for starting a genuinely new slab. The clear is itself
  // persisted, so a reopen starts empty too; persistence
  // never traps the operator with a dead slab's numbers.
  // v3.1.10: the stored-ZERO record is deliberately NOT
  // cleared here -- the points belong to a slab, the zero
  // belongs to the bit in the spindle. Clearing one must
  // never silently drop the other.
  surfSlabPoints = [];
  surfSlabLoopStep = 0;
  surfSlabLoopLanded = {};
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg("All captured points cleared - and the clear is saved, so a reopen starts empty too.");
}

function surfSlabSameSlab() {
  // SBL (v3.2.1, Item 4): the YES answer -- the six
  // restored heights belong to the slab on the
  // wasteboard. The question is spent for this open;
  // the flow proceeds to the review, which now
  // carries the capture diagram (Item 3), exactly as
  // a set captured this session does after Confirm.
  surfSlabSlabAsked = true;
  surfSlabRestoredSet = false;
  surfSlabRender();
  surfSlabMsg("Same slab - the six heights on record stand. The diagram and every number are on the review.");
}

function surfSlabDifferentSlab() {
  // SBL (v3.2.1, Item 4): the NO answer -- a different
  // slab is on the wasteboard, so the restored heights
  // are not its heights. The set is cleared and the
  // clear is persisted through the same verified save
  // every clear uses, so a reopen starts empty too;
  // the flow falls through to the capture screen
  // (point 1 stands red) for fresh measuring.
  surfSlabSlabAsked = true;
  surfSlabRestoredSet = false;
  surfSlabConfirmStep = false;
  surfSlabPoints = [];
  $("#surfaceSlabTargetX").val("0");
  $("#surfaceSlabTargetY").val("0");
  $("#surfaceSlabFinalDepth").val("0");
  $("#surfaceSlabOriginX").val("0");
  $("#surfaceSlabOriginY").val("0");
  try { surfFormSaveNow(); } catch (e) {}
  surfSlabSavePoints();
  surfSlabSummaryUpdate();
  surfSlabRender();
  surfSlabMsg("Different slab - the old heights are cleared and the clear is saved. Measure the six heights fresh, starting at point 1.");
}

function surfSlabSyncCupFromPoints() {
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
  // SBL (v3.5.0, Dec 13 2026): end 2's fields take the
  // points by their PHYSICAL spots -- since the loop
  // renumbering, end 2 runs back-to-front in the array
  // (point 4 is its back corner, point 6 its front
  // corner), so its side-1 field takes point 6 and its
  // side-2 field point 4. The cup fields keep meaning
  // what they always meant: end 1 side 1 / middle /
  // side 2, end 2 side 1 / middle / side 2.
  var physOrder = [0, 1, 2, 5, 4, 3];
  for (var i = 0; i < 6; i++) {
    var p = surfSlabPoints[physOrder[i]];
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

function surfSlabFinishTyped() {
  var v = $("#surfSlabFinishIn").val();
  $("#surfaceSlabFinish").val(v);
  $("#surfaceSlabFinalDepth").val(v); // SBL v3.6.0: one finish input -- the thickness holder reads the same height
  $("#surfaceCupFinished").val(v); // SBL v3.1.16 item 5: one finish input -- the cup holder reads the same height
  surfFormSaveNow(); // SBL v3.1.11: the typed finish height syncs into the form -- save it with the rest of the form
  surfSlabPlanUpdate();
  surfSlabSummaryUpdate();
}

// --- Job generation

function createSlabFlattenGcode(data) {
  var pts = data.surfaceSlabPoints || [];
  if (pts.length != 6) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs all six captured heights - capture them with the bit first (Slab Flattening on the wizard's second screen).</span>");
    return false;
  }
  var dia = parseFloat(data.surfaceDiameter);
  var depth = parseFloat(data.surfaceDepth);
  var feed = parseFloat(data.surfaceFeedrate);
  if (!isFinite(dia) || dia <= 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs the bit diameter.</span>");
    return false;
  }
  if (!isFinite(depth) || depth <= 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Slab Flattening needs a Cut Depth per Pass above zero - the passes are calculated from it.</span>");
    return false;
  }
  var hl = surfSlabHighLow(pts);
  var side2 = data.surfaceSlabSide == "2";
  var finish = parseFloat(data.surfaceSlabFinish);
  var floor = hl.low;
  if (side2) {
    if (!isFinite(finish) || finish <= 0) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Side 2 needs a finish height above zero - the wizard asks for it at the flip.</span>");
      return false;
    }
    if (finish > hl.low + 1e-9) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Finish height (" + finish.toFixed(2) + "mm) is above the flipped slab's lowest point (" + hl.low.toFixed(2) + "mm) - it must be at or below it, or the low spots never clean up.</span>");
      return false;
    }
    floor = finish;
  }
  // SBL (v3.5.8, Dec 14 2026): the FINAL DIMENSIONS'
  // finished thickness is Side 1's floor when one is
  // typed: the job planes the piece to exactly that
  // thickness. A thickness above the slab's lowest
  // measured point asks for wood the set points do
  // not give -- refused out loud, and no job is
  // built. Equal to the lowest point, the floor is
  // the floor it always was: the job is unchanged.
  var finalDepth = parseFloat(data.surfaceSlabFinalDepth);
  if (!side2 && isFinite(finalDepth) && finalDepth > 0) {
    if (finalDepth > hl.low + 1e-9) {
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Your dimensions will not be sufficient for this piece. The finished thickness you asked for (" + finalDepth.toFixed(2) + "mm) is above the slab's lowest measured point (" + hl.low.toFixed(2) + "mm) - the piece cannot finish thicker than the thinnest wood the set points give.</span>");
      return false;
    }
    floor = finalDepth;
  }
  var levels = surfSlabLevels(hl.high, floor, depth);
  if (!levels.length) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>The six readings leave nothing to cut on this side (highest " + hl.high.toFixed(2) + "mm, target " + Math.max(floor, 0).toFixed(2) + "mm).</span>");
    return false;
  }
  if (hl.low < 0) {
    printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>Note: the lowest reading is below wasteboard zero - passes stop at Z0 and never cut into the wasteboard.</span>");
  }

  localStorage.setItem("lastSurfacingTool", JSON.stringify(data));

  // SBL (v3.2.2): EVERYTHING BASED OFF THE INITIAL
  // COORDINATES SET. The readings are compensated ONCE
  // here (surfSlabTruePoints -- the half-cutter taken
  // out); the territory, the surface model and the
  // plan all derive from the true set. The radius
  // inset inside surfSlabQuad then operates on the
  // true outline as designed -- no double
  // compensation. With a dimension-to target, the
  // territory is the anchored rectangle's own inset
  // and the dimensioned 0,0 is stored; a target the
  // set points do not give is refused, with the
  // counter-offer, and no job is built.
  var truePts = surfSlabTruePoints(pts, dia);
  // SBL (v3.5.8, Dec 14 2026): AUTO-SQUARING, the
  // raster half (Dennis's ruling, ~03:09-03:10 EST).
  // The passes run PARALLEL TO THE FRONT EDGE: when
  // the slab's front edge does not run along the
  // machine's X, the whole generation -- territory,
  // surface model, dimension-to -- is worked in the
  // frame the front edge defines (rotated about the
  // datum corner), and every emitted coordinate is
  // rotated back into machine space. Z never
  // rotates. A front edge that already runs along X
  // takes the generation exactly as it stood --
  // byte-identical.
  var rotF = surfSlabDatumFrame(truePts);
  var rot = null;
  if (rotF && rotF.uW.y !== 0) {
    rot = { ax: rotF.origin.x, ay: rotF.origin.y, c: -rotF.uW.x, s: -rotF.uW.y };
  }
  function rotToLocal(p) {
    var dx = p.x - rot.ax, dy = p.y - rot.ay;
    return { x: rot.ax + dx * rot.c + dy * rot.s, y: rot.ay - dx * rot.s + dy * rot.c, z: p.z };
  }
  function rotToMach(lx, ly) {
    var dx = lx - rot.ax, dy = ly - rot.ay;
    return [rot.ax + dx * rot.c - dy * rot.s, rot.ay + dx * rot.s + dy * rot.c];
  }
  var genPts = rot ? truePts.map(rotToLocal) : truePts;
  var surfModel = surfSlabSurfaceModel(genPts);
  var quadInfo = null;
  var dimLine = "";
  var tgGen = (typeof surfSlabTargetsMm == "function") ? surfSlabTargetsMm() : { x: 0, y: 0 };
  if (tgGen && (tgGen.x > 0 || tgGen.y > 0)) {
    var trGen = surfSlabTargetRect(genPts, tgGen.x, tgGen.y, dia);
    if (!trGen || trGen.refusal) {
      var askW = trGen ? trGen.askedW : tgGen.x, askL = trGen ? trGen.askedL : tgGen.y;
      var refMsg = "Your dimensions will not be sufficient for this piece. You asked for " + askW.toFixed(2) + "mm wide x " + askL.toFixed(2) + "mm deep, but the set points do not give that from true 0,0.";
      if (trGen && trGen.best && trGen.best.maxRect) {
        refMsg += " The max rectangular piece you can get from this blank is " + trGen.best.w.toFixed(2) + "mm wide x " + trGen.best.l.toFixed(2) + "mm deep - accept it on the review and its corner 1 becomes the new true 0,0, or measure again.";
      } else if (trGen && trGen.best) {
        refMsg += " The best we can make this piece is " + trGen.best.w.toFixed(2) + "mm wide x " + trGen.best.l.toFixed(2) + "mm deep (keeping your " + trGen.best.kept + ") - accept the best size on the review, or measure again.";
      }
      printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-red'>" + refMsg + "</span>");
      return false;
    }
    var tvGen = trGen.territory;
    var tMnX = Infinity, tMxX = -Infinity, tMnY = Infinity, tMxY = -Infinity;
    for (var tvi = 0; tvi < tvGen.length; tvi++) {
      if (tvGen[tvi].x < tMnX) { tMnX = tvGen[tvi].x; }
      if (tvGen[tvi].x > tMxX) { tMxX = tvGen[tvi].x; }
      if (tvGen[tvi].y < tMnY) { tMnY = tvGen[tvi].y; }
      if (tvGen[tvi].y > tMxY) { tMxY = tvGen[tvi].y; }
    }
    quadInfo = { verts: tvGen, raw: trGen.rect, fromCorners: true, minX: tMnX, maxX: tMxX, minY: tMnY, maxY: tMxY };
    var orgM = rot ? rotToMach(trGen.origin.x, trGen.origin.y) : [trGen.origin.x, trGen.origin.y];
    dimLine = "; Dimensioned to " + trGen.w.toFixed(2) + "mm wide x " + trGen.l.toFixed(2) + "mm deep from true 0,0 at X " + orgM[0].toFixed(2) + ", Y " + orgM[1].toFixed(2) + " - the dimensioned 0,0 is stored with the job\n";
    try {
      $("#surfaceSlabOriginX").val(surfFmt(surfSlabToDisp(orgM[0]), 3));
      $("#surfaceSlabOriginY").val(surfFmt(surfSlabToDisp(orgM[1]), 3));
      surfFormSaveNow();
    } catch (dimStoreErr) {}
  } else {
    quadInfo = surfSlabQuad(genPts, dia);
  }
  var dirX = data.surfaceDirection !== "Y";
  var prim = dirX ? "X" : "Y";
  var sec = dirX ? "Y" : "X";
  var stepoverPct = parseFloat(data.surfaceStepover);
  var lineOver = dia * (stepoverPct / 100);
  if (!isFinite(lineOver) || lineOver <= 0) {
    lineOver = dia * 0.4;
    stepoverPct = 40;
  }
  // Raster lines step across the secondary axis over the inset
  // corner quad's span (v3.1.4): the four corner captures set the
  // territory, inset by the bit radius as before - on a tapered
  // slab each line is clipped to the quad at that line, so the
  // narrow end never sweeps air off the slab's real edges.
  var sMin = dirX ? quadInfo.minY : quadInfo.minX;
  var sMax = dirX ? quadInfo.maxY : quadInfo.maxX;
  var linePositions = [];
  for (var lp = sMin; lp < sMax - 1e-9; lp += lineOver) {
    linePositions.push(lp);
  }
  linePositions.push(sMax);
  var safeZ = hl.high + 10;
  var finalZ = levels[levels.length - 1];

  var gcode =
    "; Surfacing / Flattening Operation - Slab Flattening (SBL v3.1.4)\n" +
    dimLine +
    "; Endmill Diameter: " + dia + "mm\n" +
    "; Stepover: " + stepoverPct + "%, Feedrate: " + feed + "mm/min\n" +
    "; Zeroed off the wasteboard. Captured heights (mm): ";
  for (var ci = 0; ci < pts.length; ci++) {
    gcode += (ci ? ", " : "") + pts[ci].z.toFixed(2);
  }
  gcode += "\n; Highest " + hl.high.toFixed(2) + "mm, Lowest " + hl.low.toFixed(2) + "mm" +
    (side2 ? ", Finish height " + finish.toFixed(2) + "mm (Side 2)" : " (Side 1)") +
    "\n; Passes calculated automatically: " + levels.length + " pass(es), final pass exactly on Z " + finalZ.toFixed(2) + "mm - nothing above the highest point, nothing below the target\n" +
    "; Passes are surface-trimmed: the bit cuts only where the slab stands above each pass - no sweeping over the hollow;\n" +
    "; the four corners set the territory, so a tapered slab is followed edge to edge\n" +
    (side2 ?
    "; Step-overs between sequential lines run at cutting depth - no lift - when the XY change is 0.5in (12.7mm) or less (SBL v3.5.10, Dennis's ruling Dec 14 2026);\n" +
    "; a longer change between lines, and travel between stretches within a line, lift to safe height as before\n"
    :
    "; Surfacing (Side 1): no lift anywhere in a pass - every move between stretches, and the travel between passes, runs at cutting depth;\n" +
    "; on a surfacing pass there is nothing to clear (SBL v3.5.10, Dennis's ruling Dec 14 2026: extend it - no lift anywhere on a surfacing pass)\n") +
    "G54; Work Coordinates\n" +
    "G21; mm-mode\n" +
    "G90; Absolute Positioning\n" +
    "M3 S" + data.surfaceRPM + "; Spindle On\n";
  if (data.surfaceCoolant == "enabled") {
    gcode += "M8 ;  Coolant On\n";
  }
  gcode += "G4 P1.8; Wait for spindle to come up to speed\n" +
    "G0 Z" + safeZ.toFixed(3) + " ; Move to Safe Height\n" +
    "G1 F" + feed + " ; Set feedrate\n";

  // SBL (v3.5.10 extension, Dec 14 2026): on a
  // SURFACING job a non-final pass ends WITHOUT its
  // lift -- the bit stays at that pass's depth
  // (carryDepth) and the next pass opens with an
  // at-depth travel plus the one step plunge down.
  // Side 2 never carries: every dimensioning pass
  // opens from safe height, as before.
  var carryDepth = false;
  for (var k = 0; k < levels.length; k++) {
    var z = levels[k];
    // Surface-aware trimming (v3.1.4, Dennis: "skip the air, cut
    // only where wood is"): each line is clipped to the corner
    // quad, then trimmed to the stretches where the modelled
    // surface stands above this pass. Travel between stretches
    // on a dimensioning (Side 2) job is a rapid at safe height
    // - never a cutting sweep over the hollow - with the
    // v3.5.10 sequential step-over exception; on a surfacing
    // (Side 1) job every move between stretches runs at the
    // pass depth (the v3.5.10 extension, handled below).
    // Without a surface model (unclassifiable captures) each
    // clipped line cuts its full span, as v3.1.3.
    // SBL (v3.5.10, Dec 14 2026): NO LIFT AT A SEQUENTIAL
    // STEP-OVER (Dennis's rulings from the live flattening
    // test, 16:47-16:49 EST: "Z shouldn't react at every
    // step over. It adds 4 seconds per line" -- the fix is
    // his: stay at depth, and "Only sequential lines";
    // "If XY need changing over .5 inch, the safe
    // retractable rapid move"). The pass is flattened
    // into a stretch list FIRST, so each transition can
    // be classified before a word of G-code is written:
    // a stretch that is the LAST of its line, followed
    // by the FIRST stretch of the immediately next
    // raster line, is a step-over -- when the XY change
    // from this stretch's end to the next stretch's
    // start measures 0.5in (12.7mm) or less in machine
    // coordinates, it is ONE G1 at the pass depth
    // straight to the next stretch's start (a cutting
    // move at feed: no lift, no rapid, no plunge); past
    // 0.5in the transition keeps the safe-height travel.
    // Everything else is exactly as it was: the pass
    // opens at safe height, gaps WITHIN a line still
    // lift (never a cutting sweep over the hollow), a
    // jump to a line that is not the next one still
    // lifts, and the pass still ends on the lift after
    // its final stretch. The serpentine is untouched:
    // fwd still flips per stretch, and each stretch
    // keeps the start its own fwd state gives it.
    // EXTENSION (Dennis, Dec 14 2026 17:22 EST, after
    // the test videos): "Extend it - no lift anywhere
    // on a surfacing pass." On a SURFACING job (Side 1)
    // the classification above no longer gates
    // anything: every stretch-to-stretch move runs at
    // the pass depth, and a non-final pass does not
    // lift at its end either -- its depth carries into
    // the next pass (carryDepth, below). Side 2 keeps
    // the narrow rule exactly as written above.
    var stretches = 0;
    var passGcode = "";
    var flat = [];
    var fwd = true;
    for (var j = 0; j < linePositions.length; j++) {
      var sPos = linePositions[j];
      var span = surfSlabClipSpan(quadInfo.verts, sPos, dirX);
      if (!span) { continue; }
      var segs = surfModel ? surfSlabLineSegments(surfModel, z, span[0], span[1], sPos, dirX, dia) : [[span[0], span[1]]];
      for (var si = 0; si < segs.length; si++) {
        flat.push({ line: j, s: sPos, a: fwd ? segs[si][0] : segs[si][1], b: fwd ? segs[si][1] : segs[si][0], firstOfLine: si === 0, lastOfLine: si === segs.length - 1 });
        fwd = !fwd;
      }
    }
    // A pass with no stretches drops the carried
    // depth (with the surface model it cannot
    // happen -- lower passes only ever gain wood --
    // but belt and braces): the next cutting pass
    // then opens from safe height.
    if (!flat.length) { carryDepth = false; }
    var atDepth = false;
    for (var sti = 0; sti < flat.length; sti++) {
      var st = flat[sti];
      var segA = st.a;
      var segB = st.b;
      var sPos = st.s;
      var mA = null;
      var mB = null;
      if (rot) {
        mA = rotToMach(dirX ? segA : sPos, dirX ? sPos : segA);
        mB = rotToMach(dirX ? segB : sPos, dirX ? sPos : segB);
      }
      if (!atDepth) {
        if (carryDepth) {
          // SBL (v3.5.10 extension, Dec 14 2026): the
          // last SURFACING pass ended at its depth, on
          // purpose -- travel at that depth to this
          // pass's first stretch, then plunge the one
          // step down to this pass's depth. No
          // safe-height retract between passes: on a
          // surfacing pass there is nothing to clear.
          if (rot) {
            passGcode += "G1 X" + mA[0].toFixed(3) + " Y" + mA[1].toFixed(3) + " ; Travel to the next pass at depth - surfacing, no lift (v3.5.10)\n";
            passGcode += "G1 X" + mA[0].toFixed(3) + " Y" + mA[1].toFixed(3) + " Z" + z.toFixed(3) + " ; Plunge\n";
          } else {
            passGcode += "G1 " + prim + segA.toFixed(3) + " " + sec + sPos.toFixed(3) + " ; Travel to the next pass at depth - surfacing, no lift (v3.5.10)\n";
            passGcode += "G1 " + prim + segA.toFixed(3) + " " + sec + sPos.toFixed(3) + " Z" + z.toFixed(3) + " ; Plunge\n";
          }
          carryDepth = false;
        } else if (rot) {
          passGcode += "G0 X" + mA[0].toFixed(3) + " Y" + mA[1].toFixed(3) + " Z" + safeZ.toFixed(3) + " ; Move to start of stretch\n";
          passGcode += "G1 X" + mA[0].toFixed(3) + " Y" + mA[1].toFixed(3) + " Z" + z.toFixed(3) + " ; Plunge\n";
        } else {
          passGcode += "G0 " + prim + segA.toFixed(3) + " " + sec + sPos.toFixed(3) + " Z" + safeZ.toFixed(3) + " ; Move to start of stretch\n";
          passGcode += "G1 " + prim + segA.toFixed(3) + " " + sec + sPos.toFixed(3) + " Z" + z.toFixed(3) + " ; Plunge\n";
        }
      }
      if (rot) {
        passGcode += "G1 X" + mB[0].toFixed(3) + " Y" + mB[1].toFixed(3) + "\n";
      } else {
        passGcode += "G1 " + prim + segB.toFixed(3) + "\n";
      }
      stretches++;
      // The transition to the next stretch. Side 2
      // (dimensioning) keeps the v3.5.10 rule: a
      // sequential step-over of 0.5in (12.7mm) or less
      // in machine coordinates runs at depth in one
      // G1; anything else keeps the safe-height lift.
      // A SURFACING pass (Side 1) follows the extension
      // (Dennis, Dec 14 2026 17:22 EST: "Extend it - no
      // lift anywhere on a surfacing pass"): EVERY
      // stretch-to-stretch move runs at the pass depth,
      // whatever its kind or length, and the end of a
      // non-final pass lifts not at all -- the depth
      // carries into the next pass (carryDepth), whose
      // first stretch travels at it and plunges the one
      // step down. Only the final surfacing pass ends
      // on the lift clear, exactly as every pass did
      // before.
      var nx = (sti + 1 < flat.length) ? flat[sti + 1] : null;
      var stepOver = false;
      var nMx = 0;
      var nMy = 0;
      if (nx && rot) {
        var nR0 = rotToMach(dirX ? nx.a : nx.s, dirX ? nx.s : nx.a);
        nMx = nR0[0]; nMy = nR0[1];
      }
      if (nx && st.lastOfLine && nx.firstOfLine && nx.line === st.line + 1) {
        var eMx;
        var eMy;
        if (rot) {
          var eR = rotToMach(dirX ? segB : sPos, dirX ? sPos : segB);
          eMx = eR[0]; eMy = eR[1];
        } else if (dirX) {
          eMx = segB; eMy = sPos; nMx = nx.a; nMy = nx.s;
        } else {
          eMx = sPos; eMy = segB; nMx = nx.s; nMy = nx.a;
        }
        stepOver = Math.sqrt((nMx - eMx) * (nMx - eMx) + (nMy - eMy) * (nMy - eMy)) <= 12.7;
      }
      if (nx && !side2) {
        if (rot) {
          passGcode += "G1 X" + nMx.toFixed(3) + " Y" + nMy.toFixed(3) + " ; Travel to the next stretch at depth - surfacing pass, no lift (v3.5.10)\n";
        } else {
          passGcode += "G1 " + prim + nx.a.toFixed(3) + " " + sec + nx.s.toFixed(3) + " ; Travel to the next stretch at depth - surfacing pass, no lift (v3.5.10)\n";
        }
        atDepth = true;
      } else if (stepOver) {
        if (rot) {
          passGcode += "G1 X" + nMx.toFixed(3) + " Y" + nMy.toFixed(3) + " ; Step over to the next line at depth - sequential lines, no lift (v3.5.10)\n";
        } else {
          passGcode += "G1 " + prim + nx.a.toFixed(3) + " " + sec + nx.s.toFixed(3) + " ; Step over to the next line at depth - sequential lines, no lift (v3.5.10)\n";
        }
        atDepth = true;
      } else if (!nx && !side2 && k < levels.length - 1) {
        carryDepth = true;
        atDepth = false;
      } else {
        passGcode += "G0 Z" + safeZ.toFixed(3) + " ; Stretch complete, lifting to safe height\n";
        atDepth = false;
      }
    }
    gcode += "\n; Pass " + (k + 1) + " of " + levels.length + " - Z " + z.toFixed(3) + (surfModel ? " (surface-trimmed: " + stretches + " cutting stretch" + (stretches == 1 ? "" : "es") + ", no sweeping over the hollow)" : "") + "\n";
    gcode += passGcode;
  }

  if (data.surfaceFraming == "enabled") {
    // The framing pass traces the corner territory itself (the
    // inset quad), not a rectangle - a tapered slab gets a frame
    // that follows its real outline.
    gcode += "; Framing pass\n";
    var fv = quadInfo.verts;
    var fvM = rot ? fv.map(function(p) { var mm = rotToMach(p.x, p.y); return { x: mm[0], y: mm[1] }; }) : fv;
    gcode += "G0 X" + fvM[0].x.toFixed(3) + " Y" + fvM[0].y.toFixed(3) + " Z" + safeZ.toFixed(3) + "\n";
    gcode += "G1 Z" + finalZ.toFixed(3) + "\n";
    for (var fi = 1; fi <= fvM.length; fi++) {
      var fp = fvM[fi % fvM.length];
      gcode += "G1 X" + fp.x.toFixed(3) + " Y" + fp.y.toFixed(3) + " Z" + finalZ.toFixed(3) + "\n";
    }
    gcode += "G0 Z" + safeZ.toFixed(3) + "\n";
  }

  gcode += "M5 S0\n";
  if (data.surfaceCoolant == "enabled") {
    gcode += "M9 ;  Coolant Off";
  }

  editor.session.setValue(gcode);
  parseGcodeInWebWorker(gcode);
  loadedFileName = "Surfacing/Flattening Wizard Job";
  printLog("<span class='fg-red'>[ Surfacing / Flattening Wizard ] </span><span class='fg-green'>Slab Flattening job loaded: " + levels.length + " pass(es) from the highest point (" + hl.high.toFixed(2) + "mm) down to " + (side2 ? "the finish height" : ((isFinite(finalDepth) && finalDepth > 0 && finalDepth < hl.low - 1e-9) ? "the finished thickness" : "the lowest point")) + " (" + finalZ.toFixed(2) + "mm) - passes trimmed to the wood, no air carving. GCODE Loaded</span>");

  if (typeof Metro !== "undefined" && Metro.dialog && Metro.dialog.create) {
    if (!side2) {
      Metro.dialog.create({
        title: "<i class='fas fa-sync-alt'></i> Side 1 - Then Flip",
        content: "<div style='max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;'><p>This job flattens the face that's up.</p><center>" + surfSlabSvgFlip() + "</center><p>When it finishes: <b>flip the slab over</b>, put the flat face down on the wasteboard, reopen this wizard, choose <b>Side 2</b>, capture the six heights again, and enter the <b>finish height</b> when it asks. Side 2 flattens to exactly that thickness.</p></div>",
        toTop: true,
        width: '70%',
        clsDialog: 'dark',
        actions: [{
          caption: "Got it",
          cls: "js-dialog-close success",
          onclick: function() {}
        }]
      });
    } else {
      Metro.dialog.create({
        title: "<i class='fas fa-check'></i> Side 2 - Final Thickness",
        content: "<div style='max-height:74vh; overflow-y:auto; overflow-x:hidden; padding-right:6px;'><p>This job flattens the flipped slab to exactly the finish height: <b>" + finish.toFixed(2) + "mm</b>. When it ends, the un-cupping job is done - both faces true, at your thickness.</p></div>",
        toTop: true,
        width: '70%',
        clsDialog: 'dark',
        actions: [{
          caption: "Got it",
          cls: "js-dialog-close success",
          onclick: function() {}
        }]
      });
    }
  }
  return true;
}

// --- SBL (v3.4.0, Dec 13 2026): THE TOOL SHEET'S PIECE + DXF BEGIN ---
// The Tool Sheet's geometry half (Dennis, Dec 13 2026
// ~14:20-14:24 EST): the dimensioned piece from THIS
// wizard, drawn as a DXF the user's CAM program (Aspire /
// VCarve Desktop / Carveco -- DXF is the one format they
// all open) can import: the TRUE slab outline (the locked
// quadrilateral of the compensated set) and the
// DIMENSIONED RECTANGLE as closed vectors at real size,
// the drawing's origin sitting on the stored 0,0, so the
// import lands true-sized with its corner at the origin.
// Everything is read off the STORED data -- the points
// store, the form store (canonical mm) -- never the
// screen, so the sheet can be made without reopening the
// wizard, and nothing is re-typed. When no dimensioned
// piece exists the answer is a plain reason, never a
// quietly empty drawing. Pure store + geometry: no DOM,
// no jQuery -- the same functions serve the dialog and
// the harness alike.
function surfToolSheetStoredPoints(data) {
  var arr = null;
  try { var raw = localStorage.getItem(SURF_SLAB_POINTS_KEY); if (raw) { arr = JSON.parse(raw); } } catch (e) { arr = null; }
  if (!arr || Object.prototype.toString.call(arr) !== "[object Array]" || !arr.length) { arr = data ? data.surfaceSlabPoints : null; }
  var out = [];
  if (arr && Object.prototype.toString.call(arr) === "[object Array]") {
    for (var i = 0; i < arr.length && out.length < 6; i++) {
      var p = arr[i];
      if (p && isFinite(parseFloat(p.x)) && isFinite(parseFloat(p.y)) && isFinite(parseFloat(p.z))) {
        out.push({ x: parseFloat(p.x), y: parseFloat(p.y), z: parseFloat(p.z) });
      }
    }
  }
  return out;
}
function surfToolSheetPieceData() {
  var data = {};
  try { var rawD = localStorage.getItem("lastSurfacingTool"); if (rawD) { var parsed = JSON.parse(rawD); if (parsed && typeof parsed == "object") { data = parsed; } } } catch (e) { data = {}; }
  var points = surfToolSheetStoredPoints(data);
  if (!points.length) { return { ok: false, reason: "No slab has been measured yet. Measure a slab in the Flattening & Dimensioning wizard and this sheet will carry its outline." }; }
  if (points.length < 6) { return { ok: false, reason: "The slab measuring is not finished - " + points.length + " of the 6 points are set. Finish measuring in the Flattening & Dimensioning wizard and the sheet can be drawn." }; }
  var dia = parseFloat(data.surfaceDiameter);
  if (!isFinite(dia) || dia <= 0) { return { ok: false, reason: "The wizard has no bit diameter on record for this piece, so its true outline cannot be worked out. Open the Flattening & Dimensioning wizard and check the bit diameter." }; }
  var truePts = surfSlabTruePoints(points, dia);
  var fr = surfSlabDatumFrame(truePts);
  if (!fr) { return { ok: false, reason: "Those set points do not outline a slab the program can draw. Re-measure the slab in the Flattening & Dimensioning wizard." }; }
  var depths = [];
  for (var i = 0; i < 4; i++) {
    var dl = (fr.quad[i].x - fr.origin.x) * fr.uL.x + (fr.quad[i].y - fr.origin.y) * fr.uL.y;
    if (dl > 1) { depths.push(dl); }
  }
  depths.sort(function(a, b) { return a - b; });
  var finishMm = parseFloat(data.surfaceSlabFinish);
  var base = { ok: true, quad: fr.quad, measW: fr.measW, measL: fr.measL, depths: depths, finishMm: isFinite(finishMm) ? finishMm : 0 };
  var tgX = parseFloat(data.surfaceSlabTargetX), tgY = parseFloat(data.surfaceSlabTargetY);
  if ((isFinite(tgX) && tgX > 0) || (isFinite(tgY) && tgY > 0)) {
    var tr = surfSlabTargetRect(truePts, isFinite(tgX) ? tgX : 0, isFinite(tgY) ? tgY : 0, dia);
    if (!tr || tr.refusal) {
      var bestTxt = "";
      if (tr && tr.best && tr.best.maxRect) { bestTxt = " The max rectangular piece you can get from this blank is " + (Math.round(tr.best.w / 25.4 * 100) / 100) + " in wide and " + (Math.round(tr.best.l / 25.4 * 100) / 100) + " in long."; }
      else if (tr && tr.best) { bestTxt = " The best we can make this piece is " + (Math.round(tr.best.w / 25.4 * 100) / 100) + " in wide and " + (Math.round(tr.best.l / 25.4 * 100) / 100) + " in long."; }
      return { ok: false, reason: "The finished size set in the wizard will not fit this piece." + bestTxt + " Accept the best size in the wizard - or clear the size - and this sheet can be drawn." };
    }
    base.rect = tr.rect; base.origin = tr.origin; base.finW = tr.w; base.finL = tr.l; base.targetSet = true;
    return base;
  }
  var soX = parseFloat(data.surfaceSlabOriginX), soY = parseFloat(data.surfaceSlabOriginY);
  base.origin = (isFinite(soX) && isFinite(soY)) ? { x: soX, y: soY } : { x: fr.origin.x, y: fr.origin.y };
  base.rect = null; base.finW = fr.measW; base.finL = fr.measL; base.targetSet = false;
  return base;
}
function surfToolSheetDxfNum(n) { return String(Math.round(n * 1000) / 1000); }
function surfToolSheetDxf() {
  var pd = surfToolSheetPieceData();
  if (!pd.ok) { return pd; }
  var O = pd.origin;
  var L = [];
  function g(c, v) { L.push(String(c)); L.push(String(v)); }
  function poly(layer, pts) {
    g(0, "LWPOLYLINE"); g(100, "AcDbEntity"); g(8, layer); g(100, "AcDbPolyline");
    g(90, pts.length); g(70, 1);
    for (var i = 0; i < pts.length; i++) { g(10, surfToolSheetDxfNum(pts[i].x - O.x)); g(20, surfToolSheetDxfNum(pts[i].y - O.y)); }
  }
  g(0, "SECTION"); g(2, "HEADER");
  g(9, "$ACADVER"); g(1, "AC1015");
  g(9, "$INSUNITS"); g(70, 4);
  g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "TABLES");
  g(0, "TABLE"); g(2, "LAYER"); g(100, "AcDbSymbolTable"); g(70, 3);
  var layers = [["SLAB-OUTLINE", 7], ["PIECE", 3], ["ORIGIN", 1]];
  for (var li = 0; li < layers.length; li++) {
    g(0, "LAYER"); g(100, "AcDbSymbolTableRecord"); g(100, "AcDbLayerTableRecord");
    g(2, layers[li][0]); g(70, 0); g(62, layers[li][1]); g(6, "Continuous");
  }
  g(0, "ENDTAB"); g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "ENTITIES");
  poly("SLAB-OUTLINE", pd.quad);
  if (pd.rect) { poly("PIECE", pd.rect); }
  g(0, "LINE"); g(100, "AcDbEntity"); g(8, "ORIGIN"); g(100, "AcDbLine");
  g(10, -10); g(20, 0); g(30, 0); g(11, 10); g(21, 0); g(31, 0);
  g(0, "LINE"); g(100, "AcDbEntity"); g(8, "ORIGIN"); g(100, "AcDbLine");
  g(10, 0); g(20, -10); g(30, 0); g(11, 0); g(21, 10); g(31, 0);
  g(0, "POINT"); g(100, "AcDbEntity"); g(8, "ORIGIN"); g(100, "AcDbPoint");
  g(10, 0); g(20, 0); g(30, 0);
  g(0, "ENDSEC");
  g(0, "EOF");
  return { ok: true, dxf: L.join("\r\n") + "\r\n", piece: pd };
}
// --- SBL (v3.4.0, Dec 13 2026): THE TOOL SHEET'S PIECE + DXF END ---
