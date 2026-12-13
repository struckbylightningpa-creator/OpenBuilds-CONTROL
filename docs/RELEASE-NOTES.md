# Struck By Lightning — OpenBuilds CONTROL Fork

Release notes for the **Struck By Lightning** build of OpenBuilds CONTROL
(base: OpenBuilds CONTROL v1.0.390), by Dennis Schall / Struck By Lightning
Designs and Fine Art. This file is the running release record for the GitHub
fork `struckbylightningpa-creator/OpenBuilds-CONTROL` — each entry below is
paste-ready for a GitHub Release page.

---

## v3.5.5 — local build, deployed in the shop (branch only, no release)

*December 13, 2026*

The live-session fix round, from Dennis's first working session on v3.5.4 and his session video: **every reading box in the Dimension Wizard capture walk now has its own Set button** (the old "set:" was a label — clicking it could never set anything); **the three gates** — the whole program is grayed out until you connect, then clear the alarm and home, and only then does it come live; **dragging a dialog moves it at the size it was** — never minimizes it, never resizes it; and the typing guard no longer eats typed digits, so numbers like 20400 type in full. Also: the capture diagram no longer swaps Z4/Z6 when Width/Length are blank, the circle-Z button says Set, and the review grid names each point's own readings. Per the publish cadence this revision lives on the `sbl-control` branch only — no tag, no release; it rolls into the next milestone publish.

**Testing:** harness-v3.5.5.js — **1288 passed, 0 failed**. Deployed to the shop laptop Dec 13, 2026 (DEPLOY-V355-OK, SHA-256 verified).

## v3.5.4 — SBL Mission Control TEST RELEASE (published to GitHub)

*December 13, 2026*

**The program has a new name — SBL Mission Control — and this is a test release.** Download it, run it on your machine, and report what's wrong and what you need via GitHub Issues (the in-program Feedback button lands there too). This release rolls up everything built and shop-tested locally since v3.1.12: the Dimension Wizard with stored 0,0 and counter-offer, the guided loop walk, Tool Setup + Tool Sheet, built-in searchable Help for every dialog, hardened hotkeys with the typing guard, the in-program updater, and resume-by-position. Full notes on the release page: https://github.com/struckbylightningpa-creator/OpenBuilds-CONTROL/releases/tag/v3.5.4

**Testing:** harness-v3.5.4.js — **1240 passed, 0 failed**. Deployed to the shop laptop Dec 13, 2026 (DEPLOY-V354-OK, SHA-256 verified); published tree SHA-256-verified 767/767 against the deployed laptop tree.

## v2.0.1 — Duplicate-Job Guard

*December 9, 2026*

**A job can never be loaded twice again.**

Minutes after v2.0 went live, the 3D finish pass for a sign was submitted
twice, 8.6 seconds apart — the job log shows two *started* records, the
second with exactly double the lines (5,117,382 instead of 2,558,691).
The machine would have run the entire finish pass twice. Dennis stopped
it ~7,000 lines in, discarded the doubled queue, reloaded clean, and
ordered a fail-safe. This is it.

### Root cause

`runJob()` appended every submitted line to the global run queue and
never cleared or checked it first — and it accepted a new submission
while a job was already running. The queue is only emptied when a job
completes, is stopped, or the port closes, so a second submission (a
re-click while the first 2.5M-line parse made the start look
unresponsive) silently concatenated the file onto itself, and the
recorded job total became the doubled queue length.

### What's new

- **Hard guard in the backend.** Every job submission is fingerprinted
  (SHA-256). While a job is active — running, or its queue still loaded
  — any further job submission is refused *before anything is mutated*,
  with a clear message in the log: the same file again is blocked as a
  **duplicate**; a different file is blocked as **busy**. The running job
  is never touched. Once a job finishes or is stopped, running the same
  file again as a fresh job works exactly as before — the guard only
  targets duplication within one queue/run. Resumed jobs are guarded
  too.
- **Doubled-file trim.** If a single file's content is the same G-code
  twice back-to-back, only one copy is run and the trim is announced in
  the log. A size threshold keeps small files out of this check, so a
  small job that legitimately repeats a pattern is never misread.
- **Lines shown at load time.** The loaded file's total line count now
  appears in a **Lines:** box under the job-time boxes the moment a file
  loads — verify the size *before* pressing Run, not after.
- **Already-loaded warning.** Loading the file that is already loaded
  prints an orange heads-up in the log (the backend remains the hard
  guard).

Verified with the extended harness (`harness-v2.1.js`): **63 checks
pass**, including all v2.0 restart-redesign checks and new coverage for
the fingerprint, the doubled-content trim, the guard decision lifecycle,
and the line counter. Built and tested only — deployment to the test
build happens on Dennis's word, while no carve is running.

---

## v2.0 — Restart Redesign

*December 9, 2026*

**The program should ask, and the program should remember.**

v1.9's Resume Job worked — until the PC itself didn't. Twice in one day a
Windows crash cost a carve its place: once the saved job record vanished
silently, once the crash wiped the record file itself. v2.0 rebuilds
restarting around one idea: recovering a job is the program's job, not the
operator's.

### What's new

- **Ask-first recovery prompt.** Start the program, connect, and if a job
  was left unfinished it speaks first: *"Do you wish to resume a job?"*
  With several jobs waiting, a **dropdown lists each one** with its stop
  point — pick the one you want. One tap on **Yes** starts the recovery.
  No hunting for the file, no line numbers to remember.
