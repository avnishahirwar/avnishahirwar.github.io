import { readFile, writeFile, readdir, unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCms, renderMarkdown } from 'v0-cms'
import config from '../v0-cms.config.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const site = 'https://friendlycalculator.in'
const newsDir = path.join(root, 'news')
const cms = createCms({ config, dir: path.join(root, '.v0-cms') })
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const safeJson = value => JSON.stringify(value).replace(/</g, '\\u003c')
const dateLabel = value => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' }).format(new Date(value)) + ' IST'

function validateEntry(entry) {
  const { slug, data, body } = entry
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`Invalid news slug: ${slug}`)
  if (!data.image.startsWith('/news/images/') || !/^\/news\/images\/[a-z0-9-]+\.(?:png|jpg|jpeg|webp|svg)$/.test(data.image)) throw new Error(`Invalid local image for ${slug}`)
  if (new URL(data.sourceUrl).protocol !== 'https:') throw new Error(`Source must use HTTPS for ${slug}`)
  if (!data.imageAlt.trim()) throw new Error(`Missing image description for ${slug}`)
  if (!body.trim()) throw new Error(`Missing article body for ${slug}`)
  if (body.includes('EDITORIAL_REVIEW_REQUIRED')) throw new Error(`Editorial review required for ${slug}`)
  if (Date.parse(data.modifiedAt) < Date.parse(data.publishedAt)) throw new Error(`Modified date precedes publication for ${slug}`)
}

function renderArticle(entry) {
  const { slug, data, body } = entry
  const url = `${site}/news/${slug}.html`
  const image = `${site}${data.image}`
  const schema = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: data.title, description: data.description, url, mainEntityOfPage: { '@type': 'WebPage', '@id': url }, datePublished: data.publishedAt, dateModified: data.modifiedAt, inLanguage: 'en-IN', articleSection: data.category, image: [image], author: { '@type': 'Organization', name: 'Friendly Calculator', url: `${site}/calculator/about.html` }, publisher: { '@type': 'Organization', name: 'Friendly Calculator', url: site, logo: { '@type': 'ImageObject', url: `${site}/assets/friendly-calculator-logo.svg` } } }
  return `<!doctype html>\n<!-- generated-from-cms:${slug} -->\n<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(data.title)}</title><meta name="description" content="${esc(data.description)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${url}"><meta property="og:type" content="article"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="${esc(data.title)}"><meta property="og:description" content="${esc(data.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta property="og:image:alt" content="${esc(data.imageAlt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(data.title)}"><meta name="twitter:description" content="${esc(data.description)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${esc(data.imageAlt)}"><link rel="stylesheet" href="/assets/site-shell.css"><link rel="stylesheet" href="/news/news-theme.css?v=20261202-news-theme"><style>body{margin:0;background:#f4f6f8;color:#172638;font:16px/1.7 system-ui,sans-serif}.wrap{width:min(820px,92%);margin:auto}main{padding:28px 0 48px}h1{font-size:clamp(2rem,5vw,3rem);line-height:1.15}h2{margin-top:1.8rem;line-height:1.3}.meta{color:#5d6c7a;font-size:.95rem}.byline{border-block:1px solid #dfe5eb;padding:12px 0}.article-hero{margin:24px 0}.article-hero img{display:block;width:100%;height:auto;border-radius:12px}a{color:#174d79}.source{border-top:1px solid #dfe5eb;margin-top:2rem;padding-top:1rem}</style><script type="application/ld+json">${safeJson(schema)}</script><script defer src="/assets/site-shell.js?v=20261202-news-section"></script><script defer src="/assets/fc-cmp.js?v=20261208-cmp-v1"></script></head><body><main class="wrap"><p class="meta"><a href="/">Home</a> / <a href="/news/">News</a> / ${esc(data.category)}</p><article><h1>${esc(data.title)}</h1><p>${esc(data.description)}</p><p class="byline"><strong>Friendly Calculator</strong> · AI-assisted reporting<br><time datetime="${esc(data.publishedAt)}">Published ${esc(dateLabel(data.publishedAt))}</time></p><figure class="article-hero"><img src="${esc(data.image)}" alt="${esc(data.imageAlt)}" width="1200" height="630"><figcaption class="meta">Illustrative image · Friendly Calculator News</figcaption></figure>${renderMarkdown(body)}<p class="source"><strong>Primary source:</strong> <a href="${esc(data.sourceUrl)}" rel="noopener noreferrer">${esc(data.sourceName)}</a></p><p class="meta">Found an error? <a href="/calculator/contact.html">Contact us</a> · <a href="/calculator/editorial-policy.html">Editorial policy</a></p></article></main></body></html>\n`
}

