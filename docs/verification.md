# Release checks

The results are in the [release decision](release.md) and the [evidence](evidence.md). Thresholds below are proposed engineering targets. NASA supplies the movement data only.

## Fixtures

| Fixture | Construction | Failure it exposes |
|---|---|---|
| Neutral | 1.80 m test body, metre bar, left hand red, right foot blue, forward marker | Unit, axis, handedness or scale errors |
| Bent | Right elbow 73°, left knee −60°, left wrist radial 12°, right forearm pronated 20° | Swapped sides, doubled twists and pose loss |
| Shaped | Bent with left forearm length, pelvis span, both foot scales and muscle halfway from default to approved maximum, and body mass halfway to its minimum | Stale bind matrices and accidental symmetry |
| Digits | In Extended, bend the left index distal joint and right great toe tip joint to half their reviewed or labelled supplemental flexion, leave opposite digits neutral | Missing distal bones and silently discarded weights |
| Boundary | One reviewed axis at a time at neutral, min, max and adjacent requests | Incorrect signs, bypasses and clamp drift |
| Stress | Reachable and unreachable targets, straight limbs, pinned feet and extreme shapes | Solver flips, instability, clipping and dropped frames |
| Damaged | Truncated archive, wrong hash, external URI, invalid weights, cyclic hierarchy, huge texture | Unsafe loads or partial replacement |

Store expected measurements independently from the code under test. Record browser, OS, CPU, GPU, driver, viewport, build, tool versions, fixture hashes and exact reproduction steps alongside results.

## Test procedure

