import { withUser } from '@/utils/auth'
import { PS1_REVIEWS, PS2_REVIEWS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser('GET', async (req, res) => {
    const { type } = req.query

    if (type !== 'PS1' && type !== 'PS2') {
        return res
            .status(422)
            .json({ error: true, message: 'Invalid review type' })
    }
    const table = type === 'PS1' ? PS1_REVIEWS : PS2_REVIEWS
    const { data, error } = await supabase
        .from(table)
        .select('station, batch, review, created_at')
    if (error)
        return res
            .status(500)
            .json({ message: error.message, error: true, data: [] })
    res.status(200).json({ message: 'success', error: false, data })
})
