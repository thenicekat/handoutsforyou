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
