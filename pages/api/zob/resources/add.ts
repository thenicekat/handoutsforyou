import { withUser } from '@/utils/auth'
import { PLACEMENT_RESOURCES } from '@/utils/constants'
import { supabase } from '@/utils/supabase'
import { trackContribution } from '@/utils/trackContribution'

export default withUser('POST', async (req, res, { email }) => {
    const { name, link, created_by, category } = req.body

    if (!name) {
        res.status(422).json({
            message: 'Invalid Request - Name missing',
            error: true,
        })
        return
    }
    if (!link) {
        res.status(422).json({
            message: 'Invalid Request - Link missing',
            error: true,
        })
        return
    }
    if (!created_by) {
        res.status(422).json({
            message: 'Invalid Request - User missing',
            error: true,
        })
        return
    }
    if (!category) {
        res.status(422).json({
            message: 'Invalid Request - Category missing',
            error: true,
        })
        return
    }

    const { error } = await supabase.from(PLACEMENT_RESOURCES).insert([
        {
            name: name,
            link: link,
            created_by: created_by,
            category: category,
            email: email,
        },
    ])

    if (error) {
        res.status(500).json({ message: error.message, error: true })
        return
    } else {
        await trackContribution({
            email,
            contribution_type: 'placement_resource',
        })
        res.status(200).json({
            message: 'success',
            error: false,
        })
        return
    }
})
