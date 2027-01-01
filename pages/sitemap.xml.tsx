import { articlePath, publicPaths, siteUrl } from '@/config/seo'
import { googleDriveService } from '@/utils/googleDrive'
import type { GetServerSideProps } from 'next'

export function buildSitemap(files: { name?: string | null }[]) {
    const paths = new Set(publicPaths)
    for (const { name } of files) {
        if (!name?.endsWith('.md')) continue
        const path = articlePath(name.slice(0, -3))
        if (path) paths.add(path)
    }
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...Array.from(
            paths,
            path => `  <url><loc>${siteUrl}${path}</loc></url>`
        ),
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
            // Keep the static pages discoverable and retry Drive sooner.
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
