import { createHmac } from 'node:crypto'

const limits = {
    read: [45, 300],
    bulk: [15, 100],
} as const

export type ReadScope = keyof typeof limits

// Local development and single-instance deployments. Keep the map bounded.
const counters = new Map<
    string,
    { minute: number; hour: number; short: number; long: number }
>()

export function localReadLimit(key: string, scope: ReadScope, now: number) {
    const minute = Math.floor(now / 60000)
    const hour = Math.floor(minute / 60)
    const old = counters.get(key)
    const short = old?.minute === minute ? old.short + 1 : 1
    const long = old?.hour === hour ? old.long + 1 : 1
    if (!old && counters.size >= 10000)
        counters.delete(counters.keys().next().value!)
    counters.set(key, { minute, hour, short, long })
    const [perMinute, perHour] = limits[scope]
    const period = long > perHour ? 3600 : short > perMinute ? 60 : 0
    return period ? period - (Math.floor(now / 1000) % period) : 0
}

export async function readLimit(email: string, scope: ReadScope) {
    const key = scope + ':' + email
    if (process.env.SHARED_READ_LIMIT !== '1')
        return localReadLimit(key, scope, Date.now())

    const { supabase } = await import('./supabase')
    const [perMinute, perHour] = limits[scope]
    const { data, error } = await supabase.rpc('consume_read', {
        actor: createHmac('sha256', process.env.NEXTAUTH_SECRET!)
            .update(key)
            .digest('hex'),
        per_minute: perMinute,
        per_hour: perHour,
    })
    if (error || !Number.isInteger(data))
        throw new Error('Rate limit unavailable')
    return data as number
}
