import { isArticleSlug, minorSlug } from '@/config/links'
import { publicPages, siteUrl } from '@/config/meta'
import minorData from '@/config/minor_programs.json'
import { googleDriveService } from '@/utils/googleDrive'
import type { GetServerSideProps } from 'next'

export function buildSitemap(files: { name?: string | null }[]) {
    const paths = new Set(Object.keys(publicPages))
    for (const { name } of minorData.minors)
        paths.add('/minors/' + minorSlug(name))
    for (const { name } of files) {
        if (!name?.endsWith('.md')) continue
        const slug = name.slice(0, -3)
        if (isArticleSlug(slug)) paths.add('/bitsofa/' + slug)
    }
    const urls = Array.from(paths, path => {
        const url = new URL(path, siteUrl).href.replace(/&/g, '&amp;')
        return `  <url><loc>${url}</loc></url>`
    })
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls,
        '</urlset>',
    ].join('\n')
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
    const folder = process.env.GOOGLE_DRIVE_BITSOFA_FOLDER_ID
    let files: { name?: string | null }[] = []
    let ttl = 3600
    if (folder) {
        try {
            files = await googleDriveService.listFiles(folder, 'name')
        } catch {
            // Keep the static pages discoverable during a Drive outage.
            ttl = 300
        }
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader(
        'Cache-Control',
        `public, s-maxage=${ttl}, stale-while-revalidate=86400`
    )
    res.end(buildSitemap(files))
    return { props: {} }
}

export default function Sitemap() {
    return null
}
