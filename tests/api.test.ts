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

test('placement search sorts across pages and caps results on the server', async () => {
    const { default: handler } = await import('@/pages/api/zob/ctcs/get')
    const { placementYears } = await import('@/config/years_sems')
    const year = placementYears[0]
    const rows = Array.from({ length: 23 }, (_, i) => ({
        company: 'Example ' + i,
        base: i,
        joining_bonus: i === 1 ? 100 : null,
        relocation_bonus: 0,
        variable_bonus: 0,
        monetary_value_of_benefits: 0,
    }))
    const fullBatch = Array(1000).fill(rows[0])
    const requests = mockDatabase([rows, rows, rows, fullBatch, rows])
    const query = { year, sort: 'Total CTC', desc: 'true' }
    const first = await request(handler, 'GET', query)
    assert.equal(first.data.rows.length, 20)
    assert.equal(first.data.rows[0].company, 'Example 1')
    assert.equal(first.data.pages, 2)
    assert.equal(
        (await request(handler, 'GET', { ...query, page: '1' })).data.rows
            .length,
        3
    )
    assert.equal(
        (await request(handler, 'GET', { year, q: 'EXAMPLE 22' })).data.rows
            .length,
        1
    )
    for (const bad of [
        { sort: 'constructor' },
        { page: '-1' },
        { year: ['other'] },
    ]) {
        assert.equal(
            (await request(handler, 'GET', { year, ...bad })).status,
            422
        )
    }
    const nextBatch = await request(handler, 'GET', query)
    assert.equal(nextBatch.data.rows[0].company, 'Example 1')
    assert.equal(nextBatch.data.pages, 52)
    assert.equal(new URL(requests[4].url).searchParams.get('offset'), '1000')
    assert.equal(requests.length, 5)
    assert.ok(
        !new URL(requests[0].url).searchParams.get('select')?.includes('email')
    )
})

test('resource lists omit direct links and opening one returns only its link', async () => {
    const list = await import('@/pages/api/zob/resources/get')
    const open = await import('@/pages/api/zob/resources/score')
    const link = 'https://example.org/resource'
    const requests = mockDatabase([[], [{ score: 0 }], [{ link, email }]])
    await request(list.default, 'GET')
    assert.doesNotMatch(
        new URL(requests[0].url).searchParams.get('select')!,
        /link|email/
    )
    const result = await request(open.default, 'POST', { id: '1' })
    assert.deepEqual(result.data, [{ link }])
    assert.equal(new URL(requests[2].url).searchParams.get('select'), 'link')
})

test('library data stays protected on cache hits and never lists Drive URLs or IDs', async () => {
    const { googleDriveService } = await import('@/utils/googleDrive')
    const { default: handler } = await import(
        '@/pages/api/library/[collection]'
    )
    const original = googleDriveService.getHandouts
    const folder = process.env.GOOGLE_DRIVE_HANDOUTS_FOLDER_ID
    process.env.GOOGLE_DRIVE_HANDOUTS_FOLDER_ID = 'test'
    googleDriveService.getHandouts = async () => ({
        term: [
            {
                name: 'Course',
                id: 'private-id',
                createdTime: '2025-01-01',
                downloadUrl: 'https://drive.google.com/private-id',
            },
        ],
    })
    try {
        const result = await request(handler, 'GET', { collection: 'handouts' })
        assert.equal(result.status, 200)
        assert.doesNotMatch(
            JSON.stringify(result.data),
            /private-id|drive\.google/
        )
        const file = result.data.handoutsMap.term[0]
        assert.match(file.downloadUrl, /^\/api\/library\/handouts\?file=/)
        assert.equal(
            (
                await request(handler, 'GET', {
                    collection: 'handouts',
                    file: 'bogus',
                })
            ).status,
            404
        )
        auth.getServerSession = async () => null
        for (const collection of ['handouts', 'ps', 'placements', 'prereqs']) {
            assert.equal(
                (await request(handler, 'GET', { collection })).status,
                401
            )
        }
        assert.equal(
            (
                await request(handler, 'GET', {
                    collection: 'handouts',
                    file: file.id,
                })
            ).status,
            401
        )
    } finally {
        googleDriveService.getHandouts = original
        auth.getServerSession = signedIn
        if (folder === undefined)
            delete process.env.GOOGLE_DRIVE_HANDOUTS_FOLDER_ID
        else process.env.GOOGLE_DRIVE_HANDOUTS_FOLDER_ID = folder
    }
})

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
    const start = Date.UTC(2026, 0, 1, 0, 0, 43)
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
        assert.equal(denied.headers.get('Retry-After'), '17')
        const open = withUser('POST', async () =>
            assert.fail('blocked request reached handler')
        )
        const file = await request(
            open,
            'POST',
            {},
            undefined,
            '/api/zob/resources/score/?id=1'
        )
        assert.equal(file.status, 429)
        assert.equal(
            (await request(handler, 'GET', {}, undefined, '/api/auth/check'))
                .status,
            200
        )
        Date.now = () => start + 17000
        assert.equal((await read()).status, 200)
    } finally {
        Date.now = originalNow
        auth.getServerSession = signedIn
    }
})
