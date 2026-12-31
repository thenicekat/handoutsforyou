export function isArticleSlug(slug: string) {
    return slug !== 'contribute' && /^[a-z0-9][a-z0-9_-]{0,199}$/.test(slug)
}

export function articleSlugFromFile(name?: string | null) {
    if (!name?.endsWith('.md')) return null
    const slug = name.slice(0, -3)
    return isArticleSlug(slug) ? slug : null
}

export function minorSlug(name: string) {
    return name
        .replace(/^Minor in /, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-$/, '')
}
