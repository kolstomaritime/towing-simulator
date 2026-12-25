# Plan for the Towing Simulator

Agreed 24 December 2026. Three uses: training new officers, trying out "what if", and fun.

## Three ways to run the tug
1. **Free:** no wire. Run her, hold position, approach a vessel, lie close, back away.
2. **Connecting:** line passed, bridle picked up, wire streamed.
3. **Connected:** towing.

The tug must behave the same way in all three. The wire is something that can be connected, never a part of the tug.

## Test benches first
Small simulators that test one thing each. When something is wrong in the big one, they show where.

| Bench | Tests | Pass mark |
|---|---|---|
| 1. Wire (done, `lab/`) | Hang, stretch, water holding the wire, slack and snatch | `known_answers.js` passes |
| 2. Tug alone | Floats, rolls, runs, stops, turns on the spot, steps sideways, heels when pulled sideways | Speed and bollard pull as the spec sheet, mirror test, heeling against the IMO formulas. Kristian's judgement |
| 3. Approach | Suction and pressure close to another hull, wash, lee | Forces grow with speed squared and shrink with distance, right direction along the hull, against published tests. Kristian's judgement |
| 4. Tow alone | Barge resistance and sheering, with and without skegs | Longer wire gives less sheer, skegs nearly remove it |

**Bench 3, first version (24 December 2026):** drifting barge, wash on the barge, lee, contact, light wire and bridle to the shark jaw. Kristian on how the tug alone moves: feels right, sluggish and hard to manoeuvre finely, as in real life. Still missing: suction and pressure close to the hull. Guessed: share of wash that pushes the barge, amount of lee, how far the wire can be passed (14 m), tugger speed, light wire parting at 15 t.

**Bench 4, first version (24 December 2026):** barge on wire and bridle behind VB Florø, sheering by itself. Forces on the barge are measured ones for a barge of nearly the same shape (Fitriadhy, Yasukawa & Koh 2013). Without skegs she turns 50 degrees (paper 51), with two skegs she is steady (paper: steady). Another barge (Lee & Lee 2016) went 28 degrees out on one line and 20 with a bridle: ours 27 and 21. **Does not match well:** twice the line gave 46 % less there, ours 25 % less. No waves, no wash on the barge, no current yet.

**Kristian on bench 4:** the barge swings as a troublesome barge should. VB Florø would zigzag more, because the pull to the side comes faster than the autopilot reacts. Autopilot made slower: she now wanders about 7 degrees each way with 200 m of wire (2.5 before).

**For the Windows program (Kristian, 24 December 2026):**
- *Other tugs to train on.* Each tug is a data file with a source for every number, plus colours and a hull shape made from its measures. Conventional tugs with rudders need their own steering, so azimuth tugs come first.
- *Several players, one tug each.* One computer runs the whole world, and the others send their handles and get positions back. First on the same network, then over a private network such as Tailscale. A tug nobody steers can hold her course or lie still.
- What this asks of the world from the start: any number of tugs, barges and wires, every wire goes from any point to any other, and no part of the code may think there is only one tug.

**First job with several tugs (Kristian, 24 December 2026): a container feeder in and out of Larvik.** Two tugs on her starboard side, one just aft of the bow and one aft just under the wheelhouse, or one tug when her own bow thruster works. She lies with her port side to the container quay, just inside the breakwater. Bench 5, first version, does this with a computer pilot: arrival with a swing, last stretch, leaving.
- *Known:* 161.26 x 25 m, Lpp 150.95, light ship 8198 t, 35.3 t per cm, fixed propeller, 800 kW bow thruster (ship lists). Quay 305 m, 9.5 m deep (port, Coastal Administration). Over 150 m: two tugs, one of them at least 30 t and tractor or the same, unless the pilot finds the thruster good enough (Coastal Administration document 641-4, 2022).
- *Guessed, to ask about:* which way she is swung, where the tugs meet her and with which line, how long lines, how fast she comes in, typical orders, engine and rudder response, how much wash takes from a pull.
- *Missing:* pressure and suction along the hull, underway with tugs alongside at speed, current from the river, waves, mooring lines, a second player.

