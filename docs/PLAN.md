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

**The pilot (asked for by Kristian, 25 December 2026), `app/helm.js` and `order` in `app/ship_physics.js`:** a person can have the ship instead of a tug. As the pilot he has her engine, rudder and bow thruster, and gives the tugs their orders by the clock and in tonnes: make fast, slack line, push, pull, stop, let go. Tugs nobody drives do what they are told. A person who drives a tug gets the order on the screen, and can have it read aloud. Seen from her bridge and both wings. Works alone too. Nobody helps him: the computer pilot is out. Two people never have the same place, and the one who joins chooses his own. Not in it: the time an engine order takes on a real bridge, and a helmsman who repeats.

**Kinn (Kristian, 25 December 2026), `KINN` in `app/tug_physics.js`:** in Larvik Florø normally works with VB Kinn, so she is the second tug. From the company's own page (boluda.no/kinn, read 25 December 2026): ASD, 34.3 x 11 m, draught 4.5 m, 470 GT, 5060 BHP, 73 t, 12 knots, built 2001. Weight and depth are guessed from Florø's guesses, and her bow thruster and stability are taken to be like Florø's. When they work together, Florø lies forward.
They are very different animals (Kristian, the same evening). Kinn is built as a harbour tug that can do towing: a quicker hull that can be swung a lot faster, thrusters half round in about 8 s, and 30 t as soon as the clutch is in, with no power added. Before that she has a slipping clutch ("slure gir"), but coming in to a vessel at speed you cannot clutch out, because you would lose control: when you're in, you're in. In the program: fixed propeller blades, so the handle never pushes astern. Clutched in, the handle goes from 30 to 73 t; clutched out, from 0 to 30 t. The propeller is worked out from how fast it turns, so on the slip it hardly pushes at speed, and the loss of control comes by itself. To lie still she must put her thrusters against each other, and that also brakes her. `lever` makes any helmsman's handles over for her. Guesses: 2 s to clutch in, one clutch button for both thrusters, how much quicker her hull is (once round on the spot in about 25 s against Florø's 35). She looks like Florø with another name on until there are pictures of her. This is also the first step towards adding other tugs: a boat is a short list of what is different.

**The radio (Kristian, 25 December 2026), `app/radio.js`:** typical orders are "Florø, stop push, and go out in position, and call ready", "Florø, 10 tonnes, out, 4 o'clock" and "Florø, increase to 20 tonnes". Not that fixed in real life, but a good baseline. For the pilot the most important part of the whole operation is that the tugs repeat the order: without it he cannot focus fully on his next step. So every order is a call. A tug driven by the computer repeats after 2.5 seconds and does it then. A person repeats with one button, and calls ready with the same. After 8 seconds the pilot by computer says it again, and he gives no weight to a tug that is sent out before she has called ready. A person as pilot sees what is not repeated. At the end it says how many orders were repeated, and how fast. Guessed: the seconds, and what he says when nothing is repeated. Florø and Kinn are called by their names. Not in it: a tug that hears it wrong.

**Two people, two tugs (asked for by Kristian, 24 December 2026; first version 25 December 2026):** two computers with the Windows program on the same home network. One presses "Let someone in" and gets a code of four figures, the other presses "Join someone". The one that lets in works out the whole world and chooses the job; the other sends handles and gets pictures of the world, about 25 a second and shown 0.12 seconds late so that they move evenly (`app/share.js`, `app/two.js`, `shell/net.js`). Works on the Larvik jobs and in free mode, where there are then two tugs. If the network goes quiet, the other tug's handles go to neutral after three seconds. Nothing is open before the button is pressed, only home and private addresses are used, and every number that comes in is checked. Tested with two programs on one machine, not yet on two real computers. *Not yet:* waves, tow and approach for two, more than two tugs, other tugs than VB Florø.

**Later, SITAWARE:** stop the picture without warning and ask what he knows: who is behind, how the thrusters stand, how much line is on the water, whether she gains on him. Then show how it really was. To be agreed with Kristian.

