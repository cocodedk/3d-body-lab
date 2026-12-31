// The tools of the page that take and give files: poses, characters, shapes to compare with, and projects.
import { withJson } from '../../scripts/lib/glb.mjs'
import { call, elbowRenamed, given, REFUSED, row, sent, set, THEIR_ELBOW } from './agent.js'
import { expect, test } from './studio.js'

const [ELBOW, BENT, LIFT] = ['elbow-bend.R', 40, 'shoulder-lift.R']

const withSkeleton = page => given(page, 'export_pose', { skeleton: true })
/** A character whose own surface crosses itself, and one whose surface cannot be read. */
const crossing = glb => withJson(glb, all => {
  for (const part of all.meshes[0].primitives) delete part.indices
  return all
})
const unread = glb => withJson(glb, all => ({ ...all, meshes: [{ ...all.meshes[0], primitives: [] }] }))

test('a pose file is read and taken, also where its joints have other names', async ({ studio }) => {
  await set(studio, ELBOW, BENT)
  const { bytes } = await withSkeleton(studio)
  const [file, still] = [sent(bytes), await given(studio, 'export_pose')]
  expect(still.answer).toMatchObject({ ok: true, download: true })
  expect(await call(studio, 'read_pose')).toMatchObject(REFUSED)
  expect(await call(studio, 'read_pose', { file, seconds: 'now' })).toMatchObject(REFUSED)
  expect(await call(studio, 'read_pose', { file, clip: 5 })).toMatchObject({ ok: false, error: 'This file has no animation with that number.' })
  expect(await call(studio, 'read_pose', { file: sent(still.bytes) })).toMatchObject({ ok: false, error: expect.stringContaining('has no skeleton') })
  expect(await call(studio, 'read_pose', { file })).toMatchObject({ ok: true, clips: [{ name: 'LimbPose' }], off: [] })

  const renamed = sent(elbowRenamed(bytes))
  expect(await call(studio, 'read_pose', { file: renamed })).toMatchObject({ ok: false, error: expect.stringContaining('the right forearm'), joints: { 'Elbow.R': null } })
  expect(await call(studio, 'read_pose', { file: renamed, joints: { Nose: THEIR_ELBOW } })).toMatchObject({ ok: false, error: expect.stringContaining('ours to theirs') })
  expect(await call(studio, 'read_pose', { file: renamed, joints: { 'Elbow.R': THEIR_ELBOW } })).toMatchObject({ ok: true, joints: { 'Elbow.R': THEIR_ELBOW } })
  await call(studio, 'reset_pose')
  expect(await call(studio, 'open_pose', { file: renamed, joints: { 'Elbow.R': THEIR_ELBOW } })).toMatchObject({ ok: true, keeps: null })
  expect((await row(studio, ELBOW)).value).toBeCloseTo(BENT)
})

test('a pose that a larger body cannot take is refused', async ({ studio }) => {
  const { values } = await call(studio, 'describe_body')
  await set(studio, LIFT, values.find(({ id }) => id === LIFT).high)
  const file = sent((await withSkeleton(studio)).bytes)
  await call(studio, 'reset_pose')
  for (const { id, high } of values) if (/girth|mass|muscle|width/.test(id)) await set(studio, id, high)
  expect(await call(studio, 'open_pose', { file, fingers: false })).toMatchObject({ ok: false, error: expect.stringContaining('in this pose, so nothing has changed') })
})

