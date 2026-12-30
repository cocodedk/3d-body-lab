# Implementation checklist

Follow **Needs** rather than numeric order. A dash means ready to start. Every plain ID must be complete. Split repeated work into one child issue per axis, mesh region or target capability. Attach a test or capture to each completed ID.

- ☐ Open. Leave unattempted work open.
- ☑ Complete. A failed capability probe can complete a diagnostic task with a recorded result. It cannot demonstrate a working feature. Waive a conditional adapter only with passing native round-trip evidence.
- ⛔ Blocked. Append the reason after “Blocked —” in the acceptance cell. Restore ☐ when unblocked.

Only the review tasks P05, K05 and K07 use **?** after an ID. Review each such item when it has evidence of completion or a documented blocker on its required path. Pending work still has to wait. A review can record a blocked direction without unlocking that direction. Revisit the decision when the blocker clears.

If P05 proceeds with an unavailable tool, append “Deferred P03 — reason” or “Deferred P04 — reason” to its acceptance cell. That preserves the original mesh decision during a retry. Update it when evidence arrives. For a changed release result, tool version or exposed feature reopen K05, K07 and K06 together before clearing the blocker. An old release audit cannot stand in for the new result.

## P Early exchange experiment

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ P01 | — | Define an asymmetric arm, wrist and one finger with marked vertices | Hand-calculated rest and bent landmark coordinates recorded |
| ☑ P02 | P01 | Prepare static and weighted GLBs of the same arm | Validator passes and a neutral reader reproduces the reference |
| ☑ P03 | I01 | Attempt elbow and finger edits in Blender | Record comparison with P01 or the first unsupported operation |
| ☑ P04 | J01 | Attempt elbow and finger edits in Bloodshot | Record the first unsupported operation or measured results for each joint |
| ☑ P05 | P02 P03? P04? | Choose transport per target from P03 and P04 | Record evidence, adapter work and blockers before committing to mesh topology. Preserve the skinned reference asset for any deferred probe |