**How the job is really done (Kristian, 24 December 2026), now in bench 5:** tugs make fast at 4 to 7 knots, normally before the breakwater, but she can go in and stop if needed. She is turned to port and goes stern first in at an angle. The tugs lie in push/pull with the line tight in to the hull and act as thrusters. Everything except towing is worked over the bow, and line length varies. Orders depend on the pilot: often the clock, with her bow at 12 and stern at 6, and power in tonnes. She has a large Becker rudder and steers well with some speed on. *Not made yet:* the stern tug that keeps out and drags her astern, and going in and stopping before making fast.

**Push and suck (24 December 2026):** asked for by Kristian, because new officers cannot see it. Calculated live from about 600 panels on the hull, shown in colour, and felt by the tug. Research: "Ship hydrodynamics close to a tug". Checked against a full calculation of both hulls (typical miss 4 kN and 80 kNm) and tank tests by Fonfach (1.6 t against 1.4 t at 9.5 m, but 3.9 t against 7.4 t at 1 m). *Disputed:* the sudden turn near the stem. It is a choice in the menu, off at first. *Weak:* closer than 1 m, by the propeller, very little water under her. A sensible lesson: guess, drive without colour, see it with colour, drive again without.

**Near the stem (Kristian, 24 December 2026):** the water does not suddenly turn the tug in. She has been steered against the push, passes it without noticing, and what she was steered with swings her in across the bow. Steering clear with a stern drive then puts the stern in. The other way out is full power across. *Tried in our calculation* (`lab/bow_runs.js`, sudden turn off, 6 knots, balanced 15 to 30 m aft of the stem, a little more power, steering untouched): she swings in and touches after about a minute, although the water pushes her bow out all the time. With no steering against the push she goes out instead. At 12 degrees in, steering away puts the stern into the side, while full ahead and full astern both clear by about 3 m. *Not settled by this:* old model tests and MARIN's calculation, which report a turning force inwards. The menu choice stays, off at first. That run used a slimmer bow than the simulator's ship. With the simulator's fuller hull, full astern at 12 degrees touches her side at 6 knots, and clears when done earlier.

**Exercises "Past her shoulder" and "Past her quarter" (24 December 2026), made in `app/drill.js`:** she keeps course and speed, and the tug starts exactly balanced beside her. Bow: go ahead to a white square. Stern: drop astern to one. Afterwards the way you went is drawn beside her, and the four shown runs (steering left as it was, hard away, full ahead, full astern) can be compared, with an early (4 degrees swung) or late (8 degrees) reaction. In even water at 5 and 6 knots hard away puts the stern in at both ends. In uneven water it did so in 5 of 8 runs at each, and full astern cleared in 31 of 32. At the bow both full ahead and full astern clear when early, at the stern only full astern. The stern is the weaker calculation: no propeller and no wake.

**Coming alongside (Kristian, 24 December 2026):** the number one mistake among the new officers he has trained is coming in at too much angle, thinking they must get close and then steer away. His way: keep the bow as much in the same direction as the ship as he can. Feed in some steering towards her, and the second the bow starts heading in, steer away. An ASD does not lose all her momentum at once when she steers away, so done quickly enough she sidesteps. *Made as the exercise "Come alongside"*, forward and aft, with both ways shown. *Tried at 4 to 7 knots from 30 m off:* his way brings her alongside in about 2 to 3 minutes with the bow at most 6 degrees in and 0.2 to 0.4 m/s sideways. Coming in at 20 degrees and steering hard away 10 m off puts the stern into her side every time.

**Never still, and never only one way (Kristian, 24 December 2026):** there is no handle position that holds a tug static under way, it does not happen. And with an ASD there is a saying that every manoeuvre can be done in at least three ways. *What this changed:* the simulator held her still with the handles untouched, which was wrong. The water beside a moving ship is now uneven (`stir` in `app/ship_physics.js`, two slow random movements, sizes guessed), and in the exercises the ship wanders a little in course and speed. With the handles left alone at 5 knots she is out of place in 13 to 55 seconds. Every run is different; a stored seed repeats one. Exercises judge the result, not the method. New: "Stay alongside", and a second shown way of coming in, thrusters against each other. The third way is his:

