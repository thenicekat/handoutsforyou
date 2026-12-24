import { remark } from 'remark'
import remarkFrontmatter from 'remark-frontmatter'
import remarkParseFrontmatter from 'remark-parse-frontmatter'

import { Post } from '@/types'

const parser = remark().use(remarkFrontmatter).use(remarkParseFrontmatter)

export async function convertGDriveDataToPost(
    fileContent: string,
    slug: string | null = null
): Promise<Post> {
    const header =
        fileContent.match(/^---\s*\n[\s\S]*?\n---\s*(?:\n|$)/)?.[0] ?? ''
    const processedContent = await parser.process(header)
    const frontmatter = (processedContent.data as any).frontmatter || {}
    const postContent = fileContent.slice(header.length)

    const postSlug =
        slug ||
        frontmatter.title
            ?.toLowerCase()
            .replace(/\s+/g, '-')
            .replace(/[^\w-]/g, '') ||
        ''

    return {
        slug: postSlug,
        title: frontmatter.title || '',
        authors: Array.isArray(frontmatter.authors)
            ? frontmatter.authors
            : frontmatter.author
              ? [frontmatter.author]
              : [],
        date: frontmatter.date || '',
        content: String(postContent),
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
    }
}
