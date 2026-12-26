import { withUser } from '@/utils/auth'
import { googleDriveService } from '@/utils/googleDrive'
import { MAX_PYQ_BYTES, pyqType, sizeMessage } from '@/utils/pyqUpload'
import { trackContribution } from '@/utils/trackContribution'
import { createHash } from 'node:crypto'

export const config = { api: { bodyParser: false } }

export default withUser('POST', async (req, res, { email }) => {
    const { course, professor, year, name } = req.query
    if (
        typeof course !== 'string' ||
        !course.trim() ||
        typeof professor !== 'string' ||
        !professor.trim() ||
        typeof year !== 'string' ||
        !year.trim() ||
        typeof name !== 'string'
    ) {
        return res.status(400).json({
            error: true,
            message: 'Missing upload details. Refresh and try again.',
        })
    }
    const type = pyqType(name, req.headers['content-type'] ?? '')
    if (!type) {
        return res
            .status(415)
            .json({ error: true, message: 'Select a PDF, Word or Excel file.' })
    }

    try {
        const root = process.env.GOOGLE_DRIVE_PYQS_FOLDER_ID
        if (!root) throw new Error('Missing PYQ folder')
        const chunks: Buffer[] = []
        let size = 0
        for await (const chunk of req) {
            size += chunk.length
            if (size > MAX_PYQ_BYTES) {
                return res
                    .status(413)
                    .json({ error: true, message: sizeMessage })
            }
            chunks.push(chunk)
        }
        if (!size)
            return res
                .status(400)
                .json({ error: true, message: 'File is empty.' })

        const data = Buffer.concat(chunks)
        const courseId = await googleDriveService.findOrCreateFolder(
            course,
            root
        )
        const folderId = await googleDriveService.findOrCreateFolder(
            `${year} - ${professor}`,
            courseId
        )

        // A previous request may have saved the file before its response was lost.
        const checksum = createHash('sha256').update(data).digest('hex')
        const files = await googleDriveService.listFiles(
            folderId,
            'name, sha256Checksum'
        )
        if (
            !files.some(
                file => file.name === name && file.sha256Checksum === checksum
            )
        ) {
            await googleDriveService.uploadFile(name, data, folderId, type)
            await trackContribution({
                email,
                contribution_type: 'course_pyq',
            }).catch(error =>
                console.error('Failed to track PYQ contribution', error)
            )
        }
        res.status(200).json({
            error: false,
            message: 'PYQ uploaded successfully',
        })
    } catch (error) {
        console.error('Error uploading PYQ:', error)
        res.status(500).json({
            error: true,
            message: 'Failed to upload PYQ. Try again.',
        })
    }
})
