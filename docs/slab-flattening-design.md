# Slab Flattening — Instruction Set (Dennis's design)

Dictated by Dennis, Dec 12, 2026 ~18:07 EST, while setting up to flatten Jsea's cupped-and-bowed crest blank. Captured verbatim in substance; the design continues as he dictates.

## Purpose — flattening, dimensioning, and true thickness (Dennis, Dec 13, 2026 ~12:47 EST)

The wizard's job is threefold, not just flattening: **flatten the slab, dimension it, and bring it to its proper thickness.** The point of the exercise: when Dennis then goes into **Aspire**, he works from **the honest and true measurements of the slab he is actually cutting** — its real footprint and its real finished thickness — not nominal lumber numbers. Today's (Dec 13, 2026) thorough test of the wizard is judged against all three: flat, true dimensions, and proper thickness end to end.

## Workflow

1. **Set the cutting bit diameter.**
2. **Set the depth of cut per pass.**
3. **Zero off the wasteboard** — Z0 is the wasteboard surface.
4. **Move to position 1 and capture the Z height** from the control program.
5. **Move to positions 2–6 the same way** — capture the Z height at each of the six positions.

## Corner X/Y lock-in (added Dec 12, 2026 ~18:29 EST)

- The capture **locks in the X and Y of the 4 corners**: those four points define the slab's true footprint, and the pass region hugs that outline (inset by the bit radius) instead of a looser bounding box — trimming still more air time outside the slab's real edges. The middle captures inform the surface shape (the cup), the corners fix the territory.
- **The slab need not be a true rectangle** (Dennis, Dec 12, 2026 ~18:30 EST): one end may be **13 in wide and the other 15 in** — a tapered outline. The four locked corners give the wizard the slab's real shape, so each pass is clipped to the slab's actual width at that point along its length. A plain bounding box would run the full 15 in everywhere and cut air along the narrow end. His summary of the whole design: **"no air cutting."**

## Surface-aware passes — cut only where wood is (ruled Dec 12, 2026 ~18:27 EST)

- v3.1.3 shipped with **full raster per level** (whole-area sweeps at each stepdown) as a flagged assumption. Dennis questioned it and ruled: **upgrade it — skip the air, cut only where wood is.** The wizard interpolates the slab's surface from the six captured heights and trims each level's raster to the stretches where wood actually stands above that level; no crossings over the hollow. (v3.1.4.)

## High/low points — no air carving (added Dec 12, 2026 ~18:10 EST)

- The wizard **notes the highest point and the lowest point** from the captured Z heights and bounds the work by them — passes run only where material actually is, so there is **no air-carving time**: nothing above the highest point, nothing below the lowest.
- **Passes are calculated automatically** (Dennis, Dec 12, 2026 ~18:12 EST): total depth to remove = highest − lowest; pass count = that depth ÷ the operator's stepdown (depth per pass), rounded up, stepping down pass by pass with the final pass landing exactly on the lowest point. Worked example in Dennis's words: a cupped slab with its highest points on the corners — the wizard takes the corner highs and the low, and figures the passes itself.

## Two-sided workflow (added Dec 12, 2026 ~18:12 EST)

