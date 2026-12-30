# Guide for artists

3D Body Lab helps you pose a human body in your browser. You choose a body, change its measurements, bend its joints, and take the result to Blender or another 3D program. You make one pose at a time; it does not make moving animations.

This is an early version. Please read [what to expect](#what-to-expect-from-this-version) before you use it for important work.

## Open 3D Body Lab

3D Body Lab has no public web address yet. For now it runs on your own computer, with Linux and Node.js 24, a free program that runs web tools. The [README](../README.md) shows the commands. If you have not used a command line before, you may want to ask someone who has to do this step with you.

## Your first pose

1. Open 3D Body Lab. A body stands in the middle of the picture.
2. Choose a body in the list **Body** at the top: Neutral, Woman, Man, Girl or Boy. The body in the picture changes.
3. Type “right elbow” in the field **Find a body part**.
4. Press Enter. The panel now shows the controls of the right elbow.
5. Drag the slider next to **Bend**. The arm bends as you drag. You can also type a number of degrees and press Enter.
6. To take the change back, choose **Undo**. Each finished change is one step.

3D Body Lab saves every finished change in this browser for you. You then see “Saved in this browser” at the top. You can also select a part by clicking it in the picture.

## Ways to move the body

- **Handle.** The yellow ball in the picture turns the selected joint along its line.
- **Blue point.** Select a wrist or an ankle, then drag the blue point. The whole arm or leg follows. With **Keep in place** the hand or foot stays there while you change the rest.
- **Body mass and Muscle.** Type “whole body” in **Find a body part** and press Enter. A lower **Body mass** makes the body thinner, a higher one heavier. A higher **Muscle** makes it stronger. A lower one makes it softer and often a little larger, not thinner. The percent is a scale from 80 to 120, not a weight.
- **Hair.** Type “neck” in **Find a body part** and press Enter. Raise **Hair length** above 0 and the hair appears. **Hair thickness** and **Hair colour** then change how it looks. The longest hair ends just above the shoulders. It turns with the head as one piece, so on a turned or tilted head long hair can go into the shoulder.
- **Link sides.** Left and right then change by the same amount.
- **Mirror pose.** Each side gets the pose of the other.
- **Place on floor.** The body moves up or down until its lower foot stands on the floor.
- **Escape** takes back a drag while you still hold the mouse button.

Drag the empty space to look around the body, and scroll to come closer.

## When a joint stops

A joint stops for one of two reasons, and the panel tells you which:

- **It is at its limit.** With **NASA only** under **Ranges**, the limits come from a NASA table of measured adults. Fingers, toes and eyes are not in that table, so they are locked. To use them, choose **Extended**. Their limits come from a published table or were chosen by 3D Body Lab, and the panel says which. None of these limits is medical advice, and children may move differently.
- **Two parts touch.** Parts of the body never pass through each other here. The panel names the two parts. To go further, move one of them away first.

## Keep your work safe

Your projects are kept only in this browser, on this computer. If you clear the data of your browser, they are deleted and cannot be brought back. A downloaded copy protects your work.

1. Choose **Download**. You get one file that ends in `.limb`.
2. To open it again, choose **Projects…**, then **Open a file…**, and select that file. It opens as another project, so the one you had open stays in the list.

## Take the body to Blender and back

A GLB file holds a 3D body that many programs can open. Blender calls this format glTF 2.0.

1. Choose **Export…**, then **With skeleton and project**. You get a ZIP file.
2. Unpack the ZIP file. It holds `body.glb` for Blender and `project.limb` for 3D Body Lab.
3. In Blender, import `body.glb` as glTF 2.0. The body has your pose, and you can turn its joints.
4. When you are done, export from Blender as glTF 2.0 with the name `body.glb`. This replaces the first file.
5. In 3D Body Lab, choose **Projects…**, then **Open a file…**, and select both files together. 3D Body Lab tells you what is different before it changes anything.
6. Choose **Open the project and choose this pose**, then **Take this pose**. The body here now stands as it did in Blender.

Only the pose comes back. Changes that you made to the shape or the colours stay in your Blender file.

## Pose a character of your own

1. Choose **Projects…**, then **Open a file…**, and select the GLB file of your character.
2. Tick **Keep this character with the project**.
3. Choose **Take this pose**. The body here takes the pose of your character. Your character itself is not shown.
4. Change the pose.
5. Choose **Export…**, then the button that names your character. You get your character with the new pose, as an animation called “LimbPose”.

## What works with other programs

Tested on 30 December 2026 with Blender 5.3.1 and with [Bloodshot](https://github.com/anomalyco/bloodshot), a program for making films in code, at version e09f8ba.

| What you do | Blender | Bloodshot |
|---|---|---|
| See the body with its size and colours | Yes | Yes. Choose **Without skeleton** |
| Turn joints there | Yes | Only with the 3D Body Lab package for Bloodshot, which [takes some code](files.md#probe-results-and-chosen-routes) |
| Bring the pose back | Yes | Yes, with that package |
| Smooth skin at joints you turn there | No. The skin can be off by up to 18 mm at an elbow and 75 mm at a shoulder until you open the file in 3D Body Lab again | Yes, with that package |
| Use a character that you made there | Yes. You may have to say once which joint is which | Yes, with some code. Its characters have no eyes and no joint at the tip of the big toe |
| Bend the last joint of a finger on such a character | It bends by the right amount, but may point about 2° to the side | Yes, if the character has finger joints |

The other program does not know the limits of 3D Body Lab, so parts of the body can pass through each other there.

## Let an agent help you

An agent is a program that carries out what you ask for in your own words, such as Claude Code. It can work in 3D Body Lab for you: “Let the woman sit, and save her for Blender.” The [README](../README.md#let-an-agent-use-it) shows how to connect one.

The agent opens a window of its own. You see each change, and you can work in the same window. To take a change of the agent back, choose **Undo**. Files that you or the agent save there go to one folder, which the README names. The window closes when the agent ends, and your projects are still there the next time.

The window has its own list of projects. To bring one over from your browser, choose **Download** there, put the file in that folder, and ask the agent to open it.

## What to expect from this version

- **Tested in Chromium** on a computer, and on a screen as small as a phone’s. Firefox and Safari have not been tested.
- **Speed has not been measured** on the computers it is meant for, so it may feel slow on yours. We cannot promise a speed yet.
- **The neck does not bend forward or back.** NASA prints two ranges that contradict each other, so this control is locked. The head does turn and tilt.
- **Some joints stop early on some bodies**, because the skin touches. The head of the girl turns about 22° to each side. The [full list](coverage.md#on-the-finished-bodies) shows every such stop.
- **A project cannot be removed** from the list yet.
- **No artist from outside the project has tested it yet.** If something is hard to find or to understand, we would be glad to read about it in an [issue on GitHub](https://github.com/cocodedk/3d-body-lab/issues).

The results behind this page are in the [release decision](release.md).
