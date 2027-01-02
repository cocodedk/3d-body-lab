# 3D Body Lab

A browser studio where an artist can change a human character’s proportions, pose every limb, save the editable character and exchange it with Blender and Bloodshot. The artist directs every movement. A limb, finger or other part can touch the body but must never pass through it. This repository contains the studio, its plan and a standalone [WebGL gaze prototype](prototypes/gaze/index.html).

The [guide for artists](docs/guide.md) shows how to use it and what works with other programs. The [release decision](docs/release.md) says what has been proved and what has not.

## Run the studio

On Linux x64 with Node 24, run `npm install`, then `npm run setup` once. Setup downloads the pinned Blood and Clang to `~/.local/opt` and checks them first. Run `npm run dev` to work on the page and `npm test` for every check. After a change to the skeleton run `npm run body`, which [fits the skin to it](docs/body.md#how-the-surface-comes-to-stand-on-our-joints) again. Completed rows have their proof in [evidence](docs/evidence.md).

## Let an agent use it

An agent such as Claude Code can use the app through a local [MCP](https://modelcontextprotocol.io) server. It has every tool that the page has.

1. Run `npm run build`, and `npx playwright install chromium` once.
2. In this folder run `claude mcp add 3d-body-lab -- node "$PWD/mcp/server.mjs"`. Other agents take the same command, `node`, with the whole path of `mcp/server.mjs`.
3. Ask the agent to pose a body. Its first call opens a window with the app.

The [guide](docs/guide.md#let-an-agent-help-you) says how to work in that window together. Files are opened from and saved in `~/3d-body-lab`; add `--folder` with another path to change that. The server runs on this computer only and opens no port. After a change to the page run `npm run build` again.

## Try gaze

Open `prototypes/gaze/index.html` directly in a WebGL 2 browser. Drag to turn both eyes. Choose **3D target** and reduce Depth to see inward convergence. **Left only** and **Right only** let you unlock either eye. See the [gaze design and exchange review](docs/gaze.md) for limits and verified results.

## Reading order

1. [Studio design](docs/studio.md) defines the workflow, architecture and performance budget.
2. [Movement specification](docs/motion.md) records NASA values, gaps and decisions that affect the rig. The [coverage register](docs/coverage.md) lists every movement and what is still locked. The [neutral body](docs/body.md) says where every joint stands.
3. [Body contact](docs/contact.md) defines how to stop at a surface without moving other parts.
4. [Files and interchange](docs/files.md) defines what survives each trip.
5. [Implementation checklist](docs/slices.md) gives the build order, dependencies and a test for each change.
6. [Release checks](docs/verification.md) defines the evidence needed to ship.

## Start here

Run `python3 scripts/check_plan.py` with Python 3.9 or later. It checks task references, dependencies, local links and table structure, then prints the next available tasks. Open the [implementation checklist](docs/slices.md) and follow its Needs column. Mark a row ☑ only after recording evidence for its acceptance check. For ⛔ rows add “Blocked —” and the reason in the acceptance cell. The checker holds dependent work and lets P05 and K05 review documented blockers. The checker tracks sequencing. Use the [release decisions](docs/verification.md#release-decisions) to judge readiness.

| Workstream | First steps | First evidence |
|---|---|---|
| Browser | A01 → A02 → A03 → A04 | A clean build, a running test and a metre grid with a WebGL fallback message |
| Exchange | P01 → P02 → I01 and J01 | A known weighted arm plus separate Blender and Bloodshot probe logs |

After each probe run its edit test, P03 or P04. Use P05 to record the results or explain what prevented an attempt. In parallel, start L01 after the first working elbow rotation. Test contact with a synthetic fingertip before investing in the full mesh. Build the shared reference fixture H01 once A08 and P02 pass. E01 waits for the transport decision before mesh production.

## Critical decisions

- **Can the artist stay in control?** Use [controls beside the picture](docs/studio.md#controls-within-reach). Never move another limb, enable symmetry or change a profile to get past a stop.
- **Can the rig travel?** Test a weighted limb with a moving finger through both tools before finalizing the body topology. [Bloodshot source review](docs/files.md#bloodshot-source-review) identifies separate static and character paths.
- **Which axes have evidence?** Start with the unsuited NASA profile. Keep unsupported movements visibly separate. [Motion coverage](docs/motion.md#coverage-and-release) defines when the original all-limb requirement can be claimed.
- **What happens when an edit conflicts with a pin?** [Pin rules and reshape previews](docs/studio.md#pinned-limbs) define what the artist sees before committing.
- **Can an artist recover the work?** Prove that a downloaded project opens on a second machine with no access to the first browser’s storage. A saved browser revision alone cannot satisfy portability.

## Delivery sequence

The early milestones are internal demonstrations. Before any artist-facing preview, verify contact prevention and control access for every enabled operation. The [checklist](docs/slices.md) gives the exact dependencies.

| Milestone | What an artist can do | Required groups |
|---|---|---|
| First working slice | Bend one elbow, hit a limit, undo, save, reload | A, B |
| Exchange feasibility | See which joints, weights and materials survive a real target edit | P, I01, J01 |
| Pose | Articulate a segmented mannequin and prove a fingertip can stop and withdraw | C, D, L01–L05 |
| Shape | Change the silhouette and stop at first contact | E, L06–L08, L12 |
| Author | Drag hands and feet, mirror, recover and move projects between browsers | F, G, L09–L10 |
| Gaze | Aim both eyes, unlock one or focus on a shared point within a fitted head | M |
| Exchange | Pick a pose from an incoming clip and exchange editable rigs with both tools | H, I, J, L11 |
| Release | Verify the complete workflow and benchmark both [hardware tiers](docs/verification.md#hardware-tiers) | K |

P05 records whether to use native exchange, prototype an adapter or keep the affected integration blocked. A documented blocker permits independent work to continue. Only passing all required cycles in both directions closes that integration.

## Proposed scope

One human-proportioned character per project, including individual digits: the neutral body, a woman, a man, a girl or a boy. The two children wear a plain suit that is part of them. Shape controls cover proportions, volume and head shape. Posing is interactive. An artist can [extract one pose](docs/files.md#extract-a-pose-from-a-clip) from a moving clip. Timeline editing, cloth simulation, unrestricted sculpting, cloud accounts and direct editing of proprietary project files are outside the first release. A rigged round trip through both tools remains a release goal. A static preview alone cannot close it.

## License

The code and documents are under [MITNC-1.0](LICENSE) (MIT + NO CLAUDE).

The body's surface and its skin weights come from MakeHuman and are free for any use (CC0). See the [manifest](assets/body-source.json).

The bones are made from BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). Their shapes were changed: they have fewer triangles, and each bone was moved, resized and reshaped to fit inside each body. See the [manifest](assets/bones-source.json) and the [notice](web/public/bones-credit.txt) that goes with the file.
