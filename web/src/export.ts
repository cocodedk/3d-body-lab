// The body, or the character the project keeps, as a file for other 3D programs.
import type { KeptCharacter } from './character'
import { CHARACTER_UNREAD, givePoseText, NO_CHARACTER } from './file-words'
import { give, POSE_ENDING } from './project-file'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'

/** The values of the buttons in the dialog. */
type Kind = 'skeleton' | 'still' | 'character'

export function makeExport(button: HTMLElement, dialog: HTMLDialogElement, session: Session, character: KeptCharacter, projectName: () => string, say: (text: string) => void) {
  const { editor } = session
  const kept = dialog.querySelector<HTMLElement>('#character')!

  /** Hands over the file; null when the character has none to give the pose to. */
  function save(kind: Kind) {
    session.finish()
    const bytes = kind === 'character' ? editor.characterGlb(character.bytes()) : editor.glb(kind === 'skeleton')
    return bytes.length ? give(bytes, 'model/gltf-binary', projectName(), POSE_ENDING) : null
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
  dialog.addEventListener('close', () => { if (dialog.returnValue && !save(dialog.returnValue as Kind)) say(CHARACTER_UNREAD) })
  dialog.querySelector('#drop-character')!.addEventListener('click', async () => {
    await character.drop()
    show()
  })

  const tools: Tool[] = [
    {
      name: 'export_pose',
      description: 'Downloads the body as a GLB file for Blender and other 3D programs, and returns its name and size. With skeleton true it rests, has joints that can be bent there, and holds the pose as the clip LimbPose; otherwise it is a still shape.',
      inputSchema: { type: 'object', properties: { skeleton: { type: 'boolean' } } },
      execute: async input => ({ ok: true, ...save(given(input).skeleton === true ? 'skeleton' : 'still') }),
    },
    {
      name: 'export_character',
      description: 'Downloads the character that the project keeps, in its own GLB file with the pose of the body added as the clip LimbPose, and returns its name and size. Only its joints turn; its place and everything else in that file stays as it is.',
      async execute() {
        const file = save('character')
        return file ? { ok: true, ...file } : refuse(character.name() ? CHARACTER_UNREAD : NO_CHARACTER)
      },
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
