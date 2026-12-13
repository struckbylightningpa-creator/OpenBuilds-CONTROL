# patch-v353.py -- SBL MISSION CONTROL v3.5.3 (Dec 13 2026)
# THE BUILT-IN HELP SYSTEM. Dennis's spec (Dec 13 2026,
# ~16:34-16:37 EST), all three parts: (1) THOROUGH --
# Help covers the whole program; (2) SEARCHABLE -- a
# search box, type a word and land on the matching
# pages; (3) DIALOG-BY-DIALOG, in his words: "I press
# button X. Dialog pops up -- shows user exactly
# what's in the dialog and breaks it down so a 12 year
# old could understand." Every dialog/screen in the
# program gets a help page that presents that dialog
# (its own title, its own field labels, in its own
# order) and explains every field, button and number
# in plain language. The entry list is the 34-entry
# inventory in hotkeys-help-audit-v352.md section 3 --
# all 34 covered, none skipped; trivial dialogs get
# short pages, not no page.
# ENTRY POINT (decided from the audit): Help gets its
# own unmistakable ribbon button -- a big labeled
# "Help" button beside Feedback, calling sblHelpOpen().
# F1 is NOT touched: it lands on the Troubleshooting
# tab today, the v3.5.2 shortcuts panel already tells
# the operator F1/F5/F6 are built-in and unchangeable,
# and the Troubleshooting tab itself has a help page
# that says F1 brings you there. The Troubleshooting
# tab is not broken, moved or shadowed.
# The content is static data inside main.js (versioned
# with the build, works offline, no network). Search
# matches titles AND body text and ranks by how much
# of the question an entry answers; picking a result
# opens that entry. The search box is an ordinary text
# input, so the v3.5.2 typing guard already covers it:
# typing in Help search can never fire a hotkey.
# NO behavior changes to any existing feature and NO
# cutting math: surfacing-v39.js is not touched.
# Base: the deployed v3.5.2 sources (DEPLOY-V352-OK,
# harness 1206/1206). Outputs: src/main-v45.js,
# app-index-v61.html, src/package-v3.5.3.json.
import io, os, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))

def rd(p):
    with io.open(os.path.join(HERE, p), "r", encoding="utf-8", newline="") as f:
        return f.read()

def wr(p, t):
    with io.open(os.path.join(HERE, p), "w", encoding="utf-8", newline="") as f:
        f.write(t)

def rep(text, old, new, count, label):
    n = text.count(old)
    if n != count:
        print("FAIL %s: expected %d occurrence(s), found %d" % (label, count, n))
        sys.exit(1)
    print("ok   %s (%d)" % (label, count))
    return text.replace(old, new)

