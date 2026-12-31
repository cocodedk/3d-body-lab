# Neutral body

The reference for the studio’s own mannequin. It stands with arms down, palms facing the thighs, thumbs forward and feet flat. Every number is in metres, with +Y up and the face toward +Z. The character’s left is +X. The proportions are a choice for this studio, not a measurement of a person.

The core stores each joint from its parent. These places are worked out from the floor instead, so a slip in either shows up in the test `every joint stands where the body reference puts it`.

## Landmarks

| Landmark | Place | Meaning |
|---|---|---|
| Crown | (0, 1.76, 0) | Top of the head. The neutral height is 1.76 m |
| Left sole | (0.09, 0, 0.05) | Middle of the left foot on the floor |
| Right sole | (−0.09, 0, 0.05) | Middle of the right foot on the floor |
| Left side marker | (0.19, 1.42, 0) | The left shoulder. A mirrored body puts it at −0.19 |
| Front marker | (0.033, 1.625, 0.115) | The left eye. A body turned around puts it at −0.115 |
| Metre scale | (0, 0, 0) to (0, 1, 0) | One metre from the floor. The top lies 0.04 m above the pelvis |

## Joints

The right side has the same Y and Z, with X negated.

| Joint | Place |
|---|---|
| Pelvis | (0, 0.96, 0) |
| Spine | (0, 1.07, −0.01) |
| Chest | (0, 1.24, −0.01) |
| Neck | (0, 1.49, −0.02) |
| Head | (0, 1.59, 0) |
| Eye.L | (0.033, 1.625, 0.115) |
| Shoulder.L | (0.19, 1.42, 0) |
| Elbow.L | (0.19, 1.12, 0) |
| Wrist.L | (0.19, 0.82, 0) |
| Thumb3.L | (0.161, 0.727, 0.059) |
| Index3.L | (0.19, 0.659, 0.032) |
| Middle3.L | (0.19, 0.648, 0.008) |
| Ring3.L | (0.19, 0.659, −0.015) |
| Little3.L | (0.19, 0.684, −0.036) |
| Hip.L | (0.09, 0.92, 0) |
| Knee.L | (0.09, 0.49, 0) |
| Ankle.L | (0.09, 0.08, −0.01) |
| BigToe2.L | (0.068, 0.015, 0.15) |
| Toe23.L | (0.086, 0.012, 0.16) |
| Toe33.L | (0.102, 0.013, 0.147) |
| Toe43.L | (0.116, 0.012, 0.138) |
| Toe53.L | (0.128, 0.013, 0.126) |

The last joint of each finger and toe stands for its whole chain: a slip in an earlier joint moves it too.

## Helper bones

Each forearm has two extra bones, `ForearmMiddle` halfway and `ForearmEnd` at the wrist. They take half and all of the forearm twist, so the skin turns evenly between elbow and hand. They add no movement of their own.

Each shoulder has one, `ShoulderMiddle`, in the joint itself. It takes half of the arm's turn and carries 40% of what the skin of chest and upper arm has in common. Without it a raised arm gets thin at the shoulder, and with 100% the armpit hangs down. The share was chosen by eye.

## Shared turns

The torso turns at `Spine` and `Chest`, the neck at `Neck` and `Head`. Each joint takes half of the whole turn, about the same line, so the chest and the head end up at exactly the angle the artist set.

## Finger, toe and eye ends

Each finger and toe ends in a point named after it, such as `IndexTip`. It lies beyond the last joint by 80% of the bone before it. That is a choice of this studio.

Each eye turns about the centre in the table above. `EyeFront` lies straight ahead of it, on the surface of the eyeball, so the skeleton shows where the eye looks.

## Where the surface comes from

The bodies start from the MakeHuman base mesh, version hm08, its skin weights and its shapes for women, men, girls and boys. Their owners released both as CC0, so they may be changed, shared and sold in any form without asking. The [manifest](../assets/body-source.json) records the exact files, their checksums, their owners and the terms.

- **Why this one.** It is a single closed skin, exactly mirrored, with separate fingers and toes, eyelids and eyes, and it marks where the joints sit. Contact checks need a closed skin.
- **What is not used.** MakeHuman's program code has another license (AGPL). None of it is copied, read or run here.

