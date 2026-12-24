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
