import { withUser } from '@/utils/auth'
import { HIGHER_STUDIES_RESOURCES } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser('POST', async (req, res) => {
    const resource_id = req.query.id as string
    const { data, error } = await supabase
        .from(HIGHER_STUDIES_RESOURCES)
        .select('*')
        .eq('id', resource_id)

    if (error) {
        res.status(500).json({ message: error.message, data: [], error: true })
        return
    } else {
        const { data: updatedData, error: updatedError } = await supabase
            .from(HIGHER_STUDIES_RESOURCES)
            .update({ score: data[0].score + 1 })
            .eq('id', resource_id)
            .select('*')
        if (updatedError) {
            res.status(500).json({
                message: updatedError.message,
                data: [],
                error: true,
            })
            return
        } else {
            res.status(200).json({
                message: 'success',
                data: updatedData,
                error: false,
            })
        }
        return
    }
})
