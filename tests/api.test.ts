import type { BaseResponseData } from '@/types'
import { withUser } from '@/utils/auth'
import type { NextApiRequest, NextApiResponse } from 'next'
import assert from 'node:assert/strict'
import { test } from 'node:test'

// Exercise the real Supabase query builder against canned HTTP responses.
process.env.SUPABASE_URL = 'http://localhost:54321'
process.env.SUPABASE_API_KEY = 'test'
const auth = require('next-auth/next')
const email = 'f20210001@hyderabad.bits-pilani.ac.in'
const signedIn = async () => ({ user: { email } })
auth.getServerSession = signedIn

async function request(
    handler: ReturnType<typeof withUser>,
    method: string,
    query: NextApiRequest['query'] = {},
    body?: unknown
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
        { method, query, body } as NextApiRequest,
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
        const response = responses.shift()
        return response instanceof Response ? response : Response.json(response)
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

test('leaderboard counts an empty cutoff table as zero', async () => {
    const queries = mockDatabase([
        [{ contribution_type: 'course_review', sum: 3 }],
        [{ email, sum: 3 }],
        [],
        [{ added_by: email, count: 2 }],
    ])
    const { default: handler } = await import('@/pages/api/contributions/stats')
    const result = await request(handler, 'GET')
    assert.equal(queries.length, 4)
    assert.equal(result.data.total, 5)
    assert.equal(result.data.byUser[email], 5)
})

test('concurrent contributions can be summed without a unique key', async () => {
    const requests = mockDatabase([[], [], []])
    const { trackContribution } = await import('@/utils/trackContribution')
    const key = { email, contribution_type: 'course_pyq' }
    await Promise.all([trackContribution(key), trackContribution(key)])
    await trackContribution({ ...key, count: 3 })
    assert.equal(requests.length, 3)
    assert.ok(requests.every(request => request.method === 'POST'))
    const rows = await Promise.all(requests.map(request => request.json()))
    assert.deepEqual(
        rows.map(row => row.count),
        [1, 1, 3]
    )
})

test('tracking a multi-file upload retries after another writer increments the count', async () => {
    const requests = mockDatabase([
        Response.json({ code: '23505' }, { status: 409 }),
        { count: 1 },
        [],
        { count: 2 },
        [{ count: 5 }],
    ])
    const { trackContribution } = await import('@/utils/trackContribution')
    await trackContribution({
        email,
        contribution_type: 'course_pyq',
        count: 3,
    })
    assert.equal(requests.length, 5)
    assert.equal(new URL(requests[4].url).searchParams.get('count'), 'eq.2')
    assert.deepEqual(await requests[4].json(), { count: 5 })
})
