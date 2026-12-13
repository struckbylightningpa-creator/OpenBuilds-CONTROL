# SBL Control — Dimensioning & Machine Design Notes

> **SLAB FLATTENER SPEC: LOCKED (Dennis, Dec 13, 2026 ~15:47 EST — "I want to lock in the slab flattener").** The slab flattening wizard's design as recorded in this document is final: the touch-edge measuring method with half-cutter compensation, the 0,0 chain (previous carving's reference → Set adopts the edge → dimensioned 0,0 adjusted for the tool, anchored at corner 1), the corner set-label mapping and the unified loop capture order (both confirmed by Dennis against the ASCII layout, ~15:32 EST), the isometric profile-shaped diagram with fixed point locations, dimension-to with counter-offer, and the stored dimensioned 0,0. Builds implement it exactly as written; no discretionary changes, no silent improvements. Any change to the locked spec needs Dennis's explicit word, given in the main chat.

_Consolidated Dec 13, 2026 at Dennis's order ("Add all these things we talked about into the notes… make it understandable though because I think haphazardly"). Dennis designed all of this out loud on Dec 13, 2026, in fragments between 13:38 and 14:17 EST; this note assembles it in logical order, in plain language, with his key lines kept in his own words. Build status for each part is at the end._

## Part 1 — Measuring a slab by touching edges (the dimensioning method)

**The problem it solves, in Dennis's words: "No guessing where 0,0 would ever be again for those without a probe."** Most hobby machines have no touch probe. This method gives any user an exactly defined slab corner using nothing but the cutter itself. Dennis: "I think this is a huge tool for people."

### The method — touch edge of bit to edge of slab
The user jogs the machine until the **edge (flank) of the cutting bit** touches the **edge of the slab**, one edge at a time, and sets each position:

- **First X edge (the datum):** run the cutter in the Y direction against the slab's **right side** — the **left side of the cutter** touches it. This edge becomes **X = 0**.
- **The other X edge:** cutter sits left of the slab — the **right side of the cutter** touches the slab's **left side**.
- **Y0:** the slab edge **closest to the operator** (the front edge), touched by the **back side of the cutter** (cutter in front of the slab). This edge is **Y0**.
- **The back edge:** cutter travels behind the slab — the **front side of the cutter** touches the slab's back edge.

The rule for every edge: the cutter approaches from **outside** the slab, the flank facing the slab does the touching.

### The half-cutter compensation
The machine only ever knows where the **center of the cutting bit** is ("which in theory is the exact center of the cutting bit"). When a flank touches an edge, the bit's center sits **half a bit diameter** outside the true edge. So every reading carries a half-cutter offset, and the wizard takes it out:

- **True width / length = spindle-to-spindle distance − one full bit diameter** (half a diameter comes off at each end).
- **"Then and only then 0,0 will be truly defined. 1/2 cutter."** True 0,0 is the intersection of the two compensated datum edges — the slab's real corner.

### The governing principle
**"Everything based off initial coordinates set."** The compensated initial set — touched edges → true 0,0 → the locked four-sided outline — is the single origin. Dimensions, fitted rectangles, and the cutting plan all derive from it; nothing invents a second origin.

### The corner set-label mapping (Dennis, dictated Dec 13, 2026 ~15:27–15:29 EST; CONFIRMED ~15:32 EST — "yes!!!!!!")

The reference picture, as the operator stands at the machine (front edge nearest the operator):

```
                            BACK
    corner 2                              corner 3
    X2  Y2  Z3  ┌────────────────────┐  X3  Y3  Z4
                │                    │
       Z2       │                    │       Z5
    (middle     │                    │     (middle
      left)     │                    │       right)
                │                    │
    corner 1    └────────────────────┘    corner 4
    X1  Y1  Z1                            X4  Y4  Z6
                            FRONT
                      (operator stands here)
```

The eight corner set boxes are numbered **by corner**, counting around the slab from the front-left, and at each corner the X box and the Y box share the corner's number — in his words, one corner at a time: "X1 is front of slab left" · "Y1 is front of slab" · "X2 is back of slab left" · "Y2 is back of slab" · "Y3 is back right" · "X3 is right side back" · "X4 is front right side" · "Y4 is front facing side."

- **Corner 1 — front-left: X1, Y1**
- **Corner 2 — back-left: X2, Y2**
- **Corner 3 — back-right: X3, Y3**
- **Corner 4 — front-right: X4, Y4**

This replaces the shipped labeling (front-left X3/Y3, front-right X1/Y1, back-left X4/Y4, back-right X2/Y2) on the set boxes — diagram and the review's printed set positions. The corner numbering also fixes the **capture sequence** (Dennis, same dictation, ~15:29–15:31 EST) — one continuous loop around the slab, no backtracking:

