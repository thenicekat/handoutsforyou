import { remark } from 'remark'
import remarkFrontmatter from 'remark-frontmatter'
import remarkParseFrontmatter from 'remark-parse-frontmatter'

import { Post } from '@/types'

const parser = remark().use(remarkFrontmatter).use(remarkParseFrontmatter)

export async function convertGDriveDataToPost(
    fileContent: string,
    slug: string
): Promise<Post> {
    const header =
        fileContent.match(/^---\s*\n[\s\S]*?\n---\s*(?:\n|$)/)?.[0] ?? ''
    const processedContent = await parser.process(header)
    const frontmatter = (processedContent.data as any).frontmatter || {}
    const postContent = fileContent.slice(header.length)

    const authors = frontmatter.authors ?? [frontmatter.author]
    return {
        slug,
        title: String(frontmatter.title ?? ''),
        authors: Array.isArray(authors)
            ? authors.filter(author => typeof author === 'string')
            : [],
        date: String(frontmatter.date ?? ''),
        content: postContent,
        tags: Array.isArray(frontmatter.tags)
            ? frontmatter.tags.filter((tag: unknown) => typeof tag === 'string')
            : [],
    }
}
