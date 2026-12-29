# Movement specification

Use [NASA-STD-3001 Volume 2, active Revision F, 14 July 2026](https://standards.nasa.gov/standard/NASA/NASA-STD-3001_VOL_2), [Appendix E.4, Table E.4-1, printed pages 340–344](https://standards.nasa.gov/system/files/tmp/NASA-STD-3001%20Vol%202%20Rev%20F.pdf#page=340). Pin this revision in projects. Default to unsuited movement. The table concerns crew accommodation in 1 g and incorporates older measurements. It does not establish individual medical limits or guarantee combined poses. Exclude suit tables E.4-2 and E.4-3 from this profile.

## Source ledger

Signed degrees follow the source direction order. The printed table and diagrams on pages 340–344 were visually checked against the transcription. Both neck pitch entries appear in the diagrams too. Confirm the rig’s starting posture and rotation direction separately before enabling each axis. A negative source direction does not automatically mean a negative local rotation.

| Page | Region | Direction pair | Degrees in order | Handling |
|---|---|---|---|---|
| 340 | Ankle | Dorsiflexion / plantar flexion | +25 / −50 | Foot relative to shin |
| 340 | Knee | Flex / extend | −125 / 0 | Hinge |
| 341 | Hip | Flex / extend | +165 / −15 | Thigh relative to pelvis |
| 341 | Hip | Abduct / adduct | −65 / +20 | Mirror local basis |
| 341 | Hip | Internal / external rotation | +35 / −35 | Thigh twist |
| 341 | Torso | Flex / extend | −45 / +15 | Total across spine |
| 341 | Torso | Lean right / left | +40 / −40 | Total across spine |
| 341 | Torso | Counterclockwise / clockwise | +30 / −30 | Verify viewing direction |
| 342 | Shoulder | Flex / extend | +145 / −70 | Arm relative to torso |
| 342 | Shoulder | Abduct / adduct | −165 / +45 | Verify reference plane |
| 342 | Shoulder, 1979 | Interior / exterior transverse | −45 / +135 | Check raised-arm posture |
| 342 | Shoulder, 1979 | Lateral / medial | −46 / +91 | Verify axial frame |
| 342 | Neck, 1979 | Flex / extend | −34 / +65 | Conflicts with page 343 |
| 342–343 | Neck, 1979 | Bend right / left | −35 / +29 | Keep asymmetry |
| 342–343 | Neck, 1979 | Turn right / left | −73 / +72 | Keep asymmetry |
| 343 | Elbow | Flex / extend | +130 / 0 | Hinge |
| 343 | Wrist | Extend / flex | −90 / +60 | Hand relative to forearm |
| 343 | Wrist | Radial / ulnar deviation | +30 / −25 | Thumb side is radial |
| 343 | Wrist row | Supinate / pronate | −80 / +80 | Distribute along forearm once |
| 343 | Neck, 1979 | Flex / extend | −65 / +34 | Conflicts with page 342 |
| 344 | Hip, 1979 | Interior / exterior transverse | −30 / +35 | Check posture against page 341 |

## Decisions before activation

- Compare neck diagrams and check published corrections. Record the interpretation and evidence. Keep neck pitch pending in strict mode until resolved. Never silently average or select the wider pair.
- Model transverse measurements as tests in their prescribed starting poses. Map overlapping movements to the same physical joint. Never stack two allowances for the same rotation. Record any unresolved measurement as pending.
- Track every finger and toe articulation, thumb opposition, foot inversion and eversion, and any independent shoulder-girdle controls in the [coverage register](coverage.md). E.4-1 supplies no separate endpoints for these. Search additional NASA sources first. Require a citation and frame for each new NASA claim.
- Offer **NASA only** with unsupported independent axes locked and **Extended** with clearly identified supplemental controls. In Extended, use documented supplementary references or artist-defined intervals with a visible source badge. Preserve all supported limits. Derived helper bones share an existing budget. They add no independent motion. Full NASA coverage stays open wherever evidence is missing.

## Coverage and release

Create one row per independently controlled axis and anatomical side. Use one midline row for each shared torso or neck axis. List both pitch citations on one disputed row. Map posture-specific observations to the corresponding control. Count derived twist bones and duplicate citations zero extra times.

| State | NASA only (default) | Extended |
|---|---|---|
| Reviewed NASA value with tested frame | Enforce | Enforce identically |
| Conflicting or uncalibrated NASA row | Lock | Keep locked pending resolution |
| No matching NASA row | Lock | Enable only with labelled supplemental bounds |
| Helper bone | Derive from parent budget | Same |

Freeze the requested axis list before reporting coverage. Include finger base flexion and spread, middle and distal flexion, thumb base opposition, spread and flexion, thumb knuckle and tip flexion, toe base and interphalangeal bends, and foot roll per side. Document anatomical exceptions such as the single interphalangeal joint of the great toe. Record every exclusion and its rationale. Publish separate counts for NASA-verified, supplemental and locked axes against the same denominator. A usable Extended preview can ship with disclosed gaps. The all-limb NASA requirement remains open until every requested independent limb axis has a verified NASA mapping.

Track [eye rotation](gaze.md#geometry-and-bounds) separately from the limb denominator. The standalone study uses labelled supplemental bounds. The two eyes together share a target but retain individual limits.

## Enforcement contract

Each record contains stable axis ID, side applicability, revision, table, page, study, condition, named endpoints, neutral reference, local basis, composition order, posture prerequisite, provenance and review status. Store source degrees separately from display signs. Version corrections and preview migrations.

1. Reject nonfinite or unknown inputs. Convert the requested direction to signed source degrees.
2. Select the applicable reviewed interval and clamp. Return requested and applied values plus the rule ID. Hold the last valid pose if no mapping is available.
3. Compose local quaternions in the [shared transform convention](studio.md#transform-conventions) around calibrated frames. Distribute a single twist around aligned axes using weights summing to one. For multi-axis spine motion, verify the composed end orientation against the intended total in the pelvis frame. Verify the resulting anatomical measurement.
4. For inverse kinematics project every iteration through these rules. On failure retain the best feasible pose and report target error. Test candidates against [body contact](contact.md) before display. With an explicit target, stop at the first obstruction. Never search for an alternate path around another body part.
5. Apply the same validation to sliders, typed values, drag, mirrors, presets, undo, load, imported transforms and export. Preserve the original incoming file and show any required corrections before adoption.

For each side test neutral, both endpoints, one degree inside and outside each endpoint and wrong posture. Mirror twice within the shared left/right range. When a mirror exceeds an asymmetric bound, report clipping and use undo for exact recovery. Check world-space landmarks independently of stored angles. For example, a +150° elbow request yields +130°, while −140° knee flexion yields −125°. Neither may move the opposite limb.

## Combined rotation decisions

C18 tests whether the studio can represent a request under the active rules. The source ledger supplies individual measurements. It gives no general formula for simultaneous maxima. Do not invent a coupling curve or describe passing the following checks as proof of human reachability.

1. Begin from a complete proposed vector of named anatomical angles. Fill unchanged components from the last committed pose or, during dragging, the last accepted sample. For imports start from the imported rest frame. Resolve the profile and side before evaluating any component.
2. Apply the independent endpoint rules to a copy. Compose in a fixed, versioned order in local frames, starting with flexion, then side motion, then axial twist where applicable. This is a studio convention. Record exceptions and verify each against landmark tests. Never use the order in which sliders were touched.
3. Remeasure the final pose relative to its parent using calibrated landmarks. For each additional rule record the reference posture, applicability tolerance, measurement and allowed interval. Evaluate all applicable rules on the same candidate. A posture-specific measurement cannot authorize motion outside its reference posture. Disable a control with no applicable mapping. Reject the candidate if a carried nonzero angle loses its only mapping, a required measurement is ambiguous, or any applicable constraint fails after composition.
4. Pass a valid vector through [pin handling](studio.md#pinned-limbs) and [contact prevention](contact.md). A source angle can be in range and still be obstructed. On failure preserve the previous accepted vector and name the failed rule. A rejected import displays diagnostics only. An invalid solver sample cannot replace the last reachable, clear sample. Stop at the iteration budget even if no sample improves. For combinations covered only by independent limits, display “Individual limits checked · combined reach unverified”. Report contact separately.

**C18 checks** — compare wrist flexion 20° plus radial deviation 10° applied in either order. Require the same orientation within 0.01° when both axes are reviewed. At C19 check the independent-limits notice. Inject a test-only posture rule that fails on the pair but permits each component in isolation. At C18 verify rejection preserves both old values through direct input. At H14 repeat through import. For the two-link solver, use an equivalent synthetic pair on the shoulder axes that the solver actually changes. Test its applicability boundary just inside and outside. Keep synthetic test rules outside production profiles.
