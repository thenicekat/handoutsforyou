import { withUser } from '@/utils/auth'
import { googleDriveService } from '@/utils/googleDrive'
import { MAX_PYQ_BYTES } from '@/utils/pyqUpload'
import { trackContribution } from '@/utils/trackContribution'
import formidable, { errors, multipart, octetstream } from 'formidable'
import fs from 'fs'

const allowedTypes = new Set([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
])

export const config = {
    api: {
        bodyParser: false,
    },
}

export default withUser('POST', async (req, res, { email }) => {
    try {
        const rootFolderId = process.env.GOOGLE_DRIVE_PYQS_FOLDER_ID

        if (!rootFolderId) {
            return res.status(500).json({
                error: true,
                message: 'Google Drive PYQs folder ID not configured',
            })
        }

        const contentType = req.headers['content-type']
        const raw = contentType === 'application/octet-stream'
        const metadata = req.headers['x-pyq-upload']
        const details =
            raw && typeof metadata === 'string'
                ? new URLSearchParams(metadata)
                : null
        if (!details && !contentType?.startsWith('multipart/form-data')) {
            return res
                .status(415)
                .json({ error: true, message: 'Unsupported upload format.' })
        }

        // Formidable only enforces maxFileSize for multipart uploads.
        if (details && !req.headers['content-length']) {
            return res
                .status(411)
                .json({ error: true, message: 'File size required.' })
        }
        if (details && Number(req.headers['content-length']) > MAX_PYQ_BYTES) {
            return res
                .status(413)
                .json({ error: true, message: 'Maximum file size is 4.5 MB.' })
        }

        const form = formidable({
            enabledPlugins: [details ? octetstream : multipart],
            maxFileSize: MAX_PYQ_BYTES,
            maxTotalFileSize: MAX_PYQ_BYTES,
            filter: part => part.name === 'file',
        })

        const [fields, files] = await form.parse(req)

        const course = details?.get('course') ?? fields.course?.[0]
        const professor = details?.get('professor') ?? fields.professor?.[0]
        const year = details?.get('year') ?? fields.year?.[0]
        const fileList = files.file ?? []
        if (details && fileList.length === 1) {
            if (fileList[0].size > MAX_PYQ_BYTES) {
                await fs.promises.unlink(fileList[0].filepath)
                return res.status(413).json({
                    error: true,
                    message: 'Maximum file size is 4.5 MB.',
                })
            }
            fileList[0].originalFilename = details.get('name')
            fileList[0].mimetype = details.get('type')
        }

        if (
            !course ||
            !professor ||
            !year ||
            !fileList.length ||
            fileList.some(
                file =>
                    !file.size ||
                    !file.originalFilename ||
                    !allowedTypes.has(file.mimetype ?? '')
            )
        ) {
            for (const file of fileList) await fs.promises.unlink(file.filepath)
            return res.status(400).json({
                error: true,
                message:
                    'Select a course, professor, year and valid PDF, Word or Excel files.',
            })
        }

        const courseFolderId = await googleDriveService.findOrCreateFolder(
            course,
            rootFolderId
        )

        const pyqsFolderName = `${year} - ${professor}`
        const pyqsFolderId = await googleDriveService.findOrCreateFolder(
            pyqsFolderName,
            courseFolderId
        )

        const uploadedResults = []

        for (const file of fileList) {
            const fileBuffer = fs.readFileSync(file.filepath)

            const uploadedFile = await googleDriveService.uploadFile(
                file.originalFilename || file.newFilename,
                fileBuffer,
                pyqsFolderId,
                file.mimetype || 'application/pdf'
            )

            fs.unlinkSync(file.filepath)
            uploadedResults.push(uploadedFile)
        }

        await trackContribution({
            email: email,
            contribution_type: 'course_pyq',
            count: uploadedResults.length,
        })

        res.status(200).json({
            error: false,
            message: 'PYQ uploaded successfully',
            data: {
                filesCount: uploadedResults.length,
                course,
                year,
            },
        })
    } catch (error) {
        if (error instanceof errors.default && error.httpCode === 413) {
            return res.status(413).json({
                error: true,
                message: 'Upload too large. Maximum file size is 4.5 MB.',
            })
        }
        console.error('Error uploading PYQ:', error)
        res.status(500).json({
            error: true,
            message: 'Failed to upload PYQ: ' + error,
        })
    }
})