## How the surface comes to stand on our joints

`npm run body` makes a file for each body in `web/public/bodies/` from the source files and the skeletons in the core. Run it after a change to a skeleton: the core refuses a body whose joints are not exactly where its skeleton has them.

1. The neutral mesh is scaled to 1.76 m, our neutral height. The other bodies keep that scale, and so their own height. Each is set on the floor with its pelvis over the origin.
2. Each of our joints gets one transform. It takes the mesh's joint to ours, turns the bone to our direction and stretches it to our length. The arms come down from half raised, the legs come together, and the palms turn to the thighs.
3. Each point is carried by the joints it follows, in the shares MakeHuman gave it. It then keeps at most four joints, in whole 255ths that add up to one. The shares are evened out between neighbouring points, so the skin bends in a curve and not in steps. The skin of the neck evens out many times more how it follows the chest, the neck and the head, the same on the left and the right wherever a point has a mirrored partner; a few points at the children's collar have none. A turn of the head takes each point around the neck by its share, and a point with more of it than its neighbour would overtake it.

Some choices are ours:

- The hips and thighs are made narrower, because our hip joints stand closer together. They reach out at most 77% as far as the shoulder joints, so the hanging hands clear them in every body.
- The collarbones come down 35 mm at their outer ends. The mesh lifts its shoulders along with its arms.
- The upper arm pulls only on skin near and beyond its joint, not as far in as the neck.
- Hands and feet are as wide as their knuckles stand apart.
- The eyes and the two outer toes of our skeleton moved to where this body has them.
- The legs keep at least 8 mm of air between them below the hips. Thighs that touch in neutral would block every movement of a leg.
- The lining of the mouth is pulled toward the lips. In the mesh it reaches back to the skin of the neck.

## Measurements

An artist can change eighteen measurements. `core/measure.blood` lists them.

- **A bone grows.** Each measurement but body mass, muscle and those of the hair multiplies some bones along one of their axes in neutral. The joints that hang from a bone move with it, and the skin follows by the shares it already has.
- **Always from the start.** Every change starts from the untouched body, so a hundred changes and back give the very same points.
- **Size comes last.** It multiplies every bone once, around a pelvis that stays where it is. A length on the page is the real one, with the size counted in.
- **Height is worked out**, from the crown to the lower sole in neutral. It is not a control.
- **Girths** multiply only the skin around their bones. No joint moves.
- **Body mass** and muscle move the skin toward a shape that is stored for the body: thin or heavy, slack or strong. At 80 and at 120 percent it is there in full. No joint moves, and the percent is a scale, not a weight.
- **Link sides** gives both sides the same change. A difference between them stays, and both stop where one has to. Bending works the same way, except for the eyes.
- **Place on floor** moves the whole character until its lower sole is at height zero. Nothing else does that, so longer legs sink into the floor until the artist asks.

