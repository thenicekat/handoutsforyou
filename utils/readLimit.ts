import { createHmac } from 'node:crypto'

const limits = {
    read: { per_minute: 45, per_hour: 300 },
    bulk: { per_minute: 15, per_hour: 100 },
} as const

type ReadScope = keyof typeof limits

// Only runs inside an authenticated API request. Some POST handlers
// also return content when a student opens a resource or reads confessions.
const bulkPaths = new Set([
    '/api/zob/ctcs/get',
    '/api/zob/companies/get',
    '/api/ps/cutoffs/ps1',
    '/api/ps/cutoffs/ps2',
    '/api/courses/pyqs/get/pyqs',
    '/api/confessions/get',
    '/api/courses/resources/score',
    '/api/higherstudies/resources/score',
    '/api/zob/resources/score',
])

function readScopeFor(method: string, url = ''): ReadScope | null {
    const path = url.split('?')[0].replace(/\/+$/, '')
    if (path === '/api/auth/check') return null
    if (bulkPaths.has(path) || path.startsWith('/api/library/')) return 'bulk'
    return method === 'GET' ? 'read' : null
}

// Local development and single-instance deployments. Keep the map bounded.
const counters = new Map<
    string,
    { minute: number; hour: number; minuteCount: number; hourCount: number }
>()

function localReadLimit(key: string, scope: ReadScope) {
    const now = Date.now()
    const minute = Math.floor(now / 60000)
    const hour = Math.floor(minute / 60)
    const old = counters.get(key)
    const minuteCount = old?.minute === minute ? old.minuteCount + 1 : 1
    const hourCount = old?.hour === hour ? old.hourCount + 1 : 1
    if (!old && counters.size >= 10000)
        counters.delete(counters.keys().next().value!)
    counters.set(key, { minute, hour, minuteCount, hourCount })
    const { per_minute, per_hour } = limits[scope]
    const period =
        hourCount > per_hour ? 3600 : minuteCount > per_minute ? 60 : 0
    return period ? period - (Math.floor(now / 1000) % period) : 0
}

export async function retryAfterSeconds(
    email: string,
    method: string,
    url?: string
) {
    const scope = readScopeFor(method, url)
    if (!scope) return 0

    const key = scope + ':' + email
    if (process.env.SHARED_READ_LIMIT !== '1') return localReadLimit(key, scope)

    const { supabase } = await import('./supabase')
    const { data, error } = await supabase.rpc('consume_read', {
        actor: createHmac('sha256', process.env.NEXTAUTH_SECRET!)
            .update(key)
            .digest('hex'),
        ...limits[scope],
    })
    if (error || !Number.isInteger(data) || data < 0)
        throw new Error('Rate limit unavailable')
    return data as number
}
