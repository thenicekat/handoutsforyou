import type { ContributionData } from '@/types'
import { CONTRIBUTIONS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

// The submission is already saved. A leaderboard failure must not tell the
// contributor to retry their upload or insert a duplicate review.
export async function trackContribution({
    email,
    contribution_type,
    count = 1,
}: ContributionData) {
    const key = { email, contribution_type }
    for (let attempt = 0; attempt < 3; attempt++) {
        const { data, error } = await supabase
            .from(CONTRIBUTIONS)
            .select('count')
            .match(key)
            .maybeSingle()
        if (error) {
            console.error('Unable to read contribution count', error.code)
            return
        }
        if (!data) {
            const { error } = await supabase
                .from(CONTRIBUTIONS)
                .insert({ ...key, count })
            if (error?.code === '23505') continue
            if (error)
                console.error('Unable to create contribution', error.code)
            return
        }
        const update = supabase
            .from(CONTRIBUTIONS)
            .update({ count: (data.count ?? 0) + count })
            .match(key)
        const result = await (
            data.count === null
                ? update.is('count', null)
                : update.eq('count', data.count)
        ).select('count')
        if (result.error) {
            console.error(
                'Unable to update contribution count',
                result.error.code
            )
            return
        }
        if (result.data.length) return
    }
    console.error('Concurrent contribution updates exceeded retry limit')
}
