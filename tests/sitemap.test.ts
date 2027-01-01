import { buildSitemap } from '@/pages/sitemap.xml'
import assert from 'node:assert/strict'
import { test } from 'node:test'

test('the sitemap lists public pages and unique article URLs only', () => {
    const xml = buildSitemap(
        [
            'guide.md',
            'guide.md',
            'contribute.md',
            '../hidden.md',
            'a&b.md',
            'draft.pdf',
        ].map(name => ({ name }))
    )
    assert.ok(xml.includes('<loc>https://h4u.app/courses/handouts</loc>'))
    assert.ok(xml.includes('<loc>https://h4u.app/zob/ctcs</loc>'))
    assert.deepEqual(xml.match(/\/bitsofa\/[^<]+/g), ['/bitsofa/guide'])
    assert.doesNotMatch(
        xml,
        /\/(api|ledger|leaderboard|confessions|error|add|contribute)\b/
    )
})
