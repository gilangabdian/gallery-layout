import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const rootDir = process.cwd()
const corePkg = JSON.parse(readFileSync(resolve(rootDir, 'packages/core/package.json'), 'utf-8'))
const version = (process.argv[2] || corePkg.version).replace(/^v/, '')

const packages = [
  { name: 'gallery-layout', changelogPath: 'packages/core/CHANGELOG.md' },
  { name: 'tiptap-extension-gallery-layout', changelogPath: 'packages/tiptap/CHANGELOG.md' },
]

function extractVersionSection(markdown, targetVersion) {
  const normalized = markdown.replace(/\r\n/g, '\n')
  const escaped = targetVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const headingRegex = new RegExp(`^## ${escaped}\\s*$`, 'm')
  const match = headingRegex.exec(normalized)
  if (!match) return ''

  const afterHeading = normalized.slice(match.index + match[0].length)
  const nextHeadingIndex = afterHeading.search(/^## /m)
  const body = nextHeadingIndex === -1 ? afterHeading : afterHeading.slice(0, nextHeadingIndex)
  return body.trim()
}

const sections = []

for (const pkg of packages) {
  const fullPath = resolve(rootDir, pkg.changelogPath)
  if (!existsSync(fullPath)) continue

  const content = readFileSync(fullPath, 'utf-8')
  const section = extractVersionSection(content, version)
  if (section) {
    sections.push(`## \`${pkg.name}\`\n\n${section}`)
  }
}

if (sections.length > 0) {
  process.stdout.write(`${sections.join('\n\n')}\n`)
}
