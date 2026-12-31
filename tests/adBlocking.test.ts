import { blocksAdImages } from '@/utils/adBlocking'
import assert from 'node:assert/strict'
import { test } from 'node:test'

test('normal browsing needs just one local image request', async () => {
    let requests = 0
    const blocked = await blocksAdImages(async () => {
        requests++
        return true
    })
    assert.equal(blocked, false)
    assert.equal(requests, 1)
})

test('only selective blocking of both ad URLs triggers recovery', async () => {
    const requests: URL[] = []
    const blocked = await blocksAdImages(async url => {
        requests.push(new URL(url, 'https://h4u.app'))
        return !url.includes('/ads/')
    })
    assert.equal(blocked, true)
    assert.equal(new Set(requests.map(url => url.pathname)).size, 1)
    assert.equal(new Set(requests.map(url => url.search)).size, 3)
})

test('a network outage or a single failed request leaves access open', async () => {
    assert.equal(await blocksAdImages(async () => false), false)
    let requests = 0
    const blocked = await blocksAdImages(async () => ++requests > 1)
    assert.equal(blocked, false)
})
