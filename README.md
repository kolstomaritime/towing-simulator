# Towing Simulator

A Windows program for towing with VB Florø: free play, "what if" and training.

**Status:** started 24 December 2026. The 3D model of the tug is in place. No physics yet.

## In this repository
- `app/index.html` – look at the tug (open it in a browser, works without internet)
- `app/tug.js` – the tug, built from numbers. The top of the file says what is measured, read from photos and guessed
- `app/view.js` – the viewer
- `app/three.js` – the 3D library (three.js, MIT licence)

## Plan
1. The tug in 3D
2. Forces: thrusters, hull, wire and bridle, tow, waves, wind
3. Free play, as a Windows program with updates from this repository
4. "What if": the same tow twice, with one thing changed
5. Training: set tasks with a review afterwards

## Rules
- This repository is public. No photos, drawings, certificates or details of real tows in it.
- Every number is marked as measured, read from photos or guessed.
- The simulator is not a towing calculation and does not replace the vessel's own procedures.
