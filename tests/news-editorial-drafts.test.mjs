import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { selectLeads, draftFile, generateDrafts } from '../scripts/generate-news-drafts.mjs'

const now = new Date('2026-12-10T12:00:00Z')
const item = '<item><title>Central bank interest rate update</title><link>https://www.federalreserve.gov/news/123</link><description>Interest rate announcement</description><pubDate>Thu, 10 Dec 2026 10:00:00 GMT</pubDate></item>'
const rss = `<rss><channel><lastBuildDate>Thu, 10 Dec 2026 11:00:00 GMT</lastBuildDate>${item}${item}<item><title>Tax update</title><link>https://example.com/unsafe</link><pubDate>Thu, 10 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`

test('selects recent allowlisted leads once and excludes existing sources', () => {
  const leads = selectLeads(rss, [], now.getTime())
  assert.equal(leads.length, 1)
  assert.equal(leads[0].source, 'US Federal Reserve')
  assert.equal(selectLeads(rss, [leads[0].link], now.getTime()).length, 0)
  assert.throws(() => selectLeads(rss, [], now.getTime() + 37 * 3600000), /stale/)
  assert.throws(() => selectLeads('<rss/>', [], now.getTime()), /missing/)
})

test('drafts remain review-only and preserve existing editorial work', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'news-drafts-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const lead = selectLeads(rss, [], now.getTime())[0]
  const { slug, content } = draftFile(lead, now)
  assert.match(content, /status: "draft"/)
  assert.match(content, /EDITORIAL_REVIEW_REQUIRED/)
  assert.match(content, /not a finished news article/)
  assert.equal(await generateDrafts({ rss, entries: [], directory, now }), 1)
  const file = path.join(directory, `${slug}.md`)
  await writeFile(file, 'editor changes')
  assert.equal(await generateDrafts({ rss, entries: [], directory, now }), 0)
  assert.equal(await readFile(file, 'utf8'), 'editor changes')
})
