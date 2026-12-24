import { withUser } from '@/utils/auth'
import { PS1_REVIEWS, PS2_REVIEWS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser('GET', async (req, res) => {
    const { type } = req.query

    if (type) {
        if (type === 'PS1') {
            const { data, error } = await supabase
                .from(PS1_REVIEWS)
                .select('station, batch, review, created_at')

            if (error) {
                res.status(500).json({
                    message: error.message,
                    data: [],
                    error: true,
                })
                return
            } else {
                res.status(200).json({
                    message: 'success',
                    data: data,
                    error: false,
                })
                return
            }
        } else if (type === 'PS2') {
            const { data, error } = await supabase
                .from(PS2_REVIEWS)
                .select('station, batch, review, created_at')

            if (error) {
                res.status(500).json({
                    message: error.message,
                    data: [],
                    error: true,
                })
                return
            } else {
                res.status(200).json({
                    message: 'success',
                    data: data,
                    error: false,
                })
                return
            }
        }
    }
})
