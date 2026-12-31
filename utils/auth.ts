import type { AuthorizedUser, BaseResponseData } from '@/types'
import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession, type NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { ReadScope, readLimit } from './readLimit'

const EMAIL_REGEX =
    /^(?:[fh]\d{8}@(hyderabad|pilani|goa|dubai)\.bits-pilani\.ac\.in|[fh]\d{8}[pghd]@alumni\.bits-pilani\.ac\.in|\d{4}.*@online\.bits-pilani\.ac\.in)$/

export function isCampusEmail(email: string) {
    return EMAIL_REGEX.test(email)
}

const ALUMNI_DOMAIN = '@alumni.bits-pilani.ac.in'
const convertAlumniEmailToNormal = (alumniEmail: string) => {
    let userName = alumniEmail.split('@')[0]
    let lastChar = userName[userName.length - 1]
    let campus: string
    switch (lastChar) {
        case 'h':
            campus = 'hyderabad'
            break
        case 'p':
            campus = 'pilani'
            break
        case 'g':
            campus = 'goa'
            break
        case 'd':
            campus = 'dubai'
            break
        default:
            return alumniEmail
    }
    return userName.slice(0, -1) + '@' + campus + '.bits-pilani.ac.in'
}

type Handler = (
    req: NextApiRequest,
    res: NextApiResponse<BaseResponseData>,
    user: AuthorizedUser
) => Promise<void>

export function withUser(
    method: 'GET' | 'POST',
    handler: Handler,
    readScope: ReadScope | null = method === 'GET' ? 'read' : null
) {
    return async (
        req: NextApiRequest,
        res: NextApiResponse<BaseResponseData>
    ) => {
        res.setHeader('Cache-Control', 'private, no-store')
        if (req.method !== method) {
            res.setHeader('Allow', method)
            return res
                .status(405)
                .json({ message: 'Method not allowed', error: true })
        }

        let session
        try {
            session = await getServerSession(req, res, authOptions)
        } catch {
            return res.status(500).json({
                message: 'Unable to verify session.',
                data: [],
                error: true,
            })
        }
        if (!session) {
            return res.status(401).json({
                message: 'Unauthorized.',
                data: [],
                error: true,
            })
        }
        const email = session.user?.email
        if (!email || !isCampusEmail(email)) {
            return res.status(403).json({
                message: 'Forbidden.',
                data: [],
                error: true,
            })
        }
        const account = email.endsWith(ALUMNI_DOMAIN)
            ? convertAlumniEmailToNormal(email)
            : email
        if (readScope) {
            try {
                const retry = await readLimit(account, readScope)
                if (retry > 0) {
                    res.setHeader('Retry-After', String(retry))
                    return res.status(429).json({
                        error: true,
                        message: 'Too many requests. Try again later.',
                    })
                }
            } catch {
                return res.status(503).json({
                    error: true,
                    message: 'Unable to check request limit.',
                })
            }
        }
        return handler(req, res, {
            email: account,
            name: session.user?.name,
        })
    }
}

export const authOptions: NextAuthOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
    ],
    callbacks: {
        async signIn({ user, profile }) {
            return (
                !!user.email &&
                isCampusEmail(user.email) &&
                (profile as { email_verified?: boolean })?.email_verified ===
                    true
            )
        },
    },
    pages: { error: '/error' },
    secret: process.env.NEXTAUTH_SECRET!,
}
