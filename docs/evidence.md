# Evidence

One line per completed checklist row. “Test” names a test that runs in `npm test`. “Seen” is a check made once by hand on the date given.

| ID | Evidence |
|---|---|
| A01 | `npm install && npm run setup && npm run build` starts in Chromium 153. Blood 0.0.26 and Clang 21 are pinned in `scripts/toolchain.sh` |
| A02 | `blood test` runs `core/*_tests.blood`. Test `the studio starts and answers` runs in the browser |
| A03 | Seen 2026-12-29: with WebGL 2 switched off in Chromium the page shows the recovery text |
| A04 | Seen 2026-12-29: the one metre axis ends on the first grid line |
| A05 | Test `framing fits the narrower side`. Seen 2026-12-29: resizing from 1280 × 720 to 900 × 700 keeps proportions and centre |
| A09 | Pan is the unchanged Three.js OrbitControls pan, which moves camera and target together |
| A10 | Test `fixed views keep target and distance` |
| A06 | Tests `the body has 77 joints in one tree` and `loops and duplicate names are refused` |
| A11 | Test `a turned child lands where the plan says`, with both quaternion signs and the reversed product refused |
| A07 | Test `a movement needs a source and a real range around neutral` |
| A08 | Test `one long freeze fails even when the usual frame is fast`. Seen 2026-12-29 through the `measure_speed` tool: AMD Radeon 880M (Ryzen AI 9 365), Chrome 159 headless, drawing buffer 1920 × 1075, median 33.3 ms. Headless Chrome held the same 33.3 ms at 800 × 387, so this is its own cap and no speed result; K01 needs a visible window |
| B01 | Page 343 of the standard rendered and read 2026-12-29: neutral is the arm hanging down, flexion +130 forward and up, extension 0. Row `elbow-bend.R` in core/profile.blood |
| B02 | Test `the wrist follows the bend and the shoulder and elbow stay`: three distinct joints, one shared elbow |
| B03 | Test `the elbow stops at 0 and 130 degrees` with the four requests |
| B04 | Test `the wrist follows the bend and the shoulder and elbow stay` at 73 and 150 degrees |
| B05 | Seen 2026-12-29 in Chromium: slider, number and body show the same value after a drag, arrow keys and typing |
| B15 | Seen 2026-12-29 in Chromium at 1280 × 720 and 700 × 560: the panel sits beside the elbow, inside the view |
| B06 | Test `the arc spans the range and the handle sits at the current bend`. Seen 2026-12-29 in Chromium: the handle dragged to 200 degrees stays at 130 and says so |
| B07 | Tests `one drag is one step back and one step forward` and `cancel restores the start and keeps redo; a new edit clears it` |
| B13 | Test `one drag is one step back and one step forward` |
| B14 | Test `cancel restores the start and keeps redo; a new edit clears it` |
| B08 | Tests `a saved project opens the same` and `a bad file is refused and the open project stays` |
| B09 | Browser test `the studio starts and answers` reloads a 73 degree bend |
| B10 | Test `the sleeve stays joined at the elbow while it bends`, until the real body replaced the sleeve (issue 13) |
| B11 | Test `a longer forearm moves the wrist out and leaves the elbow` |
| B12 | Same test, 100 rounds, under 0.1 mm. Frame times 2026-12-29 on the A08 machine at 1920 × 1060: median 33.3 ms under headless Chrome’s own cap, 0.1 ms with the cap off. Neither is a speed result; K01 needs a visible window |
| L01 | core/contact/contact_tests.blood and follow_tests.blood: boxes with hand-worked results, an edge through an edge, and fast passes with clear ends |
| L02 | Tests `still solids are judged by how they stand` and `what cannot be decided is never called clear` |
| L03 | Test `a joined seam passes and a fold through it fails` |
| L04 | core/contact/follow_tests.blood: `a fast straight pass stops before a thin slab` and `two parts that move toward each other stop before they meet`. core/gate_tests.blood: `a drag stops in front of a thin plate, holds, and comes back at once`, a curved way past a plate with both ends clear |
| L05 | Tests `pushing on holds still, turning back leaves at once` and `a tip slides along a surface it touches`. Escape is the editor test `cancel restores the start and keeps redo; a new edit clears it` |
| L12 | scripts/bench-contact.sh at commit 777fc73 on 2026-12-29, Ryzen AI 9 365, Node 24, 60,000 triangles against a 2,000 triangle tip: refit 1.0 ms, one frame with the whole body moving 3.3 ms, longest wait 11.4 ms for a 20 cm slide in one jump, no missed crossing and no false stop in 7 cases. That bench timed a first version and is gone. The check the studio uses, the whole body against itself, takes 6 to 9 ms for a drag event of 1.5 degrees of a limb, 15 ms of the neck and 17 to 30 ms of the torso |
| P01 | fixtures/arm-landmarks.json: 4 joints and 8 marked points at rest and bent, each with its working |
| P02 | scripts/check-exchange.sh on 2026-12-29: Khronos validator 2.0.0-dev.3.10 gives 0 errors and 0 warnings on both files; three.js 0.188.0 finds all joints and marked points at rest and bent, largest error 0.000025 mm |
| I01 | scripts/probe-blender.sh on 2026-12-29, Blender 5.3.1 (6dba84d904e6), settings in probes/blender_arm.py: joints, parents, weights, material colour and the marks all survive opening; the exported file has 0 validator errors and 0 warnings |
| P03 | Same run: elbow and finger bent in Blender by its own pose bones, saved, reopened and exported. Largest difference from P01 at any stage 0.0002 mm, in Blender and in the returned file at both samples of the clip |
| J01 | scripts/probe-bloodshot.sh on 2026-12-29, Bloodshot e09f8ba with its own Blood 0.0.23; the table is in docs/files.md under Probe results. Graphics C code was left out of the link, its GLB reader and writer were unchanged |
| P04 | Same run: the first unsupported operation is opening a node with a skin, refused with `glTF: a skinned node needs a joint palette`, so neither the elbow nor the finger can be edited there |
| P05 | docs/files.md, Probe results and chosen routes: rigged GLB for Blender, posed GLB plus companion data for Bloodshot |
| C01 | docs/coverage.md: 102 movements, 30 with a NASA page, 1 in use; every row has a state |
| C02 | docs/coverage.md: pages 342 to 344 compared as pictures on 2026-12-29. Neck forward and back stays pending, the three set-pose rows are pending with their poses described |
| C03 | Test `moving and turning the pelvis carries every joint once`, all 77 joints |
| C20 | docs/body.md: crown, soles, side and front markers, metre scale and the joints, worked out from the floor |
| C04 | Test `every joint stands where the body reference puts it`, both sides |
| C21 | Driven in Chrome 159 on 2026-12-29: floor, skeleton and speed switched on and off by button and by the set_display tool; every value of the body and the undo step stayed the same |
| C05 | core/motion.blood `Motion.on` mirrors one written rule; endpoint cases pass on both sides |
| C06 | core/endpoint_tests.blood: both ends, one degree inside and one outside, against directions worked out by hand; a movement without a case fails |
| C07 | Test `a movement leaves its joint and everything it does not carry where they were`; in Chrome 159 the left elbow went to 130 while the right stayed at 40 |
| C08 | core/end_cases_tests.blood: both shoulder movements reach both ends in the hand-worked direction on both sides |
| C09 | core/posture_tests.blood: a level arm stops at 135 outward, a hanging one at 165; the upper arm turns only while it points forward; a refused pose changes nothing |
| C10 | The index knuckle reaches -80 and +80 on both sides with the elbow fixed; core/skin_tests.blood: the forearm twists evenly from elbow to wrist |
| C11 | core/end_cases_tests.blood: radial takes the knuckle toward the thumb on both sides |
| C12 | core/end_cases_tests.blood, both sides; the pelvis and the other leg keep their places |
| C13 | core/combined_tests.blood: a level thigh stops at 35 outward, a standing leg at 65 and still turns 35 |
| C14 | Knee: 0 and 125 degrees of bend, one degree past neutral is held at 0 |
| C15 | Ankle: the big toe follows both ends on both sides, worked out by hand |
| C16 | Spine and chest take half each; the line from chest to neck ends at the source angle for all three movements |
| C17 | Neck side and turn reach 35 right and 29 left, 73 right and 72 left, and survive saving; forward and back stays locked because the source contradicts itself |
| C18 | core/combined_tests.blood and core/posture_tests.blood: same pose in either order, the ten degree edge inside and outside, and a test-only rule that allows two wrist movements alone but refuses the pair, with both old values kept. File and solver: H14 |
| C19 | The panel shows the notice when one joint uses movements measured one at a time, seen in Chrome 159 for the torso and the neck; it does not claim the pose is possible |
| D01 | docs/coverage.md lists 102 movements; the test in core/ranges_tests.blood counts 29 from NASA and 76 others, four of them for the eyes, the last one is the locked neck row |
| D02 | docs/coverage.md, Extended ranges: 70 from one published table, thumb opposition is an explicit gap filled by Limb Studio |
| D03 | core/extended_cases_tests.blood: the knuckle carries every bone after it, both sides |
| D04 | Four fingers on both hands, each joint alone; every range carries its source |
| D05 | Thumb cases mirrored left and right, including the slanted opposition axis |
| D06 | Fourteen toe joints a side; nothing outside the moved toe changes place |
| D10 | All finger and toe controls work in Extended and are locked with a reason in NASA only, seen in Chrome 159 |
| D11 | Spread and opposition reach both ends in the worked-out direction on both sides |
| D07 | foot-roll: 30 in, 20 out in Extended; locked in NASA only |
| D08 | Badge beside each control; going back to NASA only lists what resets first, Escape keeps the pose, one undo brings it back |
| D09 | docs/coverage.md counts NASA, published, chosen and locked apart, 102 in all, and the four of the eyes on their own line |
| M01 | core/eye_tests.blood: a 40 degree head turn carries both eye centres and lines of sight once, against numbers worked out from docs/body.md |
| M02 | Locked in NASA only, labelled as chosen by Limb Studio in Extended, centres fixed, oval kept also when a file is opened. Seen in Chrome 159 |
| E01 | assets/body-source.json: MakeHuman hm08, CC0, read from its own license file and header on 2026-12-29, checksum compared; closed, mirrored, one piece |
| E16 | web/public/bodies/neutral.bin, made by scripts/build-body.mjs from the mesh and the weights in assets/body-source.json: 13,380 skin points and two eyes; separate fingers and toes, eyelids and sockets, seen close up in Chrome |
| E17 | docs/body.md says how each joint is carried over. The core refuses a body whose joints are more than 2 micrometres from the skeleton. Crown at 1.76 m, soles at 0, no hand or arm point inside hips or thighs |
| M03 | scripts/lib/audit-body.mjs runs in npm run body: in all five bodies both eyeballs stay at least 0.3 mm clear of lids and sockets, with the centres fixed; a ball keeps that at every angle. Seen close up in Chrome at rest and at the ends of the range |
| E18 | The audit finds no hole, no flat and no crossing triangle in any body; assets/body-order.json freezes the order by SHA-256 and the build refuses another; views in docs/views/neutral.webp. Two exceptions are named in docs/body.md |
| E02 | core/skin_tests.blood: an unposed body keeps its points |
| E03 | The core refuses a body when the four shares of a point do not add up to exactly 255; all five files read back with at most four joints a point |
| L06 | core/gate_tests.blood: on 80 poses the check finds the same crossings as comparing every pair. On 2026-12-29 every left and middle movement was dragged to both ends in all five bodies, fingers and toes included: 455 drags, none ended with a crossing by the separate check in scripts/lib/crossings.mjs |
| L07 | The check runs inside the edit, so no answer can be late. core/gate_tests.blood: a drag stops in front of a 1 mm plate at the angle worked out by hand, a blocked value leaves pose and history alone, a crossing project or a body without a surface is not opened. Driven in Chrome on 2026-12-29 |
| E04 | core/measure_tests.blood: size 1.1 makes a 1.7 m body 1.87 m and a 0.30 m forearm 0.33 m with the pelvis in place; with a forearm 10 percent longer as well it is 0.363 m, so each counts once. Size 110 percent on the page shows 193.6 cm for the 176 cm body |
| E13 | core/measure_tests.blood: `linked sides take the same change, keep their difference and stop together`: 2 cm between the thighs stays, and both stop when the longer one is at its end. Without the link the other side does not change |
| E05 | core/measure_tests.blood: `every length and width moves the joints it names and no others`: 10 percent wider moves the left shoulder 19 mm and the right leg 9 mm outward |
| E06 | core/measure_tests.blood: 10 percent more torso lifts the neck 42 mm and leaves the hips in place; both shoulders keep their share of the chest |
| E07 | core/measure_tests.blood: a longer upper arm moves the wrist 30 mm, a longer right forearm moves only the right wrist. An elbow at 73 degrees keeps its angle through 100 changes |
| E08 | core/measure_tests.blood: a longer left thigh moves the left ankle 43 mm and leaves the pelvis and the right ankle in place |
| E20 | core/measure_tests.blood: `only the command places the lower sole on the floor, and undo takes it back`: 41 mm after a longer lower leg, saved and opened again. The button and the tool were driven in Chrome on 2026-12-29 |
| E09 | core/measure_tests.blood: `a hand, a foot and the head grow evenly from where they hang`: at 115 percent every finger and toe joint is 1.15 times as far from the wrist or ankle, and the elbow and knee stay |
| E10 | core/measure_tests.blood: `a girth moves the skin around its bones and no joint`: at 110 percent a point 10 cm out moves 1 cm sideways and forward for the chest, the waist and the hips, no joint moves, and 100 percent gives the same points back |
| E11 | core/measure_tests.blood: muscle and head size in the same two tests; 100 percent recovers the very same points |
| E12 | core/measure_tests.blood: `a hundred changes and back leave the very same body, and a bent elbow keeps its angle`: 73 degrees within a hundredth while torso and upper arm change. The skin, the resting bones and the creases are fitted again from the untouched body on every change |
| E19 | docs/body.md, Measurements: unit, start, range and what moves, for all fifteen. Tried on 2026-12-29 at both ends and in 200 mixes in each of the five bodies. The contact check blocks the mixes that press skin together and names the two parts |
| E14 | docs/body.md, Skin in a bend: pictures of deep bends of shoulder, elbow, hip and knee in all five bodies on 2026-12-29. The shoulder lost volume from 90 degrees and pulled a fold across the chest; the other three did not. Reviewed by Claude, not by an artist |
| E15 | core/creases_tests.blood: `a raised arm carries the armpit by half its turn and leaves the side of the chest where it is`, which fails without the correction. Raised sideways, the arm now reaches 165 degrees in all five bodies instead of 123 to 149. Corrected pictures reviewed by Claude on 2026-12-29 |
| L08 | 2026-12-29: 30 mixes of extreme measurements in each body, each with seven deep bends. The 1050 surfaces the page draws were judged by scripts/lib/crossings.mjs, which shares no code with the core: none crosses. 534 of the bends were stopped by contact |
| F01 | core/pick_tests.blood: ten kinds of skin give the joint an artist bends there, and the nearest skin wins. On the page on 2026-12-29 a click and the list selected the same elbow, and a drag selected nothing |
| F10 | On the page on 2026-12-29: `left index` left three parts, an unknown name said so, and clearing the field brought all 75 back with the selection unchanged |
| F13 | On the page on 2026-12-29: a fingertip was found by name and selected with Enter, without settings or a camera movement. Parts within 11 pixels of a click show as buttons under Also here |
| F02 | On the page on 2026-12-29 by keyboard alone: arrow keys on slider and number field in steps of 1 and 0.1, one undo step each, Reset by Tab and Enter. A locked movement shows its reason beside the controls |
| F03 | core/mirror_tests.blood: mirrored twice the pose is the very same; a neck at 73 degrees to the right stops at 72 to the left and is named; parts that would touch change nothing |
| F04 | core/reach_tests.blood: clear targets within 5 mm. On the page on 2026-12-29 in five bodies; the panel names the shoulder and the elbow before the first drag |
| F05 | core/reach_tests.blood: straightened and back in steps of 5 mm no angle jumps by 16 degrees or more. The turn of the upper arm takes the place of the pole: it stays as set until the hand cannot get there otherwise |
| F06 | core/reach_tests.blood: out of reach the arm is straight and the distance left is reported; behind the back every angle stays in its range |
| F07 | On the page on 2026-12-29: both hands and both feet by typed place, arrow key and pointer, each moving only its own limb, in all five bodies |
| F08 | core/keep_tests.blood: kept hands and a foot hold within 5 mm through torso turns, changed lengths and another body; a drag stops with the arm straight. On the page on 2026-12-29 in all five bodies |
| F14 | core/keep_tests.blood: a released hand and its bend are one step and the other ends stay kept; a blocked bend after the release keeps every end. On the page on 2026-12-29: typed, dragged, mirrored, ranges, Cancel and undo |
| L09 | core/combined_contact_tests.blood: a led hand stops in front of a plate and does not go around; with a kept hand a leaning torso and a wider chest stop at the first touch, the hand stays kept and no other movement changes |
| F09 | core/gate_tests.blood: a touch tells its place and any other change none. On the page on 2026-12-29: both parts named with a red mark where they meet; limits, pose rules, locked ranges, kept ends and touches have their own words and the pose stays |
| F15 | On the page on 2026-12-29 at 1280 x 720 and 1920 x 1080, 100% and 200%: all controls named and at least 24 px, a part found and bent into a stop by keyboard with slider and reason both in sight, no hand or foot covered by the panel in 48 cases |
| F11 | core/reset_tests.blood: nine changes in a row, linked, kept, mirrored, reshaped, released and another body among them; each undo takes back exactly one and each redo brings one back |
| F12 | core/reset_tests.blood: a reset keeps the shape, lets go of every end and is one step; a blocked reset changes nothing. On the page on 2026-12-29 in five bodies |
| M04 | core/head_tests.blood: a larger head and an eye stop at a finger. 2026-12-29: 2072 turns of neck, torso and eyes with a hand at the face in five bodies and three head sizes; 521 stopped by a touch, none crosses by scripts/lib/crossings.mjs, which found all 75 crossings made on purpose |
| M05 | core/gaze_tests.blood: turning one eye turns both in parallel, looking ahead changes nothing else, undo takes back both. On the page on 2026-12-29 in five bodies |
| M06 | core/gaze_tests.blood: apart the other eye holds still, joined both look the way the chosen eye does. On the page on 2026-12-29, joined from the right eye |
| M07 | core/aim_tests.blood: both lines of sight pass within 0.1 mm of the point near, far, off centre and under a turned head; out of reach both stop together |
| M08 | On the page on 2026-12-29 in five bodies: 120 drags right after a typed depth in four views, 119 followed the pointer and one stopped at the range of an eye. Turning the camera left the eyes alone |
| G01 | core/project_tests.blood: body, measurements, pose, ranges, camera, kept places and gaze come back equal, read from the file and not solved. The limb solver has no poles, so there are none to save. Camera and kept hand checked on the page on 2026-12-29 |
| M09 | core/aim_tests.blood: a point the eyes look at comes back equal with a larger head. core/gaze_tests.blood: eyes apart and eyes together come back. Undo and redo in both |
| G02 | core/portable_tests.blood: the surface travels under its SHA-256 and comes back equal. On the page on 2026-12-29: a file with another body opened the same in a clean profile, offline after the page had loaded |
| G03 | core/portable_tests.blood: a file cut at any length or changed in any byte is refused or gives the same project; unknown paths, compression, extra entries and more than 100 MiB are refused. On the page the open project stayed in each case |
| G04 | core/project_tests.blood: a file saved by the first version (b41dd60) opens as it was and a later schema changes nothing. On 2026-12-29 projects saved by eleven older versions opened without a difference |
| G05 | On 2026-12-29 Chromium was killed twelve times while saving and each time opened a saved state. A failed write says so and leaves the last one |
| G13 | On 2026-12-29 with writes delayed by 1.5 s: after 73 and then 95 the page said Saving until 95 was stored |
| G14 | On 2026-12-29 with a delayed write: a project opened meanwhile was the one stored, with its next edit |
| G06 | On 2026-12-29 with two tabs: the second writes nothing over the first, says so, and its download holds its own edit. A failed write, as when there is no room, keeps the last state and names Download |
| G07 | On 2026-12-29 on the page: a list with name, body and time; a project of a later version is refused and stays in the list as it was |
| G11 | On 2026-12-29 on the page: new and opened projects are added, none is replaced. With unsaved work a question comes first, and Cancel keeps the edit |
| G12 | On 2026-12-29: Saving, Saved and two kinds of Not saved were seen, and a tab that could not save downloaded its own edit |
| K02 | On 2026-12-29 in Chromium with WEBGL_lose_context: the picture came back by itself and equal, and an edit made while it was gone was there afterwards and after a reload |
| H01 | On 2026-12-29: fixtures/arm-landmarks.json has positions, joints, weights and material worked out by hand, and scripts/check-exchange.sh finds them all in the file |
| H02 | scripts/check-exchange.sh on 2026-12-29: all five bodies posed, 0 validator errors and warnings, every point, triangle and colour as on the page. A file from the page opened in Blender |
| H03 | scripts/check-exchange.sh on 2026-12-29, all five bodies: 0 validator errors and warnings, and every point of the resting skin on its bones is within 0.0003 mm of the neutral surface |
| H04 | scripts/check-exchange.sh on 2026-12-29, all five bodies: both samples of LimbPose put every point within 0.0003 mm of the page, and without the clip the body rests. Blender 5.3.1 shows the same |
| H11 | scripts/check-exchange.sh on 2026-12-29, all five bodies: the fold corrections are one shape key, 0 at rest and 1 at both samples; all three match the page |
| H05 | core/exchange/glb_in_tests.blood: cut at every seventh byte, outside files, required extensions and loops are refused; on the page a refused file leaves Undo empty (#84) |
| H12 | core/exchange/fit_tests.blood: several clips need a choice, none gives the pose the file shows; a two-clip file from Blender 5.3.1 on the page |
| H17 | On the page: 0.5 s is frame 15 at 30 and frame 30 at 60, the rate never moves the time, and the last key is reached |
| H18 | core/exchange/glb_in_tests.blood: straight, step and curve tracks at the numbers of docs/verification.md; Blender's 0 to 100° bend gives 50° at half |
| H06 | core/exchange/fit_tests.blood: a file with its nodes in reverse order gives the same left and right; Blender's own order too |
| H07 | core/exchange/align_tests.blood: Mixamo names, arms resting straight out and the character lying down give back a known pose within 0.01°; two real Mixamo characters match three.js (#86) |
| H08 | The dialog names each joint and the degrees it misses before Take: 150° at the elbow stops at 130°, 20° named (#84) |
| H19 | core/exchange/fit_tests.blood: a touching pose changes nothing; on the page one Undo takes a pose back and Cancel changes nothing (#84) |
| G08 | core/portable_tests.blood: a file of exactly 100 MiB opens again and one byte more is refused; on the page, with the refusal forced, Download saves nothing and says why (#88) |
| H09 | core/exchange/still_in_tests.blood: a mesh without a skeleton comes back with the same triangles, and a crossing, cut or too large one is refused; on the page a chair from Blender stands beside the body with a line on what cannot be done with it (#89) |
| G09 | core/project_tests.blood: limits, sources and rules in a file change none of ours, and 150° at the elbow is refused as out of range. On the page such a project opens, the elbow still stops at 130° and names NASA as its source, because a file carries no verified status of its own (#92) |
| L10 | core/gate_tests.blood: an intersecting pose is refused and the open project keeps its pose and history. On the page the same at the start, from the list and from a file; the kept project stays as it is. Older files go through the same check; there is no separate migration (#92) |
| H15 | Test `a kept character goes along byte for byte, and a missing, changed or swapped one is refused`: the same bytes hold the same rest, bind matrices, mesh and weights. Seen 2026-12-30: Soldier.glb of three.js came back after a reload, and in a second browser without the original |
| H16 | Tests in `give_pose_tests.blood`: a skeleton with other names, another rest and another way up takes the pose within 0.01°, a helper joint keeps its own turn, and our own file comes back with its data untouched and one clip more. Seen 2026-12-30: Soldier.glb, written by the page and opened in Blender 5.3.1, has `LimbPose` beside its four animations, three meshes and two images, and its elbow measures 95.0° when bent to 95. Blender shows the same pose, to the last digit, with and without the other four animations in the file (#100) |
| L11 | Tests in `inspect_tests.blood`: the file read back holds the resting and the posed surface within 0.001 mm, and one whose arm stands in a plate is found out. Seen 2026-12-30: 2,400 files of 1,200 extreme poses of the five bodies are clear; on the page a pose of the girl that the kept neutral body cannot take is refused without a download, and Soldier.glb, which crosses itself already at rest, is saved with a note. A character of another program is read right: the 7,434 points of Soldier.glb in our pose lie within 0.0015 mm of where Blender 5.3.1 has them (#96) |
| H10 | Tests in `changes_tests.blood` and `portable_tests.blood`: an unchanged file and an unchanged saved project have no differences; a turned joint, a missing and a new one, other measurements, a second clip, a lost skin and a raised body are each found; a bundle gives both files back. Seen 2026-12-30: files saved by Blender 5.3.1 give nothing when untouched, 20.0° for an elbow turned by 20° in the whole clip or only at its end, 10.0 mm for a wrist moved by 10 mm in the skeleton, 100.0 mm for a raised pelvis, and find a dent, a cube on the head, repainted skin weights and a new joint; on the page the comparison comes up before the project is opened, and Cancel opens nothing (#102) |
| H13 | Tests `a file says by name what stays behind when only its pose is taken` and `a joint that turned, one that is gone, another clip and a rebuilt shape are each named` (a changed roughness is found). Seen 2026-12-30: the pose dialog names the two materials of Soldier.glb and the four of our own file; Cancel leaves the unsaved edits, undo and redo as they were; a body repainted in Blender 5.3.1 is named before its project opens, an untouched one is not; the export dialog says that the correction of the folds fits this pose only (#104) |
| H14 | Tests `a file with two movements that are fine alone but not together is refused, and nothing changes` and `a hand led to a place that needs two movements that are only fine alone is refused, and nothing changes` in outside_rules_tests.blood, each with a rule only for the test: each movement alone is taken, the pair is refused by name, the project and undo stay; for the hand a lift of 79.3° is outside the rule and 79.4° inside. Both fail when the rule check is taken out of `Editor.reach` (#106) |
| M10 | Tests in `eyes_across_tests.blood`: with the torso, neck and head turned, an off-centre point, then the left eye alone, then the right alone, then both ahead go through a GLB file; every angle comes back within 0.01° and nothing else moves. An eye that a file rolls by 5°, or turns while NASA only locks it, is named with the degrees that are missing. Seen 2026-12-30: `scripts/check-exchange.sh` reads all five bodies with three.js, the head turned and the eyes apart, and finds every point within 0.0003 mm of the page; `node prototypes/gaze/gaze.test.mjs`: the rigid pair refuses a missing, a rolled and a displaced eye (#108) |
| I02 | Seen 2026-12-30: `scripts/check-blender.mjs` opens the body in Blender 5.3.1 in seven cases: at rest and in the pose all joints and every point of the skin are within 0.001 mm of the studio (#110) |
| I03 | Seen 2026-12-30: `scripts/check-blender.mjs` bends an elbow in Blender to 45°, 95° and 60°, saves the project and opens it again: joints within 0.001 mm, angles within 0.03° (#110) |
| I04 | Seen 2026-12-30: `scripts/check-blender.mjs`, cases Neutral, Bent, Shaped and Digits, three cycles each, every one from the result before: only the turned joint is different, every movement is within 0.001°, measurements and colours are unchanged, and nothing passes through. Skin weights were not compared (#110) |
| I08 | Seen 2026-12-30: `scripts/check-blender.mjs` compares the folds in Blender and after return. In Blender they are off near the turned joint, by up to 18 mm at an elbow, 49 mm at a hip and 75 mm at a shoulder, because the correction belongs to one pose; this stays blocked there and is said in the export dialog. After return the studio works them out again, to 0.001 mm of the same pose made in the studio. Knee, wrist, neck and toes were not turned in Blender (#110) |
| I09 | Seen 2026-12-30: `scripts/check-blender.mjs`, case Eyes: from an off-centre point under a turned head, the left eye alone, then the right alone, then both ahead are turned in Blender; both eyes keep their place within 0.001 mm and their direction within 0.02° (#110) |
| I05 | Seen 2026-12-30: `scripts/check-native.mjs` makes a character in Blender 5.3.1 from its own human skeleton with 14 renamed bones: the studio refuses its pose until they are matched by hand, then takes it (#112) |
| I06 | Seen 2026-12-30: `scripts/check-native.mjs`, cases Neutral, Bent, Shaped and Digits, three trips each: an elbow or a fingertip turned in the studio stands in the reopened Blender project within 0.003 mm and 0.04° of the same character posed there by hand, its skin within 1 mm. The fingertip bends by the right 40.0° but points 2.4° away. All other fingers come back as they were (#118). Not covered: another hip width, and whether the pose passes through itself, since the test skin does so at rest. The big toe is blocked: that skeleton has one bone for all toes (#112) |
| I07 | Seen 2026-12-30: `scripts/check-native.mjs`: a shape key with a driver at the elbow keeps its old value in the returned file, up to 8.3 mm off at its full 10 mm, which stays blocked there; with the returned action put onto the character in its first project the driver works and the skin is within 1.7 mm (#112) |
| I10 | Seen 2026-12-30: `scripts/check-native.mjs`, case Eyes: with the head turned 40°, the left eye alone, then the right alone, then both ahead are turned in the studio; in Blender both keep their place within 0.002 mm and their direction within 0.04° (#112) |
| J03 | Seen 2026-12-30: Bloodshot e09f8ba reads no joints or weights from a GLB file and refuses a skinned one; with the core of the studio as its package `limb` a scene has the 105 movements on 74 joints; elbows, a shoulder, a hip, an index tip and both eyes were turned there. A still shape loses the names of its materials. Written in docs/files.md, Probe results (#8) |
| J04 | Seen 2026-12-30: `scripts/install-bloodshot.mjs` puts the core into a Bloodshot checkout, whose compiler 0.0.23 passed its 177 tests; `probes/bloodshot_body_tests.blood` opens a project file in a scene there and bends an elbow to 45°, 95° and 60° (#8) |
| J05 | Seen 2026-12-30: `scripts/check-bloodshot.mjs`: the bent body leaves Bloodshot as a project file, as a file with skeleton that has the same joints, weights and numbers as the studio writes, and as a still shape through its own writer (#8) |
| J06 | Seen 2026-12-30: `scripts/check-bloodshot.mjs`, seven cases, three trips each: the returned project opens in the studio with every movement within 0.0001°, measurements unchanged, and surface byte for byte (#8) |
| J10 | Seen 2026-12-30: `scripts/check-bloodshot.mjs`: the whole skin with its folds is within 0.0001 mm of the studio in Bloodshot, also after elbow, shoulder and hip were turned there. Both sides run the same core, so this shows that nothing is lost (#8) |
| J11 | Seen 2026-12-30: `scripts/check-bloodshot.mjs`, case Eyes: from an off-centre point under a turned head, the left eye alone, then the right alone, then both ahead are turned in Bloodshot; all angles come back within 0.0001° and the head stays (#8) |
| J07 | Seen 2026-12-30: `scripts/check-kite.mjs`: the studio knows 13 joints of Kite, made and written by Bloodshot e09f8ba, without help, takes its pose, and its file has every weight as it was (#117) |
| J08 | Seen 2026-12-30: `scripts/check-kite.mjs`, cases Neutral, Bent, Shaped and Digits, three trips each: an elbow or a fingertip turned in the studio stands in Bloodshot within 0.002 mm and 0.5° of the same character posed there by hand, its skin within 0.1 mm. Kite has no fingers of its own; the check adds them. Not covered: whether the pose passes through itself, since Kite does so at rest. Blocked: the big toe, which Kite does not have (#117, #118) |
| J09 | Seen 2026-12-30: exempt: the writer of Bloodshot e09f8ba, src/character/mesh/skin.blood, writes no shape keys, so its characters have no corrections to compare (#117) |
| K03 | Seen 2026-12-30: `scripts/check-broken.mjs` gives the core 1,000 damaged files of each of eight kinds. It always answers, what it refuses leaves the project as it was, and no body that passes through itself is opened, also not on a damaged surface. Damaged project files mostly stop at their checksum. `scripts/check-broken-page.mjs` does it in Chromium with 120 files, half of them while nothing can be saved, and with the file button: the project, its undo and its character stay. A cut project in the storage stays in the list, the others open, and a file that names a picture on another site makes no request. Closing during a save is G05 (#121) |
| K09 | Seen 2026-12-30: `scripts/check-contact.mjs` makes 5,000 edits by lot on the five bodies, of every kind the page has. A check that shares no code with the core found no crossing deeper than 0.001 mm, the rounding of the points it gets, in 8,773 surfaces, 5,208 of them on the way of a drag. Undo, redo and opening again gave the same body each time, and a refused edit changed nothing. Of 692 values that a touch stopped, 691 came back in one pull and 1 in small moves. On both sides forearm and torso, thigh and abdomen, hand and head, foot and calf, toes and the other foot, neighbouring fingers, and each finger with the palm or its own root stopped at a touch. It found joints that stayed stuck and a kept hand that blocked other edits, both fixed (#124). Thin plates, seams and contacts worked out by hand are in core/contact, kept ends in keep_tests.blood, export in L11; an answer cannot be late (L07) (#123) |
