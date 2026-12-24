import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { backupTable } from '../scripts/backup/table'

test('backup streams all pages and quotes column names and values', async () => {
    const client = createClient('http://localhost:54321', 'test', {
        global: {
            fetch: async url => {
                const offset = Number(
                    new URL(String(url)).searchParams.get('offset')
                )
                const row = {
                    id: offset,
                    name: offset === 0 ? "O'Brien" : null,
                }
                return Response.json([row], {
                    headers: { 'content-range': `${offset}-${offset}/2` },
                })
            },
        },
    })
    const pages = []
    for await (const page of backupTable(client, 'course_resources', ['id']))
        pages.push(page)
    assert.equal(pages.length, 2)
    assert.match(pages[0], /"id", "name".*'O''Brien'/)
    assert.match(pages[1], /'1', NULL/)
})

test('backup fails on a table error', async () => {
    const client = createClient('http://localhost:54321', 'test', {
        global: {
            fetch: async () =>
                Response.json({ message: 'unavailable' }, { status: 400 }),
        },
    })
    await assert.rejects(
        backupTable(client, 'course_resources', ['id']).next(),
        /Failed to read course_resources/
    )
})
