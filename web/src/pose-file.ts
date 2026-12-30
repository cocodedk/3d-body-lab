// Takes the pose of a GLB file over to the open body. Nothing changes until the artist, or a tool, takes it.
import type { KeptCharacter } from './character'
import { make } from './make'
import type { Moment, PoseSeen } from './portable'
import { behindText, CHOOSE_CLIP, clipText, LETS_GO, NO_CLIPS, NOTHING_OFF, offText, problemText, SOME_OFF, takenText } from './pose-words'
import { jointsOf, pairRows, setPairs } from './pose-joints'
import { bytesFrom, GIVE_GLB } from './project-file'
import type { makeReference } from './reference'
import type { Session } from './session'
import { given, refuse, textIn, type Tool } from './webmcp'

/** What a character is called that a tool keeps without a name. */
const NO_NAME = 'character.glb'

export function makePoseFile(dialog: HTMLDialogElement, session: Session, reference: ReturnType<typeof makeReference>, character: KeptCharacter) {
  const { editor } = session
  const named = <T extends HTMLElement>(name: string) => dialog.querySelector<T>(`[name="${name}"]`)!
  const number = (name: string) => named<HTMLInputElement>(name)
  const [clips, times, problem, off, note] = [named<HTMLSelectElement>('clip'), dialog.querySelector('fieldset')!, dialog.querySelector('.stop')!, dialog.querySelector('ul')!, dialog.querySelector('.stop + .hint')!]
  const joints = dialog.querySelector('details')!
  const behind = dialog.querySelector('#behind')!
  const [along, seconds, frame, rate, take] = [number('along'), number('seconds'), number('frame'), number('rate'), named<HTMLButtonElement>('take')]
  const [fingers, keep] = [number('fingers'), number('keep')]
  let file: bigint
  let content = { name: '', bytes: new Uint8Array() }
  /** Why a file without a skeleton could not be shown beside the body. */
  let refused = ''
  /** The time counts; the frame is only another way to say it, and the rate never moves it. */
  let time = 0

  const moment = (): Moment => ({ clip: clips.value ? Number(clips.value) : null, seconds: time, fingers: fingers.checked })

  function show(text = '') {
    const now = moment()
    const seen = editor.seePose(file, now)
    const last = seen.clips[now.clip ?? -1]?.seconds
    times.hidden = last === undefined
    along.max = String(last ?? 0)
    along.value = String(time)
    problem.textContent = text || refused || problemText(seen)
    off.replaceChildren(...seen.off.toSorted((a, b) => b.degrees - a.degrees).map(joint => make('li', {}, offText(joint))))
    note.textContent = seen.problem ? '' : [seen.off.length ? SOME_OFF : NOTHING_OFF, editor.kept().length ? LETS_GO : ''].join(' ').trim()
    behind.textContent = behindText(seen.behind)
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

  function open(name: string, bytes: Uint8Array<ArrayBuffer>, at = 0) {
    session.finish()
    file = editor.poseFile(bytes)
    const seen = editor.seePose(file)
    const still = seen.problem === 'NoSkeleton'
    refused = still ? reference.show(bytes) : ''
    // It shows beside the body, so there is nothing to ask.
    if (still && !refused) return editor.closePoseFile(file)
    content = { name, bytes }
    keep.checked = false
    joints.hidden = seen.ours || !seen.names.length
    joints.open = false
    joints.replaceChildren(...pairRows(seen, (pair, to) => {
      editor.pairJoint(file, pair, to)
      show()
    }))
    const all = seen.clips.map((clip, i) => new Option(clipText(clip, i), String(i)))
    clips.replaceChildren(...(all.length === 1 ? [] : [new Option(all.length ? CHOOSE_CLIP : NO_CLIPS, '')]), ...all)
    // Another clip than the first has its own times.
    go(all.length === 1 ? at : 0)
    dialog.showModal()
  }
  dialog.addEventListener('close', () => {
    editor.closePoseFile(file)
    content.bytes = new Uint8Array()
  })
  clips.addEventListener('change', () => go(0))
  fingers.addEventListener('change', () => show())
  along.addEventListener('input', () => go(along.valueAsNumber))
  seconds.addEventListener('input', () => go(seconds.valueAsNumber, seconds))
  frame.addEventListener('input', () => go(frame.valueAsNumber / rate.valueAsNumber, frame))
  rate.addEventListener('input', () => { if (rate.valueAsNumber > 0) showFrame() })
  named('last').addEventListener('click', () => go(Number(along.max)))
  take.addEventListener('click', async () => {
    const text = takenText(session.openPose(file, moment()), fingers.checked)
    if (text) return show(text)
    if (keep.checked) await character.keep(file, content.name, content.bytes, moment())
    dialog.close()
  })

  const about = (seen: PoseSeen) => ({ clips: seen.clips, joints: jointsOf(seen), names: seen.names, stays_behind: seen.behind })
  /** A tool about one moment of a file; the core checks what it asks for before `act`. */
  const tool = (name: string, description: string, act: (at: { sent: bigint; moment: Moment; seen: PoseSeen; bytes: Uint8Array; asked: Record<string, unknown> }) => object | Promise<object>, more: object = {}): Tool => ({
    name,
    description,
    inputSchema: { type: 'object', properties: { file: { type: 'string' }, clip: { type: 'integer', minimum: 0 }, seconds: { type: 'number' }, fingers: { type: 'boolean' }, joints: { type: 'object', additionalProperties: { type: ['string', 'null'] } }, ...more }, required: ['file'] },
    async execute(input) {
      const asked = given(input)
      const { file: text, clip = null, seconds: at = 0, fingers: hands, joints: wanted } = asked
      const bytes = await bytesFrom(editor, text)
      if (!bytes) return refuse(GIVE_GLB)
      if (typeof at !== 'number' || (clip !== null && (!Number.isInteger(clip) || Number(clip) < 0))) return refuse('Give seconds as a number, and clip as its place in the list of clips, counted from 0.')
      const sent = editor.poseFile(bytes)
      try {
        const wrong = setPairs(editor, sent, wanted)
        if (wrong) return refuse(wrong)
        const moment = { clip: clip as number | null, seconds: at, fingers: hands !== false }
        const seen = editor.seePose(sent, moment)
        return seen.problem ? refuse(problemText(seen), about(seen)) : await act({ sent, moment, seen, bytes, asked })
      } finally {
        editor.closePoseFile(sent)
      }
    },
  })
  const tools = [
    { ...tool('read_pose', 'Reads the pose at a time of one clip of a GLB file, given as base64, and lists the clips and the joints that cannot get there, with the degrees they miss, and the materials, shape keys and extensions that stay behind. In joints, give the file\'s name for any joint that was matched wrongly; nothing changes.', ({ seen }) => ({ ok: true, ...about(seen), off: seen.off })), annotations: { readOnlyHint: true } },
    tool('open_pose', 'Puts the open body in the pose at a time of one clip of a GLB file, given as base64, as one undoable edit, and lists the joints that could not get there and the materials, shape keys and extensions that stay behind. With fingers false they stay as they are; with keep true the project keeps that character under the given name, for export_character.', async ({ sent, moment, seen: { off, behind }, bytes, asked: { keep: kept, name } }) => {
      const text = takenText(session.openPose(sent, moment), moment.fingers)
      if (text) return refuse(text)
      if (kept === true) await character.keep(sent, textIn(name) || NO_NAME, bytes, moment)
      return { ok: true, off, stays_behind: kept === true ? null : behind, keeps: character.name() }
    }, { keep: { type: 'boolean' }, name: { type: 'string' } }),
  ]
  return { open, tools }
}
