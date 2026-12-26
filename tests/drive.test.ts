import { GoogleDriveService } from '@/utils/googleDrive'
import assert from 'node:assert/strict'
import { test } from 'node:test'

function fakeDrive(files: object) {
    const service = new GoogleDriveService()
    Object.assign(service, { initialized: true, drive: { files } })
    return service
}

test('folder pagination requests the next token and reads every page', async () => {
    const service = fakeDrive({
        list: async ({
            fields,
            pageToken,
        }: {
            fields: string
            pageToken?: string
        }) => {
            assert.match(fields, /nextPageToken/)
            return {
                data:
                    pageToken === 'next'
                        ? { files: [{ id: 'b' }] }
                        : { files: [{ id: 'a' }], nextPageToken: 'next' },
            }
        },
    })
    assert.deepEqual(await service.listFolders('root'), [
        { id: 'a' },
        { id: 'b' },
    ])
})

test('a failed folder read stops the queue and drains in-flight reads', async () => {
    const service = fakeDrive({
        get: async () => ({
            data: {
                parents: ['root'],
                mimeType: 'application/vnd.google-apps.folder',
            },
        }),
    })
    service.listFolders = async () =>
        Array.from({ length: 12 }, (_, i) => ({
            id: String(i),
            name: String(i),
        }))
    let started = 0
    let finished = 0
    service.listFiles = async id => {
        started++
        if (id === '0') throw Error('Drive unavailable')
        await new Promise(resolve => setImmediate(resolve))
        finished++
        return []
    }
    await assert.rejects(
        service.getPYQsForCourse('course', 'root'),
        /Drive unavailable/
    )
    assert.equal(started, 6)
    assert.equal(finished, 5)
})

test('course folders outside the PYQ root are never listed', async () => {
    const service = fakeDrive({
        get: async () => ({
            data: {
                parents: ['other'],
                mimeType: 'application/vnd.google-apps.folder',
            },
        }),
    })
    assert.equal(await service.getPYQsForCourse('course', 'root'), null)
})