## A Runtime and evidence

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ A01 | — | Pin toolchain and add empty application | Clean install starts in a browser |
| ☑ A02 | A01 | Add unit and browser test runners | One smoke test runs in each |
| ☑ A03 | A02 | Probe WebGL 2 on startup | Disabled context shows recovery guidance |
| ☑ A04 | A03 | Render metre grid and axis marker | One unit spans one grid cell |
| ☑ A05 | A04 | Add orbit, zoom and frame selection | Resizing preserves aspect and focus |
| ☑ A09 | A05 | Add pan | Camera and target translate together without changing their separation |
| ☑ A10 | A09 | Add front, side and back commands | All three directions preserve centre and distance with Y up |
| ☑ A06 | A10 | Define neutral joint IDs and parent graph | Reject cycles and duplicate IDs |
| ☑ A11 | A06 | Share [transform conventions](studio.md#transform-conventions) across modules | Internal [transform checks](verification.md#transform-checks) pass for composition, signs and parent space |
| ☑ A07 | A11 | Define motion record schema | Reject missing source and invalid endpoints |
| ☑ A08 | A07 | Record development hardware and frame timing | Record drawing buffer size and reject the [synthetic freeze](verification.md#continuous-interaction-checks) |

## B First elbow

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ B01 | A08 | Verify page 343 elbow diagram and encode a reviewed row | Record axis and neutral posture with the citation |
| ☑ B02 | B01 | Draw right upper arm and forearm | Upper-arm tip and forearm root share one elbow pivot. Shoulder and wrist remain distinct |
| ☑ B03 | B02 | Implement signed clamp | Requests −1, 0, 130, 131 yield 0, 0, 130, 130 |
| ☑ B04 | B03 | Apply elbow rotation about pivot | Wrist follows the [reference positions](verification.md#movement-checks) at 73° and the upper stop |
| ☑ B05 | B04 | Bind numeric input and slider | Both show identical applied degrees |
| ☑ B15 | B05 | Put Bend, degrees and reset beside the selected elbow | Primary controls stay visible at both viewport edges with keyboard focus |
| ☑ B06 | B15 | Add selectable elbow arc | Dragging past the stop shows the limit |
| ☑ B07 | B06 | Add gesture transactions | Escape cancels and undo reverses one drag |
| ☑ B13 | B07 | Redo a committed drag | Bend to 73°, undo, redo and recover exactly 73° in one step |
| ☑ B14 | B13 | Handle history branching | Cancel keeps redo available and a committed replacement edit clears it |
| ☑ B08 | B14 | Serialize a minimal project revision | Decode reproduces joint IDs and angles |
| ☑ B09 | B08 | Persist in IndexedDB | Reload restores a 73° bend |
| ☑ B10 | B09 | Bind a simple elbow sleeve | Marked seam remains joined during flexion |
| ☑ B11 | B10 | Change forearm length from the template | At 73° the wrist radius grows by 10% and the elbow stays fixed |
| ☑ B12 | B11 | Replay the sleeve edit 100 times | Restored landmarks drift less than 0.1 mm and frame timings are recorded |

## C Anatomical controls

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ C01 | B12 | Create coverage register from motion ledger | Every row has a status and page |
| ☑ C02 | C01 | Review neck discrepancy and transverse starting poses | Document evidence or explicit pending flags |
| ☑ C03 | C02 | Build pelvis, spine and head chain | Moving root carries every child once |
| ☑ C20 | C03 | Define neutral mannequin landmark coordinates | Independent reference records crown, soles, pivots, side markers and metre scale |
| ☑ C04 | C20 | Add bilateral arm and leg chains | Neutral landmarks match C20 |
| ☑ C21 | C04 | Toggle floor, skeleton and timing readout | Visibility changes preserve world coordinates and authored values |
| ☑ C05 | C21 | Calibrate mirrored joint frames | Named flexion follows the correct direction on both sides |
| ☑ C06 | C05 | Generate endpoint tests from reviewed records | Assert expected signed angles using independently reviewed cases as each control lands |
| ☑ C07 | C06 | Clone elbow controls to left side | Either elbow can move independently |
| ☑ C08 | C07 | Apply shoulder elevation in both planes | Front and side landmark tests pass |
| ☑ C09 | C08 | Map shoulder rotation in reviewed postures | Overlapping allowances cannot accumulate |
| ☑ C10 | C09 | Distribute forearm twist | Off-axis palm marker reaches the signed angle on both sides with elbow fixed |
| ☑ C11 | C10 | Add wrist flexion and deviation | Radial movement follows the thumb |
| ☑ C12 | C11 | Add hip flexion and abduction | Pelvis stays fixed through each sweep |
| ☑ C13 | C12 | Add hip rotation and transverse checks | Only applicable rules activate |
| ☑ C14 | C13 | Add knee hinge | Extension stops at neutral |
| ☑ C15 | C14 | Add ankle pitch | Heel and toe follow the foot |
| ☑ C16 | C15 | Distribute torso bending and twist | Measured totals match source limits |
| ☑ C17 | C16 | Add reviewed neck axes | Asymmetric turns survive save and reload |
| ☑ C18 | C17 | Validate combined rotations | Order independence, posture boundaries and atomic rejection pass the [combined rotation checks](motion.md#combined-rotation-decisions) |
| ☑ C19 | C18 | Distinguish combined reach from independent checks | Unverified combinations display the notice without claiming anatomical validity |

## D Hands, feet and coverage

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ D01 | C19 | Inventory missing independent axes | Every digit and unsupported motion has a register entry |
| ☑ D02 | D01 | Research supplemental ranges per missing axis | Each entry has a reviewed source or explicit gap |
| ☑ D03 | D02 | Build one index finger chain | Knuckle motion carries its descendants |
| ☑ D04 | D03 | Expand fingers across both hands | Each finger bends independently with labelled Extended test bounds |
| ☑ D05 | D04 | Build opposed thumb frames | Thumb movement mirrors anatomically |
| ☑ D06 | D05 | Build individual toe chains | Each toe moves without its neighbour |
| ☑ D10 | D06 | Bind individual finger and toe controls | Every listed segment can move under its allowed profile or has an explicit locked reason |
| ☑ D11 | D10 | Bind finger spread and thumb opposition | Check direction, bounds and isolation on each side |
| ☑ D07 | D11 | Expose reviewed or artist-defined foot roll | Unsupported roll locks in NASA only |
| ☑ D08 | D07 | Add source badges and profile switching | Preview changes before resetting unsupported axes |
| ☑ D09 | D08 | Audit coverage on both sides | Report unverified axes separately from verified ones |

## L Body contact

Start with two moving triangles and a synthetic fingertip after B04. Prove the [contact behaviour](contact.md) before scaling up to the skinned mesh. Staged fixtures are internal tests. Expose a control to artists only after its whole motion path is checked.

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ L01 | B04 | Build clear, touching, crossing and contained geometry fixtures | Independent expected results include an edge crossing and a fast pass with clear endpoints |
| ☑ L02 | L01 | Classify static surface contact and penetration | Tangency passes. Crossing, containment and unresolved geometry never enter the scene |
| ☑ L03 | L02 | Check shared features and neighbouring folds | A joined seam passes. A fold through the same seam fails |
| ☑ L04 | L03 | Check a swept motion between legal endpoints | Straight, curved and mutually moving crossing fixtures stop before entry |
| ☑ L05 | L04 B07 | Stop and reverse a synthetic fingertip drag | Continued inward input holds. Reversing immediately separates. Escape returns to the start |
| ☑ L12 | L05 A08 | Replay a dense synthetic fingertip sweep | Measure the [early contact workload](verification.md#continuous-interaction-checks) and record bottlenecks before mesh integration |
| ☑ L06 | L12 E03 | Refit bounds and test the complete posed mesh | Compare with exhaustive small-mesh checks. Every finger, toe and moving region is included |
| ☑ L07 | L06 | Gate rendering and history on verified motion | A delayed or failed check cannot publish a stale frame, undo entry or save |
| ☑ L08 | L07 E15 | Compare the corrected render surface with collision geometry | Shape extremes and corrective peaks pass the surface cases in [contact tests](verification.md#contact-tests) |
| ☑ L09 | L08 F08 | Check target drags, pins and shape changes together | Stop at the first obstruction. No alternate route, unrequested joint edit or silent release |
| ☑ L10 | L09 G09 | Gate project load, recovery and migration | An intersecting saved pose cannot replace an open project |
| ☑ L11 | L10 H16 H11 | Inspect decoded rigged and baked outputs | A safe source whose exported surface penetrates cannot be downloaded as a character |

## E Body shaping

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ E01 | D09 P05 | Select original creation or a licensed asset and document rights | Manifest permits intended redistribution |
| ☑ E16 | E01 | Create or acquire the neutral mesh under E01 terms | Reusable mesh has distinct digits, eyelids and socket cavities |
| ☑ E17 | E16 | Align mesh and mark landmarks | Matching joint centres, metre scale and bind-to-zero transform recorded |
| ☑ E18 | E17 M03 | Audit topology and freeze template | Steps 1–3 of the [base body workflow](studio.md#base-body-workflow) pass with indexed mesh hash and reference views |
| ☑ E02 | E18 | Bind continuous body to rest skeleton | Neutral vertices remain stationary |
| ☑ E03 | E02 | Check skin weights | Weights sum to one with at most four influences |
| ☑ E04 | L07 | Add stature and computed height | Changing height once scales body once |
| ☑ E13 | E04 | Set up independent and linked edits on paired test limbs | Only the chosen side changes. Link sides preserves existing offsets |
| ☑ E05 | E13 | Add shoulder and pelvic widths | Joint centres track the new spans |
| ☑ E06 | E05 | Add torso length | Neck and shoulders translate together |
| ☑ E07 | E06 | Add upper arm and forearm lengths | Elbow and wrist pivots follow each edit |
| ☑ E08 | E07 | Add thigh and shin lengths | Asymmetric edits leave the root fixed |
| ☑ E20 | E08 | Add Place on floor | Only the explicit command grounds the lower sole and undo restores the root |
| ☑ E09 | E20 | Add hand and foot scale | Digit roots stay attached |
| ☑ E10 | E09 | Add chest, waist and hip morphs | Each control changes its intended cross-section |
| ☑ E11 | E10 | Add muscle and head shape controls | Neutral settings recover original surface |
| ☑ E12 | E11 | Rebuild binds and reapply pose on edits | Bent elbows keep their angles while reshaping |
| ☑ E19 | E12 | Calibrate each shape control | Step 4 of the base body workflow passes with recorded defaults, bounds and blocked combinations |
| ☑ E14 | E19 | Review shoulder, elbow, hip and knee deformation | Extreme pose images identify folding and volume loss |
| ☑ E15 | E14 | Add corrections for remaining failures or record a clean E14 review | Record approval of corrected views or the clean review |

## F Posing workflow

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ F01 | L08 | Connect body tree and picking | Tree and viewport select the same joint |
| ☑ F10 | F01 | Filter tree by side and part | Clearing a filter retains the selected joint |
| ☑ F13 | F10 | Add the [selected-part controls](studio.md#controls-within-reach) and overlap chooser | On the Extended fixture find a hidden fingertip by name and bend it without settings or camera movement |
| ☑ F02 | F13 | Add keyboard stepping and reset | All enabled axes are usable without a pointer and locked axes explain why |
| ☑ F03 | F02 | Add pose mirror | Double mirror restores a pose within shared bounds and reports asymmetric clipping outside them |
| ☑ F04 | F03 | Offer Move target for one arm | Show affected joints before the first drag. Reach a clear wrist target within 5 mm |
| ☑ F05 | F04 | Add elbow pole and singularity handling | Straightening produces no sudden flip |
| ☑ F06 | F05 | Constrain each solver iteration | Unreachable goal shows residual and keeps valid angles |
| ☑ F07 | F06 | Extend to second arm and both legs | Four targets move independently by keyboard and pointer |
| ☑ F08 | F07 | Pin hands and feet during reshape | Reachable pins hold. Stop before a pinned target would be missed by over 5 mm |
| ☑ F14 | F08 | Resolve manual edits on [pinned chains](studio.md#pinned-limbs) | Release and apply affects only named pins. Cancel and invalid edits preserve every pin |
| ☑ F09 | L09 F14 | Explain a stop beside the active control | Name both touching parts, distinguish limits from pins and contact, and offer a hint without changing the pose |
| ☑ F15 | F09 | Test reachability of controls at desktop widths and zoom | [Control checks](verification.md#control-checks) pass for keyboard, pointer, focus and visibility |
| ☑ F11 | F15 | Validate history across linked edits | One undo restores pinned, mirrored and profile edits individually |
| ☑ F12 | F11 | Reset complete pose | A clear reset removes pins, keeps shape and reverses in one undo. A blocked reset preserves every pin |

## M Eye movement

Use the [standalone study](gaze.md) as a reference. These rows cover full studio integration. They stay open until the head and editor satisfy the [gaze checks](verification.md#gaze-checks).

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ M01 | A11 C03 | Define anatomical left and right eye frames | Rotating the head transforms each optical axis and pivot once |
| ☑ M02 | M01 D08 | Register supplemental eye limits | Strict mode stays locked. Enabling gaze uses labelled bounds and zero translation |
| ☑ M03 | M02 E17 L03 | Fit both globes to the neutral head | Socket cavities and lid surfaces pass the static check with both pivots fixed |
| ☑ M04 | M03 L08 | Test swept rotations on the shaped head | Stop before any penetration including contact with a finger |
| ☑ M05 | M04 F13 | Start in Together and add Reset gaze | Direct edits rotate both eyes. Reset and undo preserve the body |
| ☑ M06 | M05 | Unlock either eye and relink explicitly | Other eye holds still. Relinking uses the selected direction |
| ☑ M07 | M05 | Solve shared gaze from both pivots | Near, far and off-centre rays meet the same point or stop together |
| ☑ M08 | M07 | Drag a 3D point and expose keyboard depth | Depth then drag works without a missed gesture. Camera movement never steers gaze |
| ☑ M09 | M06 M08 G01 | Persist gaze through native saves and history | Reopen all modes and validate a shaped head without eye drift |
| ☑ M10 | M09 H14 | Preserve paired local rotations across the adapter boundary | Nonidentity head fixture passes. Reject a missing, rolled or displaced eye in the rigid format |

## G Durable projects

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ G01 | F12 | Implement full project schema | Round-trip shape, pose, profile, camera, world targets and poles without a fresh solve |
| ☑ G02 | G01 | Bundle assets with hashes | Offline reopen works in a clean browser profile |
| ☑ G03 | G02 | Validate archive paths and budgets | Unsafe or oversized input leaves scene intact |
| ☑ G04 | G03 | Add schema migration fixture | Old copy upgrades and future version fails safely |
| ☑ G05 | G04 | Commit atomic autosave revisions | Interrupted write leaves previous revision loadable |
| ☑ G13 | G05 | Serialize overlapping saves per project | A delayed 73° save cannot mark a later 95° edit clean or overwrite a newer revision |
| ☑ G14 | G13 | Isolate pending saves across project switches | A late result for project A leaves project B and its dirty state untouched |
| ☑ G06 | G14 | Handle conflicting tabs and quota | No silent overwrite and download remains available |
| ☑ G07 | G06 | Add project picker and recovery copy | Recovery keeps original revision accessible |
| ☑ G11 | G07 | Guard replacement of unsaved projects | Cancelling New or Open leaves edits and history intact |
| ☑ G12 | G11 | Expose Save and Download separately | Pending, committed and failed saves show distinct states and download works independently |
| ☑ G08 | G12 | Run export size preflight | At-limit file reopens and over-limit failure preserves the revision |
| ☑ G09 | G08 | Verify profile provenance | Altered limits lose verified status and cannot replace trusted rules |
| ⛔ G10 | L10 | Test a second machine with independent browser storage | Portable project restores while asset network requests are blocked. Blocked — it takes a second computer with its own browser storage, which only Babak can provide |

## H Shared GLB pipeline

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ H01 | A08 P02 | Build asymmetric reference fixture | Known positions, weights, transform markers and materials are recorded |
| ☑ H02 | H01 L08 | Export baked pose | Validator passes and surface matches viewport |
| ☑ H03 | H02 | Export rest mesh and skin | Rest skin matrices reproduce neutral surface |
| ☑ H04 | H03 | Write named pose clip | Both samples reproduce joint angles and default transforms remain neutral |
| ☑ H11 | H04 | Sample pose-dependent corrections or record E14 exemption | Neutral and both samples pass the [deformation contract](files.md#pose-dependent-deformation) |
| ☑ H05 | H04 | Read self-contained GLB in isolation | Unsupported files cannot replace active project |
| ☑ H12 | H05 | Select a clip | Multiple clips require explicit choice. With none, identify the default transforms |
| ☑ H17 | H12 | Add seconds, frame number and rate for [pose extraction](files.md#extract-a-pose-from-a-clip) | Changing rate preserves time and Last Key reaches fractional endpoints |
| ☑ H18 | H17 | Evaluate every channel at the selected time off screen | [Clip tests](verification.md#clip-tests) pass for different key times, interpolation and unanimated properties |
| ☑ H06 | H18 | Map known rig by IDs | Left and right survive shuffled node order |
| ☑ H07 | H06 | Add manual mapping and rest alignment | Renamed rig transfers a known bend |
| ☑ H08 | H07 | Route incoming poses through limits | Artist sees every correction before applying |
| ☑ H19 | H08 L09 F14 | Validate one sample and transfer its pose | Intersecting frames stay off screen. Transfer is one undoable edit and Cancel changes nothing |
| ☑ H09 | H19 | Support static reference imports | Unrigged mesh opens with editing limitations shown |
| ☑ H15 | H19 L10 | Persist an imported rig with its source geometry | Reopen without the original GLB and compare rest frames, bind matrices, mesh and weights |
| ☑ H16 | H15 | Export a pose through the inverse joint mapping | An edited foreign rig keeps its hierarchy and untouched helper transforms |
| ☑ H10 | H09 H16 | Write exchange bundle and reconcile changes | Modified GLB triggers comparison before project restore |
| ☑ H13 | H10 L11 | Display per-feature losses before adoption or export | Unsupported correction and dropped material are named. Cancelling import preserves unsaved edits and history |
| ☑ H14 | H13 F06 | Recheck combined rules on external input | Solver and import repeat the C18 rejection test without partial edits |

## I Blender

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ I01 | P02 | Pin Blender and probe a known skinned GLB | Record version, settings and feature survival |
| ☑ I02 | H14 I01 | Open studio fixture and inspect armature | Rest and posed frame match landmarks |
| ☑ I03 | I02 | Edit elbow, save and reopen Blender project | Edit survives native reopen |
| ☑ I04 | I03 | Export back and compare in studio | Edited angle and untouched side pass tolerances |
| ☑ I08 | I04 | Verify Studio-first corrections in Blender | Compare edited surface in Blender and after return or document E14 exemption |
| ☑ I05 | H14 I01 | Import independent Blender fixture | Renamed bones can be mapped without studio metadata |
| ☑ I06 | I05 | Return a Studio edit to the independent Blender rig | Reopened Blender action and digit changes pass the reverse route |
| ☑ I07 | I06 | Verify Blender-first corrections | Compare the Studio edit and its return to Blender or document E14 exemption |
| ☑ I09 | M10 I04 | Return a Studio-first gaze through Blender | Both optical axes pass the three gaze edits |
| ☑ I10 | M10 I06 | Return a Blender-first gaze through Studio | Left and right edits remain independent on return |

## J Bloodshot

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ☑ J01 | P02 | Pin Bloodshot and probe known GLB import and export | Record commands and capability matrix |
| ☑ J02 | H14 J01 | Load static studio fixture and render reference views | Scale, side markers and materials are correct |
| ☑ J03 | H14 J01 | Probe skin and pose access on the rigged fixture | Document writable joints and any dropped data |
| ☑ J04 | J03 | Bridge missing rig reads if necessary | Target can edit studio elbow or gap remains blocked |
| ☑ J05 | J04 | Bridge missing rig writes if necessary | Target edit reaches GLB or companion data |
| ☑ J06 | J05 | Reimport edited target character | Edited pose and weights pass tolerances |
| ☑ J10 | J06 | Verify Studio-first corrections in Bloodshot | Compare edited surface in Bloodshot and after return or document E14 exemption |
| ☑ J07 | H14 J01 | Import independent Bloodshot fixture | Verify rig mapping and skin weights or keep blocked |
| ☑ J08 | J07 | Return a Studio edit to an independent Bloodshot rig | Re-evaluated target vertices and digit changes pass the reverse route |
| ☑ J09 | J08 | Verify Bloodshot-first corrections | Compare the Studio edit and its return to Bloodshot or document E14 exemption |
| ☑ J11 | M10 J06 | Return a Studio-first gaze through Bloodshot | Check each eye after target edits and preserve the head transform |
| ⛔ J12 | M10 J08 | Return a Bloodshot-first gaze through Studio | Verify both eye edits on the independently authored rig. Blocked — the characters of Bloodshot e09f8ba have no eyes, so there is no gaze to return |

## K Release

Repeat the [transform checks](verification.md#transform-checks) and run the [three cycles](verification.md#exchange-cycles) during I02–I10 and J02–J12, independently for each direction. K05 consolidates the results. Keep unrun cases pending. When a prerequisite is blocked, record the affected cases as blocked and run the independent directions. Refresh K05 and subsequent decisions when the evidence changes. K05 and K07 are audits. Their completion never grants a pass to an untested feature.

| Done | Needs | Change | Acceptance check |
|---|---|---|---|
| ⛔ K01 | G07 M08 | Run full-quality traces on the [reference tier](verification.md#hardware-tiers) | Meet interval, latency and maximum gap budgets with collision checks enabled. Blocked — it needs the reference computer, which is not here |
| ⛔ K08 | G07 M08 | Repeat the same benchmark on the minimum tier | Report a separate measured result. A fast reference run cannot substitute. Blocked — it needs the smallest computer, which is not here |
| ☑ K09 | M10 | Run whole-body [contact tests](verification.md#contact-tests) | Zero penetrating previews, accepted poses, reopened projects or exported surfaces |
| ⛔ K10 | G12 M06 M08 | Observe first-time artists using the studio | [Control checks](verification.md#control-checks) pass without coaching. Blocked — it needs five people who have never used the studio, whom only Babak can invite |
| ☑ K02 | G12 | Exercise graphics context loss | Restore without losing committed edits |
| ☑ K03 | H14 | Run malformed input and recovery suite | No project loss or external fetch |
| ☑ K04 | H14 | Run full motion and shape matrix | Required visuals pass and unresolved axis coverage remains explicit |
| ☑ K05 | M10 I07? I08? I09? I10? J02? J09? J10? J11? J12? | Audit both exchange suites | Reconcile every fixture and direction against the [cycle table](verification.md#exchange-cycles) and record unresolved blockers |
| ☑ K07 | G10? K01? K02 K03 K04 K05 K08? K09 K10? | Reconcile every requested axis and exchange direction | Apply [release decisions](verification.md#release-decisions) to every result including blocked routes |
| ☑ K06 | K07 | Publish compatibility report and artist guide | Published claims match K07 decisions and measured results |
