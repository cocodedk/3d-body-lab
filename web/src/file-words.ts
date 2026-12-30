// What an artist reads about projects and their files.
import type { FileProblem } from './portable'
import type { Saved } from './store'
import { BODIES } from './words'

export const FIRST_NAME = 'Project 1'
export const IN_USE = 'Open now'
export const UNSAVED = 'The open project is not saved. Download it first, or send leave_unsaved as true to leave it.'

export const NO_BUNDLE = 'This ZIP file does not hold a project and its 3D file as 3D Body Lab exports them, so nothing has changed. If you unpacked such a file, please choose project.limb and body.glb together instead.'
export const CHANGED = 'This GLB file is not the same as the one this project would export, so nothing was opened. To open the project as it was saved, send despite_changes as true.'

export const FILE_TEXTS: Record<FileProblem | 'full' | 'touching' | 'unreadable' | 'body' | 'gone', string> = {
  other: 'This file is not a complete 3D Body Lab project, so nothing has changed. Please choose another file that ends in .limb.',
  large: 'This file is larger than 100 MB, so it cannot be a 3D Body Lab project. Nothing has changed.',
  damaged: 'This project file is damaged or was changed by another program, so nothing has changed. If you have another copy, please try that one.',
  full: 'This project is larger than the 100 MB that 3D Body Lab can open again, so it was not downloaded. Nothing has changed. If it keeps a character, you can make it smaller: choose Export, then “Stop keeping this character”.',
  touching: 'In this project, parts of the body pass through each other, which is not possible here. It was not opened, and nothing has changed.',
  unreadable: 'This version of 3D Body Lab cannot read this project, so nothing has changed. If it comes from a newer version, please reload the page and try again.',
  body: 'The body of this project could not be loaded, so nothing has changed. Please check your internet connection and try again.',
  gone: 'This project is no longer kept in this browser.',
}

export const CHARACTER_NOT_STORED = 'This browser could not store the character, so it is kept only until you close this page. To keep it for longer, please choose Download.'
export const CHARACTER_UNREAD = 'This browser could not read the character that this project keeps, so the project cannot be downloaded and the pose cannot be given to the character right now. Nothing has been removed. Please reload this page to try again.'
export const characterGone = (name: string) => `The character “${name}” is no longer stored in this browser, so the pose cannot be given to it. Everything else in this project is as you left it.`
export const givePoseText = (name: string) => `Give the pose to ${name}`
export const FILE_CROSSES = 'In the file, parts of the body would pass through each other, so it was not saved. Please change the pose a little and export it again.'
export const FILE_UNREAD = '3D Body Lab could not check the file, so it was not saved. Your project is as you left it. Please reload this page and try again.'
export const characterCrosses = (name: string) => `In this pose, parts of ${name} would pass through each other, so the file was not saved. Please change the pose and try again. The body here has other measurements, so it can be clear while ${name} is not.`
export const notChecked = (name: string, unread: boolean) => unread
  ? `The file was saved, but 3D Body Lab could not check whether parts of ${name} pass through each other, because its file is built in a way that cannot be read here. Please look at it in your 3D program.`
  : `The file was saved. Parts of ${name} already pass through each other in its own file, for example where clothes lie over skin, so 3D Body Lab could not check this pose. Please look at it in your 3D program.`
export const NO_CHARACTER = 'This project keeps no character of another program. Send open_pose with keep as true to keep one.'

function bodyOf(text: string) {
  try {
    return BODIES[JSON.parse(text).body ?? 'neutral']
  } catch {
    return undefined
  }
}

export const savedText = ({ text, saved }: Saved) =>
  [bodyOf(text), `saved ${new Date(saved).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`].filter(Boolean).join(', ')
