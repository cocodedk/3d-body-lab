// The one folder that the server reads files from and saves them in.
import { existsSync, mkdirSync, realpathSync } from 'node:fs'
import { readFile, realpath } from 'node:fs/promises'
import { join, parse, resolve, sep } from 'node:path'

export function openFolder(wanted) {
  mkdirSync(wanted, { recursive: true })
  const path = realpathSync(wanted)

  return {
    path,
    /** A file of the folder as base64, by its name or its whole path. */
    async read(name) {
      // A link in the folder can lead out of it.
      const file = await realpath(resolve(path, String(name))).catch(() => null)
      if (!file) throw Error(`There is no file ${name} in ${path}.`)
      if (!file.startsWith(path + sep)) throw Error(`Only files in ${path} can be opened. Copy the file there first.`)
      return readFile(file, 'base64')
    },
    /** Saves a download, and answers where. A file that is there already stays as it is. */
    async save(download) {
      const { name, ext } = parse(download.suggestedFilename())
      let file = join(path, name + ext)
      for (let i = 2; existsSync(file); i++) file = join(path, `${name} (${i})${ext}`)
      await download.saveAs(file)
      return file
    },
  }
}
