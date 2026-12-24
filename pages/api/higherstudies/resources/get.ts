import { withUser } from '@/utils/auth'
import { HIGHER_STUDIES_RESOURCES } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser('GET', async (req, res) => {
    const { data, error } = await supabase
        .from(HIGHER_STUDIES_RESOURCES)
        .select('id, name, link, created_by, score, category')
        .order('score', { ascending: false })

    if (error) {
        console.error(error)
        res.status(500).json({ message: error.message, data: [], error: true })
        return
    } else {
        res.status(200).json({
            message: 'success',
            data: data,
            error: false,
        })
        return
    }
})
