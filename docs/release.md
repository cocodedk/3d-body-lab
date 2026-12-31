# Release decision

Worked out on 30 December 2026 from the checks named below, after the last change to the body’s rules. [Verification](verification.md#release-decisions) says how to decide.

**This version is a limited preview. It is not the full release.** Everything that is open on the page has passed its checks, except the one with first-time artists. Until that has run, the studio gets no public address and is not offered to artists. What else it may not promise is listed under [What stays open](#what-stays-open).

## Exchange routes

Each route takes four poses there and back three times, each time from the result before: 48 returns. The eyes add 12. *Neutral*, *Bent*, *Shaped* and *Digits* are described under [Fixtures](verification.md#fixtures). They were run on the studio’s neutral body, 1.76 m tall, and on a character made in the other program. The coloured hand and foot and the metre were used for the [pictures in Bloodshot](files.md#probe-results-and-chosen-routes) only.

| Route | Neutral | Bent | Shaped | Digits | Eyes | Verdict |
|---|---|---|---|---|---|---|
| Studio → Blender → Studio | 3 passed | 3 passed | 3 passed | 3 passed | 3 passed | Works. The skin of bent joints is off while the file is in Blender |
| Blender → Studio → Blender | 3 passed | 3 passed | 3 passed, without another hip width | 2 blocked: the big toe has no tip joint there. 1 failed: the bent fingertip points 2.4° away, and 0.5° is allowed | 3 passed | Works but for the last finger joint |
| Studio → Bloodshot → Studio | 3 passed | 3 passed | 3 passed | 3 passed | 3 passed | Works with the studio’s own package in Bloodshot, or as a still shape |
| Bloodshot → Studio → Bloodshot | 3 passed | 3 passed | 3 passed | 3 blocked: no joint at the tip of the big toe. The fingertip is within 0.5° | 3 blocked: its characters have no eyes | Works with a reader of ours in Bloodshot. The check gives its character the finger joints it lacks |

Of 48 returns 42 passed, 1 failed and 5 are blocked. Of 12 returns with eyes 9 passed and 3 are blocked.

The measured differences of joints, skin, weights, colours and corrections are under [Exchange evidence](verification.md#exchange-evidence).

Repeat with `scripts/check-blender.mjs`, `check-native.mjs`, `check-bloodshot.mjs`, `check-kite.mjs` and `check-views.mjs`. They stop at a wrong result, but only print where the fingertip points and which joints are missing. That is why this page counts a failure though every check passes.

## Movements

| Group | Decision |
|---|---|
| A reviewed NASA range | Open in both choices |
| No NASA range, but a published table | Open in Extended, with the source beside the control |
| A range chosen by 3D Body Lab, for the thumb’s opposition and the eyes | Open in Extended, marked as chosen |
| Neck forward and back, where NASA contradicts itself | Stays locked |

NASA covers only some of the movements, so the wish for NASA limits on every limb stays open. [Coverage](coverage.md) counts them, gives each movement [its own row](coverage.md#register), and lists [where a body stops early](coverage.md#on-the-finished-bodies).

## Other results

Contact, movement and shape, damaged files and the loss of the graphics card passed; rows K09, K04, K03 and K02 of the [evidence](evidence.md) have the numbers. The [browser tests](verification.md#browser-tests) pass in Chromium.

## What stays open

| Subject | Why | Effect |
|---|---|---|
| Speed on the reference computer and on the smallest one | Neither of the [two](verification.md#hardware-tiers) is here | No speed is promised |
| Another computer | It takes a second machine with a storage of its own | Proved only in a second browser on this computer |
| First-time artists | It takes five people | Nobody has yet shown that the controls explain themselves |
| Eyes from Bloodshot | Its characters have none, at commit e09f8ba | Blocked there |
| Neck forward and back | Two NASA pages give opposite numbers | Locked |
| Early stops | On some bodies the skin touches early: the arm of the man goes 8 of 45° across the body | Said in coverage |
| Removing a project from the list | It is not built | Said in the guide |
| Firefox and Safari | Every test ran in Chromium | Not promised |