**Letting go under way (Kristian, 25 December 2026), `app/letgo.js` and `LET` in `app/ship_physics.js`:** when she is pulled out she wants headway at once to get steering speed, so the tugs pull out and go sideways to keep pace. At 3 knots sideways VB Florø uses almost all her power (our calculation agrees: 70 % on the handles with the bow thruster, and she cannot hold 3.5). Letting go is not a button. The deckhand cannot get the eye off the bollard unless the line is slack, and it must stay slack until the tug has it back, or people are hurt or killed. Paying out while going sideways at 3 knots loses control of the tug, so he comes round quickly to her heading, comes in, and heaves in gently while they pay out by hand on a long thin messenger. The shorter the line, the harder. The deckhands take a round or two of the messenger on the bollard, so it goes out fast and he can heave at once, and the forward winch is a high speed one. The forward line is Dyneema (Spectra): very strong, light, and it floats. Too much of it in the water is what they fear: in a propeller it means some weeks in dry dock. `app/rope.js` lets the slack lie on the water, trail aft along the tug and go into a propeller that turns. Guessed, ask him: the slack the deckhand wants (1.5 m), how long he waits (4 s) and needs (12 s), the messenger (45 m, up to 3 m/s), the winch (1 m/s, and 0.4 with more than 5 t on it), how near the propeller takes the line (2.5 m), and how fast she gathers way (0.025 m/s2). Left out: the ship's own propeller, and how the line stretches.

**Line by your propeller (Kristian, 25 December 2026), `app/letgo.js`:** washing the line away or stopping the suction is a split second decision. He weighs loss of speed, heading and control against what he gets for it: do the thrusters stand so that there is time to turn them, what comes behind, another tug? His main tool on the bridge is SITAWARE, situational awareness. So the exercise begins in the middle of it, the thrusters stand differently each time, a tug can lie behind, and it tells what the way out cost instead of what was right. The wash is worked out with the usual jet formula for scour at quays; how far out a thruster takes a line, and from which side, is a guess. Tugs can now run into each other, and wash each other away. He usually has more than 25 m out, it depends: 25, 40 or 60 m can be chosen. Too much angle, in his words: any angle you cannot recover from when the pull takes you.

**Scissoring (Kristian, 25 December 2026):** the aggressive way. Both thrusters at 75 % running against each other, and keep scissoring them. To go more to port, run port a bit more than 90 degrees, so a bit to the aft. Keep doing it until you are in. With high thrust at all times the only bottleneck is the turning time of the thrusters. High power gives quick response, but the fuckups come faster too. He does not claim that these three are all the ways there are. *Calculated, tug alone at 5 knots, the same 30 degrees on both handles:* with 14 % power she has turned 2 degrees after 5 seconds and 10 after ten, with 75 % 5 and 20. The same order held by mistake for 3 seconds gives 5 and 10 degrees. *Coming alongside aft with both handles held 30 degrees too far at 10 m:* at 5 knots 5 seconds of it touched in 4 of 8 runs, 3 or 4 seconds in none. At 6 knots 3 seconds touched in 4 of 8, 5 seconds in all 8.

**The suck aft, three versions:** A is the plain calculation, B and C draw the tug's after end in as well, C more than B. The sizes have no source. He chooses by feel, without being told which is which.

**Suction aft (Kristian, 24 December 2026):** the whole tug is sucked in, but the bow comes first and is sucked first. Same picture as the report. The calculation agrees along the side, but with the tug's stern level with the ship's stern it pushes the tug's stern out. Tried letting the water close less neatly behind her (a simple wake): it made both the pull and the push weaker, and did not turn the push into suck. Left as it is until he has felt it.

**Purple water (Kristian, 24 December 2026):** all water that pushes or sucks is purple, deeper where it is stronger, with + and −. One button (C key, Share on the controller) turns it off, to show that nobody sees it in real life. Orange and blue is still a choice.

**Free mode (asked for by Kristian, 25 December 2026):** a container feeder or a barge, in open water or inside Larvik. Make fast where you like within 20 m, over the bow or the stern, and push and pull at any angle. Arrows show each push and pull in tonnes, and a red post shows the point she turns about. Her engine, rudder and thruster can be set. The barge has no push and suck.

