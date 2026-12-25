import { withUser } from '@/utils/auth'
import { PS1_RESPONSES, PS2_RESPONSES } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser('GET', async (req, res, { email }) => {
    const { type } = req.query

    if (type !== 'ps1' && type !== 'ps2') {
        res.status(422).json({
            message: 'Invalid type field',
            error: true,
            data: [],
        })
        return
    }

    const tableName = type === 'ps1' ? PS1_RESPONSES : PS2_RESPONSES

    const summary = req.query.summary === '1'
    const query = supabase
        .from(tableName)
        .select(summary ? 'id' : '*')
        .eq('email', email)

    const { data, error } = await (summary ? query.limit(1) : query)
    if (error) {
        res.status(500).json({
            message: error.message,
            data: [],
            error: true,
        })
        return
    }

    res.status(200).json({
        message: 'success',
        data: data,
        error: false,
    })
})
