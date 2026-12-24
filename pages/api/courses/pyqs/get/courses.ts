import { withUser } from '@/utils/auth'
import { googleDriveService } from '@/utils/googleDrive'

export default withUser('GET', async (req, res) => {
    try {
        const rootFolderId = process.env.GOOGLE_DRIVE_PYQS_FOLDER_ID

        if (!rootFolderId) {
            return res.status(500).json({
                error: true,
                message: 'Google Drive PYQs folder ID not configured',
            })
        }

        const pyqs = await googleDriveService.listFolders(rootFolderId)

        res.status(200).json({
            error: false,
            message: 'success',
            data: pyqs,
        })
    } catch (error) {
        res.status(500).json({
            error: true,
            message: 'Failed to fetch PYQs: ' + error,
        })
    }
})
