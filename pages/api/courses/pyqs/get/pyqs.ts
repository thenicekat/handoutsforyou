import { withUser } from '@/utils/auth'
import { googleDriveService } from '@/utils/googleDrive'

export default withUser('GET', async (req, res) => {
    try {
        const { courseId } = req.query

        if (!courseId) {
            return res
                .status(400)
                .json({ error: true, message: 'Course ID is required' })
        }

        const pyqs = await googleDriveService.getPYQsForCourse(
            courseId as string
        )

        res.status(200).json({
            error: false,
            message: 'success',
            data: pyqs,
        })
    } catch (error) {
        console.error('Error fetching PYQs:', error)
        res.status(500).json({
            error: true,
            message: 'Failed to fetch PYQs',
        })
    }
})
