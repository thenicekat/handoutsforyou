import type { BaseResponseData } from '@/types'
import { authOptions, withUser } from '@/utils/auth'
import type { NextApiRequest, NextApiResponse } from 'next'
import assert from 'node:assert/strict'
import { test } from 'node:test'

// Exercise the real Supabase query builder against canned HTTP responses.
process.env.SUPABASE_URL = 'http://localhost:54321'
process.env.SUPABASE_API_KEY = 'test'
delete process.env.SUPABASE_SERVICE_KEY
delete process.env.SHARED_READ_LIMIT
const auth = require('next-auth/next')
const email = 'f20210001@hyderabad.bits-pilani.ac.in'
const signedIn = async () => ({ user: { email } })
auth.getServerSession = signedIn

async function request(
    handler: ReturnType<typeof withUser>,
    method: string,
    query: NextApiRequest['query'] = {},
    body?: unknown,
    url?: string
) {
    const headers = new Map<string, string>()
    const replies: BaseResponseData[] = []
    let status = 0
    const res = {
        setHeader(key: string, value: string) {
            headers.set(key, value)
        },
        status(code: number) {
            status = code
            return this
        },
        json(data: BaseResponseData) {
            replies.push(data)
        },
    }
    await handler(
        { method, query, body, url } as NextApiRequest,
        res as unknown as NextApiResponse<BaseResponseData>
    )
    assert.equal(replies.length, 1)
    return { status, headers, ...replies[0] }
}

test('grading and review queries apply course and professor filters independently', async () => {
    const queries: URLSearchParams[] = []
    const originalFetch = globalThis.fetch
    globalThis.fetch = async url => {
        const requestUrl = new URL(url instanceof Request ? url.url : url)
        assert.equal(requestUrl.origin, process.env.SUPABASE_URL)
        queries.push(requestUrl.searchParams)
        return Response.json([])
    }
    try {
        const grading = await import('@/pages/api/courses/grading/get')
        const reviews = await import('@/pages/api/courses/reviews/get')
        for (const handler of [grading.default, reviews.default]) {
            for (const course of ['', 'Math']) {
                for (const prof of ['', 'Professor']) {
                    const result = await request(handler, 'GET', {
                        course,
                        prof,
                    })
                    assert.equal(result.status, 200)
                    const query = queries.shift()!
                    assert.equal(query.get('course'), course ? 'eq.Math' : null)
                    assert.equal(
                        query.get('prof'),
                        prof ? 'eq.Professor' : null
                    )
                    assert.ok(!query.get('select')?.includes('email'))
                }
            }
            const invalid = await request(handler, 'GET', {
                course: ['A', 'B'],
            })
            assert.equal(invalid.status, 400)
            assert.equal(queries.length, 0)
        }
    } finally {
        globalThis.fetch = originalFetch
    }
})

test('denied requests stop before route logic and send one response', async () => {
    let calls = 0
    const handler = withUser('POST', async () => {
        calls++
    })
    try {
        assert.equal((await request(handler, 'GET')).status, 405)
        auth.getServerSession = async () => null
        assert.equal((await request(handler, 'POST')).status, 401)
        auth.getServerSession = async () => ({
            user: { email: 'user@example.org' },
        })
        assert.equal((await request(handler, 'POST')).status, 403)
        auth.getServerSession = async () => {
            throw new Error('session lookup failed')
        }
        assert.equal((await request(handler, 'POST')).status, 500)
        assert.equal(calls, 0)
    } finally {
        auth.getServerSession = signedIn
    }
})

test('authorized alumni are mapped to campus accounts', async () => {
    auth.getServerSession = async () => ({
        user: { email: 'f20210001h@alumni.bits-pilani.ac.in' },
    })
    try {
        const handler = withUser('GET', async (_req, res, user) =>
            res
                .status(200)
                .json({ error: false, message: 'ok', data: user.email })
        )
        const result = await request(handler, 'GET')
        assert.equal(result.data, email)
        assert.equal(result.headers.get('Cache-Control'), 'private, no-store')
    } finally {
        auth.getServerSession = signedIn
    }
})

function mockDatabase(responses: unknown[]) {
    const requests: Request[] = []
    globalThis.fetch = async (url, options) => {
        const req = new Request(url, options)
        requests.push(req)
        assert.equal(new URL(req.url).origin, process.env.SUPABASE_URL)
        assert.ok(responses.length, 'unexpected query')
        return Response.json(responses.shift())
    }
    return requests
}

