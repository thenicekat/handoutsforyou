import { withUser } from '@/utils/auth'
import { COURSE_REVIEWS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'
import { trackContribution } from '@/utils/trackContribution'

export default withUser('POST', async (req, res, { email }) => {
    const { course, prof, review } = req.body

    if (!course) {
        res.status(422).json({
            message: 'Invalid Request - Course missing',
            error: true,
        })
        return
    }
    if (!prof) {
        res.status(422).json({
            message: 'Invalid Request - Professor missing',
            error: true,
        })
        return
    }
    if (!review) {
        res.status(422).json({
            message: 'Invalid Request - Review missing',
            error: true,
        })
        return
    }

    const { error } = await supabase.from(COURSE_REVIEWS).insert([
        {
            course: course,
            prof: prof,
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
            contribution_type: 'course_review',
        })
        res.status(200).json({
            message: 'success',
            error: false,
        })
        return
    }
})
