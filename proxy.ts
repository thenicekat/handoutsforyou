import { isCampusEmail } from '@/utils/campus'
import { getToken } from 'next-auth/jwt'
import { NextRequest, NextResponse } from 'next/server'

// The Drive listings are pre-rendered. Check the session before serving either
// their HTML or the corresponding Next.js page data.
export async function proxy(req: NextRequest) {
    const token = await getToken({ req })
    if (!token?.email || !isCampusEmail(token.email)) {
        const reason = token ? 'UnauthorizedEmail' : 'Unauthorized'
        return NextResponse.redirect(new URL(`/error?error=${reason}`, req.url))
    }
    const response = NextResponse.next()
    response.headers.set('Cache-Control', 'private, no-store')
    return response
}

export const config = {
    matcher: ['/courses/handouts', '/ps/chronicles', '/zob/resources'],
}
