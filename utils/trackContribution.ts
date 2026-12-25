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
    // The leaderboard sums rows, so independent inserts are safe even when
    // two first-time contributions arrive together.
    const { error: insertError } = await supabase
        .from(CONTRIBUTIONS)
        .insert({ ...key, count })
    if (!insertError) return
    if (insertError.code !== '23505') {
        console.error('Unable to create contribution', insertError.code)
        return
    }

    // A unique key requires incrementing the existing row instead.
    for (let attempt = 0; attempt < 3; attempt++) {
        const { data, error } = await supabase
            .from(CONTRIBUTIONS)
            .select('count')
            .match(key)
            .single()
        if (error) {
            console.error('Unable to read contribution count', error.code)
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
