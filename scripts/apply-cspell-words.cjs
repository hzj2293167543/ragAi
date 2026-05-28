const { existsSync, readFileSync, unlinkSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const CONFIG_FILE = 'cspell.config.yaml'
const TEMP_FILE = join('.tmp', 'cspell-unknown-words.txt')

if (!existsSync(TEMP_FILE)) {
  console.error(`Temp file not found: ${TEMP_FILE}`)
  process.exit(1)
}

const tempWords = readFileSync(TEMP_FILE, 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean)

if (tempWords.length === 0) {
  unlinkSync(TEMP_FILE)
  console.log('No words to apply. Temp file removed.')
  process.exit(0)
}

const config = readFileSync(CONFIG_FILE, 'utf8')
const lines = config.split(/\r?\n/)

const existingWords = []
const ignorePaths = []

let inWords = false
let inIgnorePaths = false

for (const line of lines) {
  if (line.startsWith('words:')) {
    inWords = true
    inIgnorePaths = false
    continue
  }
  if (line.startsWith('ignorePaths:')) {
    inWords = false
    inIgnorePaths = true
    continue
  }
  if (inWords && line.startsWith('  - ')) {
    existingWords.push(line.replace('  - ', '').trim())
    continue
  }
  if (inIgnorePaths && line.startsWith('  - ')) {
    ignorePaths.push(line.replace('  - ', '').trim())
    continue
  }
}

const mergedWords = [...new Set([...existingWords, ...tempWords])]
const newWords = tempWords.filter((word) => !existingWords.includes(word))

const output = [
  "version: '0.2'",
  'language: en,zh-CN',
  'words:',
  ...mergedWords.map((word) => `  - ${word}`),
  'ignorePaths:',
  ...ignorePaths.map((path) => `  - ${path}`),
  ''
].join('\n')

writeFileSync(CONFIG_FILE, output, 'utf8')
unlinkSync(TEMP_FILE)

console.log(`Applied ${newWords.length} new word(s) to ${CONFIG_FILE}`)
if (newWords.length > 0) {
  console.log(`Added: ${newWords.join(', ')}`)
}
console.log(`Temp file removed: ${TEMP_FILE}`)