HELP_JS_A = r'''
// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) BEGIN ---
// THE BUILT-IN HELP SYSTEM (Dennis, Dec 13 2026
// ~16:34-16:37 EST): thorough (the whole program),
// searchable (type a word, land on the page), and
// DIALOG-BY-DIALOG -- "I press button X. Dialog pops
// up -- shows user exactly what's in the dialog and
// breaks it down so a 12 year old could understand."
// Every dialog and screen in the program has a page
// below: the page names the screen by its own title,
// then walks through everything in it -- each field,
// button and number, in the order it appears -- in
// plain words. The entry list is the 34-entry
// inventory in hotkeys-help-audit-v352.md; all 34 are
// here, none skipped. The content is data in this
// file: it ships with the build, works offline, and
// never phones home. Entry point: the ribbon's Help
// button (app-index-v61) calls sblHelpOpen(). F1 is
// unchanged -- it opens the Troubleshooting tab, as
// it always has, and that tab has its own page here.
var SBL_HELP_GROUPS = [
  "Getting started",
  "The Dimension Wizard - measuring and flattening a slab",
  "Your machine and your tools",
  "Running jobs and picking up where you left off",
  "Keys, macros and handy tools",
  "Settings",
  "When something goes wrong",
  "Updates, support and feedback"
];
var SBL_HELP_ENTRIES = [
  { id: "splash-startup", group: "Getting started", title: "Starting the program", screen: "SBL Mission Control - the opening screen",
    intro: "When you open SBL Mission Control, this is what happens, in order. Nothing here needs you to do anything - it is just so the opening never surprises you.",
    items: [
      ["The thunder opening", "The program opens with its lightning and thunder opening. It lasts a few seconds and goes away by itself. It is just a hello."],
      ["The main window", "Then the main window appears. This is where you connect to the machine and run jobs. The big button row at the top is called the ribbon."],
      ["If a job was left unfinished", "If a job stopped last time and was never finished, a box pops up first, before anything else, asking if you want to pick that job up again. That box has its own help page: Unfinished job."],
      ["The Dimension Wizard opening by itself", "The slab wizard opens on its own only after three things have happened: the machine is connected, the alarm is unlocked, and you have homed the machine this session. If it has not opened, one of those three has not happened yet. You can always open it yourself with the Dimension Wizard button on the ribbon."]
    ], keys: "start; opening; splash; thunder; when i open the program" },
  { id: "machine-control", group: "Getting started", title: "Machine Control - the main screen", screen: "Machine Control",
    intro: "This is the screen you live on. It connects to the machine, shows where the cutter is, moves the cutter, and runs jobs. Here is what is on it.",
    items: [
      ["Machine Connection", "Pick your controller from the list - on a USB machine it is a COM port, like COM3. Then press Connect. The button turns into Disconnect while you are connected. Scan Network looks for a controller on your Wi-Fi instead."],
      ["The position numbers (the DRO)", "The big X, Y and Z numbers show where the cutter is right now, in your work coordinates. Work coordinates are measured from the zero you set. The machine also keeps a machine position, measured from its home corner."],
      ["Set zero", "The small menus beside each axis set zero for that axis: they tell the machine 'right here is 0'. There is also a set-zero for all axes at once."],
      ["Jog buttons", "The arrow buttons move the cutter. X moves it left and right, Y moves it toward you and away from you, Z moves it up and down."],
      ["Incremental Jog and Continuous Jog", "Incremental means one press moves one step, then stops. Continuous means the cutter keeps moving while you hold the button. The step buttons pick how big a step is."],
      ["Home", "Sends every axis to its home switches, so the machine knows exactly where it is. Home the machine after you connect, and after any stop or power loss."],
      ["Probe", "Opens the Probing Wizard, which finds edges and the top of your work with a touch plate or probe. It has its own help page: Probing Wizard."],
      ["Check Size", "Runs the cutter around the outside of the loaded job without cutting, so you can see the job fits on your wood before you start."],
      ["Open GCODE", "Opens a job file from your computer. The job loads into the editor and the 3D preview draws it."],
      ["Run, Pause, Resume and Stop", "Run starts the loaded job. Pause holds it where it is. Resume starts it again from the pause. Stop ends the job."],
      ["Resume Job", "This button appears when a job was interrupted. It opens the resume helper, which walks you through picking the job up where it stopped. Help page: Resume interrupted job."],
      ["The override sliders", "While a job runs, these sliders nudge the feed rate (how fast the cutter moves through the wood), the spindle speed, and the jog speed, up or down from what the file asked for. 100% means 'just what the file says'."],
      ["The console", "The typing line and log at the bottom. The log shows everything the machine says. You can type a command on the line and press Enter to send it straight to the controller. While you are typing there, your keys are typing - they never jog the machine."],
      ["The G-code editor tab", "Shows the loaded job as text - one line per move. You can look through it and make small edits before running."],
      ["The 3D viewer", "Draws the job as a picture you can turn around, so you can see the toolpath before you cut."],
      ["The Macros tab", "Your saved macros: little recorded commands you run with one press. Help page: Macros."],
      ["Projects", "The Projects button on the ribbon opens your saved projects - jobs the program remembers, so a repeat carve is pull-up-and-run."]
    ], keys: "connect; main screen; jog; where is everything; home screen" },
  { id: "mini-dro", group: "Getting started", title: "Mini Digital Readout", screen: "Mini Digital Readout",
    intro: "A small readout window of its own, so the position numbers are never buried under another window.",
    items: [
      ["What it is", "A small window that always stays on top and shows the live X, Y and Z position, big enough to read while you stand at the machine."],
      ["Turning it on and off", "The Mini Digital Readout button on the ribbon opens it and closes it. It remembers where you left it on the screen."],
      ["During the slab walk", "When you measure a slab with the Dimension Wizard, the Mini DRO opens by itself for the whole walk, so you can watch the numbers while you move the cutter. When the walk ends, it goes back to how it was before the walk."],
      ["Pause and Resume", "It has its own Pause and Resume buttons, so you can hold a job without walking back to the main window."]
    ], keys: "mini dro; small window; position window; readout" },
  { id: "flattener-main", group: "The Dimension Wizard - measuring and flattening a slab", title: "The Dimension Wizard - first screen", screen: "Surfacing / Flattening Wizard",
    intro: "This wizard flattens slabs and spoilboards. The first screen is only about the tool and the cut. Fill it in, then press Proceed.",
    items: [
      ["Units", "Millimeters or Inches. Every number on this screen is read in the units you pick here."],
      ["Surfacing Bit Diameter", "The width of the surfacing bit in the spindle, across its cutting edge. Measure the bit, not the shank."],
      ["Stepover", "How far the bit steps sideways between passes, as a percent of the bit's width. A smaller stepover makes a smoother surface but takes more passes. 40% is a good everyday pick."],
      ["Feedrate", "How fast the cutter travels through the wood. The Tool Setup row below can set this for you."],
      ["Spindle RPM", "How fast the spindle turns. On a router this is the speed your dial setting gives. The Tool Setup row below can work it out for you."],
      ["Tool Setup (Use my tool setup)", "Pick your bit and your wood, press Use my tool setup, and the program fills in Feedrate and Spindle RPM from your Tool Setup - numbers worked out for your machine, your bit and that wood."],
      ["Width (X-Axis)", "The size of the area to flatten, left to right."],
      ["Length (Y-Axis)", "The size of the area to flatten, front to back."],
      ["Grain Direction", "Which way the wood grain runs. The wizard plans its passes around it."],
      ["Cut Depth per Pass", "How deep each pass may cut. Shallow passes are easier on the bit and the machine."],
      ["Final Cut Depth", "The total depth the job should reach by the last pass."],
      ["The tram note", "The note on the right warns: your spindle must stand straight up and down over the bed (that is called trammed). A tilted spindle leaves ridges and pits in a flattened surface."],
      ["Proceed", "Takes you to the second screen, The Slab, where the wizard checks the zero and asks what kind of slab you have."],
      ["Cancel", "Closes the wizard. Nothing is sent to the machine."]
    ], keys: "dimension wizard; flatten a slab; surfacing; first screen; spoilboard" },
  { id: "the-slab", group: "The Dimension Wizard - measuring and flattening a slab", title: "The Dimension Wizard - The Slab (second screen)", screen: "Surfacing / Flattening Wizard - The Slab",
    intro: "The second screen makes sure Z is zeroed off the wasteboard first, then asks what kind of slab you are working with.",
    items: [
      ["Has the bit been changed?", "If Z was already zeroed in this wizard, it asks this first. Same bit still in the spindle: the stored zero stands - press No - same bit, use the stored zero. You changed the bit: its length is different, so press Yes - bit changed, zero again."],
      ["Did you zero?", "Every height in this wizard is measured up from the wasteboard, so Z zero has to live on the wasteboard, not on the slab. If you already zeroed there, press I already zeroed off the wasteboard. Nothing is sent to the machine; your word is what gets recorded."],
      ["Zero Z off the wasteboard", "If you have not zeroed: jog the bit down until it just touches the wasteboard, beside the slab, not on it, then press Set Z zero here."],
      ["Slab Flattening", "The measuring way: you jog to points on the slab itself and capture each height. On the capture screen you also pick the slab's shape - flat, or cupped. The wizard works the passes out by itself, un-cupping included."],
      ["Which side", "Side 1 - flatten first face, or Side 2 - flipped, finish to height. Side 2 asks for the Finished height: how thick the slab should be when it is done."],
      ["Slab Flattening - capture the six heights", "Opens the measuring screens: the loop walk around the slab. Help page: The loop walk."],
      ["Build the job", "Makes the flattening job from everything measured so far and loads it, ready to run."],
      ["Flat - build the job", "Skips measuring: a plain surfacing pass over the Width and Length from the first screen."],
      ["Close", "Closes this screen, and stops any jog travel still running."]
    ], keys: "second screen; the slab; zero; wasteboard; which side" },
  { id: "loop-walk", group: "The Dimension Wizard - measuring and flattening a slab", title: "The loop walk - measuring the slab in one trip", screen: "Slab Flattening - Capture The Six Heights (the walk)",
    intro: "The walk takes you once around the slab. At each stop it tells you exactly what to touch and which Set button to press. Four corners and six heights, one trip. There are no edges to set - the size of the slab comes from the points themselves.",
    items: [
      ["The picture", "The drawing shows your slab tipped toward you, the way you stand at the machine, front edge at the bottom. The six height points ride on the drawn surface - if you picked a cupped shape, the drawing is cupped too. A point's place on the drawing never moves: red means 'this is the one you are setting now', green means 'set'."],
      ["The Mini DRO", "It opens by itself for the whole walk, so you can watch the position numbers while you move the cutter."],
      ["What 'touch' means", "For an edge, bring the SIDE of the cutter until it just kisses the edge of the slab - not the middle of the bit. The program knows the bit's width and does the math. For a height, lower the bit until it just touches the top face."],
      ["Corner 1 (front-left): Y1, X1, Z1", "Y1: cutter in front of the slab, the back side of the cutter kissing the front edge - this edge is Y0. X1: cutter left of the slab, the right side of the cutter kissing the left edge. Z1: the bit touching the top of the corner."],
      ["Middle of the left end: Z2", "Slide along the left end to its middle and touch the top face."],
      ["Corner 2 (back-left): Z3, X2, Y2", "Z3 first: touch the top of the corner. Then X2 on the left edge. Then Y2 with the cutter behind the slab, its front side kissing the back edge."],
      ["Corner 3 (back-right): Y3, X3, Z4", "Y3 on the back edge. X3: cutter right of the slab, the left side of the cutter kissing the right edge - this edge is where X = 0 comes from. Z4: touch the top of the corner."],
      ["Middle of the right end: Z5", "Slide along the right end to its middle and touch the top face."],
      ["Corner 4 (front-right): X4, Y4, Z6", "X4 on the right edge, Y4 on the front edge, then Z6 on top of the corner. That is the whole loop."],
      ["The Set buttons", "Each step has one Set button, named for its point - Set Y1, Set X1, and so on. Press it when the cutter is touching. The walk moves on by itself."],
      ["The number boxes", "You can also type a reading into a point's box instead of jogging to it - handy if you wrote the numbers down earlier. Typing records the same point, the same way."],
      ["Safety: every Set turns continuous jog off", "After each Set, continuous jog is switched off, so the machine can never keep travelling on its own while you read the next step. Turn it back on yourself if you want it for the next move."],
      ["Stopping the walk", "You can stop the walk and come back later. Points already set are saved the moment they land - closing the wizard never loses them."]
    ], keys: "measure the slab; walk; set points; corners; how do i measure" },
  { id: "cup-setup", group: "The Dimension Wizard - measuring and flattening a slab", title: "Cup Setup - Measure The Slab", screen: "Cup Setup - Measure The Slab",
    intro: "The older measuring route for a cupped slab: six heights - the two ends of the slab, with a middle height for each end. The wizard works out how cupped the slab is from the six numbers.",
    items: [
      ["First: zero Z off the wasteboard", "Same rule as everywhere in this wizard: heights are measured up from the wasteboard. Set Z zero here does it. I already zeroed off the wasteboard takes your word for it."],
      ["The six rows", "Each row names a point - an end of the slab, or the middle of an end - and shows its height. The arrow marks the point you are on."],
      ["The height boxes", "Every row has a box you can type a height into. That is the crash-recovery door: if anything ever goes wrong mid-measure, you can type the numbers back in instead of measuring again."],
      ["Done", "Saves the six heights and takes you back. Then press Build the job on the wizard's second screen."],
      ["The red NOT SAVED warning", "If a height could not be saved, this screen says so in red. Keep the window open, write the numbers down, and get help - closing the program would lose them."]
    ], keys: "cup setup; cupped slab; six heights; old way" },
  { id: "capture-heights", group: "The Dimension Wizard - measuring and flattening a slab", title: "Capture The Six Heights", screen: "Slab Flattening - Capture The Six Heights",
    intro: "This is the measuring screen the loop walk runs on. It holds the slab's shape, the plan, and the six heights.",
    items: [
      ["Slab profile", "Tell the wizard the slab's shape: No cup - flat profile; Cupped - U (low middle); Cupped - n (high middle). The drawing changes to match, and the passes are planned for that shape."],
      ["The plan", "Under the drawing, the wizard spells out the passes it will make from your six heights - how deep, and where. On a cupped profile it explains the un-cupping passes instead."],
      ["Is this the same slab?", "If all six heights are on record from an earlier measuring session, the wizard asks this before using them. Same slab: they stand, and you go straight to the review. Different slab: the old heights are cleared and you measure fresh."],
      ["Clear all captured points", "Throws away the points measured so far, so you can start the measuring over. The clear is saved, like every change."],
      ["Your points are saved as you go", "Every point is written down the moment it lands. Close the wizard, close the program - the points are still there when you come back, and measuring picks up at the first missing point."]
    ], keys: "capture; six heights; slab profile; cupped; same slab" },
  { id: "two-sided", group: "The Dimension Wizard - measuring and flattening a slab", title: "Flattening both sides - Side 1, flip, Side 2", screen: "Side 1 - Flatten First Face / Side 1 - Then Flip / Side 2 - Final Thickness",
    intro: "A cupped or rough slab is a two-sided job. One side is flattened first, then the slab is flipped, and the second side is flattened against the true face the first side made.",
    items: [
      ["Side 1 - Flatten First Face", "This job flattens the face that is up. It only has to make ONE true, flat face - it does not promise a thickness yet."],
      ["Side 1 - Then Flip", "When Side 1 finishes, this box tells you to flip the slab over, so the flat face sits down on the wasteboard. Now the slab cannot rock, and the second side's heights are honest."],
      ["Side 2 - Final Thickness", "This job flattens the second face down to the Finished height you typed on The Slab screen - the thickness the slab should end at."],
      ["The bit question, again", "If you change the bit between sides, say so when asked: a different bit has a different length, and Z must be zeroed off the wasteboard again. Same bit: the stored zero stands."]
    ], keys: "flip; two sides; side 1; side 2; thickness" },
  { id: "review-dimension", group: "The Dimension Wizard - measuring and flattening a slab", title: "Check your points and choose the finished size", screen: "The review - after the six heights",
    intro: "After the walk, the wizard shows you what it measured and lets you check every number before anything is built. This is also where you can ask for an exact finished size.",
    items: [
      ["The locked outline", "The four corners joined up: the slab's true outline, drawn the way you stand at the machine. If the outline looks wrong, one of the points is wrong."],
      ["The point boxes (X1 to Y4, Z1 to Z6)", "Every measured number sits in its own box. A corner's X and Y share the corner's number: corner 1 is front-left, then around - 2 back-left, 3 back-right, 4 front-right. You can type a correction into any box."],
      ["The dimension boxes (finished width and length)", "Type the exact size you want the finished piece to be. The wizard works out where the piece sits on the slab and stores its 0,0 - anchored at corner 1, so X1, Y1 becomes X0, Y0."],
      ["When the size will not fit", "The wizard says so in plain words - 'Your dimensions will not be sufficient for this piece' - and offers the biggest piece the slab CAN make: 'The best we can make this piece is...' Press Use the best size to take the offer, or change your numbers."],
      ["The stored 0,0 line", "The review states the stored 0,0 in machine numbers. That is the corner every job on this piece will start from."],
      ["Build the job", "Makes the job from the checked points and loads it, ready to run."]
    ], keys: "review; check points; finished size; dimension; counter offer; best we can make" },
  { id: "my-machine", group: "Your machine and your tools", title: "This Is My Machine", screen: "This Is My Machine",
    intro: "Tell the program what your machine is, once. From then on, the Tool Setup and the Tool Sheet speak to THIS machine - its router or spindle, its drive. You find it in the Wizards & Tools menu.",
    items: [
      ["X max travel (inches)", "How far the cutter can travel left to right on YOUR machine."],
      ["Y max travel (inches)", "How far it can travel front to back."],
      ["Max Z height (inches)", "How high the cutter can lift."],
      ["The cyan note", "If the program has already talked to your controller, it fills these in from the controller's own settings and tells you in cyan. Check them, then save."],
      ["Router or spindle", "Pick the cutter motor on your machine from the list. The program knows each one's speeds - on a dial router it answers with a dial number; on a spindle it answers in RPM."],
      ["Adding your own router or spindle", "Pick '+ Add my own router / spindle...' and fill in: Its name; Kind (router or spindle); Lowest RPM; Highest RPM. It joins the list for good."],
      ["Drive type", "What moves your machine: Belt, Lead screw, or Servo. Faster drives are allowed faster feeds, and the Tool Setup uses this."],
      ["Save my machine", "Saves the profile. A green line - 'Saved - your machine is on record.' - tells you it landed, and the box closes itself a moment later. If saving fails, the box stays open and says so in red."],
      ["Cancel", "Closes without saving."]
    ], keys: "my machine; travel; which router; machine profile; set up my machine" },
  { id: "tool-setup", group: "Your machine and your tools", title: "Tool Setup", screen: "Tool Setup",
    intro: "Set up your tool here - bit, wood, and your machine - and the program works out the numbers: the dial setting or RPM, and the feed rate, for that exact combination. You find it in the Wizards & Tools menu.",
    items: [
      ["Bit", "Pick the bit you are setting up. The list holds each bit's size and how many cutting edges (flutes) it has."],
      ["Wood", "Pick the wood you will cut. The program knows how hard each wood is and uses that under the hood - it never asks you for a hardness number."],
      ["Drive", "Belt, Lead screw, or Servo - usually your machine's drive, from This Is My Machine."],
      ["The answer box", "The big box writes out the setup in plain words: the dial setting or RPM, the feed rate, and the numbers for the roughing and finishing passes. It updates the moment you change any pick."],
      ["Chip load (in per tooth)", "How big a bite each cutting edge takes on each turn of the bit. A bigger bite cuts faster but rides rougher; a smaller bite is gentler. The stored value is a good starting point for that bit."],
      ["Speed the bit wants (RPM)", "The turning speed this bit likes to run at. The program answers with the nearest dial setting your router actually has - or the RPM, for a spindle."],
      ["Flutes", "How many cutting edges the bit has. More flutes can feed faster at the same bite per tooth."],
      ["Diameter (mm)", "The bit's cutting width, in millimeters."],
      ["Feed limit for the drive above (in/min)", "The fastest feed this kind of drive is allowed in this program. The answer never goes over it."],
      ["Add a bit", "Type a name and a diameter, press Add bit, and the bit joins your list."],
      ["Add a wood", "Type a name, pick how hard it is - Hard, like oak; Medium, like walnut; Soft, like pine - and press Add wood."],
      ["My wood is not listed here", "Type the wood's name and press Ask for it to be added. That opens the program's request page in your browser with the wood already named. You never need a hardness number - just the name."],
      ["Save the setup data", "Saves any numbers you changed underneath, and remembers this setup for next time."],
      ["Make my tool sheet", "Saves this pick and opens the Tool Sheet: the one-page document with the numbers for your CAM program. Help page: Tool Sheet."],
      ["Close", "Closes the box."]
    ], keys: "where do I set my wood; set my wood; my bit; pick a wood; choose a bit; feed rate; dial setting; which wood; chip load" },
  { id: "tool-sheet", group: "Your machine and your tools", title: "Tool Sheet", screen: "Tool Sheet",
    intro: "The Tool Sheet is a one-page document that says, in plain words, exactly how to set up a job. You find it in the Wizards & Tools menu, and inside Tool Setup ('Make my tool sheet').",
    items: [
      ["The first line", "It opens with the whole answer in one sentence: the machine, the router, the bit, the wood, the dial setting and the feed rate."],
      ["MACHINE", "Your drive type and your router or spindle, from your machine profile."],
      ["TOOL SETUP", "The bit - with its size and flutes - and the wood, by name."],
      ["3D ROUGHING PASS", "The heavy pass that removes most of the wood: the speed (dial setting or RPM), the feed rate, and the depth per pass."],
      ["3D FINISHING PASS", "The light pass that leaves the surface clean: the speed, the feed rate, and the stepover - how far the bit steps over between lines, given as a percent and in inches."],
      ["THE PIECE", "When a slab has been measured and given a finished size: its true measured size (a tapered slab is stated honestly, one end and then the other), the finished size, the stored 0,0, and the finished height."],
      ["Print", "Prints the sheet on clean paper, without the program around it."],
      ["Save", "Saves the sheet as a text file (tool-sheet.txt) you can keep with the job."],
      ["Save DXF", "Saves a drawing of the piece at its true size: the slab's outline and the finished rectangle, with the drawing's origin sitting on the stored 0,0. Aspire, VCarve and Carveco all open DXF files, so the design lands true-sized in your CAM program."],
      ["When Save DXF is greyed out", "The reason is written under the button in plain words: no slab measured yet, measuring unfinished, or the finished size would not fit - with the best size the slab can make named in the reason."]
    ], keys: "tool sheet; numbers for aspire; cam numbers; print my setup; dxf" },
  { id: "job-complete", group: "Running jobs and picking up where you left off", title: "Job complete", screen: "Job complete",
    intro: "This box pops up when a job finishes. It tells you the job is done and how long it really took.",
    items: [
      ["The top line", "Names the file that just finished."],
      ["Total elapsed time", "How long the job took, all of it - every run and every resume added together, crashes included."],
      ["Save for future reference", "Pins this job in the Job Log with its total time, so you can look back later at what it really took. Help page: Job Log and Job Stats."],
      ["Not now", "Closes the box without saving the record."],
      ["The completion message", "Some files carry their own message for the end of the job. When one does, a box shows 'Job completed in...' with the time, and then the file's message."]
    ], keys: "job finished; done; how long did it take; complete" },
  { id: "resume-job", group: "Running jobs and picking up where you left off", title: "Resume interrupted job", screen: "Resume interrupted job",
    intro: "A job stopped - a crash, a power cut, a stop you pressed. This helper picks it up where it left off, in three short steps and one button. Nothing here runs until you press Resume Job.",
    items: [
      ["The top line", "Names the file and where it stopped: stopped at executed line X of Y. Executed lines are the lines the machine really ran."],
      ["Step 1 - Re-home the machine", "After a stop, a reset or a power loss, the controller has lost its position, and the pickup line on its own does not restore it. Press Home the machine now, then tick the box: 'The machine has been homed since the stop'. Resume will not start until this box is ticked."],
      ["Step 2 - Work zeros", "Your work zeros are saved in the controller - do NOT set them again. The one exception: if you changed the tool, set Z zero again only, and leave X and Y exactly as they were. Tick the box to say you understood."],
      ["Step 3 - Pick up from line", "The line to restart from. It starts on the recorded stop line. The job actually restarts 10 lines earlier than the number you leave here, so the cutter re-cuts a short overlap instead of leaving a gap at the seam. Type a lower number to back up further."],
      ["The orange warning", "If you type a line PAST the recorded stop, an orange box warns you: the tool has not cut there yet, and starting there would skip uncut wood. Tick 'I understand - start at my line anyway' only if you mean it."],
      ["Stopping point - check the pickup against the piece", "Shows roughly where the tool was at the pickup line. The button 'Lift Z, move X/Y to this point' lifts the cutter to the file's safe height first, then moves X, then Y - never down - so you can see with your own eyes whether the line matches where the cut stopped."],
      ["Find line from current position", "The resume-by-position way, and the one to trust most: jog, or move the carriage by hand, until the tool sits where the cut visibly stopped on the piece, then press this button. The program finds the line for that spot. A stored line count can be wrong; the mark on the wood cannot."],
      ["Resume Job", "Starts the job again. The cutter re-enters at the last safe lift at or before the pickup line: spindle and feed come back, Z lifts to the safe height, then it moves X, then Y, then Z down - one axis at a time - and cutting continues from there."],
      ["Cancel", "Closes without resuming. The saved position is kept."]
    ], keys: "resume; pick up where; restart a stopped job; interrupted; crashed job; power loss" },
  { id: "resume-warnings", group: "Running jobs and picking up where you left off", title: "The resume warning boxes", screen: "No safe height known / Move to the stopping point? / No recorded stop / No file loaded / Could not prepare the file / Manual resume / Different file",
    intro: "Sometimes resume stops and shows one of these boxes instead. Each one is the program refusing to guess. Here is what each means and what to do.",
    items: [
      ["No safe height known", "The program does not know a height the cutter can lift to without hitting anything, so it will not move sideways. Home the machine, make sure the job's safe height is set, then try again."],
      ["Move to the stopping point?", "The program is asking before it moves the cutter to where the job stopped. Say yes only when the way is clear."],
      ["No recorded stop", "There is no saved stop position for this file. You can still resume by position: jog to where the cut visibly ended and use Find line from current position."],
      ["No file loaded", "Resume needs the job file loaded first. Open the file, then resume."],
      ["Could not prepare the file", "The program could not get the file ready to resume. Check the file opens and runs normally. If it does and this keeps happening, note exactly what the box said and ask for help."],
      ["Manual resume - no recorded stop", "The manual way in: no stop was recorded, so you place the tool yourself where the cut ended, and the program finds the line from there."],
      ["Different file", "The file loaded now is not the file that stopped. Load the file that was running when the job stopped, then resume."]
    ], keys: "resume warning; cannot resume; no recorded stop; different file" },
  { id: "unfinished-job", group: "Running jobs and picking up where you left off", title: "Unfinished job", screen: "Unfinished job",
    intro: "This box appears when the program opens and finds a job that stopped and was never finished. It comes before everything else - even before the Dimension Wizard's own opening.",
    items: [
      ["The job picker", "If more than one job is unfinished, pick which one you mean. The line under it changes to that job's numbers."],
      ["It stopped at line X of Y (Z% done)", "Where that job stopped, and how far through it was."],
      ["Yes - resume this job", "Opens the Resume interrupted job helper for the picked job. Help page: Resume interrupted job."],
      ["Not now", "Puts the question away for this session. The job stays saved and will be offered again next time the program opens."],
      ["Discard job", "Throws the saved position away - after a second box asks 'Discard this job?' and warns 'It will not be offered again.' Discard only when the piece is off the machine or the job is truly dead."]
    ], keys: "resume; unfinished; left over; startup; job from last time" },
  { id: "job-log", group: "Running jobs and picking up where you left off", title: "Job Log and Job Stats", screen: "Job Log / Job Stats",
    intro: "The program's memory of the jobs it has run. You find the Job Log in the Wizards & Tools menu.",
    items: [
      ["Job Log", "The list of jobs the program remembers - including the ones you pinned with Save for future reference on the Job complete box, each with its total time."],
      ["Job Stats", "The numbers about a job: how long it ran, how many lines it had, and how far it got. Useful when a customer asks what a carve really took."]
    ], keys: "job log; history; how long did that job take; past jobs" },
'''

