# Towing Simulator

A Windows program for towing with VB Florø and the four other boats: free play, "what if" and training.

**Status:** 26 December 2026. All five boats can be driven. Tow wire, tug alone, approach to a barge, under tow in waves, Larvik with a container feeder, exercises and free mode are in place, and run in one Windows program.

## In this repository
- `app/index.html` – look at the tug (open it in a browser, works without internet)
- `app/tug.js` – the tug, built from numbers. The top of the file says what is measured, read from photos and guessed
- `app/fleet3d.js` – Kinn, Sløvåg, Årdal, Norwegian Falcon and a Voith test boat, built the same way
- `app/view.js` – the viewer: look at all five boats
- `shell/` – the Windows program. `app/version.json` holds the version. To send out an update: change the number and the notes there, run `node tools/pack.js`, and push. The program finds it in `updates/`
- `lab/index.html` – test bench 1: the tow wire (open in a browser)
- `lab/physics_core.js` – sea and wire physics. Run `node lab/known_answers.js` after every change
- `lab/tug.html` – test bench 2: drive the tug alone. `app/tug_physics.js` is how she moves. Run `node lab/tug_answers.js` after every change
- `app/wash.js` – the wash from thrusters as water on its way. Run `node lab/wash_answers.js` after every change
- `lab/hull_answers.js` – the hull in strips against tugs that have been measured (tank model, sea trials). Run it after every change to a tug
- `lab/fleet_answers.js` – the five boats are five different animals, and only because of where thrusters, line and skeg sit. Run it after every change to a tug
- `app/gamepad.js` – game controller as the two handles. Run `node lab/gamepad_answers.js` after every change
- `lab/approach.html` – test bench 3: come in stern first to a drifting barge and take her bridle. `app/barge_physics.js` is the barge, wash, lee and contact. Run `node lab/approach_answers.js` and `node lab/approach_helmsman.js` after every change
- `lab/tow.html` – test bench 4: the barge under tow. `app/tow_physics.js` is the wire in 3D, the bridle and the tow. Run `node lab/tow_answers.js` after every change
- `app/water.js` – the water a moving ship pushes and sucks, and what it does to a tug. `app/water_view.js` draws it. Run `node lab/water_answers.js` after every change
- `app/helm.js` – what the pilot has in front of him
- `app/radio.js` – the orders in words, and the tugs repeating them
- `app/rope.js` – the floating forward line, its shape on the water and whether a propeller takes it
- `app/letgo.js` – the exercise "Let go under way". Checked by `node lab/drill_answers.js`
- `app/drill.js` – the exercises beside her, past the shoulder and past the quarter. Run `node lab/drill_answers.js` after every change
- `app/free.js` – free mode, `app/force_view.js` – the arrows and the point she turns about. Run `node lab/free_answers.js` after every change
- `app/float.js` – what waves do to a vessel. Run `node lab/sea_answers.js` after every change
- `app/share.js`, `app/two.js`, `shell/net.js` – two people on two computers. Run `node lab/share_answers.js` and `node shell/net_test.js` after every change
- `app/surfaces.js` – plating, ribs, concrete and rock as small drawn pictures
- `app/world_view.js` – sky, light, water, wash and wake for every page
- `lab/harbour.html` – test bench 5: a container feeder in and out of Larvik with one or two tugs. `app/ship_physics.js` is the ship, the harbour, the tugs that follow orders and the pilot. `app/larvik.js` is the harbour, traced from Kartverket's map (© Kartverket, CC BY 4.0). Run `node lab/harbour_answers.js` after every change
- `docs/PLAN.md` – the plan
- `app/three.js` – the 3D library (three.js, MIT licence)

## Rules
- This repository is public. No photos, drawings, certificates or details of real tows in it.
- Every number is marked as measured, read from photos or guessed.
- The simulator is not a towing calculation and does not replace the vessel's own procedures.
