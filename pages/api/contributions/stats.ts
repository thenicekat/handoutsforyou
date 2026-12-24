import { withUser } from '@/utils/auth'
import { CONTRIBUTIONS, PS1_RESPONSES, PS2_RESPONSES } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser('GET', async (req, res) => {
    try {
        const [
            { data: byTypeData, error: byTypeError },
            { data: byUserData, error: byUserError },
            { data: ps1Data, error: ps1Error },
            { data: ps2Data, error: ps2Error },
        ] = await Promise.all([
            supabase
                .from(CONTRIBUTIONS)
                .select('contribution_type, count.sum()'),

            supabase.from(CONTRIBUTIONS).select('email, count.sum()'),

            supabase.from(PS1_RESPONSES).select('added_by, added_by.count()'),

            supabase.from(PS2_RESPONSES).select('added_by, added_by.count()'),
        ])

        if (byTypeError || byUserError || ps1Error || ps2Error) {
            const error = byTypeError || byUserError || ps1Error || ps2Error
            console.error('Error fetching contribution stats:', error)
            res.status(500).json({
                message: error?.message || 'Internal server error',
                error: true,
            })
            return
        }

        const stats = {
            total: 0,
            byType: {} as Record<string, number>,
            byUser: {} as Record<string, number>,
        }

        // Handle non ps data.
        byTypeData?.forEach((item: any) => {
            stats.byType[item.contribution_type] = Number(item.sum) || 0
        })
        byUserData?.forEach((item: any) => {
            const user = item.email || 'Anonymous'
            stats.byUser[user] = Number(item.sum) || 0
        })
        // PS cutoffs are tracked in their own tables.
        for (const [key, rows] of [
            ['ps1_cutoff', ps1Data],
            ['ps2_cutoff', ps2Data],
        ] as const) {
            for (const row of rows ?? []) {
                const user = row.added_by || 'Anonymous'
                const count = Number(row.count) || 0
                stats.byUser[user] = (stats.byUser[user] ?? 0) + count
                stats.byType[key] = (stats.byType[key] ?? 0) + count
            }
        }
        stats.total = Object.values(stats.byType).reduce(
            (sum, count) => sum + count,
            0
        )

        res.status(200).json({
            message: 'success',
            error: false,
            data: stats,
        })
    } catch (error) {
        console.error('Error fetching contribution stats:', error)
        res.status(500).json({
            message: 'Internal server error',
            error: true,
        })
    }
})