1. **Front-left corner:** set X1, Y1, Z1
2. **Middle left:** Z2
3. **Back-left corner:** set X2, Y2, Z3
4. **Back-right corner:** set X3, Y3, Z4
5. **Middle right:** Z5
6. **Front-right corner:** set X4, Y4, Z6

And the zeros: **eventually X1, Y1 becomes X0, Y0** (the corner-1 set position resolves into the piece's origin), and **Z0 is off the wasteboard**. Note the Z placement change from the shipped build: shipped Z4 sits at the front-right corner and Z6 at the back-right; in Dennis's loop **Z4 is the back-right corner and Z6 is the front-right corner** (Z5 middle-right either way) — the right-side Z's run back-to-front, following the loop. The six physical (position, height) pairs are the same set either way, so a fully captured slab must generate a byte-identical job; the build's harness proves it by simulating the same six physical heights captured in the new order.

### The unified loop walk — one trip sets everything (Dennis, dictated Dec 13, 2026 ~15:34 EST; build ordered ~15:36 EST: "lets build it")

The capture is ONE walk around the slab, not two passes. At each stop the user sets everything that belongs to that stop, in the order they meet it traveling the loop — in Dennis's words: *"I move to Y1 hit set, move to X1 hit set, move to Z1 hit set. Move to Z2 set, Z3 set, X2 set, Y2 set, Y3 set, X3 set, Z4 set"* — and the remaining stops follow the loop:

- **Corner 1 (front-left):** Y1 → X1 → Z1
- **Middle left:** Z2
- **Corner 2 (back-left):** Z3 → X2 → Y2
- **Corner 3 (back-right):** Y3 → X3 → Z4
- **Middle right:** Z5
- **Corner 4 (front-right):** X4 → Y4 → Z6 *(the one order Dennis did not dictate — filled in following the loop's travel (right edge met first coming down the right side, then the front edge, then the height); flagged to him at build time for correction)*

This replaces the shipped split (a four-touch edge walk for X/Y, then a separate six-point height capture) as the wizard's primary capture path. It writes the same stores (corner edits + points), so review, dimension-to, and generation downstream are untouched. Typed entry remains available, as it always has.

### The diagram (Dennis, Dec 13, 2026 ~15:33–15:36 EST)

The capture diagram is a proper in-program rendering — **isometric, with the points on it**: an isometric slab in operator view (front edge toward the operator), drawn with the selected slab profile's shape — **a cupped slab shows the cup, with the points riding on that shaped surface** (flat draws flat, high-middle draws its hump). **A point's location on the drawing never changes** — profile or state may change the surface and the colors, never where a point sits.

### The capture diagram (what the user sees)
- **X has 4 points, Y has 4 points, Z has 6.** The four X set positions (X1–X4) and four Y set positions (Y1–Y4) print **outside** the slab outline; the six Z height circles sit **inside** it.
- **"Clearly mark the 4 x and y positions to set"** — each corner's X and Y labels are clear, readable, and tied to their corner.
- The active point's circle is **red**; once set, it turns **green**.

### Where the capture readings come from (Dennis, Dec 13, 2026 ~15:25 EST)

The numbers in the set boxes during capture are read in whatever work coordinate system is active — which is normally the 0,0 left over from the previous carving. A reading like −4.541 is not an error; it is the previous job's reference still talking. In Dennis's words: "Once I hit set that becomes the 0 until dimensioned." Pressing **Set** on an edge adopts that edge as the datum reference; the piece's 0,0 is finalized and stored at dimension-to (Part 2) — and there it is **changed based on the tool** (Dennis, ~15:26 EST): the stored 0,0 is a bit-center position, so it carries the half-cutter compensation for the bit actually in the spindle. The boxes keep showing the raw readings — no datum-relative display.

### Guided edge-measuring (the wizard walks it)
The wizard walks the user through the four touches step by step — which edge, which side of the cutter, set — with the diagram marking each edge as it's set, the way it already walks the six heights. Typed entry stays as the alternative path. (This is the feature Dennis picked first from the "make Control better" list.)

## Part 2 — Dimensioning a piece to a requested size ("dimension to")

- After the slab is measured, the user can ask for a finished size — say a **15 × 20 rectangle** — and the wizard fits that rectangle inside the measured shape.
- The rectangle is **anchored at the true 0,0 corner** and grows along the datum edges (X and Y in parallel — the length dimensions from Y0 at the same corner).
- **The slab may be trapezoidal** — the fit runs against the real measured four-sided outline, never an assumed rectangle. Dennis's example sketch: ends 12 in and 10 in, sides 24 in and 22 in (an example shape, not a specific slab). His spoken example: a slab tapering 13 in deep at one end to 15 in at the other dimensions to **"a 12 inch deep by 20 inch wide perfect rectangle."**
- **The set points govern:** "if the set points don't give the user may not get what he wants." The wizard never invents wood, shifts the anchor, or quietly shrinks the request.
- **The refusal is a counter-offer, in Dennis's words:** "your dimensions what you require will not be sufficient for this piece. The best we can make this piece is xx wide and yy long." The user can accept the best-make size in one tap.
- **Recalculated, stored 0,0:** when a piece is dimensioned to spec, its 0,0 is **recalculated** (from the initial coordinates set, at the anchor corner) and **stored** with the job. The plan, the reported dimensions, and any reopen or resume work from that stored 0,0.

## Part 3 — "This Is My Machine" and the tool setup

**Scope, in Dennis's words: "We're not trying to make a tool Library it's just a tool set up for them to put into the program they're using to generate the 3D roughing [pass and] the 3D finishing [pass]."** The bit & wood data is the database *under* the setup — the deliverable is the **tool setup and its sheet**: the user sets up their tool for their wood on their machine, and the program hands them the numbers to enter in their own CAM program (Aspire, VCarve, Carveco) for the roughing and finishing toolpaths.

### The machine profile (in Tools)
The user tells the program what he's running — setup "should be a no-brainer":

- **X max travel**
- **Y max travel**
- **Router or spindle** — a **selectable list** of common hobby CNC routers ("like dewalt 611 you know common hobby routers used in cnc carving"), each carrying its own RPM data, plus a custom entry
- **Max Z height**
- **Drive type** — belt driven / lead screw / servo ("belt driven etc")

### Why the profile matters — feeds & speeds are not universal
- **Drive type:** "Lead screw and servo can run faster feeds" than belt-driven machines — so feed values are carried **per drive type**, never one universal table.
- **Router vs spindle:** "Spindle and router have different rpms" — speed values key off this too.

**The wood side matters just as much (Dennis): "different Woods have different hardnesses which means different speeds"** — every wood in the library carries its hardness (Janka), and its feed & speed values follow from it. **Why chip load matters (Dennis): "if you're going too slow with too high RPM all you're creating is sawdust that's very fine and a lot of heat which will ruin your bit"** — too little feed for the RPM means rubbing instead of cutting: powder-fine dust, heat, a ruined bit. The library's numbers exist to keep the user in the proper chip-load window. **The feed-rate rule (Dennis): "Inches per minute should be based off of the hardness and the RPM of the machine itself"** — IPM is derived from the wood's hardness and the machine's actual RPM (the chip-load relationship), with per-drive-type limits on top. Flutes are in the same equation (Dennis): a 2-flute and a 3-flute bit take different speeds and feeds — at the same RPM and chip load, the 3-flute needs half again the feed, because every flute has to take its bite. **Depth of cut and stepover are in it too (Dennis): "depth of cut and step over will also determine chip load"** — stepover sets the radial engagement, and at small stepovers the chip physically thins (radial chip thinning), so the feed must rise to keep the true chip load; depth of cut sets how much total load each pass carries. The sheet's numbers account for both. The hardness itself is never quoted to the user (Dennis: "They don't even need it to tell him the Janka hardness") — it does the figuring under the hood.

### The library's answer, in Dennis's example
Machine profile + bit & wood library together let the program speak to the user's actual machine and actual controls:

> "hey your belt driven machine using a dewalt router using this bit you need your dial setting at 3 and your feed rate at 80ipm something like that"

Routers are set by **dial number**, not RPM — so the advice comes back as a dial setting plus a feed rate, in plain words.

### First dial table tracked down — DeWalt DWP611 (from DeWalt's manual, Speed Selection Chart)
The dial turns continuously between numbers; these are DeWalt's approximate RPM per setting:

| Dial | RPM |
|---|---|
| 1 | 16,000 |
| 2 | 18,200 |
| 3 | 20,400 |
| 4 | 22,600 |
| 5 | 24,800 |
| 6 | 27,000 |

(Manual notes: setting 1 for large-diameter bits; setting 4 for small-diameter bits, softwoods, plastics, laminates.)

## Build status (updated Dec 13, 2026, ~16:2x EST)

- **v3.2.1 — built:** startup jump to the wizard; draggable dialog boxes ("the dialog boxes that pop up i would like to be able to move"); the capture diagram placed in the review window ("put the capture in this window"); the "same slab?" question when a full set loads; clear X/Y set-position labels. (Deployed cumulatively inside v3.2.2.)
- **v3.2.2 — built + DEPLOYED (~14:28 EST, DEPLOY-V322-OK):** the half-cutter compensation in the corner/dimension math (Dennis's ruling: "take the half-cutter out of the corner readings"); dimension-to with the anchored fit, the trapezoid fit, the counter-offer refusal, and the recalculated stored 0,0. Deploy decision (Dennis, 14:04 EST): wait for v3.2.2, deploy once — Control was closed at the time.
- **v3.3.0 — built (harness 1058/1058) + DEPLOYED the same afternoon (DEPLOY-V330-OK, ~14:50 EST)** on Dennis's ~14:32 EST order ("deploy your changes as soon as you finish building them"; Control confirmed not running): **guided edge-measuring** (Part 1's walk — the wizard steps through the four flank touches in order, writes each reading into the same corner state typed entry produces, and the diagram marks the active edge red / set edges green); **"This Is My Machine"** (Part 3's profile — travels, max Z, the router pick-list with the DWP611 factory dial table, drive type; verified-save persistence); and the **Tool Setup** (Part 3's setup, as Dennis reframed it ~14:27 EST — set up the tool, get the sheet for the CAM program: roughing + finishing speed/feed, roughing depth per pass, finishing stepover; the bit & wood database under it, bits stored with diameter + flutes, hardness under the hood and never quoted, the feed derived as actual RPM × chip load × flutes with per-drive caps). Plus the two acceptance fixes from Dennis's OBS video of the morning test (recorded 13:21 EST): the six height points are labeled Z1–Z6 in the diagram and the review grid (never bare numbers), and the review's value boxes are widened so captured values show in full (the video caught "19." clipped from 19.9). Deploy record: control-build-manifest.md.
- **v3.5.0 — built (harness 1170/1170) + DEPLOYED the same afternoon (DEPLOY-V350-OK)** under Dennis's ~15:54 EST order (he held the program closed for this patch): **the unified loop walk** — one trip around the slab replaces the guided edge walk and the separate height capture (points, not edges; corner 1 Y1 → X1 → Z1, middle-left Z2, corner 2 Z3 → X2 → Y2, corner 3 Y3 → X3 → Z4, middle-right Z5, corner 4 X4 → Y4 → Z6; the front-right order follows the loop's travel, the one piece Dennis did not dictate); the **confirmed corner set-label mapping** (1 front-left X1/Y1 · 2 back-left X2/Y2 · 3 back-right X3/Y3 · 4 front-right X4/Y4); the **isometric operator-view diagram** (profile-shaped surface, point positions fixed, only colors change); the **Mini DRO rides the walk**; the startup jump now waits for connect + unlock + homing; 20 woods + the seed-merge; the wood-request path; and **the rename — the program is SBL Mission Control**, installed at `C:\SBLMissionControl`. The walked job is byte-identical to the typed job on the taper readings. **One locked-spec piece is HELD by its hard gate:** the stored 0,0 anchored at corner 1 — on the taper it changes generated jobs (stored origin (508, 0) → (0, 0); the 508 × 355.6 counter-offer flips from 254.03 × 355.6 kept-length to 508 × 330.20 kept-width), so the base derivation stands until Dennis rules on the numbers (full record: control-build-manifest.md, v3.5.0 entry).
- **v3.5.1 — built (harness 1176/1176) + DEPLOYED the same afternoon (DEPLOY-V351-OK): ITEM D AS RULED.** Dennis ruled Dec 13, 2026 ~16:31 EST — "Anchor 0,0 at corner 1 — X1, Y1 becomes X0, Y0 as I designed it" — and confirmed the program closed, so it deployed on completion. The dimension-to derivation now re-anchors at corner 1 exactly as the locked spec above describes (the 0,0 chain's third step lands on corner 1's compensated position); the datum frame, half-cutter compensation and the generator are byte-identical to v3.5.0 — `surfSlabTargetRect` is the one changed function. The gate numbers reproduce on the ruled side: taper 508 × 304.8 job 8,739 chars from X 0.00, Y 0.00; 508 × 381 job 10,797; the 508 × 355.6 counter-offer is 508 × 330.20 keeping the width; stored origin on the taper (0, 0); no-dimension-to jobs byte-identical (10,846). **The locked spec and the shipped code now match on every point.**
- **Queued after that:** the importable tool sheet + DXF companion (v3.4.0, building on v3.3.0's sources). Also on the "make Control better" list, not yet picked: the plain-language alarm coach.
- Background to Part 1: the circles investigation (circle-investigation-2026-12-13.md) — Dennis's test run restored this morning's acceptance-test points and routed straight to the review, so the capture screen (and its red/green circles) never appeared; the circle code itself was verified working.
