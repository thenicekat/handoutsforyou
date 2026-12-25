import { BlogPostRequest } from '@/types'
import { withUser } from '@/utils/auth'
import { googleDriveService } from '@/utils/googleDrive'
import { Readable } from 'stream'

export default withUser('POST', async (req, res, { email }) => {
    try {
        const { title, author, content, tags = [] }: BlogPostRequest = req.body

        if (
            typeof title !== 'string' ||
            !title.trim() ||
            typeof author !== 'string' ||
            !author.trim() ||
            typeof content !== 'string' ||
            !content.trim() ||
            !Array.isArray(tags) ||
            !tags.every(tag => typeof tag === 'string')
        ) {
            return res.status(400).json({
                message: 'Invalid title, author, content or tags',
                error: true,
            })
        }

        const currentDate = new Date().toISOString().split('T')[0]

        const slug = title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')

        if (!slug)
            return res.status(400).json({
                error: true,
                message: 'Include letters or numbers in the title',
            })
        const markdownContent = `---
title: ${JSON.stringify(title)}
authors: ${JSON.stringify([author])}
email: ${JSON.stringify(email)}
date: "${currentDate}"
tags: ${JSON.stringify(tags)}
---

${content}
`

        const fileName = `${slug}.md`

        const contentStream = new Readable()
        contentStream.push(markdownContent)
        contentStream.push(null)

        await googleDriveService.uploadArticle(fileName, contentStream)

        return res.status(200).json({
            message: 'Submission uploaded successfully',
            error: false,
        })
    } catch (error: any) {
        console.error('Error uploading submission: ', error)
        return res.status(500).json({
            message: error.message || 'Failed to upload submission',
            error: true,
        })
    }
})
