// What an artist reads about project files.
import type { FileProblem } from './portable'

export const FILE_TEXTS: Record<FileProblem | 'touching' | 'unreadable', string> = {
  other: 'This file is not a complete Limb Studio project, so nothing has changed. Please choose another file that ends in .limb.',
  large: 'This file is larger than 100 MB, so it cannot be a Limb Studio project. Nothing has changed.',
  damaged: 'This project file is damaged or was changed by another program, so nothing has changed. If you have another copy, please try that one.',
  touching: 'In this project, parts of the body pass through each other, which is not possible here. Nothing has changed.',
  unreadable: 'This version of Limb Studio cannot read this project, so nothing has changed. If the file comes from a newer version, please reload the page and try again.',
}