function renderCard(entry) {
  const { slug, data } = entry
  const url = `/news/${slug}.html`
  return `<article class="story" data-news-card data-categories="national india finance finance-tax banking calculator"><a class="story-image" href="${url}" aria-label="Read ${esc(data.title)}"><img src="${esc(data.image)}" alt="${esc(data.imageAlt)}" width="1200" height="630" loading="lazy" decoding="async"></a><span class="tag">${esc(data.category)}</span><h2><a href="${url}">${esc(data.title)}</a></h2><p>${esc(data.description)}</p><p class="meta">Friendly Calculator · <time datetime="${esc(data.publishedAt)}">Published ${esc(dateLabel(data.publishedAt))}</time></p></article>`
}

async function main() {
  const all = await cms.getEntries('newsArticles')
  const now = Date.now()
  const published = all.filter(entry => entry.data.status === 'published' && Date.parse(entry.data.publishedAt) <= now).sort((a, b) => Date.parse(b.data.publishedAt) - Date.parse(a.data.publishedAt))
  for (const entry of published) validateEntry(entry)
  const wanted = new Set(published.map(entry => `${entry.slug}.html`))
  for (const name of await readdir(newsDir)) {
    if (!name.endsWith('.html') || wanted.has(name)) continue
    const file = path.join(newsDir, name)
    const html = await readFile(file, 'utf8')
    if (html.includes(`<!-- generated-from-cms:${name.slice(0, -5)} -->`)) await unlink(file)
  }
  for (const entry of published) {
    const file = path.join(newsDir, `${entry.slug}.html`)
    try {
      const previous = await readFile(file, 'utf8')
      if (!previous.includes(`<!-- generated-from-cms:${entry.slug} -->`)) throw new Error(`Refusing to overwrite existing article: ${file}`)
    } catch (error) { if (error.code !== 'ENOENT') throw error }
    await writeFile(file, renderArticle(entry))
  }
  const hubPath = path.join(newsDir, 'index.html')
  let hub = await readFile(hubPath, 'utf8')
  if (!hub.includes('<!-- CMS-NEWS:START -->') || !hub.includes('<!-- CMS-NEWS:END -->')) throw new Error('News hub CMS markers are missing')
  const oldCards = hub.match(/<!-- CMS-NEWS:START -->([\s\S]*?)<!-- CMS-NEWS:END -->/)[1]
  const oldUrls = new Set([...oldCards.matchAll(/href="(\/news\/[a-z0-9-]+\.html)"/g)].map(match => site + match[1]))
  hub = hub.replace(/<!-- CMS-NEWS:START -->[\s\S]*?<!-- CMS-NEWS:END -->/, `<!-- CMS-NEWS:START -->\n${published.map(renderCard).join('\n')}\n<!-- CMS-NEWS:END -->`)
  const count = (hub.match(/<article\b[^>]*\bdata-news-card\b/g) || []).length
  hub = hub.replace(/Showing all \d+ news articles\./, `Showing all ${count} news articles.`)
  hub = hub.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (block, content) => {
    let schema
    try { schema = JSON.parse(content) } catch { return block }
    if (schema['@type'] !== 'CollectionPage' || !Array.isArray(schema.mainEntity?.itemListElement)) return block
    const existing = schema.mainEntity.itemListElement.filter(item => !oldUrls.has(item.url))
    const fresh = published.map(({ slug, data }) => ({ '@type': 'ListItem', url: `${site}/news/${slug}.html`, name: data.title }))
    schema.mainEntity.itemListElement = [...fresh, ...existing].map((item, i) => ({ ...item, position: i + 1 }))
    return `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2).replace(/</g, '\\u003c')}\n</script>`
  })
  await writeFile(hubPath, hub)
  const urls = published.map(({ slug, data }) => `  <url><loc>${site}/news/${slug}.html</loc><lastmod>${esc(data.modifiedAt)}</lastmod></url>`).join('\n')
  await writeFile(path.join(root, 'sitemap-cms-news.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
  const indexPath = path.join(root, 'sitemap-index.xml')
  let index = await readFile(indexPath, 'utf8')
  if (!index.includes('/sitemap-cms-news.xml')) index = index.replace('</sitemapindex>', `  <sitemap><loc>${site}/sitemap-cms-news.xml</loc></sitemap>\n</sitemapindex>`)
  await writeFile(indexPath, index)
  console.log(`Generated ${published.length} published CMS news articles; ${all.length - published.length} drafts or scheduled articles remain private.`)
}

await main()