- The wizard **states it plainly in its flow: flatten 1 side first, then flip** — one side is flattened, the slab is flipped, and the other side is flattened against the now-true face.
- **Un-cupping is built into the wizard, with pictures** (Dennis, Dec 12, 2026 ~18:13 EST): the wizard guides the whole un-cupping job end to end, and its steps carry **pictures** — visuals showing the cupped slab, which side is being flattened, the flip, and where things stand at each step — not text alone.
- **Finish height prompt on the flip** (Dennis, Dec 12, 2026 ~18:15 EST): when the slab is flipped, the wizard prompts the operator — **"What is your finish height?"** — the target final thickness. Side 2 then flattens down to that finish height (side 1 is already true and sitting on the wasteboard, so side 2's passes run from the flipped slab's captured heights down to the finish height, in the operator's stepdown).
- **Works the same with the cup inverted** (Dennis, Dec 12, 2026 ~18:16 EST): after the flip, the new top face can present with its **4 corners higher than the middles** — the wizard doesn't care which way the cup faces; side 2 runs the same 6-point capture, notes that side's high and low the same way, and steps down toward the finish height. Any spot already below the finish height is simply not touched.

## Reachable controls — scroll bars where needed (added Dec 12, 2026 ~18:17 EST)

- The wizard's panels get **scroll bars wherever content can overflow**, so the action buttons — **Apply, Start, Cancel** — are always reachable and selectable, never cut off below the window. (Same defect class as the Mini DRO height bug Dennis hit earlier today: controls he can't reach are controls that don't exist.)
- **Layout preference (Dennis, Dec 12, 2026 ~18:18 EST):** where it works better, make the wizard window **wider and columnar** instead of stacking everything in one tall column — spread the sections side by side so more is visible at once; scroll bars stay as the backstop, not the first resort.

## Measurements survive a mishap — re-enterable, never re-measure (added Dec 12, 2026 ~19:58 EST)

- Live incident: Dennis's mouse button stuck during continuous Y travel, the carriage ran away, and it threatened the whole capture session. His ruling: **he must be able to input the dimensions again — a mishap must never cost him all six measurements.** So: captured points (X/Y/Z per point) **persist** across dialogue close/reopen and program restart; the measure dialogue shows the captured values in **editable fields** so any dimension can be re-typed by hand; reopening the measure flow **resumes at the first missing point** instead of starting over. (v3.1.8.)
- **SHIPPED in v3.1.8** (deployed Dec 12, 2026, DEPLOY-V318-OK, harness 495/495): points persist to a dedicated `localStorage 'surfSlabPoints'` store on every change; manual entry is first-class (Dennis, 19:59 EST: "I want to be able to have a manual input") — a point can be typed in whole, and a fully hand-entered set computes the identical plan as a captured set; "Clear all captured points" on every screen, itself persisted; Cup Setup heights persist at Record time. The same incident also shipped **runaway protection**: a prominent STOP button on both wizard pads (jog-cancel, unconditional), a **30-second maximum continuous hold** that cancels itself, and window-blur / dialogue-close / pointer-leaving-the-pad cancels.
- Tonight's session data (from Dennis's photo, Dec 12, 2026 ~19:58 EST, Jsea blank Side 1): Left Top 2.197, Left Middle 2.271, Left Bottom 1.846 — ~0.43 in of twist across that end.
- **Crash-recovery rationale (Dennis, Dec 12, 2026 ~20:21 EST):** the manual input is also the disaster path — if the computer crashes and everything in the controller is wiped out, he can open the wizard and type the six points back in by hand from his own notes, and the plan rebuilds from what he typed. That is a stated purpose of the feature, not a side effect.

## Continuous travel jogging (added Dec 12, 2026 ~19:28 EST)

- Dennis, live at the machine on v3.1.6: the wizard pad works, but step-only jogging (0.1 / 0.01 / 0.001 in) is too slow for traveling to the capture points — he needs **continuous feed on travel**: press-and-hold moves the carriage continuously (the main window's hold-to-jog behavior, jog-cancel on release), with the step increments kept for fine touch-down work. (v3.1.7.)

## In-tool jogging (added Dec 12, 2026 ~18:08 EST)

- The flattening tool carries its **own jog buttons for X, Y, and Z inside the tool** — the operator never has to exit the flattening routine to jog to the next capture position and come back. Capturing positions 1–6 happens entirely within the tool.

## The zero STEP itself needs an "already zeroed" door (Dennis, Dec 12, 2026 ~20:49 EST — correction/refinement, live on v3.1.10)

Dennis, looking at the **Cup Setup — Measure The Slab** dialogue's zero step: "If I've already zeroed off of the wasteboard there's no option here" — "This is where I want [it] to say, hey, did you already zero off of the wasteboard so I can close this window?" The gap is real: the v3.1.10 bit question guards the slab wizard's OPEN, but (a) the measure dialogue's zero step still insists on zeroing right there, and (b) a zero set OUTSIDE the wizard (main window, earlier session — it lives in the controller's EEPROM) creates no surfSlabZero record, so the question never arms. The wizard cannot read from GRBL *whether* the current work offset is a wasteboard zero — GRBL doesn't label it — so the affirmation has to be his word. **Spec:** the zero step of the measure dialogue(s) carries an explicit option — **"I already zeroed off the wasteboard"** — which treats Z0 as established, records the stored-zero record (so the bit question arms next time), and closes/skips straight to capture. The fresh-zero path stays exactly as is for everyone else. Queued as the next wizard build after v3.1.11.

**SHIPPED in v3.1.12 (Dec 12, 2026, DEPLOY-V3112-OK, harness 618/618, section AX):** the door landed on BOTH zero steps — the Cup Setup measure dialogue (`surfMeasureZeroAlready`) and the Slab Flattening dialogue (`surfSlabZeroAlready`) — as a button labelled **"I already zeroed off the wasteboard"**. The affirm writes the record via the same `surfSlabSaveZero()`, sends no G-code at all (the Cup dialogue does not even auto-move to Point 1), and steps straight to capture; the slab capture screens show an affirmed note in its own wording (new `surfSlabZeroAffirmed` flag), and a record written by affirming arms the bit question on the next open — harness-proven, along with heights/plan identity against the fresh-zero runs.

