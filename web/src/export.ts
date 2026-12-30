// The body, or the character the project keeps, as a file for other 3D programs.
import type { KeptCharacter } from './character'
import { CHARACTER_UNREAD, characterCrosses, FILE_CROSSES, FILE_TEXTS, FILE_UNREAD, givePoseText, NO_CHARACTER, notChecked } from './file-words'
import { BUNDLE_ENDING, FILE_TYPE, give, POSE_ENDING } from './project-file'
import { ask } from './make'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'

/** The values of the buttons in the dialog. */
type Kind = 'skeleton' | 'still' | 'character' | 'bundle'

export function makeExport(button: HTMLElement, dialog: HTMLDialogElement, session: Session, character: KeptCharacter, projectName: () => string, pack: () => Uint8Array | string, say: (text: string) => void) {
  const { editor } = session
  const kept = dialog.querySelector<HTMLElement>('#character')!

  /** Hands over the file, with a note when there is something to know about it. In words why not. */
  function save(kind: Kind): string | { name: string; bytes: number; note?: string } {
    session.finish()
    const hand = (file: Uint8Array<ArrayBuffer>, note?: string) => ({ ...give(file, 'model/gltf-binary', projectName(), POSE_ENDING), note })
    if (kind !== 'character') {
      const { file, verdict } = editor.glb(kind !== 'still')
      if (!file) return verdict === 'unknown' ? FILE_UNREAD : FILE_CROSSES
      if (kind !== 'bundle') return hand(file)
      const project = pack()
      if (typeof project === 'string') return project
      const both = editor.bundle(project, file)
      return both ? give(both, FILE_TYPE, projectName(), BUNDLE_ENDING) : FILE_TEXTS.full
    }
    const name = character.name()
    if (!name) return NO_CHARACTER
    const made = editor.characterGlb(character.bytes())
    if (!made) return CHARACTER_UNREAD
    return made.file ? hand(made.file, made.verdict === 'clear' ? undefined : notChecked(name, made.verdict === 'unknown')) : characterCrosses(name)
  }
  /** The same for a tool. */
  function answer(kind: Kind) {
    const file = save(kind)
    return typeof file === 'string' ? refuse(file) : { ok: true, ...file }
  }

  function show() {
    const name = character.name()
    kept.hidden = !name
    if (name) kept.querySelector('button')!.textContent = givePoseText(name)
  }
  button.addEventListener('click', async () => {
    show()
    const kind = await ask(dialog)
    // Cancel and Escape save nothing.
    if (!kind) return
    const file = save(kind as Kind)
    say(typeof file === 'string' ? file : file.note ?? '')
  })
  dialog.querySelector('#drop-character')!.addEventListener('click', async () => {
    await character.drop()
    show()
  })

  const tools: Tool[] = [
    {
      name: 'export_pose',
      description: 'Downloads the body as a GLB file for Blender and other 3D programs, and returns its name and size. With skeleton true it rests, has joints that can be bent there, and holds the pose as the clip LimbPose, where needed with a shape key, LimbPose folds, that corrects the skin of bent joints for this pose only; otherwise it is a still shape. With project true it is a ZIP file that holds the one with skeleton as body.glb and the project as project.limb, for the way to another program and back. Refused when its parts would pass through each other in the file.',
      inputSchema: { type: 'object', properties: { skeleton: { type: 'boolean' }, project: { type: 'boolean' } } },
      async execute(input) {
        const { skeleton, project } = given(input)
        return answer(project === true ? 'bundle' : skeleton === true ? 'skeleton' : 'still')
      },
    },
    {
      name: 'export_character',
      description: 'Downloads the character that the project keeps, in its own GLB file with the pose of the body added as the clip LimbPose, and returns its name and size. Only its joints turn, and a joint that was not turned after open_pose stays exactly as it was in the file, except fingers when they were left out there; its place and everything else in that file stay as they are. It is refused when parts of the character would pass through each other, and note says when that could not be checked.',
      execute: async () => answer('character'),
    },
    {
      name: 'drop_character',
      description: 'Stops keeping the character of another program with the open project; the body and its pose stay.',
      async execute() {
        if (!character.name()) return refuse(NO_CHARACTER)
        await character.drop()
        return { ok: true }
      },
    },
  ]
  return { tools }
}
