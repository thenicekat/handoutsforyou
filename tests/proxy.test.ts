import { encode } from 'next-auth/jwt'
import { NextRequest } from 'next/server'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { proxy } from '../proxy'

test('private listings require a valid campus session before delivery', async () => {
    const secret = 'local-test-only'
    process.env.NEXTAUTH_SECRET = secret
    process.env.NEXTAUTH_URL = 'http://localhost'
    const url = 'http://localhost/courses/handouts'
    const anonymous = await proxy(new NextRequest(url))
    assert.equal(anonymous.status, 307)
    for (const email of [
        'user@example.com',
        'f20210001@goa.bits-pilani.ac.in',
    ]) {
        const token = await encode({ secret, token: { email } })
        const response = await proxy(
            new NextRequest(url, {
                headers: { cookie: 'next-auth.session-token=' + token },
            })
        )
        if (email.endsWith('@example.com')) {
            assert.equal(response.status, 307)
        } else {
            assert.equal(response.status, 200)
            assert.equal(
                response.headers.get('cache-control'),
                'private, no-store'
            )
        }
    }
})