1. **Motion** — run the [movement checks](#movement-checks) on both sides and all applicable input paths. Report verified axes over total requested axes for each mode.
2. **Appearance** — capture front, side, back and three-quarter views at neutral and paired extremes. Include close-ups of shoulders, wrists, fingers, hips, knees and feet. Inspect seams, joint collapse, accidental intersections and silhouettes. Record human review separately from numeric results.
3. **Storage** — save Bent and Shaped, reload, download, open the app in a fresh browser profile on a second machine, disconnect the network and load the downloaded file locally. Compare every authored value and resource hash. Simulate interruption, quota failure and competing writers. Confirm the last good revision remains readable.
4. **Responsiveness** — run the [continuous interaction checks](#continuous-interaction-checks) on each supported desktop browser. After 20 project swaps check GPU resource counts return to baseline.
5. **Exchange** — follow the cycle table below in each direction. Verify joint IDs or mapped equivalents and effective weights on every return. Test portable project recovery separately from GLB.
6. **Failure containment** — import Damaged into an unsaved project. Verify dirty state, undo history and the current character remain intact. Lose and restore the WebGL context mid-edit. Confirm a project download remains possible.

## Transform checks

Use the [shared conventions](studio.md#transform-conventions). A parent translates by (1, 2, 3) m and rotates +90° about Z. A child translates by (2, 0, 0) m and rotates +90° about Y. With unit scale the child origin lands at (1, 4, 3) m and its local point (1, 0, 0) lands at (1, 4, 2) m. Its world quaternion equals (−0.5, 0.5, 0.5, 0.5) up to a global sign. Repeat with the opposite quaternion sign. Reversing the product must fail. Require 0.01 mm position accuracy internally. Repeat through each adapter with the [exchange tolerances](#exchange-evidence).

## Control checks

**F15** — test at 1280 × 720 and 1920 × 1080 with browser zoom at 100% and 200%. Repeat with keyboard alone. Check all four viewport corners and an occluded finger. After selecting a part, its primary action must be directly available. At high zoom allow a scrollable dock, keep its active field and stop message visible and prevent the dock from covering the selected part. Verify accessible names, side labels, units, visible focus, target sizes, cancellation and single announcements. Test the same actions without colour cues.

**K10** — proposed usability threshold for a first pilot. Observe five first-time users individually. Without explaining the controls, ask each to bend the right elbow to 73°, find and curl the left index tip on an explicitly enabled Extended fixture, move the hand to the chest, explain the stop, move away and undo. Include a second task on a pinned limb. Record time, wrong-side edits, help requests and what each person thought the stop meant. At least four of five should complete each task without coaching within one minute per task. Any unreachable control or unrequested edit is a defect regardless of completion rate. A missing pilot remains pending.

## Browser tests

`npm test` runs `web/tests` in Chromium on the built page, with a real mouse, a finger and keys. Before each commit only `smoke.spec.js` runs. A test ends well only when the skin that went to the graphics card changed as it should, held no number that is not one, and the console had no error. `npx playwright test files` runs one file.

| File | What it does |
|---|---|
| `controls` | Every control of every part on all five bodies: typed, by arrow key, by its slider, and Reset. A refused number says why and moves nothing |
| `drag` | Every movement of the neutral body by its handle, the main joints of the others, a wrist and an ankle by their point, Keep in place |
| `session` | Find, Link sides, undo and redo, Escape, all bodies in one session, a body that is refused, the buttons around the picture, the eyes, Ranges, a reload |
| `files` | Projects, a project file, a pose or a still shape from a GLB file, a kept character, the ZIP file, a file that is none of ours |
| `tools` | The tools of the page as an agent calls them: the camera, what is shown, picking, a kept hand, why a change stops, the eyes, and what each answers when it is refused |
| `tool-files` | The tools that take and give files: a pose, joints under other names, a pose that a larger body refuses, a kept character, a still shape, projects |
| `trouble` | What the page says when it cannot start, loses the 3D picture, cannot fetch a body or cannot store a character |
| `mcp` | The MCP server as an agent starts it: every tool of the page, files out to its folder and back, projects after the window or the agent was closed, two agents at once |
| `phone` | 390 × 844 with a finger: nothing is cut off, targets are large enough, handle, slider, number, tap and swipe |

A failed test prints its message and puts one picture in `test-results/pictures`, with the body hidden.

**Why Playwright.** The makers of Blood have no browser tester. An unrelated one is called Bloodwright, [Thimorrow/bloodwright](https://github.com/Thimorrow/bloodwright), 0.1.4 on npm, whose checksum matched. On 30 December 2026 both ran the same 101 tests three times in turn with 8 workers on this busy computer, and all passed. Bloodwright took 105 to 119 s and Playwright 123 to 132 s. Bloodwright printed about 14 kB each time, because it has no short report, and Playwright 0.4 kB; for one failed test it was 2.7 kB and 1.7 kB. Bloodwright also refuses browser switches it does not know, and is an alpha version. Playwright stays, for the short output.

**Every line of the page.** `scripts/check-coverage.sh` builds the page with a source map and runs the same tests with Bloodwright 0.2.0, a pinned dev dependency, while Chromium records which code ran in each test. For each file of `web/src` it prints how many of its lines ran and which never did, and it fails when a line never ran or a test failed. A line counts when any part of it ran. On 31 December 2026 the 128 tests ran 2,474 of 2,474 lines. It takes about two minutes and is run by hand, not by `npm test` and not before a commit. The browser that the MCP server starts for itself is not recorded, which is why `tools` and `tool-files` call the tools on the page itself. Under Bloodwright a test does not see what the page writes to its console, so only Playwright checks that the console had no error.

## Contact tests

Use [body contact](contact.md) as a hard requirement. Run paired clear and obstructed cases on both sides. Surface checks must use independent reference geometry and recorded deformed vertices. For small fixtures compare against an exhaustive triangle-pair check independent of the runtime spatial index. Include analytic crossing times so a test that samples only the endpoints cannot pass.

| Case | Expected result |
|---|---|
| Straight sweep through a 10 mm slab spanning x = 0 to 10 mm | A point starting at −20 mm and ending at +30 mm first touches at 40% of travel. Both endpoints are clear. Stop from the near side |
| Curved fingertip sweep, opposing moving hands, edge crossing and coplanar overlap | Detect the intervening obstruction even with a single large pointer jump |
| Forearm against chest, thigh against abdomen, hand against face, foot against opposite calf | Stop before entry. Mark both parts and keep unrelated angles fixed |
| Each finger against palm, neighbouring digits, toes against shin or another foot | No omitted small parts. For geometrically unreachable test pairs use controlled obstacle fixtures or isolated test rigs |
| Joined seam, adjacent fold, same-region fold, enclosing shell | Pass the valid seam and reject the three invalid cases |
| Tangent fingertip, sliding contact and reverse drag | Allow touch, slide and immediate withdrawal. On simple approach fixtures stop within 0.5 mm on the clear side |
| Widen torso below a bent arm, shorten a pinned leg, activate an elbow corrective | Validate the actual deformed surface before display. Stop before contact becomes penetration or reach is lost |
| Mirror, reset, numeric entry, undo, redo and profile switch | Each operation produces a fully valid result or preserves the previous state. No partial linked edits |
| Invalid file, obstructed clip sample, recovery, changed bind or dropped corrective | No penetrating frame appears. An invalid result cannot enter storage or leave through export |
| Timeout, stale worker reply, context loss and incomplete geometry | Hold the verified pose, expose the failure and preserve the ability to cancel |

**Pin regression** — pin both wrists, turn linking off and request a right elbow bend that would move that wrist. Cancel preserves both pins. Release and apply on a clear path removes only the right pin. Undo restores both targets and angles, redo repeats the change. Repeat with an obstructed bend and confirm neither pin is released. Rotate the hand about the wrist and check its position remains pinned. Reopen from a portable file and check targets, poles and angles before any new edit.

A run fails on any penetration, even below an exchange tolerance. In a linked drag, use the same verified fraction of the requested change on both sides. Test the case where only the left side hits an obstacle. A system that refuses every move also fails. Require the paired clear controls, sliding and reversal to pass. Retain the last verified surface, attempted motion and offending region IDs for each failure.

## Clip tests

Use a one-second linear elbow rotation from 0° to 120° in open space. Frame 15 at 30 fps and frame 30 at 60 fps both select 0.5 s and 60°. Add a STEP channel changing at 0.5 s, a shorter track and an unanimated joint. Check the instant before and exactly at the step, the held endpoints and the unchanged joint. Test a cubic translation from 0 to 1 m over two seconds with zero tangents. At 0.5 s expect 0.15625 m. Try duplicate clip names, no clip, a last key at 0.991 s, invalid time and an obstructed middle sample with clear endpoints. Verify that changing the selection never commits. Save the chosen clear pose, remove the source file, reopen and compare the two constant output samples.

## Movement checks

- Test individual source endpoints in an unobstructed calibration fixture. In the full body a verified contact can stop a motion earlier. Record the source limit and the actual stop separately. Never disable contact to reach a nominal endpoint in the editor.
- For each reviewed axis in its reference posture, compare **requested**, **expected**, **applied** and **measured** signed angles. Use independently reviewed endpoints and markers. Assert that an in-range request reaches its value and an out-of-range request reaches the correct endpoint. For isolated direct edits use 0.01° tolerance on the applied and measured result. Check that the parent and opposite limb stay fixed with linking off. An axis that stays neutral cannot pass.
- For B04 use a synthetic 0.300 m forearm. In the fixed elbow frame, put the elbow at the origin and the neutral wrist on −Y. Flex towards +Z. At 73° the wrist must reach (0, −0.087712, 0.286891) m. A 150° request clamps to 130° and reaches (0, 0.192836, 0.229813) m. Check each position within 0.1 mm. These distances describe the test fixture only.
- For C10 place a marker on the thumb side of the palm, away from the elbow–wrist axis. Keep the wrist neutral. Compare the signed rotation of the projected marker around that axis with the calibrated reference for −80°, 0° and +80° on both sides. A stationary wrist centre alone cannot demonstrate twist.
- Repeat applicable cases through typed input, sliders, handles, mirror, undo, redo, reload and import. For locked or rejected requests check the reason and unchanged pose. For a solver with multiple valid answers require a reachable target within 5 mm and all limits respected. For an unreachable one verify the reported residual against measured distance. If an obstacle blocks an otherwise reachable target, require a stop on the requested path and no alternate limb motion. Imported angles must respect limits after validation even when the exchange tolerance allows small transport errors.

## Gaze checks

Use the [gaze fixture](gaze.md#repeat-the-fixture) and repeat on the assembled head. The full rig must pass these checks independently of the standalone result.

- With the supplemental controls enabled start in Together at neutral. Request +15° yaw and +5° elevation. Unlock each side in turn. Only the chosen eye changes. Reset both, undo and redo. Preserve all body angles and the camera.
- Use centred depths of 3 m and 0.18 m, then (70, 30, 350) mm off centre. Both forward rays must pass within 0.1 mm of the reachable target in the native rig. Confirm the near inward angle is greater. Change depth via keyboard and then drag immediately. Test Shift-drag, Escape, relinking and a head rotation.
- Check every angular endpoint, a diagonal outside the allowed ellipse, a point behind the head and a target reachable by only one eye. Keep the shared target valid at the stop. Reject displaced imports. No pivot drift beyond 0.001 mm in head space. A contacting lid or finger takes precedence over angular reach.
- Save and reopen all modes. Verify target, side and both orientations after a head reshape. For the benchmark add a target sweep with changing depth. In the control pilot ask each artist to focus both eyes on a near point, unlock only the right and then reset both.
- For each of the four exchange routes, start from the off-centre target pose under a rotated head. In the destination set only the left eye to 12° yaw and 0° elevation. On the returned pair set only the right to −8° yaw and +4° elevation in the next cycle. In the third cycle reset both to neutral. Measure both rotations, head-local pivots and unchanged head pose after each return. Use ≤0.5° angular error and ≤0.01 mm pivot error for exchange. Missing, swapped, flattened or penetrating eyes fail the route.

## Hardware tiers

These are proposed benchmark configurations. Support remains unverified until measured.

| Tier | CPU and graphics | Memory | Display and power |
|---|---|---|---|
| Minimum target | Intel Core i5-1135G7 with integrated Iris Xe | 8 GB dual-channel | 1080p, 60 Hz, plugged in |
| Reference | AMD Ryzen 5 5600 with GeForce RTX 3060 | 16 GB | 1080p, 60 Hz, plugged in |

Record the exact OS, driver, active GPU, power mode and browser build. Run Chrome and Firefox on both named systems. Test Safari separately on recorded compatible Mac hardware before claiming support. Log any hardware substitution separately and leave the missing tier pending. Use the same scene, quality and timing targets for both tiers.

## Continuous interaction checks

**L12 early experiment.** Use a procedural 60k-triangle surface with prerecorded vertex trajectories for a thin fingertip approaching a torso, sliding, withdrawing and crossing the surface in one oversized step. Include the curved sweep and moving obstacle cases. Measure time for updating bounds, surface tests and stop refinement separately on development hardware. Record false stops, missed crossings and the longest wait. A missed crossing blocks integration. Use the timing data to plan optimizations. This experiment cannot replace full editor tests.

**K01 and K08.** Run the [hardware matrix](#hardware-tiers) with contact checks enabled. Warm up for 5 seconds. Use a recorded, continuously changing input path for orbit, limb dragging and shape dragging. Keep the timing path clear and within range. Add a separate repeated approach, stop and reversal trace at fingertip scale. During deliberate holds count contact feedback latency rather than unchanged frames. Require the same latency budget and immediate response on reversal. Run each for 30 seconds three times at the [full scene budget](studio.md#real-time-budget).

Compute frame intervals only over continuous active motion. Count frames that submit the changed view or pose. Include gaps from each motion segment’s start to its first update and last update to finish. Exclude only the intentional stopped intervals identified in the input recording. A missed reversal counts as a failure. Record wall time, submitted frames, worst gap and input-to-submission latency. Require every run to meet a median interval ≤17 ms, p95 ≤25 ms, p95 latency ≤50 ms and a proposed maximum gap of 100 ms. Reject an empty trace or a missing final input. Report reduced-quality runs separately.

Check the measurement code with a synthetic 30-second trace of 1,440 intervals at 60 Hz and one six-second freeze. Median and p95 are both about 16.7 ms. The gap check must fail.

## Save ordering checks

At G13 and G14 invoke the save and switch commands directly. Repeat through the interface after G12. Use a controllable storage delay and a fake clock. Inspect persisted revisions as well as visible status.

1. Pause the autosave of a 73° elbow after 750 ms idle. Edit to 95° and click Save. Complete the old write. The new edit must still be dirty or saving. Complete the queued save and verify that reload restores 95°.
2. Repeat with quota failure on the queued save. Reload a separate copy of the last good revision and expect 73°. Download the active project and expect 95° on another machine.
3. Switch projects during the first write. Verify that success and failure callbacks cannot change the new project’s name, content, status or history. Repeat after reopening the original project ID in a fresh session.
4. Start two tabs at the same revision. Commit one and attempt to save the stale tab. Verify the first result survives and the stale tab can save a separate copy.

## Exchange cycles

For each A → B → A route, start with the authored input in A. Make exactly the indicated edit in B. Feed each returned result into the next cycle without reloading the original. Compare to an independent expected result at every step. Angles below are signed source degrees except for the labelled Extended controls. Keep every other local angle, rest dimension and material unchanged.

| Input | Edited control | Start | Cycle 1 | Cycle 2 | Cycle 3 | Additional check |
|---|---|---|---|---|---|---|
| Neutral | Left elbow | 0° | 45° | 0° | 45° | Right elbow stays at zero |
| Bent | Right elbow | 73° | 95° | 73° | 95° | Left knee stays at −60° |
| Shaped | Left elbow | 0° | 60° | 0° | 60° | Asymmetric forearm lengths survive all trips |
| Digits | Left index distal flexion | Half | Zero | Half | Zero | Right great toe stays at half flexion |

“Half” means halfway from neutral to the fixture’s approved flexion endpoint. Record exact angles and dimensions in the fixture manifest before testing. If a necessary control is unavailable mark that case blocked. Never replace it with a different digit. For each production corrective, add a separate case that cycles from neutral to its recorded activation peak, back to neutral, then to peak. Capture the target surface before returning the pose. Use the same surface tolerance at each step. If E14 found no required correctives, retain its visual review as exemption evidence.

## Exchange evidence

| Route | Geometry | Materials | Editable rig | Changed pose | Corrections | Report |
|---|---|---|---|---|---|---|
| Studio → Blender → Studio | Pass: at rest and as opened within 0.001 mm | Pass: names, colours and roughness unchanged | Pass: joints within 0.001 mm, also after saving and reopening, and the skin weights are the same | Pass: seven cases, three cycles each, every movement within 0.001° on return | Blocked in Blender: up to 18 mm at an elbow, 49 mm at a hip and 75 mm at a shoulder. Worked out again on return. Knee, wrist, neck and toes not turned there | [Measured](files.md#pose-dependent-deformation) with `scripts/check-blender.mjs`, 30 December 2026, Blender 5.3.1 |
| Blender → Studio → Blender | Pass: at rest within 0.003 mm | Pass: unchanged | Pass: main bones without known names are matched by hand; reopens in Blender with all bones and the same skin weights | Pass: five cases, three cycles each, joints within 0.003 mm, turns within 0.04°. A fingertip bent in the studio is bent right but points 2.4° away. Shaped without another hip width. Passing through itself not judged: the test skin does so at rest. Blocked: right great toe, which Blender's human skeleton does not have | Blocked in the returned file: a shape key keeps the value it had, up to 8.3 mm off at the elbow. Right in the first project, where its driver works | [Measured](files.md#returning-an-imported-rig) with `scripts/check-native.mjs`, 30 December 2026, Blender 5.3.1 |
| Studio → Bloodshot → Studio | Pass: within 0.0001 mm | Pass: colours and roughness unchanged, also [in pictures](files.md#probe-results-and-chosen-routes); the names of materials are lost in a still shape, not in the project | Pass with the studio's core as a package there: elbows, a shoulder, a hip, an index tip and both eyes turned. Bloodshot's own reader refuses a skeleton | Pass: seven cases, three cycles each, every movement within 0.0001° | Same as the studio within 0.0001 mm there and on return. Both sides run the same core, so this shows that nothing is lost, not that the folds are right | [Measured](files.md#probe-results-and-chosen-routes) with `scripts/check-bloodshot.mjs`, 30 December 2026, Bloodshot e09f8ba |
| Bloodshot → Studio → Bloodshot | Pass: at rest the same in the studio's file. Bloodshot then uses its own shape | Pass: colours and material unchanged in the studio's file | Pass: known without help, weights unchanged in the studio's file. Bloodshot takes the pose from it through a reader of ours, not with its own | Pass: four cases, three cycles each, joints within 0.002 mm, turns within 0.02° and skin within 0.002 mm; at the bent fingertip 0.5° and 0.1 mm. Passing through itself not judged: Kite does so at rest. Blocked: right great toe and both eyes, which it does not have | Not needed: Bloodshot writes no corrections for its characters | [Measured](files.md#probe-results-and-chosen-routes) with `scripts/check-kite.mjs`, 30 December 2026, Bloodshot e09f8ba |

Record each fixture and direction separately. Include the source and returned files, actual tool build, settings, log and measured differences. First compare neutral geometry in bind space. Then compare the edited pose against its own expected deformed surface. Report missing joints even when the mesh looks unchanged. If a digit cannot be posed, mark the test blocked.

Measure neutral height error ≤0.1%, joint centres within 2 mm, anatomical angles within 0.5° and sampled deformed surfaces within 3 mm in common world coordinates. Compare surfaces by nearest point in both directions when topology changes. Check per-vertex weight sums within 0.0001 of one and mapped per-joint weights within 0.001 of their reference on corresponding vertices, correct joint assignments, readable embedded textures and unchanged side markers. Compare material parameters independently of lighting.

A returned surface that penetrates fails even inside the 3 mm comparison tolerance. Record the offending tool and stage. Never accept it as an editable pose. A static pass covers geometry and materials only. Require a real editable target joint and a returned change for rig and pose passes. Record unsupported controls and conversion losses in the export dialog and compatibility guide. Keep unmet requirements open even when a partial workflow is usable.

## Release decisions

- **K01–K04 and K08–K10** require recorded runs. Both hardware tiers, the full gaze checks, contact prevention and the control checks must pass. A missing run is pending. A failed budget, lost project, bypassed limit or unresolved visual failure blocks the affected release. Use the [desktop scene budget](studio.md#real-time-budget) at full quality for the baseline. Reduced-quality runs cannot replace it.
- **K05** collects 4 routes × 4 fixtures × 3 cycles = 48 base returns plus 12 gaze returns and the applicable correction cases. Record passed, failed, blocked or pending for each. A route passes only if every required comparison passes. Unknown correspondence prevents a weight pass. A documented exemption is allowed only for a genuinely absent corrective.
- **K07** reports each route and each axis independently. A completed audit can record failure. Full release requires the baseline checks, all four passing routes and [complete NASA limb coverage](motion.md#coverage-and-release). A row that only a person, another computer or another program can supply may be blocked with its reason, and does not hold up a limited preview. The preview must list it, with its missing controls and unavailable directions. Before the studio is offered to artists run the contact and control checks for every exposed feature. An unverified feature stays disabled. Repeat affected checks when a profile, mesh, adapter or tool version changes.
