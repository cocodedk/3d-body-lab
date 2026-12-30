# Project files and exchange

## Native save

Use a portable ZIP container named `.limb`. Keep the authoring state authoritative. Avoid dependencies on a browser cache or an absolute path.

| Entry | Contents |
|---|---|
| project.json | Schema version, project ID, revision, timestamps, metres, coordinate convention, asset IDs and hashes |
| body.json | Template version, named shape values, symmetry settings, joint mapping and rest overrides |
| pose.json | Root transform, anatomical degrees including midline axes, active mode, pin IDs, world targets and poles, sampled morph weights and optional clip selection metadata and [gaze state](gaze.md#full-project-and-exchange) |
| profile.json | Frozen movement definitions, citations and review flags checked against trusted definitions |
| assets/ | Redistributable mesh, morphs, textures and optional original import, addressed by content hash |
| view.json | Camera and display options, optional |

**Today** a `.limb` file has two or three entries, all stored without compression: `project.json`, the same text that is saved in the browser, `assets/<SHA-256>.bin`, the surface of the body, and `assets/<SHA-256>.glb`, the file of the character of another program when the project keeps one. `core/archive.blood` and `core/portable.blood` write and read it. `project.json` holds values only: limits, sources and rules always come from the studio that opens it, and any written there are ignored. A file with any other entry, such as `profile.json`, is refused. The other entries come when something needs them.

The browser keeps a list of projects, each with its name and the time of its last save. Every finished change is saved at once. A tab writes only over what it last read or wrote itself, so two tabs never replace each other's work. A project that cannot be opened stays in the list as it is. The files of kept characters are in a database of their own, `limb-studio-files`, one time for each hash, so that saving a pose does not write them again. A file that no project names any more is removed when its character is dropped or replaced.

Only [verified, nonpenetrating states](contact.md) may enter the project or a portable file. Validate stored geometry and pose before display, including recovery, migration and opening an older project. A failure shows a diagnostic and offers a previous verified revision or another file. Preserve the rejected original outside the scene.

Manual Save commits an IndexedDB revision. Download Project creates the portable copy. Autosave after 750 ms idle following a committed edit. Write assets first, then atomically commit the snapshot and current revision pointer. Retain the previous good revision. Detect competing tabs with revision checks. On quota failure keep dirty state and offer download. Recovery opens a copy.

For portable export, run the same budgets as import on the completed archive. If an optional source asset pushes it over budget, offer to omit that copy and retry. Never omit required editable data. Keep the previous save and explain which required resource prevents a portable export. Treat bundled review flags as untrusted. Only a match against the installed source catalogue may enable a NASA badge. Unknown motion profile versions open in a recoverable preview.

Inspect sizes and paths before extraction, cap actual expanded bytes, reject external URLs, traversal, duplicate entries and invalid numbers. Start with 100 MiB input, 256 MiB expanded, 4096 pixels per texture dimension and a 256 MiB aggregate decoded texture budget. Test at and above each limit. Validate versions, references, hashes and motion rules in isolation. Migrate copies one version at a time. Reject unknown future schemas with an actionable message.

## Saving while editing

Each save captures immutable project content, project ID, editor session and edit sequence. Queue manual and automatic writes through one writer per project. Coalesce queued autosaves to the newest snapshot. A manual save waits for its own snapshot or a later committed one. Compare the expected storage revision and advance it in the same transaction. On conflict, retain the unsaved work and offer a separate copy.

Only the current session can update its status from a completed write. Compare current authoring content with the committed snapshot before showing Saved. An edit made during a write stays dirty until its own content is durable. Download captures the latest committed gesture even if storage failed. It does not mark the browser revision saved. On project replacement cancel pending timers and isolate any in-flight result by session, including reopening the same ID.

## Shared transport

Use [Khronos glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) in self-contained GLB files. Start with triangles, normals, UVs, embedded base colour, metallic and roughness, one skeleton, normalized four-weight skinning and inverse bind matrices. Use the shared [transform conventions](studio.md#transform-conventions) and apply coordinate conversion exactly once per adapter. Decode each output independently and check its actual geometry at rest and in the exported pose for [body contact](contact.md). Block a penetrating or unverified output even if the source passed. One exception: a kept character that passes through itself already in its own file, or cannot be read, is handed over with a note. Validate generated files with the [Khronos validator](https://github.com/KhronosGroup/glTF-Validator) and review warnings.

| Output | Expected result | Known boundary |
|---|---|---|
| Project | Full editable state | Open in 3D Body Lab |
| Rigged GLB | Current proportions baked into neutral geometry, fitted bind skeleton, editable joints, current pose as a named constant clip | Verify clip sampling in each tool, shape sliders and rules require project data |
| Posed GLB | Evaluated visible surface, including deformation | Static geometry only |
| Exchange bundle | ZIP with `body.glb` and `project.limb` | A changed GLB is compared before the project opens |

Use two identical pose samples at 0 and 1/30 second in a clip named `LimbPose` to avoid a zero-duration action. Keep the unanimated default at rest. Test both samples, selection among unrelated clips and a missing clip. In Blender key the edited joint at both times and export the selected action. On import require explicit selection when multiple clips exist. Never infer the pose from the current playback frame.

Never overwrite external edits with stale project data. For changed files compare skeletons and rest frames, preview differences and explicitly choose to transfer pose or adopt a new asset.

**How the studio does it today.** A bundle has no manifest: the project in it already says how its GLB file was written, and a second record could only disagree. When both files are opened together, also after unpacking, the studio writes the GLB file of that project again, in an editor of its own, and reads both with the same reader. It names:

- joints that are missing or new, and joints that rest more than 0.1 mm elsewhere
- joints that turn more than 0.1° otherwise, at the first or the last moment of the clip
- other animations, or one that moves
- the shape: every point that can be seen, at rest without shape keys, and when no joint turned also in the pose, where the skin weights, a shape key and the place of the body show. Each point is held against the nearest one, because programs split and reorder points.

Colours count as different when a material is missing or new, has another base colour, metallic or roughness value, gives light by itself, covers other parts of the skin, and when the file has a picture or a glTF extension. New shape keys are named, also while they are off. With no difference the project opens. Otherwise the artist hears them first and chooses: open the project and choose the pose of the file, open the project as it was saved, or cancel. The pose is all the studio takes over; the changed character itself can be kept with the project as below.

**Hair.** A body with hair has it as a second mesh, `Hair`, with a material of its own. In the file with a skeleton it hangs from the bone `Head` alone. A bald body has no such mesh.

**The last look.** After a GLB file is written, the studio reads its surface back from the bytes: every triangle of the scene, carried by its joints, weights and shape keys, at rest and in `LimbPose`. A part with the name `Hair` is left out, because hair begins in the skin. The same holds for a shape opened to compare with. The check for skin that passes through itself runs on both. Our own body is saved only when both are clear. A kept character is refused when it is clear at rest and not in the pose. Most characters of other programs already pass through themselves at rest, for example where clothes lie over skin (Soldier.glb of three.js has 2,805 such pairs of triangles). Nothing can be said about the pose then, nor when the file has more than four joints for a point or more than 200,000 triangles. Such a character is saved, and the artist is told that it was not checked.

## Extract a pose from a clip

1. **Select** a clip by index and name. If none exists, offer the asset’s default transforms and label them as such. Keep the bind pose separate. Start each preview from the asset defaults, including unanimated properties. Never reuse values from the previous clip.
2. **Choose a time** using a scrubber, seconds field or zero-based frame number. Seconds are authoritative. Offer an editable positive display rate, initially 30 fps. Frame n means `n / rate` seconds from time zero. Changing the rate preserves the time. Accept only finite times from zero through the last key in the selected clip. Provide a Last Key button so an off-grid endpoint is accessible.
3. **Evaluate** all channels at that same time using the [glTF interpolation rules](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html). Hold each channel’s first or last value outside its own key range. For STEP hold the previous key until the next timestamp. For LINEAR use spherical interpolation for rotations. For CUBICSPLINE use the supplied tangents with interval duration and normalize the resulting quaternion. If a required channel cannot be evaluated, identify it and block extraction of that pose.
4. **Check before preview.** Evaluate rig mapping, motion limits and the [whole surface](contact.md) off screen. An independent clip sample is a static snapshot. Transfer to the current body is a new pose and no movement, like mirroring: the pose itself has to be clear, not the way to it. On failure keep the current character, identify the affected parts and let the artist choose another time. Never skip to a different frame. Show any clipped values, unsupported properties and [pin conflicts](studio.md#pinned-limbs). A pose transfer changes compatible joint rotations only. For an imported rig preserve supported sampled root transforms and morph weights in the pose layer, separate from rest data. Explain any unrepresentable scale or translation before adoption.
5. **Apply one pose** only after confirmation. Cancel leaves the active project and history intact. Transfer is one undoable edit. Adopting a different rig follows the project replacement flow. Save the resulting pose and optional clip index, source digest, time and display rate. Reopening must work without resampling the original animation. Export the selected pose through `LimbPose` and disclose that the source timeline is omitted.

## Bloodshot source review

Reviewed [commit e09f8ba](https://github.com/anomalyco/bloodshot/tree/e09f8ba64bf775b39b5f65c6cafebcb3e2997478). This is source inspection only. Record the actual build commit when running J01.

| Path | Observed behaviour | Consequence for the probe |
|---|---|---|
| [Scene reader](https://github.com/anomalyco/bloodshot/blob/e09f8ba64bf775b39b5f65c6cafebcb3e2997478/src/geometry/io/gltf3d.blood#L579) | Scene traversal rejects a node with a skin | Test the static control first. Route a skinned rejection to the character adapter |
| [Scene writer](https://github.com/anomalyco/bloodshot/blob/e09f8ba64bf775b39b5f65c6cafebcb3e2997478/src/geometry/io/glb_export.blood#L1-L13) | Serializes static instances | Use for a posed surface comparison |
| [Character encoder](https://github.com/anomalyco/bloodshot/blob/e09f8ba64bf775b39b5f65c6cafebcb3e2997478/src/character/mesh/skin.blood#L546-L565) | Specialized skinned output includes a carry path taking 22 world transforms per frame and a separate capture path | Inspect supported joint IDs, optional fingers, toes and materials. The carry layout alone does not establish a universal joint cap |

**Adapter experiment.** Decode the GLB to a versioned data file with rest-local transforms, parent IDs, bind matrices, per-vertex influences, material references and local pose. In a trusted Bloodshot scene, construct the rig from data, change one joint and measure the resulting vertices. Return the evaluated local transforms and any changed bind or mesh data with the asset ID. Rebuild a GLB from validated results and compare against an independent reference. Reject mismatched asset IDs. Never execute source supplied by the imported file. Label a route that can return only poses as pose transfer. Full exchange also requires independent target-authored geometry, skin and hierarchy to enter Studio.

The [rigid gaze probe](gaze.md#review-evidence) exercises a separate route for eye orientations. Keep the two eye transforms distinct when converting a full head. If either is lost, block the gaze result for that route.

## Probe results and chosen routes

Run on 29 December 2026 with the arms in `fixtures/`. Repeat with `scripts/probe-blender.sh` and `scripts/probe-bloodshot.sh <checkout>`.

| Feature | Blender 5.3.1 | Bloodshot e09f8ba |
|---|---|---|
| Still shape in and out | Not run, the skinned file covers it | Exact to 0.0001 mm |
| Material colour and roughness | Colour kept on opening | Kept on opening |
| Marked points in `extras` | Kept on opening | Not read |
| Skeleton and weights | Kept both ways | Refused: “a skinned node needs a joint palette”. The shape alone opens without them |
| Elbow and finger edit | Within 0.0002 mm of the hand calculation, also after saving, reopening and exporting | Not possible. No public type for a skinned character was found, and the scene writer writes still shapes only |

**Blender uses the rigged GLB directly.** No adapter is needed. Export with the settings in `probes/blender_arm.py`: each action by its own name, the armature at rest and the armature object removed.

**Bloodshot takes the project file.** Its own reader refuses a skeleton, but the core of the studio is plain Blood and also compiles with Bloodshot's compiler, 0.0.23; all its 177 tests passed there on 30 December 2026. So no format in between is needed: `node scripts/install-bloodshot.mjs <checkout>` puts the core into a Bloodshot checkout as the package `limb`. A film scene then opens the project that the studio downloads, turns its joints and shows the body:

```blood
let project = limb.unpack(file)?
let body = limb.opened(project.text, project.surface)?
let _ = body.bend(body.movement("elbow-bend.L") ?? 0, 45.0, false)
for i in g.glb_scene(body.posed_glb() ?? [])? { scene.instance(i.part.mesh, i.world, i.part.material) }
let back = body.pack(project.surface, project.character)?
```

The studio's movements, limits, folds and its check that no part passes through another all work there. `back` opens in the studio as any project. The still shape loses the names of its materials in Bloodshot's own writer; the project keeps them. The export dialog sends an artist who needs only the shape in Bloodshot to “Without skeleton”.

`scripts/check-bloodshot.mjs <checkout>` takes the seven cases of the Blender check through three trips each; the results are in [the table](verification.md#exchange-evidence). It turns both elbows, a shoulder, a hip, an index tip and both eyes. The expected result comes from the same core, so this shows that nothing is lost on the way, not that the folds are right.

`scripts/check-views.mjs <checkout>` photographs the still body there: head and left arm, the left hand, and the feet. The left hand is red and the right foot blue, and Bloodshot adds a metre and a forward marker of its own. On 30 December 2026 all six materials opened with their colour, roughness and metal, and at the 1920 × 1080 pixels of each picture the material was the one that a projection of the file expects, except for 19 of the 93,538 on the blue foot. The two pixels next to an edge are left out. A body only 0.2 % too large fails.

**A character made in Bloodshot goes out as a GLB file and comes back as a pose.** The studio recognises 13 joints of Kite, Bloodshot's own character, by their names. Pose it and save the character. Bloodshot cannot read that file as it is, so `node scripts/install-bloodshot.mjs <checkout>` also adds `limb_stand`, which gives the places and turns for Bloodshot's own writer:

```blood
let stand = limb_stand(file, perf_offsets_all().view_of())?
```

It takes the turns of the clip `LimbPose` only. The shape, weights and colours are Bloodshot's own, and hips that were lowered or moved are back in their resting place. A character with other proportions gives its own bones instead of `perf_offsets_all()`.

`scripts/check-kite.mjs <checkout>` takes it through three trips in four cases and compares it with the same character posed by hand in Bloodshot; the results are in [the table](verification.md#exchange-evidence). Kite stands with its knees bent by 5°, because the studio cannot hold them quite straight. It has no fingers of its own, so the check adds them, through Bloodshot's way in for characters of others.

**Consequences for the body mesh.** One mesh, at most four weights per point, unscaled joints and stable joint names suit both routes. Nothing found here limits its topology.

## Adapter probes

- **Blender** follows the [glTF importer and exporter manual](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html). Record version and settings. Import GLB, inspect rest and posed frames, change an elbow, save and reopen the .blend, then export GLB with skinning and sampled pose enabled. Check bone transforms in world space even if displayed bone tails differ. Repeat starting with a Blender-authored asset.
- **Bloodshot** means [anomalyco/bloodshot](https://github.com/anomalyco/bloodshot). Its README advertises glTF/GLB exchange. Pin a commit and use its actual import/export examples to build a minimal scene. Probe mesh, materials, skin, bind matrices and pose independently in both directions. Record exact commands and outputs. A successful render proves appearance only.
- If a target drops rig data, build a versioned companion adapter using that target’s supported rig APIs to read and write skeleton, weights and pose. Test an actual joint edit in the target. Where APIs are insufficient, publish the verified static path and leave the rigged milestone blocked. Carrying unchanged metadata alongside a static mesh cannot demonstrate editable rig exchange.

## Import outcomes

Recognized rigs map by stable IDs and hierarchy. For unfamiliar rigs suggest names, ask the artist to confirm left/right landmarks, align the rest pose, then retarget local rotations through calibrated frames. Show missing bones, scale, unsupported extensions, lost materials, unapplied morphs and any clipped angles. Offer read-only reference mode for unrigged meshes or incomplete mappings only after the visible surface passes the static contact check. Reject malformed files without changing the open character. Record a per-feature result of preserved, converted, dropped or blocked for each direction.

How the studio reads another skeleton: names of Mixamo, VRM, Unreal and Rigify are known, the pelvis is where the legs meet and the chest where the arms meet. Its own hips and shoulders say which way the character stands. A limb that points another way at rest takes the shortest way over. **A limb that rests twisted about its own length stays twisted**, because the places of the joints do not show it. The neck and the head share one turn in halves, and so do the waist and the chest. When a file divides it otherwise, the whole turn is kept, and the neck or the waist, which the page calls Torso, is named with the degrees it is off. The turn of the whole body is named and not taken over. An artist can leave the fingers out.

How the studio shows a mesh without a skeleton: as one grey shape, 0.3 m beside the body and as high as in the file. It is refused when it passes through itself, by the same check as the body, or has more than 200,000 triangles. The body is not checked against it. It belongs to no project, and opening another file takes its place.

## Returning an imported rig

H15 and H16 distinguish two choices after mapping. **Transfer pose** keeps the current body and copies compatible rotations only. **Edit imported rig** retains the incoming mesh, joint hierarchy, bind transforms, weights, materials, source identifiers and the reversible mapping between source and anatomical frames. Show which shape controls have compatible morph data. Disable unsupported controls with a reason.

Store the retained data as required project assets. Only a redundant original file may be omitted. On export apply edited anatomical rotations in the source joint frames and preserve untouched local transforms, including helper nodes. Confirm that reimporting the result recovers the edited angles. An ambiguous inverse mapping permits pose transfer or reference viewing only. Explain that limitation before adoption and leave the corresponding editable route blocked.

Use a fixture with renamed joints, a rotated local elbow frame and an unmapped helper. Save, reopen without the input file, change the elbow from 73° to 95° and re-export. Compare in common world coordinates using the [exchange tolerances](verification.md#exchange-evidence). Verify the helper’s local transform separately because its parent may move.

**How the studio does it today.** An artist who takes a pose from a GLB file can keep that character with the project. Its file is kept byte for byte, so nothing in it is lost, also what the studio does not know. It is not shown; the studio's own body stays on the screen. Export gives the file back with the pose as its clip `LimbPose`: the clip takes the place of one it had by that name, the lists of accessors, buffer views and buffers are only added to, and the new numbers go behind the old data. Only joints turn: the character keeps its place and its height above the floor. The project remembers which moment of the file was opened and the angles that our body got from it. A joint that still has those angles keeps its own turn, also where our body could not follow it, such as a thumb straighter than ours. Fingers that were left out when the pose was taken follow our body. Locking the ranges outside NASA straightens what needs them, and that counts as turned. A project from before this was remembered gives every joint our turn. A joint that the studio does not recognise keeps the turn it has in the file. When another clip of the file moves it, `LimbPose` states that turn, because Blender would leave it where the clip shown before had it. The same goes for places, sizes and shape keys. A joint that the file writes as a matrix gets the same place, turn and size in three parts, because glTF lets no clip turn a matrix. Before the file is handed over, its surface is looked at as below.

Measured with `scripts/check-native.mjs` on 30 December 2026, Blender 5.3.1. The character is made in Blender from its own human skeleton (Rigify), with main bones that have no known names, a simple skin and a shape key at the left elbow that a driver fills as the elbow bends. What Blender should show comes from the same character, posed there by hand without the studio:

- The studio refuses the pose until the bones are matched by hand.
- Fingers that the studio could not hold exactly, up to 3.8° off on its own body, come back as they were. A fingertip that is bent in the studio bends by the right amount, 40.0°, about a slightly other line: it points 2.4° away from the one bent by hand.
- Three trips with an elbow, a fingertip or the eyes turned: joints within 0.003 mm, eyes within 0.002 mm of their place, and every turn but that of the bent fingertip within 0.04°. The skin is within 1 mm, the most at that fingertip. Materials stay as they were.
- **A shape key does not follow the new pose in the returned file.** glTF knows no drivers, so it keeps the value it had: the elbow was up to 8.3 mm off when the key should have been at its full 10 mm. Put onto the character in its first Blender project, as the action `LimbPose`, the pose works the driver again and the skin is right to 1.7 mm.
- Not tried: the big toe, because the skeleton has one bone for all toes, and another width of the hips. Not judged: whether the pose makes the character pass through itself, because its simple skin does so at rest already.

## Pose-dependent deformation

The studio corrects the skin wherever a joint bends: the shoulders, the hips, the neck, the elbows, the knees, the wrists, the fingers and the toes. The rigged GLB carries all of it as one shape key, `LimbPose folds`: 0 at rest and 1 in the clip, so the pose looks as on the page. It belongs to that one pose.

Measured with `scripts/check-blender.mjs` on 30 December 2026, Blender 5.3.1, the neutral body. After a joint is turned in Blender, the skin further than 0.35 m from it is right to 0.001 mm. Near the joint it is off, until the file is back in the studio, which works the folds out again. The knee, the wrist, the neck and the toes were not turned there. Each number is the worst point of the whole skin:

| Turned in Blender | Most off, shape key on | Most off, shape key off |
|---|---|---|
| Elbow 0° → 45° | 12.8 mm | 12.8 mm |
| Elbow 45° → 0° | 13.8 mm | 0.0 mm |
| Elbow 73° → 95°, a knee and a wrist bent | 7.2 mm | 18.0 mm |
| Elbow 95° → 73°, the same | 8.6 mm | 17.7 mm |
| Elbow 60° → 0°, the other elbow bent | 17.8 mm | 17.7 mm |
| Fingertip 40° → 0°, a toe bent | 1.5 mm | 4.6 mm |
| Upper arm 0° → 145° | 75.3 mm | 75.3 mm |
| Upper arm 145° → 0° | 51.9 mm | 33.8 mm |
| Thigh 0° → 90° | 41.4 mm | 41.4 mm |
| Thigh 90° → 0° | 48.5 mm | 0.0 mm |

So the key is best left on. Turned down it takes the correction from every other bent joint too, and that is only better once no joint is bent. The upper arm is off furthest because a helper bone in the shoulder, which turns half as far, is not turned along there.

E15 creates corrections only where skinning and weight adjustments leave a documented defect. Store each correction with template hash, vertex deltas, affected joint IDs, driving angle samples and interpolation rule. Evaluate the correction in shaped rest space before skinning. Neutral must have zero contribution. Save the original deltas and rules in the native project.

| Route | Implementation | Required evidence |
|---|---|---|
| Posed GLB | Evaluate corrections and skin once, then export the resulting static vertices | Same visible surface as the source pose |
| Rigged GLB | Retain neutral bind geometry. Where supported, include compatible morph deltas and sample their weights in the pose clip | Compare rest and both clip samples. Sampled weights describe only that pose |
| Editable target | Recompute weights from the target’s edited joint angles using a tested adapter or equivalent target controls | Compare the changed pose in the target before returning to Studio |
| Return | Reuse native rules only after matching template and vertex correspondence. Recompute from returned angles without adding baked offsets a second time | Restore neutral, pose again and check for double application |

If a target drops corrections, report that loss before export. Offer the static path for exact appearance only after validating the baked geometry. Never bake a bent correction into the rig’s neutral mesh. A target that preserves joints but loses responsive corrections can earn a joint-edit result only. Keep the affected deformation result blocked until the target-edit comparison passes. Record “not applicable” only when the production asset has no such correction and E14 evidence supports that decision.
