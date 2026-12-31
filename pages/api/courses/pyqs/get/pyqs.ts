import { withUser } from '@/utils/auth'
import { googleDriveService } from '@/utils/googleDrive'

export default withUser(
    'GET',
    async (req, res) => {
        try {
            const { courseId } = req.query

            if (
                typeof courseId !== 'string' ||
                !/^[a-zA-Z0-9_-]+$/.test(courseId)
            ) {
                return res
                    .status(400)
                    .json({ error: true, message: 'Course ID is required' })
            }

            const root = process.env.GOOGLE_DRIVE_PYQS_FOLDER_ID
            if (!root) throw new Error('Missing PYQ folder')
            const pyqs = await googleDriveService.getPYQsForCourse(
                courseId,
                root
            )
            if (!pyqs)
                return res
                    .status(404)
                    .json({ error: true, message: 'Course not found' })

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
    },
    'bulk'
)
