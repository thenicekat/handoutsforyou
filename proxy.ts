import type { NextRequest } from 'next/server'

// Keep ordinary web search and AdSense crawlers outside the AI policy.
const aiAgents = [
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
]

// These two opt-outs are robots.txt tokens, not distinct HTTP crawlers.
const robots = [
    ...[...aiAgents, 'Google-Extended', 'Applebot-Extended'].map(
        agent => `User-agent: ${agent}`
    ),
    'Disallow: /',
    '',
].join('\n')

const aiUserAgent = new RegExp(`\\b(?:${aiAgents.join('|')})\\b`, 'i')

export function proxy(request: NextRequest) {
    if (request.nextUrl.pathname === '/robots.txt') {
        return new Response(robots, {
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
    }

    if (aiUserAgent.test(request.headers.get('user-agent') ?? '')) {
        return new Response('Forbidden', {
            status: 403,
            headers: { 'Cache-Control': 'no-store' },
        })
    }
}

export const config = {
    matcher:
        '/((?!_next/static/|_next/image|images/|favicon[.]ico|ads[.]txt).*)',
}