test('a character is kept, given the pose and let go', async ({ studio }) => {
  const { bytes } = await withSkeleton(studio)
  expect(await call(studio, 'export_character')).toMatchObject(REFUSED)
  expect(await call(studio, 'drop_character')).toMatchObject(REFUSED)
  expect(await call(studio, 'open_pose', { file: sent(bytes), keep: true, name: 'Ada' })).toMatchObject({ ok: true, keeps: 'Ada', stays_behind: null })
  expect(await call(studio, 'describe')).toMatchObject({ character: 'Ada' })
  await set(studio, ELBOW, BENT)
  const clear = await given(studio, 'export_character')
  expect(clear.name).toMatch(/\.glb$/)
  expect(clear.answer.note).toBeUndefined()
  await call(studio, 'reset_pose')
  await call(studio, 'open_pose', { file: sent(clear.bytes) })
  expect((await row(studio, ELBOW)).value, 'the file of the character holds the pose').toBeCloseTo(BENT)

  // Such characters still get the pose, with a note.
  await call(studio, 'open_pose', { file: sent(crossing(bytes)), keep: true, name: 'Bo' })
  expect((await given(studio, 'export_character')).answer.note).toContain('Parts of Bo already pass through each other in its own file')
  await call(studio, 'open_pose', { file: sent(unread(bytes)), keep: true })
  expect((await given(studio, 'export_character')).answer.note).toContain('could not check whether parts of')

  expect(await call(studio, 'drop_character')).toEqual({ ok: true })
  expect(await call(studio, 'describe')).toMatchObject({ character: null })
})

test('a still shape is shown beside the body and taken away', async ({ studio }) => {
  const file = sent((await given(studio, 'export_pose')).bytes)
  expect(await call(studio, 'show_reference')).toMatchObject(REFUSED)
  expect(await call(studio, 'remove_reference')).toMatchObject(REFUSED)
  expect(await call(studio, 'show_reference', { file: sent((await withSkeleton(studio)).bytes) })).toMatchObject({ ok: false, error: expect.stringContaining('has a skeleton') })
  expect((await call(studio, 'show_reference', { file })).triangles).toBeGreaterThan(0)
  expect(await call(studio, 'describe')).toMatchObject({ reference: true })
  expect(await call(studio, 'remove_reference')).toEqual({ ok: true })
  expect(await call(studio, 'describe')).toMatchObject({ reference: false })
})

test('projects are downloaded, opened, named and begun', async ({ studio, troubles }) => {
  await set(studio, ELBOW, BENT)
  const [glb, still] = [sent((await withSkeleton(studio)).bytes), sent((await given(studio, 'export_pose')).bytes)]
  expect((await given(studio, 'export_pose', { project: true })).name).toMatch(/\.zip$/)
  await set(studio, ELBOW, 2 * BENT)
  const downloaded = await given(studio, 'download_project')
  expect(downloaded.name).toMatch(/\.limb$/)
  const project = sent(downloaded.bytes)

  expect(await call(studio, 'open_project')).toMatchObject(REFUSED)
  expect(await call(studio, 'open_project', { file: '%' })).toMatchObject(REFUSED)
  expect(await call(studio, 'open_project', { file: still })).toMatchObject({ ok: false, error: expect.stringContaining('not a complete 3D Body Lab project') })
  expect(await call(studio, 'open_project', { file: project, glb: '%' })).toMatchObject(REFUSED)
  // The browser itself notes each file that is no base64.
  troubles.length = 0
  expect(await call(studio, 'open_project', { file: project, glb: still })).toMatchObject({ ok: false, changes: [expect.stringContaining('has no skeleton')] })
  expect(await call(studio, 'open_project', { file: project, glb })).toMatchObject({ ok: false, changes: [expect.stringContaining('Right elbow')] })
  expect(await call(studio, 'open_project', { file: project, glb, despite_changes: true, name: 'Back' })).toEqual({ ok: true, name: 'Back' })

  const { open, projects } = await call(studio, 'list_projects')
  expect(projects.map(({ name }) => name)).toEqual(['Back', 'Project 1'])
  expect(projects[0].id).toBe(open)
  expect(await call(studio, 'open_project', { id: 'none' })).toMatchObject({ ok: false, error: 'This project is no longer kept in this browser.' })
  expect(await call(studio, 'open_project', { id: projects[1].id })).toEqual({ ok: true, name: 'Project 1' })
  expect(await call(studio, 'rename_project', { name: ' ' })).toMatchObject(REFUSED)
  expect(await call(studio, 'rename_project', { name: ' Mine ' })).toEqual({ ok: true, name: 'Mine' })
  await expect(studio).toHaveTitle('Mine · 3D Body Lab')
  expect(await call(studio, 'new_project')).toEqual({ ok: true, name: 'Project 3' })
  expect((await call(studio, 'list_projects')).projects).toHaveLength(3)
})
