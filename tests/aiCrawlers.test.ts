import assert from 'node:assert/strict'
import { test } from 'node:test'
import { routes } from '../vercel.json'

const rule = routes[0]
const pathPattern = new RegExp('^' + rule.src + '$')
const agentPattern = new RegExp(rule.has[0].value)
function request(path: string, agent: string) {
    if (pathPattern.test(path) && agentPattern.test(agent)) return rule
}

test('the Vercel rule matches known AI clients regardless of case', () => {
    assert.equal(rule.has.length, 1)
    assert.equal(rule.has[0].type, 'header')
    assert.equal(rule.has[0].key, 'user-agent')
    for (const agent of [
        'GPTBot',
        'OAI-SearchBot',
        'ChatGPT-User',
        'ClaudeBot',
        'Claude-SearchBot',
        'Claude-User',
        'Claude-Agent',
        'Claude-Web',
        'anthropic-ai',
        'PerplexityBot',
        'Perplexity-User',
        'MistralAI-Training',
        'MistralAI-User',
        'DuckAssistBot',
        'Google-CloudVertexBot',
        'meta-externalagent',
        'meta-externalfetcher',
        'FacebookBot',
        'Amazonbot',
        'Bytespider',
        'CCBot',
        'Diffbot',
        'cohere-ai',
        'YouBot',
        'KimiBot',
    ]) {
        assert.equal(request('/', agent.toLowerCase())?.status, 403, agent)
        assert.equal(request('/', agent.toUpperCase())?.status, 403, agent)
    }
})

test('the Vercel rule covers pages, APIs and Next data', () => {
    const agent =
        'Mozilla/5.0 (compatible; GPTBot/1.4; +https://openai.com/gptbot)'
    for (const path of [
        '/',
        '/courses/pyqs',
        '/api/constants/courses',
        '/_next/data/build/courses/handouts.json',
    ]) {
        assert.equal(request(path, agent)?.status, 403, path)
    }
    assert.equal(rule.headers['Cache-Control'], 'no-store')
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
    assert.equal(request('/robots.txt', 'GPTBot/1.4'), undefined)
    assert.equal(request('/ads.txt', 'GPTBot'), undefined)
})