**The fleet (from 25 December 2026).** One set of calculations for all five boats. They differ only by shape, weight, thrusters and where the line leaves.
1. *Done in 0.21.0:* Florø and Kinn. The hull in 40 strips, each as deep as the hull and skeg are there. Side force, turning, holding against turning and the water that follows her all come from that. No factor says "quicker" any more. Tested against a tank model (28 m) and sea trials (32 m, 900 t) in Piaggio's thesis, and the tug Waka Kume (TAIC 00-211): turning rate, circle and heel fit. She drifts more in a hard turn than the real one did (50 degrees against 29 to 36), and Waka Kume comes round in 15 s where 12 was measured.
   The line leaves Florø from two holes in the bow (17.3 m ahead of midships, 0.7 m to each side, 5.0 m above water, from Kristian's photo). It heels and lifts by weight times arm. On the ship it now lies at the height where it is drawn (5.8 m): before, it was reckoned 6 m above the tug's bow, which was wrong
   Beside a moving ship she is turned as hard as the full calculation of both hulls says: typical miss 51 kNm, was 80
   Guesses to replace: weight, skeg and depth of the hull on both, the shape of the bottom (borrowed from the drawing of VB Norwegian Falcon), Kinn's place for the line
2. *Done in 0.23.0:* VB Sløvåg / VB Årdal, the first tractors. Line out through the closed window aft (5.3 m from the stern, opening about 1 m above deck: Kristian). She works with her stern to the ship. By the arms alone: 40 t from the side through the window heels her 27 degrees and she is in line after 8 s, with the line amidships she never comes into line and stays laid over, and 120 t takes her over in any case. Never written as "cannot be girted". Without the skeg she cannot hold a course
   In at 20 degrees to a ship and then full power away: Florø, Kinn and Falcon throw the stern in and hit, Årdal gets clear. Nothing in the physics says so, only where the thrusters are
   Guesses to replace: weight, GM, pitch or fixed propellers, thruster speed (taken as Florø's), one or two skegs, time once round (46 s), and how the wire goes from the winch to the window
3. *Done in 0.23.0:* VB Norwegian Falcon, measured on her own drawing. Guesses: weight, GM, thruster make, clutched-in pull (12 t)
4. *Done in 0.23.0:* All five in 3D, same paint, told apart by shape. No logo. Kinn is judged from one photo from ahead. Her line goes over the stem through the staple (16.2 m ahead of midships, 5.6 m up): read from the photo, not confirmed by Kristian
5. Scissoring is not shown for the tractors, and "Line by your propeller" is not for them: nobody has told us how it is done, and the line is in the other end from the propellers

## After his first run in to Larvik with all boats (26 December 2026, 0.24.0)
Kristian, driving Falcon forward: the pilot uses the ship just as in real life. So the pilot's way of steering, using the engine and giving orders is left alone. His notes, and what was done:
1. Everything is on one channel: a tug hears the orders to the other tug and its answers. Only one speaks at a time (`app/radio.js`, `w.radio`)
2. The pilot tells what he does with the ship. "I will give her a kick forward now" and "I will start coming astern" are his words. The rest are ours in the same manner, and wait for his correction
3. The real levers have notches at 0, 90, 180 and 270 degrees, and at 0 pitch. Ours go in within 4 degrees and out 8 degrees past, and the controller knocks. The widths are guesses. 5 degrees past 90 can still be set, for scissoring
4. Two quick taps on a shoulder button set that pitch to 0 (within .3 s)
5. A view from straight above the tug. The end he faces points up, so the handles point the same way as the picture

## Sound, and wind you can see (0.26.0, 26 December 2026)
Kristian: "sound is important for immersion ... port in one ear and stb in the other, and the sound needs to grow with power", a hint for wind and gusts, sound for the pilot, Norwegian or English.
- `app/sound.js`: everything is made in the program, no recordings of a boat. The ear follows the handle, so port moves to the right ear when he sits looking aft. Pitch (Florø, tractors): same engine speed, only works harder. Fixed blades (Kinn, Falcon): the speed follows the power. **Engine types, cylinders and rpm are guessed for all five**
- *Radio:* `app/speech.js` has every line in both languages and which recorded pieces it is made of, `tools/voices.py` records them once with free computer voices (Norwegian: Piper "talesyntese", CC0. English: Kokoro, Apache 2.0). Works offline. **The Norwegian words are ours and must be checked by Kristian.** A new line on the radio must be added there and recorded: `lab/sound_answers.js` finds it if it is forgotten
- *Gusts* move over the water with the speed of the wind: the dark patch up the wind is the gust he feels when it arrives. Flags: Norwegian on quay and tugs, the signal flag H ("pilot on board") on the ship

## Days that differ in Larvik (0.25.0, 26 December 2026)
Kristian asked for "changing winds and pilots doing things differently and currents", as a choice. *The same every time* is exactly as before.
- `app/day.js`: a day number gives wind (mean, gusts, slow shifts, and on some days it goes round), current and pilot. Each can be turned off. The same number gives the same day on any computer
- *Pilot:* speed 4 to 7 knots, angle on the way in 16 to 33 degrees, how often he gives orders, how big steps he takes, how much he uses the engine, stop first or not, aft tug out or close, which tug makes fast first. **All of it is guessed, apart from the 4 to 7 knots**
- *Current:* out of the fjord 0.1 to 0.6 m/s outside the breakwater, next to nothing at the quay. Out on the fjord from a forecast model. How it runs inside is guessed. All speeds are through the water; what counts against the quay, for the pilot and on the screen is over the ground. Test: in an even current ship, tug, line and wash end in the same place as without, only carried along
- *Wind:* mostly from the south-west, as at Svenner. Gusts and limits are guessed. No wind limit for the port was found
- Ask Kristian: what do real pilots do differently, and at what wind do they stop?

## Water (0.22.0, 26 December 2026)
Built on the report "Water for the towing simulator". What is measured, calculated and guessed is said in each file.
- *Wash* (`app/wash.js`): markers that run away from the thruster. Late (a 40 t thruster: 14 s to 30 m, 54 s to 60 m), bends, trails, dies over one to three minutes. Carries just the thrust. Before, it was there at once and carried twice the thrust
- *Pull on a ship:* the wash that meets her takes some of it back: .55 x the share that hits her side. From one tank test in deep water (45 % lost at 20 m, 26 % at 100 m). In 11 m of water with a loaded ship nearly half at any length: our own calculation, not confirmed
- *Shallow water:* the ship carries nearly three times as much water sideways in 11 m as in deep water. The tug: more drag sideways, a little slower
- *Working thrusters* hold back more against water that comes across them. This also brought the turning trials of the 32 m tugs nearer to what was measured: drift in a hard turn 41 degrees, was 50, measured 29 to 36
- *Ship's own propeller:* a race after an engine order, not at an even speed
- *Waves:* roll in waves was pushed nearly twice too hard and damped three times too much. Drift by wave length. A lee behind ship and barge, in the forces and in the picture
- *Depth in Larvik* follows Kartverket's contours. At the quay 11 m, the port says 9.5
- *The restless water beside a moving ship* stays as it is, from Kristian's experience. The books are silent
- Not in yet: suction on a tug along a quay, waves thrown back from ship and quay, the water's weight near the river, wash that goes under a ship. Very uncertain: the cushion of water in the last metres at a quay

## The whole tug fast on a barge, and real voices (0.27.0, 26 December 2026)
Kristian: bridle first, then round to the side, and fast there with mooring ropes and the forward winch. It must work everywhere on the barge, so a new officer sees what each place gives.
- *Ropes* (`app/hip.js`): bow line on the forward winch, bow spring, stern spring, stern line. With an end against her: the winch line and one rope from each side. They only pull, the fenders only push, and the way the two move together comes from that. Strength, stretch, bollards and the time each line takes are guessed. No rope parts, the ropes do not feel the up and down of waves
- *What a place gives* (`HIP.gives`): each thruster's pull times how far it is from the middle of the barge. Tested against trying every angle, and against the barge held still. Wash and speed are not in it
- *Bridle:* two legs of 27 m from plates 8 m to each side. More than 17 degrees to the side, and one leg holds alone
- *Voices:* recorded line by line in the program (`lab/voice.html`, `shell/voices.js`), kept as sound files in the folder Voices beside the program. **Never in this repository.** Needs program 1.3.0. The content still runs in older programs
- *Round to her side, as he does it (0.27.1):* put out enough wire that she does not start turning with you. When the bow line and both springs are secured, pull in and use the wire as the stern mooring. So with the bridle on there are three ropes and no stern line. The wire has its weight (94 N a metre in the water, calculated), lies on the bottom when there is enough of it, and bears on her corner. Not in: the drag of the wire through the water, and the wire against the tug's own side
- *Which way (0.27.2):* it depends, but most often with his stern at her bow, so it is an easy swing round when he lets go. The menu does that when the bridle is on, and the other way is still a choice. Tested the whole way: fast, let go, bow out and round, towing ahead
- Ask Kristian: how strong the mooring ropes are

## Movement follows from the shape (0.28.0, 27 December 2026)
Kristian: "we should be able to adjust how deep the hull sit at front, midship and aft, and the movement should change as a correct result of that". When the physics are there, better technical information gives better movement by itself. Until now weight, GM and depth were typed in one by one, so a deeper hull did not get heavier.
- *Now (`make(over, change)` in `app/tug_physics.js`):* the numbers of each boat hold for her ordinary draught. From there: weight = water pushed away, GM = BM + the two centres, added water, drag sideways and turning in strips from the new depth, resistance as weight to the power of two thirds, thrusters and lines move up or down with her. Beam, length and height of her weight can be changed the same way. When we get the papers: put in the real weight, GM and KG with the draught they are for
- *Trim:* by the stern steadier, by the bow she wanders. The turning effect follows ship model tests (Inoue and others 1981), and only that part, because tests of a fishing boat of a tug's size said so. Our own strips gave the same direction and about half to three quarters as much
- *Barge:* depth forward and aft in "Under tow". A metre by the stern: 6 degrees out to the side, level 18, half a metre by the bow 21
- *Weight of the water (0.28.1):* one setting, `TUG.water(kg)`, 1025 to begin with. Weights and depths are given for sea water. In lighter water the same weight sinks deeper: fresh water 7.5 cm for Florø, 15.5 for the container ship. Same number from top to bottom: the fresher layer on top in Larvik is not in it. The weight of the wire in the water is not changed
- *Not yet:* big heel (still a guess for each boat), the depth of the container ship, ballast that moves her weight up or down by itself
- *The last metres beside a ship:* our flat-surface calculation gave too little pull. Multiplied by a curve fitted to nine runs in a towing tank (Fonfach 2010): 1 to 1.6 m off within 5 %, 10 to 14 m off right on average but up to two thirds wrong in single runs. Part of the old miss was that the tanker in our test was too slim. Closer than half a metre is still uncertain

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

## 0.29.0: a boat's own papers, and the righting arm from her shape (28 December 2026)

- Kristian sent Florø's stability papers. **Papers from aboard never go in this repository.** It is public. Her numbers live in a file on his computer, loaded under "How deep she sits" (Tug alone, Larvik, Free mode), kept in the program's own folder and never sent. Without it Florø has the old guesses, and the page says so.
- The file (`T.papers` in `app/tug_physics.js`): `boat`, `source`, `hull` (draught, massT, km, kg, lengthWl, hullT, and if known skeg, windSide, windHeight, free), `kn` (angles, rows of tonnes and cross curves), `usual`, `lies` (name, fore, aft, kg, slack = what half-full tanks take off GM). Every number is checked, and a wrong file changes nothing. `T.tanks(i)` picks how she is loaded.
- The righting arm is no longer a guessed curve. `arms()` cuts her in slices, lays her over and sinks her until she pushes away her weight. Deck, forecastle and house count when they go under. Checked against the formula for a box, and privately against a real booklet: weights within about 1 %, KM within about 6 cm at ordinary draughts. From shape alone the arm is a few centimetres short past 25 degrees, so the other four boats are shown a little weaker there than they probably are.
- The waterline is now fine at the bow and nearly square at the stern on the three ASD tugs, and a little wider the deeper she sits. So more trim by the stern also means a little more weight.
- `list()` gives the heel for a steady pull to the side: pull x arm against weight x righting arm.
- Still guesses: KG and GM of the other four, skeg on all but the Falcon, how fast the roll dies out, doors and hatches (all taken as shut).

## 0.30.0: fuel and water as weight times arm (28 December 2026)

- Kristian: how much fuel is on board depends on the jobs ahead and whether they have been abroad (they always fill up there, it is cheaper). Never more than 25 t of fresh water, because "the bow gets so sluggish to move if you have more".
- So there is no usual loading. The papers file can hold `load`: light ship, fuel and water as weights at their arms, and the booklet's tables. `T.loading({fuel, water})` sets it, `T.loaded()` says how she lies. `lies` still works for a file with ready loadings.
- His remark was used as a test. The weight alone did too little. What was missing: weight and following water that sit forward tie sideways movement and turning together (`xg` and `lop` in `step()`). It counts only for the change from how she normally lies, so boats nobody has changed move as before.
- Not known: which tanks the 25 t go in. The page says "forward tanks".

## 0.31.0: a Voith test boat, and practice for every boat (30 December 2026)

- Kristian: "I have minimal experience with that system so it would be cool to have a testboat just to get the basic steering learned." She is on Tug alone only. None of the company's boats, and kept out of `FLEET` (`TUG.TEST`, `TUG.of(name)`), so Larvik and Free mode do not see her.
- One wheel and two levers, scales 10-0-10 (`app/voith.js`). `T.vsp({port, stbd, wheel})` makes the ordinary `{a, f}` handles of it, `T.levers()` goes back, so the buttons move the wheel and levers on the screen.
- From Voith's manoeuvring manual: the wheel goes before the levers (wheel 5: 55 % ahead and 45 % sideways, wheel 10: 25 and 75 %), which lever goes ahead when she goes sideways, and stopping lengths. From the maker: 3 to 5 s from full one way to full the other. From books: about 65 % left straight sideways, because each unit stands in the race of the other. That last one is not put in: our rule for thrusters side by side gives 63 %.
- The push goes straight from one way to the other through nothing (`voith` in `step()`), no thruster has to turn round. The blades go round at a steady speed, so what counts is their lean against the water that comes in (`FREE`): levers at 0 brake her, a little astern at speed bites hard.
- Stopping from full speed with the levers at 6 astern: 45 m here, about one ship length (35 m) in the manual, which does not say how big a boat or how fast.
- Not in: that too much lean overloads the engines. The manual says at most 10 running free, 9 pushing, 8 pulling.
- Guesses: places of units and skeg, KG, GM, hull depth, how far the wheel goes round, engine sound, everything above water.
- Practice (`app/practise.js`): a yellow outline to stop in, six places, any boat. Only the result counts. The limits (3 m, 8 degrees, 0.4 knots, 3 s) are ours.
- The PlayStation controller works on Tug alone too.
- Found: the height of the weight of the tractors and the Falcon was counted from the wrong place. Mended in 0.32.0.

## 0.32.0: the Voith boat everywhere, and the weight of three boats where it belongs (30 December 2026)

- Kristian: "Fix that please and if the Voith is not usable in all modes make her so."
- **The weight.** `kg` is counted from under the skeg, as the draught is. For the tractors and the Falcon it had been counted from the hull, so their weight sat 2.3 and 1.65 m too low. GM and steady heel are as before. Sudden heel is less: 40 t from the side through a tractor's window gives 16 degrees at most (was 23), 120 t gives 51 and she comes up again (was: over). About 160 t takes her over.
- **The Voith boat** is in `FLEET` now: Larvik with one or two tugs and two players, the exercises, Free mode with ship and barge, the approach to the barge, and Under tow. She works like a tractor: stern to the ship, line aft.
- `T.lever(k, push, s)`: for a Voith boat the blades must lean more the faster she goes, to give the same push. The helmsman for the radio tugs and the autopilot under tow use it. People get the raw levers: at 5 knots levers at 0 brake her.
- Facing aft the console is turned half round, as the round handles are. The wheel turns her the way it is turned in both directions. How a real one is built for facing aft is not known to us.
- Approach and Under tow could only be done with Florø. Now there is a choice of Florø or the Voith boat. The other four are not there yet.
- Not for her: "Line by your propeller" (her propellers are far from the line, as on the tractors) and scissoring.
- Under tow the text with what the handles do was never shown: two things on the page had the same name.
