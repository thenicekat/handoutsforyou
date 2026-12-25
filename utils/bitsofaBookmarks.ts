import type { Post } from '@/types'

// Older versions saved a slug derived from the title instead of the Drive filename.
export function resolveBookmarks(saved: string[], posts: Post[]) {
    if (!saved.length) return saved
    const aliases = new Map<string, string>()
    for (const { title, slug } of posts) {
        const key = title
            .toLowerCase()
            .replace(/\s+/g, '-')
            .replace(/[^\w-]/g, '')
        if (key) aliases.set(key, slug)
    }
    // An exact filename match takes precedence over a legacy title.
    for (const { slug } of posts) aliases.set(slug, slug)
    return Array.from(new Set(saved.map(key => aliases.get(key) ?? key)))
}
