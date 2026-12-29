// What an artist reads about projects and their files.
import type { FileProblem } from './portable'
import type { Saved } from './store'
import { BODIES } from './words'

export const FIRST_NAME = 'Project 1'
export const IN_USE = 'Open now'
export const UNSAVED = 'The open project is not saved. Download it first, or send leave_unsaved as true to leave it.'

export const FILE_TEXTS: Record<FileProblem | 'full' | 'touching' | 'unreadable' | 'body' | 'gone', string> = {
  other: 'This file is not a complete Limb Studio project, so nothing has changed. Please choose another file that ends in .limb.',
  large: 'This file is larger than 100 MB, so it cannot be a Limb Studio project. Nothing has changed.',
  damaged: 'This project file is damaged or was changed by another program, so nothing has changed. If you have another copy, please try that one.',
  full: 'This project is larger than the 100 MB that Limb Studio can open again, so it was not downloaded. Nothing has changed.',
  touching: 'In this project, parts of the body pass through each other, which is not possible here. It was not opened, and nothing has changed.',
  unreadable: 'This version of Limb Studio cannot read this project, so nothing has changed. If it comes from a newer version, please reload the page and try again.',
  body: 'The body of this project could not be loaded, so nothing has changed. Please check your internet connection and try again.',
  gone: 'This project is no longer kept in this browser.',
}

function bodyOf(text: string) {
  try {
    return BODIES[JSON.parse(text).body ?? 'neutral']
  } catch {
    return undefined
  }
}

export const savedText = ({ text, saved }: Saved) =>
  [bodyOf(text), `saved ${new Date(saved).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`].filter(Boolean).join(', ')
