import { ADSENSE_PUBLISHER_ID } from '@/config/adsense'
import {
    defaultMetaConfig,
    publicPages,
    siteName,
    siteUrl,
} from '@/config/meta'
import { MetaConfig, Post } from '@/types'
import Head from 'next/head'
import { useRouter } from 'next/router'

interface MetaProps extends Partial<MetaConfig> {
    article?: Post
}

export default function Meta({ title, description, article }: MetaProps) {
    const { pathname } = useRouter()
    const page = publicPages[pathname] ?? defaultMetaConfig
    const canonicalPath = article
        ? `/bitsofa/${article.slug}`
        : publicPages[pathname] && pathname
    const canonical = canonicalPath && siteUrl + canonicalPath
    const pageTitle =
        (title ?? page.title) + (canonical && pathname !== '/' ? ' | h4u' : '')
    const summary = description ?? page.description
    const image = siteUrl + '/images/icon-512.png'
    const schema =
        pathname === '/'
            ? {
                  '@context': 'https://schema.org',
                  '@type': 'WebSite',
                  name: siteName,
                  alternateName: ['h4u', 'Handouts For You'],
                  url: canonical,
              }
            : article
              ? {
                    '@context': 'https://schema.org',
                    '@type': 'Article',
                    headline: article.title,
                    description: summary,
                    mainEntityOfPage: canonical,
                    author: article.authors.map(name => ({
                        '@type': 'Person',
                        name,
                    })),
                    datePublished: article.date || undefined,
                    publisher: {
                        '@type': 'Organization',
                        name: siteName,
                        url: siteUrl,
                    },
                }
              : null
    return (
        <Head>
            <title>{pageTitle}</title>
            <meta name="description" content={summary} />
            {canonical && (
                <link key="canonical" rel="canonical" href={canonical} />
            )}
            {canonical && <meta property="og:url" content={canonical} />}
            <meta
                property="og:type"
                content={article ? 'article' : 'website'}
            />
            <meta property="og:site_name" content={siteName} />
            <meta property="og:title" content={pageTitle} />
            <meta property="og:description" content={summary} />
            <meta property="og:image" content={image} />
            <meta name="twitter:card" content="summary" />
            {schema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
                    }}
                />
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
            <link rel="manifest" href="/manifest.json" />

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
        </Head>
    )
}
