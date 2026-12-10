import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createCms } from 'v0-cms'
import config from '../v0-cms.config.ts'

const require = createRequire(import.meta.url)
const { SOURCES, parseFeed } = require('./refresh-official-news.cjs')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const marker = 'EDITORIAL_REVIEW_REQUIRED'

export function selectLeads(rss, existingUrls, now = Date.now()) {
  const generated = Date.parse(rss.match(/<lastBuildDate>([^<]+)<\/lastBuildDate>/i)?.[1] || '')
  if (!Number.isFinite(generated) || generated > now + 300000 || generated < now - 36 * 3600000) {
    throw new Error('The official feed is missing, stale, or future-dated; refresh it before generating drafts.')
  }
  const seen = new Set(existingUrls)
  const leads = SOURCES.flatMap(source => parseFeed(rss, source, now))
    .filter(item => Date.parse(item.date) >= now - 48 * 3600000)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  return leads.filter(item => {
    if (seen.has(item.link)) return false
    seen.add(item.link)
    return true
  }).slice(0, 5)
}

export function draftFile(item, now = new Date()) {
  const stamp = now.toISOString()
  const slug = `source-draft-${createHash('sha256').update(item.link).digest('hex').slice(0, 20)}`
  const fields = {
    title: item.title.slice(0, 110),
    description: 'Editorial draft awaiting original reporting and verification against the primary source.',
    publishedAt: stamp,
    modifiedAt: stamp,
    status: 'draft',
    category: item.category,
    image: '',
    imageAlt: '',
    sourceUrl: item.link,
    sourceName: item.source,
  }
  const frontmatter = Object.entries(fields).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')
  const body = `${marker}\n\nThis is a source lead, not a finished news article. The dates above are draft creation placeholders, not publication dates.\n\n- Open the source URL in the fields and verify the announcement and its date.\n- Write an original, accurate report with context and independently check all claims and calculations.\n- Add an appropriate licensed image and alternative text.\n- Set the actual publication and modification times, replace the description, and remove the review marker only after editorial review.\n- Change status to published only when the article is ready.\n`
  return { slug, content: `---\n${frontmatter}\n---\n\n${body}` }
}

export async function generateDrafts({ rss, entries, directory, now = new Date() }) {
  const leads = selectLeads(rss, entries.map(entry => entry.data.sourceUrl), now.getTime())
  await mkdir(directory, { recursive: true })
  let created = 0
  for (const lead of leads) {
    const { slug, content } = draftFile(lead, now)
    try {
      await writeFile(path.join(directory, `${slug}.md`), content, { flag: 'wx' })
      created++
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }
  return created
}

async function main() {
  const cms = createCms({ config, dir: path.join(root, '.v0-cms') })
  const rss = await readFile(path.join(root, 'news/official-updates.xml'), 'utf8')
  const entries = await cms.getEntries('newsArticles')
  const count = await generateDrafts({ rss, entries, directory: path.join(root, '.v0-cms/newsArticles') })
  console.log(`Created ${count} private editorial drafts. No article was published.`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
