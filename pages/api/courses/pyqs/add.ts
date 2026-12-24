import { withUser } from '@/utils/auth'
import { googleDriveService } from '@/utils/googleDrive'
import { trackContribution } from '@/utils/trackContribution'
import formidable, { Part } from 'formidable'
import fs from 'fs'

export const config = {
    api: {
        bodyParser: false,
    },
}

export default withUser('POST', async (req, res, { email }) => {
    const temporaryFiles: string[] = []
    try {
        const rootFolderId = process.env.GOOGLE_DRIVE_PYQS_FOLDER_ID

        if (!rootFolderId) {
            return res.status(500).json({
                error: true,
                message: 'Google Drive PYQs folder ID not configured',
            })
        }

        const form = formidable({
            maxFileSize: 10 * 1024 * 1024,
            filter: (part: Part) => {
                return (
                    part.mimetype === 'application/pdf' ||
                    part.mimetype === 'application/msword' ||
                    part.mimetype ===
                        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                    part.mimetype === 'application/vnd.ms-excel' ||
                    part.mimetype ===
                        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                )
            },
        })

        form.on('fileBegin', (_, file) => temporaryFiles.push(file.filepath))
        const [fields, files] = await form.parse(req)

        const course = Array.isArray(fields.course)
            ? fields.course[0]
            : fields.course
        const professor = Array.isArray(fields.professor)
            ? fields.professor[0]
            : fields.professor
        const year = Array.isArray(fields.year) ? fields.year[0] : fields.year

        const rawFiles = files.file
        const fileList = Array.isArray(rawFiles)
            ? rawFiles
            : rawFiles
              ? [rawFiles]
              : []

        if (!course || !professor || !year || fileList.length === 0) {
            return res.status(400).json({
                error: true,
                message: 'Course, professor, year, and file are required',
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

        for (const file of fileList) {
            await googleDriveService.uploadFile(
                file.originalFilename || file.newFilename,
                fs.createReadStream(file.filepath),
                pyqsFolderId,
                file.mimetype || 'application/pdf'
            )
        }

        await trackContribution({
            email: email,
            contribution_type: 'course_pyq',
            count: fileList.length,
        })

        res.status(200).json({
            error: false,
            message: 'PYQ uploaded successfully',
            data: {
                filesCount: fileList.length,
                course,
                year,
            },
        })
    } catch (error) {
        console.error('Error uploading PYQ:', error)
        res.status(500).json({
            error: true,
            message: 'Failed to upload PYQ: ' + error,
        })
    } finally {
        await Promise.all(
            temporaryFiles.map(path =>
                fs.promises
                    .rm(path, { force: true })
                    .catch(error =>
                        console.error('Temporary file cleanup failed', error)
                    )
            )
        )
    }
})
