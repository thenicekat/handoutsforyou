import { withUser } from '@/utils/auth'
import { COURSE_GRADING } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser('GET', async (req, res) => {
    const { course, prof } = req.query

    if (Array.isArray(course) || Array.isArray(prof)) {
        return res
            .status(400)
            .json({ message: 'Expected one course and professor', error: true })
    }
    const query = supabase
        .from(COURSE_GRADING)
        .select('id, course, dept, sem, prof, data, average_mark')
    if (course) query.eq('course', course)
    if (prof) query.eq('prof', prof)

    const { data, error } = await query
    if (error) {
        return res
            .status(500)
            .json({ message: error.message, data: [], error: true })
    }
    res.status(200).json({ message: 'success', data, error: false })
})
