export const siteUrl = 'https://h4u.app'

export const publicPaths = [
    '/',
    '/bitsofa',
    '/chambers',
    '/minors',
    '/courses/handouts',
    '/courses/pyqs',
    '/courses/grading',
    '/courses/reviews',
    '/courses/resources',
    '/courses/prereqs',
    '/courses/prereqs/cascade',
    '/ps',
    '/ps/chronicles',
    '/ps/cutoffs/ps1',
    '/ps/cutoffs/ps2',
    '/ps/reviews/ps1',
    '/ps/reviews/ps2',
    '/zob/ctcs',
    '/zob/resources',
    '/zob/sicompanies',
    '/higherstudies/resources',
]

export function articlePath(slug: string) {
    if (slug !== 'contribute' && /^[a-z0-9][a-z0-9_-]*$/i.test(slug))
        return '/bitsofa/' + slug
}