HELP_JS_B = r'''
  { id: "keyboard-shortcuts", group: "Keys, macros and handy tools", title: "Keyboard Shortcuts", screen: "Keyboard Shortcuts",
    intro: "These keys run the machine from your keyboard. You find the panel in the Wizards & Tools menu. Every key can be changed, and the panel explains each one in plain words.",
    items: [
      ["The typing rule", "Stated at the top of the panel, and it is absolute: while you are typing in any box - the console, a wizard field, even this Help search - every key is just typing. No key can jog the machine or start anything while you type."],
      ["Changing a key", "Click the key's box, then press the key you want. You can hold Ctrl, Alt or Shift to make a combination. These boxes are the one place a key press does something else: here, pressing a key assigns it."],
      ["Moving the machine", "The arrow keys jog X and Y. Page Up and Page Down jog Z. Other rows set the jog step, the jog speed, and one-step-at-a-time versus jog-while-held."],
      ["Running the job", "Space runs, pauses and resumes. Esc stops the job now - the stop key is never blocked, connected or not. End unlocks (clears the alarm). Home homes the machine."],
      ["Speed while a job is running", "Q and A turn the feed rate up and down. W and S turn the spindle speed up and down."],
      ["Zero", "Insert sets zero for X, Y and Z together. There are also rows to give X, Y or Z its own zero key - they start unset; give them a key here if you want them. Delete goes back to zero."],
      ["The program", "F opens the Dimension Wizard."],
      ["When a key is already taken", "The panel refuses, in plain words, and names the action that already owns the key. Two actions can never share a key - change the other one first, or pick a different key."],
      ["Put the keys back how they shipped", "One tap puts every key back to the factory map."],
      ["Save and apply", "Saves your map and switches it on. Your keys are remembered across restarts and updates."],
      ["F1, F5 and F6", "Built into the program and cannot be changed: F1 opens the Troubleshooting tab, F5 reloads the screen, F6 jumps to the console typing line."]
    ], keys: "hotkeys; hot keys; keyboard; change a key; shortcut; which key" },
  { id: "macros", group: "Keys, macros and handy tools", title: "Macros - Run, Edit and Delete", screen: "Run Macro / Edit Macro / Delete Macro",
    intro: "A macro is a little recorded set of commands that you run with one press, so a thing you do often takes one tap instead of ten. Macros live on the Macros tab of the Machine Control screen.",
    items: [
      ["The Macros tab", "Every macro has its own button there. A macro can also have its own keyboard key, set in its editor."],
      ["Run Macro", "Pressing a macro's button asks first: Run macro...? Press Run to send it. Press Cancel and nothing is sent, nothing runs. The asking applies to macro keys on the keyboard too - no path skips it."],
      ["Edit Macro", "Change the macro's name, the commands it runs (G-code, or a script), and its keyboard shortcut. A macro can also be set to run by itself when the program starts - those cannot be run from the button."],
      ["Delete Macro", "Removes the macro. The box asks before anything is deleted."]
    ], keys: "macro; recorded commands; one press" },
  { id: "probe", group: "Keys, macros and handy tools", title: "Probing Wizard (XYZ Probe)", screen: "Probing Wizard",
    intro: "Probing finds the edges and the top of your work by touch. The machine moves the bit until it touches a metal plate or probe you placed on the work; the touch tells the program exactly where that surface is, and it sets zero from there.",
    items: [
      ["Automatic", "Lets the program run the probing routine for the corner in one go."],
      ["XYZ Zero", "Finds the corner of the work - X, Y and the top (Z) - in one routine. X Zero, Y Zero and Z Zero each find just the one you pick. Z Touch Plate finds the top with a touch plate."],
      ["Confirm Probe Position", "The Probe button stays off until you confirm the probe is in position - or the bit touches the probe. That is deliberate: probing with the plate in the wrong place would set a wrong zero."],
      ["Probe", "Starts the routine. Keep a hand near the stop button the first time you run any routine."],
      ["Endmill Probe Routine", "Measures the bit's own width, so the program knows the true size of the bit in the spindle."],
      ["Edit Custom Probe", "For your own probe setup: its sizes and offsets, so the routines measure from the right places."],
      ["Probing and the Dimension Wizard", "For slab work you do not need any of this: the Dimension Wizard measures with the bit itself - no probe to own, and no probe to break. The probe still works in this program exactly as it always has. The wizard is simply the better tool for a slab."]
    ], keys: "probe; touch plate; zero with a plate; find the corner; xyz probe" },
  { id: "mobile-jog", group: "Keys, macros and handy tools", title: "Mobile Jog Widget", screen: "Mobile Jog Widget (Jog Widget)",
    intro: "A page that turns your phone into a jog pendant - a hand control you can carry to the machine. You find it in the Wizards & Tools menu.",
    items: [
      ["The link", "The box shows the address to open on your phone (it ends in /jog.html). Your phone must be on the same Wi-Fi as the computer running the program."],
      ["Jogging from the phone", "The phone page has the same jog arrows. Use it standing at the machine, where you can see the cutter."],
      ["Close", "Closes the box. The phone page keeps working while the program is open."]
    ], keys: "phone; jog from my phone; pendant; remote" },
  { id: "calibration", group: "Keys, macros and handy tools", title: "Calibration wizards", screen: "Calibrate X-Axes Steps/mm / Calibrate Y-Axes Steps/mm / Calibrate Z-Axes Steps/mm / Calibrate Servo Pen Up/Down",
    intro: "Calibration teaches the machine to move exactly the distance it is told. You find these wizards in the Wizards & Tools menu; they light up when the machine is connected.",
    items: [
      ["What steps per mm means", "The controller counts in steps - tiny motor moves. Steps per mm is how many steps make the cutter travel exactly one millimeter. If that number is off, every cut comes out the wrong size."],
      ["Calibrate X-Axes / Y-Axes / Z-Axes Steps/mm", "Each wizard tells the machine to move a set distance. You measure how far it really went, with a ruler or calipers, type the real number, and the program works out the corrected setting and saves it."],
      ["Calibrate Servo Pen Up/Down", "For a pen plotter setup: sets how far the servo lifts and lowers the pen."]
    ], keys: "calibrate; steps per mm; wrong size; cuts come out small" },
  { id: "flashing", group: "Keys, macros and handy tools", title: "Firmware Flashing Tool and Prepare USB Flashdrive", screen: "Firmware Flashing Tool / Prepare USB Flashdrive for Interface",
    intro: "Two tools for the controller itself, in the Wizards & Tools menu. Most days you will never open either - they are for setting up or rescuing a controller board.",
    items: [
      ["What firmware is", "The controller board runs its own built-in program, called firmware. It is what turns the job's lines into motor moves."],
      ["Firmware Flashing Tool", "Puts fresh firmware onto the controller over the USB cable. Use it when a board is new, or when its firmware is damaged."],
      ["Prepare USB Flashdrive for Interface", "Makes a USB stick that an OpenBuilds Interface (the little pendant screen) can boot and run from."],
      ["Take care", "Flashing wipes the controller's settings. Back up the Grbl Settings first (help page: Grbl Settings), and do not unplug anything while it runs."]
    ], keys: "firmware; flash; new controller board; usb stick; interface" },
  { id: "grbl-settings", group: "Settings", title: "Grbl Settings", screen: "Grbl Settings",
    intro: "The controller's own settings live on the controller, numbered with a $ - like $130. They say how big the machine is, how fast it may go, and how its switches behave. This tab is the list of them.",
    items: [
      ["The table", "One row per setting: its number, what it does, and its value. Click a value to change it."],
      ["Save to Firmware", "Writes your changed values onto the controller, where they stay even with the power off. A Saving Grbl Settings box shows the write happening, one setting at a time. Help page: Saving Grbl Settings."],
      ["Backup", "Saves the whole list to a file on the computer, so a controller swap or a mistake can be undone by loading the backup back."],
      ["Take care", "Change one thing at a time, and run the machine gently after. A wrong travel or speed number can crash the machine."]
    ], keys: "grbl settings; dollar settings; $; controller settings; backup settings" },
  { id: "fluidnc-settings", group: "Settings", title: "FluidNC Settings", screen: "FluidNC Settings",
    intro: "A settings tab for a different kind of controller.",
    items: [
      ["Who this tab is for", "Controllers that run FluidNC - a different controller program from GRBL. If your machine is a GRBL machine (the shop's X-Carve is), this tab is not yours and stays unused."],
      ["The config editor", "Shows the controller's whole setup as one text file (called YAML). Every setting is a line you can read and edit."],
      ["Take care", "One wrong line can stop a FluidNC controller from starting. Change only what you understand, and keep a copy of the file first."]
    ], keys: "fluidnc; yaml; config file" },
  { id: "saving-settings", group: "Settings", title: "Saving Grbl Settings", screen: "Saving Grbl Settings",
    intro: "This box appears while the Grbl Settings tab writes your changes onto the controller.",
    items: [
      ["Parameter / New Value", "The list fills in as it goes: each setting's number, and the value being written."],
      ["please wait...", "Saving takes a few seconds. Do not unplug the controller, close the program, or switch the machine off while this box is up - a half-written setting is worse than a wrong one. The box closes itself when the write is done."]
    ], keys: "saving; please wait; writing settings" },
  { id: "troubleshooting", group: "When something goes wrong", title: "Troubleshooting", screen: "Troubleshooting",
    intro: "The tab for when the program or the machine misbehaves. It holds the screen-performance switches, the emergency buttons, and - at the bottom of this page - the two lessons that fix most connection trouble.",
    items: [
      ["How you get here", "The Troubleshooting tab on the ribbon. The F1 key also brings you here - it has always been this program's F1."],
      ["Application Diagnostics", "Switches that turn heavy parts of the screen off, for slower computers. Each one is named for what it turns off: Disable 3D Viewer System; Disable 3D Viewer Interactions; Disable 3D Viewer Skybox/Fog; Disable 3D Viewer GCODE Preview; Disable Serial Log; Disable DRO/Status Updates. If the screen feels sluggish, turning the 3D viewer pieces off is the fix."],
      ["Show GPU Information", "Shows what graphics chip the computer has and whether the program is using it - the first thing to check when the 3D viewer will not draw."],
      ["Unlock Alarm", "In the E-Stop group: clears the controller's alarm so the machine can move again. Same as the End key."],
      ["Abort", "In the E-Stop group: stops everything now. Same as the Esc stop key."],
      ["If the machine will not connect: the COM port lesson", "On USB, the controller shows up as a COM port. Pick the port that appears when you plug the controller in. If no new port appears, unplug the USB cable, count to five, and plug it back in. Try a different cable and a different USB socket before you blame the controller."],
      ["If the connection drops mid-job: the power lesson", "Windows can put a USB device to sleep to save power, and a sleeping controller drops the connection - sometimes mid-job. In Device Manager, find the controller's COM port and its USB hub, and turn off 'allow the computer to turn off this device to save power'. A powered USB hub between the computer and the controller also helps."],
      ["If it still will not behave", "Note exactly what the screen said - an alarm number, an error line - and send it through the Feedback button. Exact words find fixes; 'it broke' cannot."]
    ], keys: "will not connect; connection drops; com port; slow screen; f1; diagnostics; usb sleeps" },
  { id: "grbl-alarm-error", group: "When something goes wrong", title: "Grbl Alarm and Grbl Error", screen: "Grbl Alarm: / Grbl Error:",
    intro: "Two boxes the controller itself asks the program to show you. Both mean the machine has stopped, and both tell you why, in the controller's own words.",
    items: [
      ["Grbl Alarm:", "The controller stopped on purpose, to protect the machine or the work - most often because the cutter reached a limit switch, or the machine was pushed past where it may go. The words after ALARM: say which one it was, with a number."],
      ["Clear Alarm", "Clears the alarm so the machine can move. Then home the machine - after an alarm, the controller does not trust its own position, and neither should you."],
      ["Grbl Error:", "The controller was sent a line it could not understand, and it is showing you the line and the reason. OK clears the box, and the alarm state with it."],
      ["If it keeps happening", "Write down the number after ALARM: or error:. The same number every time is a clue, not bad luck - send it through Feedback."]
    ], keys: "alarm; error; machine stopped; limit switch; what does alarm mean" },
  { id: "g53-tip", group: "When something goes wrong", title: "Job uses Machine Coordinates", screen: "Job uses Machine Coordinates:",
    intro: "A warning box that can appear when you load a job file. It is a tip, not an error - nothing is wrong with the file.",
    items: [
      ["What the box is saying", "The file you just loaded contains G53 moves. G53 means 'use the machine's own coordinates' - measured from the home corner - instead of your work zero."],
      ["Why homing matters", "Machine coordinates only mean something after the machine has homed. If it has not homed this session, those moves could go somewhere you do not expect. Home the machine, then run the job."],
      ["Close", "Closes the tip."]
    ], keys: "g53; machine coordinates; warning when i load a file" },
  { id: "network-scan", group: "When something goes wrong", title: "Network Scan", screen: "Network Scan",
    intro: "For finding a controller that is on your Wi-Fi or network cable instead of USB - like an OpenBuilds Interface. You find it in the Machine Connection area of the main screen.",
    items: [
      ["The three number boxes", "The first three parts of your network's address - for most home networks, 192.168.1. The scan looks at every address after it, from .1 to .254."],
      ["Start Scan", "Runs the scan and jumps you to the console, where the results print as they are found. When your controller answers, pick it from the connection list."],
      ["Cancel", "Closes without scanning."]
    ], keys: "network scan; find controller; wifi controller; interface" },
  { id: "updater", group: "Updates, support and feedback", title: "Check for Updates and the Update window", screen: "SBL Mission Control Update",
    intro: "How this program updates itself. An update only ever installs when you say so - and never while a job is running.",
    items: [
      ["Check for Updates", "The ribbon button asks whether a newer SBL Mission Control exists. Nothing downloads or installs until you say so."],
      ["The Update window", "Titled SBL Mission Control Update. WHAT'S NEW lists what the new version changes, in plain words. The log underneath shows the work as it happens; Hide Log folds it away."],
      ["Install Update", "Downloads the new version and installs it, keeping a backup of the one you have, so a bad update can be undone."],
      ["Restart Now", "Closes the program and opens the new version. Finish any measuring first - reopening is quick, but the wizard's unsaved numbers are yours to keep."],
      ["The green Update Ready button", "Appears on the ribbon when an update has downloaded and is waiting. Press it to go back to the Update window."],
      ["Cancel and Close", "Put the update away. It will still be there next time you check."]
    ], keys: "update; new version; upgrade; check for updates" },
  { id: "download-update", group: "Updates, support and feedback", title: "Download Update", screen: "Download Update",
    intro: "The older update box that came with the base program. It is still in the program, so it gets its page.",
    items: [
      ["What it is", "If an update is announced the old way, this box opens by itself - but only when no job is running."],
      ["The version at the top", "The new version's number, so you can see what is being offered before anything happens."],
      ["The progress percent", "While the download runs, this counts up in percent. Let it finish."],
      ["On this build", "SBL Mission Control's own updater does the installing now. Help page: Check for Updates and the Update window."]
    ], keys: "download update; old update box; percent" },
  { id: "coffee-feedback", group: "Updates, support and feedback", title: "Buy Me a Coffee and Feedback", screen: "Enjoying SBL Mission Control? / Feedback",
    intro: "Two ribbon buttons about the program itself, not the machine.",
    items: [
      ["Enjoying SBL Mission Control?", "The coffee box. Buy Me a Coffee opens the program's coffee page in your browser - a small thank-you that goes back into the workshop. No thanks closes the box, no hard feelings."],
      ["Feedback", "The ribbon button beside Help. It opens the program's issues page in your browser - the place for bug reports, and where wood requests from Tool Setup land. Say what you pressed, what you expected, and what happened instead."],
      ["SBL Designs", "The ribbon button that opens sbldesigns.art, the shop's website."]
    ], keys: "coffee; feedback; report a bug; website" }
];
var SBL_HELP_STOPWORDS = { where: 1, what: 1, how: 1, do: 1, does: 1, i: 1, my: 1, the: 1, a: 1, an: 1, is: 1, it: 1, to: 1, in: 1, on: 1, for: 1, me: 1, and: 1, or: 1, of: 1, can: 1, you: 1, your: 1, when: 1, why: 1, are: 1, was: 1, with: 1, from: 1, this: 1, that: 1, not: 1, no: 1, "do i": 1 };
function sblHelpEntryById(id) {
  for (var i = 0; i < SBL_HELP_ENTRIES.length; i++) {
    if (SBL_HELP_ENTRIES[i].id === id) { return SBL_HELP_ENTRIES[i]; }
  }
  return null;
}
function sblHelpTextOf(entry) {
  var t = entry.title + " " + entry.screen + " " + entry.intro + " " + (entry.keys || "");
  for (var i = 0; i < entry.items.length; i++) {
    t += " " + entry.items[i][0] + " " + entry.items[i][1];
  }
  return t.toLowerCase();
}
function sblHelpSearchEntries(query) {
  // Plain search: the everyday words (where, how, my...)
  // do not count; the words that carry the question do.
  // An entry scores for every question word it answers,
  // double for a word in its title or screen name, and
  // a big bonus when the whole question is one of the
  // phrases the entry was written to answer. Best first;
  // ties keep the contents order.
  var q = String(query || "").toLowerCase().replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  if (!q) { return SBL_HELP_ENTRIES.slice(); }
  var raw = q.split(/[^a-z0-9$]+/);
  var terms = [];
  for (var i = 0; i < raw.length; i++) {
    var w = raw[i];
    if (w.length >= 2 && !SBL_HELP_STOPWORDS[w] && terms.indexOf(w) < 0) { terms.push(w); }
  }
  if (!terms.length) { return []; }
  var scored = [];
  for (var e = 0; e < SBL_HELP_ENTRIES.length; e++) {
    var entry = SBL_HELP_ENTRIES[e];
    var text = sblHelpTextOf(entry);
    var head = (entry.title + " " + entry.screen).toLowerCase();
    var score = 0;
    for (var t = 0; t < terms.length; t++) {
      if (text.indexOf(terms[t]) >= 0) { score += 1; }
      if (head.indexOf(terms[t]) >= 0) { score += 2; }
    }
    if ((entry.keys || "").toLowerCase().indexOf(q) >= 0) { score += 10; }
    if (score > 0) { scored.push({ entry: entry, score: score, at: e }); }
  }
  scored.sort(function(a, b) { return (b.score - a.score) || (a.at - b.at); });
  var out = [];
  for (var s = 0; s < scored.length; s++) { out.push(scored[s].entry); }
  return out;
}
function sblHelpEntryHtml(entry) {
  // The page PRESENTS the dialog: its own title on a
  // plate at the top, then everything in it, in order,
  // each part named by the words on the screen itself.
  var h = "<p><button class='button small' onclick='sblHelpBack()'>&lt; All help pages</button></p>";
  h += "<div style='border:1px solid #666; padding:8px 10px; margin-bottom:10px;'><span class='text-small fg-gray'>THE SCREEN THIS PAGE IS ABOUT</span><br><b style='font-size:1.15em;'>" + entry.screen + "</b></div>";
  h += "<p>" + entry.intro + "</p>";
  for (var i = 0; i < entry.items.length; i++) {
    h += "<p><b>" + entry.items[i][0] + "</b> - " + entry.items[i][1] + "</p>";
  }
  h += "<p><button class='button small' onclick='sblHelpBack()'>&lt; All help pages</button></p>";
  return h;
}
function sblHelpListHtml(list, query) {
  var h = "";
  var qi = 0;
  if (query) {
    h += "<p class='text-small'>Pages that answer <b>" + query + "</b>:</p>";
    if (!list.length) {
      h += "<p>Nothing in Help matches that yet. Try one plainer word - like wood, resume, alarm, or update.</p>";
    }
  }
  for (var g = 0; g < SBL_HELP_GROUPS.length; g++) {
    var inGroup = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].group === SBL_HELP_GROUPS[g]) { inGroup.push(list[i]); }
    }
    if (!inGroup.length) { continue; }
    h += "<p style='margin-top:10px;'><b>" + SBL_HELP_GROUPS[g] + "</b></p>";
    for (var j = 0; j < inGroup.length; j++) {
      h += "<p style='margin:2px 0;'><button class='button small' style='text-align:left;' onclick='sblHelpShow(\"" + inGroup[j].id + "\")'>" + inGroup[j].title + "</button></p>";
      qi++;
    }
  }
  return h;
}
function sblHelpOpen(id) {
  var entry = id ? sblHelpEntryById(id) : null;
  var html = "<p>Type what you are looking for in plain words - like <i>wood</i>, <i>resume</i>, or <i>alarm</i> - and the matching pages line up below. Or just pick a page from the list.</p>" +
    "<input type='text' id='sblHelpSearchInput' placeholder='Search help...' oninput='sblHelpSearch()' style='width:100%;'>" +
    "<div id='sblHelpBody' style='max-height:62vh; overflow-y:auto; padding-right:6px; margin-top:8px;'>" +
    (entry ? sblHelpEntryHtml(entry) : sblHelpListHtml(SBL_HELP_ENTRIES, "")) +
    "</div>";
  Metro.dialog.create({ title: "<i class='fas fa-question-circle'></i> Help - SBL Mission Control", content: html, toTop: true, width: 680, clsDialog: "dark" });
}
function sblHelpShow(id) {
  var el = document.getElementById("sblHelpBody");
  var entry = sblHelpEntryById(id);
  if (el && entry) { el.innerHTML = sblHelpEntryHtml(entry); el.scrollTop = 0; }
}
function sblHelpBack() {
  var el = document.getElementById("sblHelpBody");
  if (el) { el.innerHTML = sblHelpListHtml(SBL_HELP_ENTRIES, ""); el.scrollTop = 0; }
}
function sblHelpSearch() {
  // The search box is an ordinary text input: the
  // v3.5.2 typing guard stands in front of it, so a
  // letter typed here is TEXT -- it can never jog the
  // machine or fire a shortcut.
  var inp = document.getElementById("sblHelpSearchInput");
  var el = document.getElementById("sblHelpBody");
  if (!inp || !el) { return; }
  el.innerHTML = sblHelpListHtml(sblHelpSearchEntries(inp.value), inp.value);
}
// --- SBL Built-in Help (main-v45, v3.5.3, Dec 13 2026) END -----
'''

