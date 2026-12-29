// Takes the pose of a GLB file over to the open body. Nothing changes until the artist, or a tool, takes it.
import { make } from './make'
import type { PoseSeen } from './portable'
import { CHOOSE_CLIP, clipText, LETS_GO, NO_CLIPS, NOTHING_OFF, offText, problemText, SOME_OFF, takenText } from './pose-words'
import { fileFrom } from './project-file'
import type { Session } from './session'
import { given, refuse, type Tool } from './webmcp'

export function makePoseFile(dialog: HTMLDialogElement, session: Session) {
  const { editor } = session
  const named = <T extends HTMLElement>(name: string) => dialog.querySelector<T>(`[name="${name}"]`)!
  const number = (name: string) => named<HTMLInputElement>(name)
  const [clips, times, problem, off, note] = [named<HTMLSelectElement>('clip'), dialog.querySelector('fieldset')!, dialog.querySelector('.stop')!, dialog.querySelector('ul')!, dialog.querySelector('.hint')!]
  const [along, seconds, frame, rate, take] = [number('along'), number('seconds'), number('frame'), number('rate'), named<HTMLButtonElement>('take')]
  let file: bigint
  /** The time counts; the frame is only another way to say it, and the rate never moves it. */
  let time = 0

  /** Too large a file is not even read whole; the core says so about its first bytes. */
  const read = async (from: Blob) => editor.poseFile(new Uint8Array(await from.slice(0, editor.mostFileBytes + 1).arrayBuffer()))
  const chosen = () => (clips.value ? Number(clips.value) : null)

  function show(text = '') {
    const seen = editor.seePose(file, chosen(), time)
    const last = seen.clips[chosen() ?? -1]?.seconds
    times.hidden = last === undefined
    along.max = String(last ?? 0)
    along.value = String(time)
    problem.textContent = text || problemText(seen)
    off.replaceChildren(...seen.off.map(joint => make('li', {}, offText(joint))))
    note.textContent = seen.problem ? '' : [seen.off.length ? SOME_OFF : NOTHING_OFF, editor.kept().length ? LETS_GO : ''].join(' ').trim()
    take.disabled = !!seen.problem
  }
  const showFrame = () => { frame.value = String(Number((time * rate.valueAsNumber).toFixed(2))) }
  /** Goes to a time; the field the artist types in is left alone. */
  function go(to: number, from?: HTMLInputElement) {
    time = to
    if (from !== seconds) seconds.value = String(Number(time.toFixed(4)))
    if (from !== frame) showFrame()
    show()
  }

  async function open(from: Blob) {
    session.finish()
    file = await read(from)
    const all = editor.seePose(file, null, 0).clips.map((clip, i) => new Option(clipText(clip, i), String(i)))
    clips.replaceChildren(...(all.length === 1 ? [] : [new Option(all.length ? CHOOSE_CLIP : NO_CLIPS, '')]), ...all)
    go(0)
    dialog.showModal()
  }
  dialog.addEventListener('close', () => editor.closePoseFile(file))
  clips.addEventListener('change', () => go(0))
  along.addEventListener('input', () => go(along.valueAsNumber))
  seconds.addEventListener('input', () => go(seconds.valueAsNumber, seconds))
  frame.addEventListener('input', () => go(frame.valueAsNumber / rate.valueAsNumber, frame))
  rate.addEventListener('input', () => { if (rate.valueAsNumber > 0) showFrame() })
  named('last').addEventListener('click', () => go(Number(along.max)))
  take.addEventListener('click', () => {
    const text = takenText(session.openPose(file, chosen(), time))
    if (text) show(text)
    else dialog.close()
  })

  /** A tool about one moment of a file; the core checks what it asks for before `act`. */
  const tool = (name: string, description: string, act: (sent: bigint, clip: number | null, at: number, seen: PoseSeen) => object): Tool => ({
    name,
    description,
    inputSchema: { type: 'object', properties: { file: { type: 'string' }, clip: { type: 'integer', minimum: 0 }, seconds: { type: 'number' } }, required: ['file'] },
    async execute(input) {
      const { file: text, clip = null, seconds: at = 0 } = given(input)
      const blob = typeof text === 'string' ? await fileFrom(text) : null
      if (!blob) return refuse('Give the GLB file as base64.')
      if (typeof at !== 'number' || (clip !== null && (!Number.isInteger(clip) || Number(clip) < 0))) return refuse('Give seconds as a number, and clip as its place in the list of clips, counted from 0.')
      const sent = await read(blob)
      try {
        const seen = editor.seePose(sent, clip as number | null, at)
        return seen.problem ? refuse(problemText(seen), { clips: seen.clips }) : act(sent, clip as number | null, at, seen)
      } finally {
        editor.closePoseFile(sent)
      }
    },
  })
  const tools = [
    { ...tool('read_pose', 'Reads the pose at a time of one clip of a GLB file, given as base64, and lists the clips and the joints that cannot get there, with the degrees they miss; nothing changes.', (_sent, _clip, _at, { clips, off }) => ({ ok: true, clips, off })), annotations: { readOnlyHint: true } },
    tool('open_pose', 'Puts the open body in the pose at a time of one clip of a GLB file, given as base64, as one undoable edit, and lists the joints that could not get there.', (sent, clip, at, { off }) => {
      const text = takenText(session.openPose(sent, clip, at))
      return text ? refuse(text) : { ok: true, off }
    }),
  ]
  return { open, tools }
}