**Waves (asked for by Kristian, 25 December 2026), `app/float.js`:** he sets height, time between waves and direction himself. Tug and barge heave, pitch and roll, the water carries them back and forth, and the wire ends move with them. How she heaves and pitches is held against a published formula (Jensen and others 2004). In head seas a short wire jerks far harder than a long one: with 2.5 m waves every 8 seconds and 40 % power, our calculation gives 52 t at the most with 150 m of wire, going slack in between, and about 20 t with 500 m. *Guessed:* the wire's stretch, how fast rolling dies out, how hard the waves push the barge along, and the tug's weight and stability. Since 0.13.0 also in free mode in open water, where the ship lifts and rolls but is not carried along. The tow wire turns orange over 85 t and red over 170 t, about what an ordinary 52 mm wire holds, until the certificate says otherwise. *Missing:* water on deck, wind that makes waves, a wire that parts, and up-and-down movement in lines and touching.

**One world on every page (25 December 2026), `app/world_view.js`:** the same sky, light, water, wash and wake on all pages. The waves that are drawn are the waves that lift the vessels, as a pure height. Ripples and foam are only for the eye. Colour on the water takes the glitter away, so that push and suck stays easy to see. A slow computer gets fewer dots, never another movement.

**The rest of the Larvik job (25 December 2026):** two choices in the menu. *She goes in and stops first:* the tugs keep along with her, make fast when she lies still, and tighten up before she is turned. *The aft tug keeps out:* on about 25 m of line, between 5 and 6 o'clock, it drags her astern on the last stretch while the forward tug holds her bow, and comes back in to push and pull for the last ship's breadths. Line length and clock are guesses to ask Kristian about. Fifteen whole jobs with different wind, speed and one or two tugs: fourteen touched the quay at 16 cm/s or less, one at 28 cm/s.

**Two people, two tugs (asked for by Kristian, 24 December 2026; first version 25 December 2026):** two computers with the Windows program on the same home network. One presses "Let someone in" and gets a code of four figures, the other presses "Join someone". The one that lets in works out the whole world and chooses the job; the other sends handles and gets pictures of the world, about 25 a second and shown 0.12 seconds late so that they move evenly (`app/share.js`, `app/two.js`, `shell/net.js`). Works on the Larvik jobs and in free mode, where there are then two tugs. If the network goes quiet, the other tug's handles go to neutral after three seconds. Nothing is open before the button is pressed, only home and private addresses are used, and every number that comes in is checked. Tested with two programs on one machine, not yet on two real computers. *Not yet:* waves, tow and approach for two, more than two tugs, other tugs than VB Florø.

**Later, SITAWARE:** stop the picture without warning and ask what he knows: who is behind, how the thrusters stand, how much line is on the water, whether she gains on him. Then show how it really was. To be agreed with Kristian.

**Later, for training:** replay from above, Kristian's own run saved as the example, exercises from easy to hard, surprises. Real 3D printed handles; a PlayStation controller works now.

**The approach, as Kristian does it (24 December 2026):**
- *Large barge with its own bridle* on the bow, lowered with the barge's HPU winch: stern first towards her bow. Receive a wire, pull it in over the deck with the tugger, and into the shark jaw. Built first.
- *Smaller barge without a bridle:* alongside at the bow to put ABs aboard and crane the towing gear over. Needs contact between the hulls and the crane's reach. Built second.

A known accident as an extra check: a conventional tug was pulled over about 10 seconds after the bridle came tight at 4.6 knots (MAIB report 17/2024). The physics must be able to produce that kind of speed, with that kind of tug.

## The world
| Step | Result | Pass mark |
|---|---|---|
| 1. Base | Windows program, offline, updates from this repository | Same start gives the same result. Speed measured on Kristian's laptop |
| 2. Sea | Wind sea and swell, daylight and overcast | Seen water and calculated water agree, also at 800 m |
| 3. **Free running** | Bench 2 and 3 put into the world: run VB Florø and approach a drifting barge | A new officer can be shown an approach from start to finish |
| 4. Connecting | Wire, pins, roller, two chain legs | Can be connected and let go without the motion jumping |
| 5. Towing | The whole tow | Pull equals resistance. More wire, softer jerks. Sheering comes by itself |
| 6. Looks | Wash, foam, spray, wear | Compared with photos |
| 7. Training | Situations with aim, start and review | Tried with a real new officer |

## Needed from on board
Stability book. Wire and chain certificates. Roll period (10 rolls, divided by 10). Positions and heights on the aft deck. What the draught is measured to. Thruster turning time, and how the controls are laid out on the bridge.

## Limits
Not approved training, not a towing calculation, not a stability assessment. No certificates, drawings, photos or real tow details in this repository.