# ================= main-v44.js -> main-v45.js =================
main = rd("src/main-v44.js")
main = rep(main, r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.2";""",
r"""var SBL_BUILD_LABEL = "SBL Mission Control v3.5.3";""", 1, "build label v3.5.3")
main = main + HELP_JS_A + HELP_JS_B
wr("src/main-v45.js", main)
print("WROTE src/main-v45.js", len(main))

# ================= app-index-v60.html -> app-index-v61.html =================
html = rd("app-index-v60.html")
html = rep(html, r"""SBL Mission Control build v3.5.2""",
r"""SBL Mission Control build v3.5.3""", 1, "html: logo title stamp")
html = rep(html, r""">SBL Mission Control v3.5.2</span>""",
r""">SBL Mission Control v3.5.3</span>""", 1, "html: window title stamp")
# THE HELP BUTTON (Dennis, ~16:35-16:37 EST): Help
# gets its own unmistakable spot on the ribbon --
# a big labeled Help button right beside Feedback,
# opening sblHelpOpen() in main.js. F1 is NOT
# touched: it lands on the Troubleshooting tab, as
# it always has, and the v3.5.2 shortcuts panel
# already tells the operator F1/F5/F6 are built-in.
html = rep(html, r"""                <button class="ribbon-button" onclick="socket.emit('sblfeedback', true);">
                  <span class="icon">
                    <i class="fas fa-comment-dots"></i>
                  </span>
                  <span class="caption">Feedback</span>
                </button>
""",
r"""                <button class="ribbon-button" onclick="socket.emit('sblfeedback', true);">
                  <span class="icon">
                    <i class="fas fa-comment-dots"></i>
                  </span>
                  <span class="caption">Feedback</span>
                </button>

                <!-- SBL v3.5.3 (Dec 13 2026): Help gets its
                     own button (Dennis, ~16:35-16:37 EST:
                     Help "needs to be very thorough",
                     searchable, and dialog-by-dialog, in
                     words a 12-year-old could follow) -- a
                     big labeled Help button on the ribbon
                     beside Feedback, opening sblHelpOpen()
                     in main.js. F1 stays on the
                     Troubleshooting tab, as it always has. -->
                <button class="ribbon-button" onclick="sblHelpOpen();">
                  <span class="icon">
                    <i class="fas fa-question-circle"></i>
                  </span>
                  <span class="caption">Help</span>
                </button>
""", 1, "html: Help ribbon button beside Feedback")
wr("app-index-v61.html", html)
print("WROTE app-index-v61.html", len(html))

# ================= package-v3.5.2.json -> package-v3.5.3.json =================
pkg = rd("src/package-v3.5.2.json")
pkg = rep(pkg, r"""  "version": "3.5.2",""",
r"""  "version": "3.5.3",""", 1, "package version 3.5.3")
wr("src/package-v3.5.3.json", pkg)
print("WROTE src/package-v3.5.3.json", len(pkg))