test('cutoffs stop at the final partial page and redact private rows', async () => {
    const requests = mockDatabase([
        Array.from({ length: 1000 }, (_, id) => ({
            id,
            public: true,
            name: 'Published',
        })),
        [
            {
                id: 1000,
                public: false,
                name: 'Private',
                id_number: '2021A7PS0001H',
            },
            { id: 1001, public: false, name: 'Private', id_number: null },
        ],
    ])
    const { default: handler } = await import('@/pages/api/ps/cutoffs/ps1')
    const result = await request(handler, 'GET', { year: '2025' })
    assert.equal(result.status, 200)
    assert.equal(result.data.length, 1002)
    assert.equal(result.data[0].name, 'Published')
    assert.equal(result.data[1000].name, 'REDACTED')
    assert.equal(result.data[1000].id_number, '2021A7PSXXXXH')
    assert.equal(result.data[1001].id_number, 'REDACTED')
    assert.equal(requests.length, 2)
    const params = new URL(requests[1].url).searchParams
    assert.equal(params.get('offset'), '1000')
    assert.equal(params.get('order'), 'created_at.desc,id.desc')
})

test('cutoff edit checks ownership in the update', async () => {
    const requests = mockDatabase([[]])
    const { default: handler } = await import('@/pages/api/ps/cutoffs/edit')
    const result = await request(
        handler,
        'POST',
        {},
        {
            id: 42,
            typeOfPS: 'ps1',
            yearAndSem: '2025',
            allotmentRound: '1',
            station: 'Company',
            cgpa: 8,
            preference: 1,
        }
    )
    assert.equal(result.status, 403)
    assert.equal(requests.length, 1)
    assert.equal(requests[0].method, 'PATCH')
    const params = new URL(requests[0].url).searchParams
    assert.equal(params.get('id'), 'eq.42')
    assert.equal(params.get('email'), 'eq.' + email)
})

test('campus and alumni aliases share a read limit with Retry-After', async () => {
    const handler = withUser('GET', async (_req, res) => {
        res.status(200).json({ error: false, message: 'ok' })
    })
    const read = () =>
        request(handler, 'GET', {}, undefined, '/api/zob/ctcs/get?year=2026')
    const start = Date.now()
    const originalNow = Date.now
    try {
        Date.now = () => start
        auth.getServerSession = async () => ({
            user: { email: 'f20219999@hyderabad.bits-pilani.ac.in' },
        })
        for (let i = 0; i < 15; i++) assert.equal((await read()).status, 200)
        auth.getServerSession = async () => ({
            user: { email: 'f20219999h@alumni.bits-pilani.ac.in' },
        })
        const denied = await read()
        assert.equal(denied.status, 429)
        assert.ok(Number(denied.headers.get('Retry-After')) > 0)
        Date.now = () => start + 60000
        assert.equal((await read()).status, 200)
    } finally {
        Date.now = originalNow
        auth.getServerSession = signedIn
    }
})

test('shared limiting uses a pseudonymous key and fails closed on RPC failure', async () => {
    const handler = withUser('GET', async (_req, res) => {
        res.status(200).json({ error: false, message: 'ok' })
    })
    const secret = process.env.NEXTAUTH_SECRET
    const fetch = globalThis.fetch
    try {
        process.env.SHARED_READ_LIMIT = '1'
        process.env.NEXTAUTH_SECRET = 'local-test'
        const requests = mockDatabase([0, 17, null])
        const check = () =>
            request(handler, 'GET', {}, undefined, '/api/auth/check')
        assert.equal((await check()).status, 200)
        assert.equal(requests.length, 0)
        assert.equal((await request(handler, 'GET')).status, 200)
        const body = await requests[0].json()
        assert.equal(body.per_minute, 45)
        assert.equal(body.per_hour, 300)
        assert.match(body.actor, /^[0-9a-f]{64}$/)
        assert.doesNotMatch(JSON.stringify(body), /@/)
        assert.equal(
            new URL(requests[0].url).pathname,
            '/rest/v1/rpc/consume_read'
        )
        const open = withUser('POST', async () =>
            assert.fail('blocked request reached handler')
        )
        const blocked = await request(
            open,
            'POST',
            {},
            undefined,
            '/api/zob/resources/score/?id=1'
        )
        assert.equal((await requests[1].json()).per_minute, 15)
        assert.equal(blocked.status, 429)
        assert.equal(blocked.headers.get('Retry-After'), '17')
        assert.equal((await request(handler, 'GET')).status, 503)
    } finally {
        globalThis.fetch = fetch
        delete process.env.SHARED_READ_LIMIT
        if (secret === undefined) delete process.env.NEXTAUTH_SECRET
        else process.env.NEXTAUTH_SECRET = secret
    }
})

test('Google sign-in requires a verified BITS address', async () => {
    const signIn = authOptions.callbacks!.signIn!
    const allowed = (email: string, verified?: boolean) =>
        signIn({
            user: { id: 'test', email },
            account: null,
            profile: { email, email_verified: verified },
        } as Parameters<typeof signIn>[0])
    assert.equal(await allowed(email, true), true)
    assert.equal(await allowed(email), false)
    assert.equal(await allowed(email, false), false)
    assert.equal(await allowed('user@example.org', true), false)
})
