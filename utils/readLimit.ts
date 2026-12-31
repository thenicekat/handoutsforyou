const limits = {
    read: { perMinute: 45, perHour: 300 },
    bulk: { perMinute: 15, perHour: 100 },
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

// Counters are local to this server instance and reset on cold starts.
const counters = new Map<
    string,
    { minute: number; hour: number; minuteCount: number; hourCount: number }
>()

export function retryAfterSeconds(email: string, method: string, url?: string) {
    const scope = readScopeFor(method, url)
    if (!scope) return 0

    const key = scope + ':' + email
    const now = Date.now()
    const minute = Math.floor(now / 60000)
    const hour = Math.floor(minute / 60)
    const old = counters.get(key)
    const minuteCount = old?.minute === minute ? old.minuteCount + 1 : 1
    const hourCount = old?.hour === hour ? old.hourCount + 1 : 1
    if (!old && counters.size >= 10000)
        counters.delete(counters.keys().next().value!)
    counters.set(key, { minute, hour, minuteCount, hourCount })
    const { perMinute, perHour } = limits[scope]
    const period = hourCount > perHour ? 3600 : minuteCount > perMinute ? 60 : 0
    return period ? period - (Math.floor(now / 1000) % period) : 0
}