## Stored-zero reuse — ask about the bit first (Dennis, Dec 12, 2026 ~20:35 EST)

Dictated live at the machine on v3.1.9: if Z was already zeroed off the wasteboard and that zero is stored (on the controller / in the program), then when the flattening wizard opens it should **ask: "Has the bit been changed?"**
- **Bit NOT changed** → revert to (use) the stored zero; the re-zero step is skipped and the flow proceeds on the stored Z0.
- **Bit changed** → the fresh zero-off-the-wasteboard flow runs, as now.
This REFINES the earlier standing rule ("Z is always re-zeroed first"): re-zeroing is forced only when the bit changed. Same bit still in the spindle → the stored zero stands. For the next wizard build; does not interrupt the session in progress.
- **SHIPPED in v3.1.10** (deployed Dec 12, 2026, DEPLOY-V3110-OK, harness 569/569): the zero flow records the zero (localStorage 'surfSlabZero', { setAt }); the question screen is the wizard's first screen when a record exists; "No" skips the zero step with nothing sent to the machine and the capture screens announce the stored zero in use; "Yes" runs the fresh zero flow and refreshes the record. Decided there: "Clear all captured points" does NOT clear the zero record. The same build renamed the wizard's "Surface Direction" label to "Grain Direction" (Dennis, 20:33 EST, label only).

## Sequencing (Dennis, Dec 12, 2026 21:00 EST): deployment BEFORE videos
"I don't want to get too ahead of myself. We need to get a working deployment before we start creating videos." The instructional-video work is PARKED until the current deployment (v3.1.12, and the program proven working in his hands) is done. Same call: the Drive video transcription/analysis was stopped at his order (21:00 EST) — the downloaded source videos stay in ~/workspace/drive-media-analysis/source/ (dec11_c.mp4 is a partial download from the stop; re-pull it if the video work ever resumes), and the Android "coming soon" line was pulled from the git publish. Nothing video-related runs until he says so.

## Instructional video (added Dec 12, 2026 ~18:19 EST)

- **Placement (Dennis, Dec 12, 2026 ~20:25 EST):** the finished video is reached from CONTROL's **Tools and Wizards** area, but it stays a **separate video file, not embedded in the program itself** — the program links/launches it; the video lives outside the app.
- **Narration source (Dennis, Dec 12, 2026 ~20:28–20:29 EST):** his voice on the source videos is transcribed to text so Goat understands what's going on; the instructional video's narration is then built **from what he said in those transcripts** and delivered in **Goat's generated voice** (the deep, calm, steady voice he picked). His words, Goat's voice.
- **Source identification (Dennis, Dec 12, 2026 ~20:26–20:27 EST):** the videos he uploaded to the Struck by Lightning Drive show "the guts of the program that we built." When this work resumes, identify and analyze each item by its actual content and his spoken words — **do not go by file name**.

- Dennis will shoot a small video of the flattening work; Goat turns it into an instructional video: trimmed, title, step captions following the wizard flow.
- **Narration: a laid track in Goat's voice style** (Dennis's pick, Dec 12, 2026 ~18:20 EST — "lay a narration track like your voice"): deep, calm, steady — not Dennis's own audio.

## Units — wizard defaults to inches (ruled Dec 12, 2026 ~20:13 EST)

- Dennis, on a voice call: "when I open this slab flattening wizard have it default to inches." Opening the wizard must come up in **inches** every time — not mm, and not whatever unit was last used elsewhere. (Handed to the in-progress build the same evening; implementation pending as of this note.)

## Status

- Spec in progress — Dennis is dictating; further steps (how the captured heights drive the passes) to be added as he gives them.
- Related backlog item: "Surfacing cup mode + probe mapping."
- **SHIPPED as v3.1.4, Dec 12 2026 (DEPLOY-V314-OK, harness 395/395):** the base wizard shipped as v3.1.3; the surface-aware passes + corner lock-in + tapered-quad region above shipped as the v3.1.4 upgrade the same evening. As built: corners classify order-independently (diagonal extremes), the surface is the ruled blend of the two ends' corner–middle–corner profiles in the slab's own frame (width span interpolated between the ends), the region is the corner quadrilateral inset by the bit radius, lines are quad-clipped then trimmed to where the surface stands above the pass, stretch ends padded by dia/4 and gaps under dia/2 merged (err toward cutting), the final pass always covers fully, and any unclassifiable capture set falls back to the v3.1.3 behaviour.
