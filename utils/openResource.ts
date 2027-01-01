import { withUser } from './auth'
import { supabase } from './supabase'

// Resolve a single link only when the student opens or copies it. Never
// return the contributor's email or other private columns from an update.
export function openResource(table: string) {
    return withUser('POST', async (req, res) => {
        const { id } = req.query
        if (typeof id !== 'string' || !/^\d+$/.test(id)) {
            return res
                .status(400)
                .json({ error: true, message: 'Invalid resource' })
        }
        const { data, error } = await supabase
            .from(table)
            .select('score')
            .eq('id', id)
        if (error)
            return res
                .status(500)
                .json({ error: true, message: 'Unable to open resource' })
        if (!data.length)
            return res
                .status(404)
                .json({ error: true, message: 'Resource not found' })

        const updated = await supabase
            .from(table)
            .update({ score: data[0].score + 1 })
            .eq('id', id)
            .select('link')
        const link = updated.data?.[0]?.link
        if (typeof link !== 'string' || !/^https?:\/\//i.test(link)) {
            return res
                .status(500)
                .json({ error: true, message: 'Resource link unavailable' })
        }
        return res
            .status(200)
            .json({ error: false, message: 'success', data: [{ link }] })
    })
}
