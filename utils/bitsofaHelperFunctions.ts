import { remark } from 'remark'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkParseFrontmatter from 'remark-parse-frontmatter'

import { Post } from '@/types'

export function isArticleSlug(slug: string) {
    return slug !== 'contribute' && /^[a-z0-9][a-z0-9_-]{0,199}$/.test(slug)
}

export function articleSlugFromFile(name?: string | null) {
    if (!name?.endsWith('.md')) return null
    const slug = name.slice(0, -3)
    return isArticleSlug(slug) ? slug : null
}

function strings(value: unknown): string[] {
    const values = Array.isArray(value) ? value : [value]
    return values.filter(item => typeof item === 'string')
}

export async function convertGDriveDataToPost(
    fileContent: string,
    slug: string
): Promise<Post> {
    const processedContent = await remark()
        .use(remarkFrontmatter)
        .use(remarkParseFrontmatter)
        .use(remarkGfm)
        .process(fileContent)

    const frontmatter = (processedContent.data as any).frontmatter || {}

    const postContent = fileContent.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '')

    return {
        slug,
        title: typeof frontmatter.title === 'string' ? frontmatter.title : slug,
        authors: strings(frontmatter.authors ?? frontmatter.author),
        date: typeof frontmatter.date === 'string' ? frontmatter.date : '',
        content: postContent,
        tags: strings(frontmatter.tags),
    }
}
