import { withUser } from '@/utils/auth'
import { PS1_REVIEWS, PS2_REVIEWS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'
import { trackContribution } from '@/utils/trackContribution'

export default withUser('POST', async (req, res, { email }) => {
    const { type, batch, station, review } = req.body

    if (!type) {
        res.status(422).json({
            message: 'Invalid Request - Type missing',
            error: true,
        })
        return
    } else if (type === 'PS1') {
        const { error } = await supabase.from(PS1_REVIEWS).insert([
            {
                batch: batch,
                station: station,
                review: review,
                email: email,
            },
        ])
        if (error) {
            res.status(500).json({ message: error.message, error: true })
            return
        } else {
            await trackContribution({
                email: email,
                contribution_type: 'ps1_review',
            })
            res.status(200).json({
                message: 'success',
                error: false,
            })
            return
        }
    } else if (type === 'PS2') {
        const { error } = await supabase.from(PS2_REVIEWS).insert([
            {
                batch: batch,
                station: station,
                review: review,
                email: email,
            },
        ])
        if (error) {
            res.status(500).json({ message: error.message, error: true })
            return
        } else {
            await trackContribution({
                email: email,
                contribution_type: 'ps2_review',
            })
            res.status(200).json({
                message: 'success',
                error: false,
            })
            return
        }
    }
})
