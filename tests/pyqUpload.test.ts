import { pyqType, uploadPyqs } from '@/utils/pyqUpload'
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

const originalFetch = globalThis.fetch
afterEach(() => {
    globalThis.fetch = originalFetch
})

const details = { course: 'CS', professor: 'Müller & Rao', year: '2026' }
const pdf = (name: string, size: number) =>
    new File([new Uint8Array(size)], name)

test('a full-size file fits without multipart overhead or browser MIME metadata', async () => {
    const file = pdf('試 + %.pdf', 4_500_000)
    globalThis.fetch = async (url, init) => {
        const req = new Request(
            new URL(String(url), 'https://example.org'),
            init
        )
        const params = new URL(req.url).searchParams
        assert.equal(params.get('professor'), details.professor)
        assert.equal(params.get('name'), file.name)
        assert.equal(
            pyqType(file.name, req.headers.get('content-type') ?? ''),
            'application/pdf'
        )
        assert.equal((await req.arrayBuffer()).byteLength, 4_500_000)
        return Response.json({ error: false })
    }
    await uploadPyqs([file], details, remaining =>
        assert.equal(remaining.length, 0)
    )
})

test('rejects oversized files before sending them', async () => {
    globalThis.fetch = () => assert.fail('Unexpected request')
    await assert.rejects(
        uploadPyqs([pdf('large.pdf', 4_500_001)], details, () => assert.fail()),
        /4\.5 MB/
    )
})

test('a retry after a plain-text 413 skips completed files', async () => {
    let pending = [pdf('a.pdf', 10), pdf('b.pdf', 10), pdf('c.pdf', 10)]
    const sent: string[] = []
    globalThis.fetch = async (_, init) => {
        sent.push((init?.body as File).name)
        return sent.length === 2
            ? new Response('Too large', { status: 413 })
            : Response.json({ error: false })
    }
    const send = () =>
        uploadPyqs(pending, details, rest => {
            pending = rest
        })
    await assert.rejects(send(), /4\.5 MB/)
    await send()
    assert.deepEqual(sent, ['a.pdf', 'b.pdf', 'b.pdf', 'c.pdf'])
    assert.equal(pending.length, 0)
})
