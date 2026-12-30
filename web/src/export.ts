// The body, or the character the project keeps, as a file for other 3D programs.
import type { KeptCharacter } from './character'
import { CHARACTER_UNREAD, characterCrosses, FILE_CROSSES, FILE_UNREAD, givePoseText, NO_CHARACTER, notChecked } from './file-words'
import { give, POSE_ENDING } from './project-file'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'

/** The values of the buttons in the dialog. */
type Kind = 'skeleton' | 'still' | 'character'

export function makeExport(button: HTMLElement, dialog: HTMLDialogElement, session: Session, character: KeptCharacter, projectName: () => string, say: (text: string) => void) {
  const { editor } = session
  const kept = dialog.querySelector<HTMLElement>('#character')!

  /** Hands over the file, with a note when there is something to know about it. In words why not. */
  function save(kind: Kind) {
    session.finish()
    const hand = (file: Uint8Array<ArrayBuffer>, note?: string) => ({ ...give(file, 'model/gltf-binary', projectName(), POSE_ENDING), note })
    if (kind !== 'character') {
      const { file, verdict } = editor.glb(kind === 'skeleton')
      return file ? hand(file) : verdict === 'unknown' ? FILE_UNREAD : FILE_CROSSES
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
  button.addEventListener('click', () => {
    dialog.returnValue = ''
    show()
    dialog.showModal()
  })
  // Cancel and Escape save nothing.
  dialog.addEventListener('close', () => {
    if (!dialog.returnValue) return
    const file = save(dialog.returnValue as Kind)
    say(typeof file === 'string' ? file : file.note ?? '')
  })
  dialog.querySelector('#drop-character')!.addEventListener('click', async () => {
    await character.drop()
    show()
  })

  const tools: Tool[] = [
    {
      name: 'export_pose',
      description: 'Downloads the body as a GLB file for Blender and other 3D programs, and returns its name and size. With skeleton true it rests, has joints that can be bent there, and holds the pose as the clip LimbPose; otherwise it is a still shape. Refused when its parts would pass through each other in the file.',
      inputSchema: { type: 'object', properties: { skeleton: { type: 'boolean' } } },
      execute: async input => answer(given(input).skeleton === true ? 'skeleton' : 'still'),
    },
    {
      name: 'export_character',
      description: 'Downloads the character that the project keeps, in its own GLB file with the pose of the body added as the clip LimbPose, and returns its name and size. Only its joints turn; its place and everything else in that file stay as they are. It is refused when parts of the character would pass through each other, and note says when that could not be checked.',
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
