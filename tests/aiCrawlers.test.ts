import { config, proxy } from '@/proxy'
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { NextRequest } from 'next/server'
import assert from 'node:assert/strict'
import { test } from 'node:test'

function request(path: string, agent: string) {
    const url = new URL(path, 'https://h4u.app').href
    const headers = { 'user-agent': agent }
    if (unstable_doesMiddlewareMatch({ config, url, headers })) {
        return proxy(new NextRequest(url, { headers }))
    }
}

test('AI crawlers can read the site-wide opt-out before fetching content', async () => {
    const response = request('/robots.txt', 'GPTBot/1.4')
    assert.equal(response?.status, 200)
    assert.match(response.headers.get('content-type') ?? '', /^text\/plain/)
    const text = await response.text()
    for (const agent of [
        'GPTBot',
        'Google-Extended',
        'Applebot-Extended',
        'Claude-User',
        'OAI-SearchBot',
    ]) {
        assert.ok(text.includes(`User-agent: ${agent}\n`))
    }
    assert.match(text, /Disallow: \/\n$/)
    assert.doesNotMatch(text, /User-agent: (?:\*|Googlebot|bingbot)\n/i)
})

test('rejects identified training, AI search and chat clients before serving content', () => {
    for (const agent of [
        'Mozilla/5.0 (compatible; GPTBot/1.4; +https://openai.com/gptbot)',
        'ChatGPT-User/1.0',
        'OAI-SearchBot/1.4',
        'claudebot',
        'Claude-User/1.0',
        'Claude-SearchBot',
        'PerplexityBot/1.0',
        'Perplexity-User/1.0',
    ]) {
        for (const path of [
            '/',
            '/courses/pyqs',
            '/api/constants/courses',
            '/_next/data/build/courses/handouts.json',
            '/prereqs.json',
        ]) {
            const response = request(path, agent)
            assert.equal(response?.status, 403, `${agent} on ${path}`)
            assert.equal(response.headers.get('cache-control'), 'no-store')
        }
    }
})

test('leaves browsers, search indexing and ad verification alone', () => {
    for (const agent of [
        '',
        'Mozilla/5.0',
        'Googlebot/2.1',
        'bingbot',
        'Mediapartners-Google',
        'AdsBot-Google',
        'NotGPTBot',
    ]) {
        assert.equal(request('/', agent), undefined)
    }
    assert.equal(request('/ads.txt', 'GPTBot'), undefined)
})
