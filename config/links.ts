export function isArticleSlug(slug: string) {
    return slug !== 'contribute' && /^[a-z0-9][a-z0-9_-]{0,199}$/.test(slug)
}

export function minorSlug(name: string) {
    return name
        .replace(/^Minor in /, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-$/, '')
}
