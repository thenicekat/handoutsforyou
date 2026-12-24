import { withUser } from './auth'
import { supabase } from './supabase'

const fields = 'id, name, link, created_by, score, category'

export function listResources(table: string) {
    return withUser('GET', async (_req, res) => {
        const { data, error } = await supabase
            .from(table)
            .select(fields)
            .order('score', { ascending: false })
        if (error)
            return res
                .status(500)
                .json({ error: true, message: 'Unable to load resources' })
        res.status(200).json({ error: false, message: 'success', data })
    })
}

export function incrementScore(table: string) {
    return withUser('POST', async (req, res) => {
        const { id } = req.query
        if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id)) {
            return res
                .status(400)
                .json({ error: true, message: 'Invalid resource ID' })
        }

        // Match the previous score so concurrent clicks cannot overwrite each other.
        for (let attempt = 0; attempt < 3; attempt++) {
            const { data, error } = await supabase
                .from(table)
                .select('score')
                .eq('id', id)
                .maybeSingle()
            if (error) break
            if (!data)
                return res
                    .status(404)
                    .json({ error: true, message: 'Resource not found' })
            const update = supabase
                .from(table)
                .update({ score: (data.score ?? 0) + 1 })
                .eq('id', id)
            const result = await (
                data.score === null
                    ? update.is('score', null)
                    : update.eq('score', data.score)
            ).select(fields)
            if (result.error) break
            if (result.data.length) {
                return res.status(200).json({
                    error: false,
                    message: 'success',
                    data: result.data,
                })
            }
        }
        res.status(500).json({ error: true, message: 'Unable to update score' })
    })
}