- **Guided resume.** The Yes path walks three short steps in a single
  dialog: **1)** re-home the machine (with a Home button right there),
  **2)** a plain reminder that work zeros are saved — do *not* re-zero,
  **3)** confirm the pickup line. One Resume button, enabled by the steps,
  not by memory.
- **Honest warnings.** Open **Resume Job** for a file with no recorded
  stop and the program says so — *"We didn't record a stop for this
  file"* — instead of failing silently. If the recorded stop belongs to
  a *different* file than the one loaded, it names both and asks you to
  confirm before anything runs.
- **Every job is logged.** Starts, stops, resumes, and finishes are kept
  in a permanent job log. When a job finishes, the program asks *"Do you
  wish to save this for future reference?"* and pins the record — with
  its **total elapsed time across all segments**, interruptions and
  crashes included.
- **Self-healing job records.** Every saved job record is now written
  crash-proof (write, flush to disk, then swap into place) and kept with
  three rotating backups. If a crash or power cut damages the record, the
  program detects it at startup, restores the newest good backup, and
  tells you it did — right inside the recovery prompt.
- **Pickup override, no more silent changes.** Typing a pickup line past
  the recorded stop point used to be quietly ignored. Now the dialog
  explains exactly what that means and asks for an explicit
  *"I understand — start at my line anyway"* before it will go there.
- **Identity.** The build now announces itself as **Struck By Lightning
  v2.0** in the header, window title, and version readout.

### Fixes

- **Crash-proofing:** an OS crash or power loss mid-write can no longer
  zero out the saved job record — the failure that made two real carves
  unrecoverable on December 9. Records validate on startup and restore
  from backup automatically.
- Discarding or finishing a job now clears its backups too, so a job you
  deliberately threw away is never "recovered" back at you.

---

## v1.9

*December 8, 2026*

The nine-round build day, verified end-to-end on live carves. Header and
window-title identity unified under a single build-label constant (a stock
title update could previously wipe the rebrand), and the desktop shortcut
refreshed to match. Later the same day: **per-file resume banks** — stop
job A, run job B, come back to A and resume exactly where it left off —
plus **Assign bank identity**, which lets a pre-identity bank be told which
file it belongs to. Dennis's verdict on Resume Job: *"I really like that
resume job."*

> Note on the v1.x series: v1.0–v1.9 shipped as rapid revision rounds on a
> single day (December 8, 2026). The entries below summarize the documented
> contents of those rounds from the build manifest.

## v1.8

*December 8, 2026*

The 3D viewer now renders **only while the Viewer tab is open** — on any
other tab it makes zero render calls, so it can never starve the machine
feed. The app opens on the console tab, and the tab is renamed "Viewer".

## v1.7

*December 8, 2026*

Viewer rendering throttled (interaction- and heartbeat-based) as the first
pass at the Z-stutter problem on the shop PC's older graphics hardware —
superseded the same day by v1.8's tab gating.

## v1.6

*December 8, 2026*

**Resume clock fix:** resuming a job now starts the Elapsed clock and ETA
pace calibration. Previously both stayed blank on resumed jobs because the
job clock was only ever started on the fresh-job path.

## v1.5

*December 8, 2026*

**Banking diet:** the resume record is written only when the executed line
actually changes, and writes are coalesced — ending the twice-a-second disk
pulse inside the process that feeds the machine, a contributor to Z
stutter on fine-segment toolpaths.

## v1.4

*December 8, 2026*

New **Elapsed** readout in the job-time cluster, alongside Est. left and
Total, in the same hh:mm format.

## v1.3

*December 8, 2026*

**Resume-bank guard:** loading a different file while an interrupted job is
banked now asks first — *Keep the bank* or *Discard bank & load file* —
instead of silently overwriting the one saved recovery point.

## v1.2

*December 8, 2026*

**Jog hardening:** a corrupted jog rate could put `FNaN` into a jog command
and lock the machine into error/alarm loops ("0 in/min", dead carriage).
Jog rates are now defensively parsed and self-heal to defaults within half
a second. Verified live — *"Gremlins dead."*

## v1.1

*December 8, 2026*

**Surfacing wizard — Cup Setup:** Step 0 always zeroes off the wasteboard;
the "zero already set" skip was removed so the guided measure flow has
exactly one correct path.

## v1.0

*December 8, 2026*

The first **Struck By Lightning** build of the fork, based on OpenBuilds
CONTROL v1.0.390:

- **Rebrand:** "Struck By Lightning" header with the Electron atom icon,
  splash screen showing the shop's image whole and uncropped, logo linking
  to [sbldesigns.art](https://sbldesigns.art), tray menu "Quit Struck By
  Lightning", third override slider relabeled **Spindle** with a live RPM
  readout.
- **E-Stop Job Resume** (the flagship): a running job continuously banks
  its progress by *executed* line — not lines merely sent — to an on-disk
  record written atomically. After an e-stop, reset, or power loss:
  relaunch, re-home, press Resume Job, and the job picks up at the recorded
  stop line (minus a 10-line overlap), re-entering at the last safe retract
  or, on long passes, into the groove it already cut.
- **Inch-mode DRO fix:** the position readout is correct when the
  controller reports in inches ($13=1) instead of reading 25.4× too small.
- **Surfacing wizard units:** mm/inch handled correctly throughout,
  including the fork-only Cup mode for flattening cupped stock.
