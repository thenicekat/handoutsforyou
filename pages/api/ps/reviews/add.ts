import { withUser } from '@/utils/auth'
import { PS1_REVIEWS, PS2_REVIEWS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'
import { trackContribution } from '@/utils/trackContribution'

export default withUser('POST', async (req, res, { email }) => {
    const { type, batch, station, review } = req.body

    if (type !== 'PS1' && type !== 'PS2') {
        return res
            .status(422)
            .json({ error: true, message: 'Invalid review type' })
    }
    const table = type === 'PS1' ? PS1_REVIEWS : PS2_REVIEWS
    const { error } = await supabase
        .from(table)
        .insert({ batch, station, review, email })
    if (error)
        return res.status(500).json({ message: error.message, error: true })
    await trackContribution({
        email,
        contribution_type: type === 'PS1' ? 'ps1_review' : 'ps2_review',
    })
    res.status(200).json({ message: 'success', error: false })
})
