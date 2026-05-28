const { mkdirSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { spawnSync } = require('node:child_process')

const TEMP_DIR = '.tmp'
const TEMP_FILE = join(TEMP_DIR, 'cspell-unknown-words.txt')

const pnpmCommand = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
const result = spawnSync(
  pnpmCommand,
  [
    'exec',
    'cspell',
    '**/*.{md,ts,tsx,json,yml,yaml}',
    '--no-progress',
    '--gitignore'
  ],
  {
    encoding: 'utf8'
  }
)

const combinedOutput = `${result.stdout ?? ''}\n${result.stderr ?? ''}`
const matches = [...combinedOutput.matchAll(/Unknown word \(([^)]+)\)/g)]
const words = [...new Set(matches.map((match) => match[1]).filter(Boolean))].sort((a, b) =>
  a.localeCompare(b)
)

mkdirSync(TEMP_DIR, { recursive: true })
writeFileSync(TEMP_FILE, words.join('\n'), 'utf8')

console.log(`Collected ${words.length} word(s) -> ${TEMP_FILE}`)
if (words.length > 0) {
  console.log(words.join(', '))
}
