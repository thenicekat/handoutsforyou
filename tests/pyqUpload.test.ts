import { uploadPyqs } from '@/utils/pyqUpload'
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

const originalFetch = globalThis.fetch
afterEach(() => {
    globalThis.fetch = originalFetch
})

const details = { course: 'CS', professor: 'Müller & Rao', year: '2026' }
const pdf = (name: string, size: number) =>
    new File([new Uint8Array(size)], name, { type: 'application/pdf' })

test('groups small PYQs and gives a 4.5 MB file the whole request body', async () => {
    const sizes: number[] = []
    const remaining: number[] = []
    globalThis.fetch = async (_, init) => {
        assert.ok(init)
        const req = new Request('https://example.org', init)
        sizes.push((await req.arrayBuffer()).byteLength)
        if (init.body instanceof FormData) {
            assert.equal(init.body.get('professor'), details.professor)
            assert.equal(init.body.getAll('file').length, 2)
        } else {
            const metadata = new URLSearchParams(
                req.headers.get('X-PYQ-Upload')!
            )
            assert.equal(metadata.get('name'), '試 + %.pdf')
            assert.equal(metadata.get('professor'), details.professor)
            assert.equal(metadata.get('type'), 'application/pdf')
        }
        return Response.json({ error: false })
    }

    await uploadPyqs(
        [
            pdf('a.pdf', 2_000_000),
            pdf('b.pdf', 2_000_000),
            pdf('試 + %.pdf', 4_500_000),
        ],
        details,
        files => remaining.push(files.length)
    )
    assert.deepEqual(remaining, [1, 0])
    assert.ok(sizes[0] > 4_000_000 && sizes[0] <= 4_500_000)
    assert.equal(sizes[1], 4_500_000)
})

test('rejects an oversized file by name before sending anything', async () => {
    globalThis.fetch = () => assert.fail('Unexpected request')
    await assert.rejects(
        uploadPyqs(
            [pdf('a.pdf', 1), pdf('large.pdf', 4_500_001)],
            details,
            () => assert.fail()
        ),
        /large.pdf exceeds 4.5 MB/
    )
})

test('a plain-text 413 leaves only unconfirmed batches selected for retry', async () => {
    const files = [
        pdf('a.pdf', 3_000_000),
        pdf('b.pdf', 3_000_000),
        pdf('c.pdf', 3_000_000),
    ]
    let pending = files
    let calls = 0
    globalThis.fetch = async () =>
        ++calls === 1
            ? Response.json({ error: false })
            : new Response('FUNCTION_PAYLOAD_TOO_LARGE', { status: 413 })
    await assert.rejects(
        uploadPyqs(files, details, rest => {
            pending = rest
        }),
        /4.5 MB/
    )
    assert.equal(calls, 2)
    assert.deepEqual(
        pending.map(file => file.name),
        ['b.pdf', 'c.pdf']
    )
})