A change of a measurement goes through [the same contact check](contact.md#how-the-core-does-it) as a movement. The angles of all joints stay.

| Measurement | Unit, start | Range | What moves |
|---|---|---|---|
| Size | percent, 100 | 80 to 120 | Everything, around the pelvis |
| Torso length | cm, 42 | 80 to 120 percent | Chest, neck, shoulders and head |
| Shoulder width | cm, 38 | 80 to 120 percent | Both shoulder joints and the chest |
| Hip width | cm, 18 | 80 to 120 percent | Both hip joints and the pelvis |
| Upper arm, forearm | cm, 30 and 30 | 80 to 120 percent | Elbow, wrist and hand of one side |
| Thigh, lower leg | cm, 43 and 41 | 80 to 120 percent | Knee, ankle and foot of one side |
| Hand size, foot size | percent, 100 | 80 to 120 | Fingers or toes with their roots, on one side |
| Head size | percent, 100 | 85 to 115 | Head and eyes |
| Chest, waist, hips | percent, 100 | 80 to 120 | Skin of the chest, the waist or the pelvis |
| Body mass | percent, 100 | 80 to 120 | The skin, toward the thin or the heavy shape |
| Muscle | percent, 100 | 80 to 120 | The skin, toward the slack or the strong shape |
| Hair length | cm, 0 | 0 to 15 | How far the hair hangs below the hairline; 0 is bald |
| Hair thickness | cm, 1.5 | 0.5 to 4 | How far the hair stands out from the head |

The starts are those of the neutral body. Each other body starts from its own. The ranges are artistic, not medical.

On 2026-12-29 the other measurements were tried at both ends in all five bodies, with the arms and the legs held apart, and no skin crossed. Mixes of the ends can press skin together. The contact check refuses those with the names of the two parts:

- narrow hips: the thighs meet, in the man at 93 percent already
- a short torso with narrow shoulders, a small chest and a wide waist, in the neutral body
- a long forearm with a small hand, in the boy

### Body mass and muscle

The shapes are the ones MakeHuman has for least and most weight and for least and most muscle, one set for each of the four other bodies. The neutral body has the average of the woman's and the man's. `npm run body` puts them on our joints in the same way as the body itself, and stores how far each point goes, in hundredths of a millimetre.

- **Evened out.** Each point shares its way with its neighbours four times. Without that the armpits and the neck of a strong body fold. Where skin would still cross at an end, such as a hanging hand in a wide hip, it is pushed apart.
- **How much it is.** The farthest point goes 45 mm, in the slack man. In the heavy shape a body fills 6 to 12 percent more room, in the thin one 4 to 14 percent less.
- **Less muscle is not thinner.** MakeHuman's slack body is soft and untrained and fills 8 to 11 percent more room, and a strong one fills 2 to 8 percent less, apart from the boy's, which fills 5 percent more. The page says so under the controls.
- **Muscle in older projects.** Muscle used to thicken only the arms and the legs. It keeps its name and its numbers, so an older project opens. When it was changed there, the body looks different now.

On 2026-12-30 both were dragged to both ends in all five bodies: with hanging arms, with the arms aside, with bent elbows, and seated. All ends were reached but three, all in the woman: seated, her skin meets at the hip at 94 percent of body mass and at 112 percent of muscle, and with hanging arms muscle stops at 81 percent. Together, both reach their ends once the arms and the legs are a little apart; only in the heavy and slack man muscle stops at 81 percent. With hanging arms the hands touch the hips of a body that is heavy and slack: muscle then stops at 100 percent in the woman and the girl and at 89 in the neutral body. The heavy girl gets no stronger than 107 percent. Of 200 random mixes of the ends of all measurements between 43 and 85 are refused, and between 1 and 24 of those only because of body mass or muscle.

### Hair

The hair is one closed shell, made by `core/hair.blood` for each head. It needs no file. Every body starts bald.

- **On the scalp.** Lines from the middle of the head find 25 places on the skin in each of 48 columns around it (`core/scalp.blood`). They are found once, on the body as made, so the hair follows the size of the head, body mass and muscle.
- **Falling.** Above the eyes the hair lies on the skull. Below them it falls straight down from the widest place it reaches, over the ears. It ends at the root of the neck, just above the shoulders. The face stays free. The hairline is a choice made by eye.
- **Stiff.** It turns with the head as one piece. On a turned or tilted head long hair can go into the shoulder.
- **No contact.** Hair takes no part in [the contact check](contact.md) and stops no movement.
- **Colour.** Black, brown, blond, red or grey, saved in the project by name. A project from before the hair opens bald.

Hair over the shoulders and single strands are not there.

## The other bodies

| Body | Height |
|---|---|
| Neutral | 1.76 m |
| Woman | 1.68 m |
| Man | 1.83 m |
| Girl | 1.33 m |
| Boy | 1.43 m |

- **Shape.** Each is the average of the three shape files MakeHuman has for it. The points, triangles and skin weights are the same as in the neutral body.
- **Skeleton.** Each bone keeps the direction it has in our neutral skeleton and takes the length it has in that body's mesh. `npm run body` writes the result to `core/sizes.blood`. Heights in the foot follow the ankle, so the soles stay on the floor.
- **Children.** The girl and the boy are mannequins in a plain suit, from the neck to the wrists and the ankles. Their feet are bare, so the toes move as in the other bodies. The suit replaces the skin, so there is no body under it in the file. Its front is one even curve.
- **Changing body.** The pose stays. A changed forearm keeps its share of the new body's length. It is one undo step, and the project remembers it.
- **Limits.** NASA measured adults. The same limits hold for the children, and the page says that they are only a guide there.

## The eyes

MakeHuman's eyeballs are 15 to 17 mm in radius and stick through the eyelids. Each body has a round eyeball of our own instead, with a white, an iris and a pupil, in the middle of the socket.

- **Size.** 12 mm in radius for the neutral body and the man, 11 mm for the woman, the girl and the boy. These are the largest whole millimetres that stay at least 0.3 mm clear of every lid and socket.
- **Turning.** A ball that turns about its own centre fills the same space all the time. So what is clear at rest is clear at every angle, and the range of the eyes did not have to shrink.
- **Lids.** They do not follow the eye. Looking far down shows the white above the iris.

## Skin in a bend

The core works out where every point is in a pose, and the page draws exactly those points. So the surface you see is also the one that is [checked for contact](contact.md#how-the-core-does-it).

Skin that only follows its bones passes through itself on the inside of a deep bend. So each joint of the neck, limbs, fingers and toes, except the hips, has a crease: the plane that halves the bend. On the inside of the bend a point follows only the bones on its own side, and is squeezed toward the plane but never through it. In neutral a crease does nothing. The side of the chest hangs beside the arm, so the crease of a shoulder presses it only as far as it follows the arm.

While an arm goes forward, the skin between it and the chest does not take the straight way between its bones. Each point turns about the shoulder by its own share of the arm's turn, so none overtakes the next, and the arm reaches 145° in all five bodies. The more the arm goes to the side, the more the crease takes over.

The hips have no crease. There each point goes around the hip joint on a circle of its own: the skin of the thigh takes the whole swing, the trunk none, and in between the share changes so slowly that no point overtakes the next. Between the legs the skin stays with the pelvis at the middle, both when a thigh is lifted and when it turns about its own length.

These places still fold early. The movement stops there:

- behind the knee, at 98° to 112° of its 125°; the man is clear
- the groin, when a thigh is lifted: at 129° in the boy and 141° to 145° in the others, of 165°. Both thighs can be lifted that far together, so every body can sit
- between some toes of the woman, the girl and the boy
- the shoulder, when an arm lifted 90° forward is turned inward: at 8° to 30° of 46°. Lifted halfway between forward and sideways it stops at 121° in the man and 130° in the woman, of 145°
- the base of the thumb

On 2026-12-29 pictures of deep bends of the shoulder, elbow, hip and knee were reviewed in all five bodies. The shoulder got thin and pulled a hard fold across the chest, which is corrected. The elbow, the hip and the knee keep their volume. That review was done by Claude, not by an artist.

## The frozen version

`npm run body` ends with an audit of each body and stops at the first flaw. It asks for:

- no holes: every edge is shared by exactly two triangles, also where the suit meets the skin of the neck, hands and feet
- no triangle without area, and none that goes through another
- both eyes at least 0.3 mm clear of the lids and sockets

Where the fit pressed skin through skin, such as a small toe into the next one, the points were pushed apart again. Where it left the skin folded back on itself by more than 120°, the points along the fold were smoothed: such a fold crosses as soon as a joint nearby moves.

The audit also looks at each body in its thin, heavy, slack and strong shape at the full end. There it lets up to six such folds pass, because smoothing them away does not come to an end.

Shapes and corrections are stored by point number, so the order of the points and triangles is frozen. [body-order.json](../assets/body-order.json) holds its SHA-256 for each body, and the build refuses another order. The neutral body, the woman and the man share one order, and so do the girl and the boy, whose suits are cut on the same mesh.

Known exceptions:

- The edge of the children's collar differs from left to right by up to 3 mm.
- There are no texture coordinates, because nothing uses a texture yet.

![Front, side, back, hand and foot of the neutral body](views/neutral.webp)
