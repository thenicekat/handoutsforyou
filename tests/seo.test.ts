import { minorSlug } from '@/config/links'
import { publicPages, siteUrl } from '@/config/meta'
import minorData from '@/config/minor_programs.json'
import { buildSitemap } from '@/pages/sitemap.xml'
import { isSearchCrawler } from '@/utils/antiScraping'
import assert from 'node:assert/strict'
import { test } from 'node:test'

test('only public pages and valid published article paths appear in the sitemap', () => {
    const xml = buildSitemap(
        [
            'guide.md',
            'guide.md',
            'contribute.md',
            '../private.md',
            'bad&url.md',
            'notes.pdf',
        ].map(name => ({ name }))
    )
    const urls = Array.from(
        xml.matchAll(/<loc>(.*?)<\/loc>/g),
        match => match[1]
    )
    const expected = [
        ...Object.keys(publicPages),
        ...minorData.minors.map(m => '/minors/' + minorSlug(m.name)),
        '/bitsofa/guide',
    ]
    assert.deepEqual(
        urls,
        expected.map(path => siteUrl + path)
    )
    assert.equal(urls.length, new Set(urls).size)
    assert.doesNotMatch(
        xml,
        /\/(?:api|confessions|error|ledger|leaderboard|add|contribute)\b/
    )
    const pages = Object.values(publicPages)
    for (const key of ['title', 'description'] as const) {
        assert.equal(new Set(pages.map(page => page[key])).size, pages.length)
    }
})

test('client redirect exempts search engines without treating every bot as search', () => {
    for (const agent of [
        'Googlebot/2.1',
        'Google-InspectionTool/1.0',
        'bingbot/2.0',
        'DuckDuckBot',
        'Mediapartners-Google',
    ]) {
        assert.ok(isSearchCrawler(agent))
    }
    for (const agent of [
        'NotGooglebot',
        'GPTBot',
        'Scraper',
        'ClaudeBot',
        'HeadlessChrome',
    ]) {
        assert.equal(isSearchCrawler(agent), false)
    }
})
