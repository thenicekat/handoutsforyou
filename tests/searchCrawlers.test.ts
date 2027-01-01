import { isSearchCrawler } from '@/utils/antiScraping'
import assert from 'node:assert/strict'
import { test } from 'node:test'

test('the browser exemption recognises search crawlers without matching every bot', () => {
    for (const agent of [
        'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'Google-InspectionTool/1.0',
        'bingbot/2.0',
        'DuckDuckBot/1.0',
    ]) {
        assert.equal(isSearchCrawler(agent), true, agent)
    }
    for (const agent of [
        'NotGooglebot',
        'GPTBot',
        'ClaudeBot',
        'HeadlessChrome',
    ]) {
        assert.equal(isSearchCrawler(agent), false, agent)
    }
})
