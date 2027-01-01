import { BlogPostRequest } from '@/types'
import { withUser } from '@/utils/auth'
import { isArticleSlug } from '@/utils/bitsofaHelperFunctions'
import { googleDriveService } from '@/utils/googleDrive'
import { Readable } from 'stream'

export default withUser('POST', async (req, res, { email }) => {
    try {
        const {
            title,
            author,
            content,
            tags = [],
        }: BlogPostRequest = req.body ?? {}

        if (
            ![title, author, content].every(
                value => typeof value === 'string' && value.trim()
            ) ||
            !Array.isArray(tags) ||
            !tags.every(tag => typeof tag === 'string')
        ) {
            return res.status(400).json({
                message: 'Missing required fields: title, author, or content',
                error: true,
            })
        }

        const currentDate = new Date().toISOString().split('T')[0]

        const slug = title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')

        if (!isArticleSlug(slug)) {
            return res.status(422).json({
                message: 'Please choose a different article title.',
                error: true,
            })
        }

        const markdownContent = `---
title: ${JSON.stringify(title)}
author: ${JSON.stringify(author)}
email: "${email}"
date: "${currentDate}"
tags: ${JSON.stringify(tags)}
---

${content}
`

        const fileName = `${slug}.md`

        await googleDriveService.uploadArticle(
            fileName,
            Readable.from([markdownContent])
        )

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
