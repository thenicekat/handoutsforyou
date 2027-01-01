import { ADSENSE_PUBLISHER_ID } from '@/config/adsense'
import { defaultMetaConfig } from '@/config/meta'
import { articlePath, publicPaths, siteUrl } from '@/config/seo'
import { MetaConfig } from '@/types'
import Head from 'next/head'
import { useRouter } from 'next/router'

interface MetaProps extends Partial<MetaConfig> {
    articleSlug?: string
    children?: React.ReactNode
}

export default function Meta({
    title,
    description,
    keywords,
    openGraph,
    articleSlug,
    children,
}: MetaProps) {
    const { pathname } = useRouter()
    const path = articleSlug
        ? articlePath(articleSlug)
        : publicPaths.includes(pathname) && pathname
    const canonical = path && siteUrl + path
    const meta: MetaConfig = {
        ...defaultMetaConfig,
        title: title ?? defaultMetaConfig.title,
        description: description ?? defaultMetaConfig.description,
        keywords: keywords ?? defaultMetaConfig.keywords,
        openGraph: {
            ...defaultMetaConfig.openGraph,
            ...openGraph,
        },
    }

    return (
        <Head>
            {canonical && <link rel="canonical" href={canonical} />}
            {meta.title && <title>{meta.title}</title>}
            {meta.description && (
                <meta name="description" content={meta.description} />
            )}
            {meta.keywords && meta.keywords.length > 0 && (
                <meta name="keywords" content={meta.keywords.join(', ')} />
            )}

            {/* Icon Tags */}
            <meta name="handoutsforyou" content="handoutsforyou" />
            <meta name="apple-mobile-web-app-capable" content="yes" />
            <meta
                name="apple-mobile-web-app-status-bar-style"
                content="default"
            />
            <meta name="apple-mobile-web-app-title" content="handoutsforyou" />
            <meta name="format-detection" content="telephone=no" />
            <meta name="mobile-web-app-capable" content="yes" />
            <meta name="msapplication-TileColor" content="#2B5797" />
            <meta name="msapplication-tap-highlight" content="no" />
            <meta name="theme-color" content="#000000" />

            <link rel="apple-touch-icon" href="/images/apple-touch-icon.png" />
            <link rel="manifest" href="manifest.json" />

            <link rel="shortcut icon" href="/images/favicon.ico" />
            <link rel="icon" href="/images/favicon.ico" />
            <link rel="icon" sizes="64x64" href="/images/favicon.ico" />
            <link
                rel="icon"
                type="image/png"
                sizes="32x32"
                href="/images/favicon-32x32.png"
            />
            <link
                rel="icon"
                type="image/png"
                sizes="16x16"
                href="/images/favicon-16x16.png"
            />

            {/* Adsense */}
            <meta
                name="google-adsense-account"
                content={`ca-${ADSENSE_PUBLISHER_ID}`}
            />

            {/* Open Graph Tags */}
            {meta.openGraph?.title && (
                <meta property="og:title" content={meta.openGraph.title} />
            )}
            {meta.openGraph?.description && (
                <meta
                    property="og:description"
                    content={meta.openGraph.description}
                />
            )}
            {meta.openGraph?.image && (
                <meta property="og:image" content={meta.openGraph.image} />
            )}
            {meta.openGraph?.url && (
                <meta
                    property="og:url"
                    content={canonical || meta.openGraph.url}
                />
            )}

            {children}
        </Head>
    )
}
