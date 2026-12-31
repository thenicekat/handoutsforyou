import '../styles/globals.css'

import { ADSENSE_PUBLISHER_ID } from '@/config/adsense'
import { publicPages } from '@/config/meta'
import { isSearchCrawler } from '@/utils/antiScraping'
import type { AppProps } from 'next/app'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { GoogleAdSense } from 'nextjs-google-adsense'
import { useEffect } from 'react'
import { useAntiScraping } from '../hooks/useAntiScraping'

export default function App({ Component, pageProps }: AppProps) {
    const router = useRouter()
    const path = router.pathname
    const indexable =
        publicPages[path] ||
        path === '/bitsofa/[slug]' ||
        path === '/minors/[slug]'

    useAntiScraping({
        redirectOnBot: true,
        redirectUrl: '/error',
        enableMonitoring: true,
    })

    useEffect(() => {
        if (process.env.NODE_ENV === 'development') return
        if (
            typeof window === 'undefined' ||
            isSearchCrawler(navigator.userAgent)
        )
            return

        const disableDevtool = require('disable-devtool')
        disableDevtool()
    }, [])

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>
        const handleRouteChange = () => {
            clearTimeout(timer)
            timer = setTimeout(() => {
                try {
                    const adsbygoogle = (window as any).adsbygoogle || []
                    adsbygoogle.push({})
                } catch (_) {}
            }, 300)
        }

        router.events.on('routeChangeComplete', handleRouteChange)
        return () => {
            clearTimeout(timer)
            router.events.off('routeChangeComplete', handleRouteChange)
        }
    }, [router.events])

    useEffect(() => {
        if (process.env.NODE_ENV === 'development') return

        // Disable right-click context menu
        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault()
            return false
        }

        // Disable keyboard shortcuts for copy/paste/select
        // Note: DevTools shortcuts (F12, Ctrl+Shift+I, etc.) are handled by disable-devtool library
        const handleKeyDown = (e: KeyboardEvent) => {
            // Disable Ctrl+A (Select All)
            if ((e.ctrlKey || e.metaKey) && e.keyCode === 65) {
                e.preventDefault()
                return false
            }

            // Disable Ctrl+C (Copy)
            if ((e.ctrlKey || e.metaKey) && e.keyCode === 67) {
                e.preventDefault()
                return false
            }

            // Disable Ctrl+V (Paste)
            if ((e.ctrlKey || e.metaKey) && e.keyCode === 86) {
                const target = e.target as HTMLElement
                if (
                    target.tagName !== 'INPUT' &&
                    target.tagName !== 'TEXTAREA' &&
                    !target.isContentEditable
                ) {
                    e.preventDefault()
                    return false
                }
            }

            // Disable Ctrl+X (Cut)
            if ((e.ctrlKey || e.metaKey) && e.keyCode === 88) {
                e.preventDefault()
                return false
            }

            // Disable Ctrl+S (Save Page)
            if ((e.ctrlKey || e.metaKey) && e.keyCode === 83) {
                e.preventDefault()
                return false
            }

            // Disable Ctrl+U (View Source)
            if ((e.ctrlKey || e.metaKey) && e.keyCode === 85) {
                e.preventDefault()
                return false
            }
        }

        // Disable copy
        const handleCopy = (e: ClipboardEvent) => {
            e.preventDefault()
            return false
        }

        // Disable cut
        const handleCut = (e: ClipboardEvent) => {
            e.preventDefault()
            return false
        }

        // Disable paste
        const handlePaste = (e: ClipboardEvent) => {
            const target = e.target as HTMLElement
            if (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.isContentEditable
            ) {
                return true
            }

            e.preventDefault()
            return false
        }

        // Disable text selection via drag
        const handleSelectStart = (e: Event) => {
            e.preventDefault()
            return false
        }

        // Disable drag
        const handleDragStart = (e: DragEvent) => {
            e.preventDefault()
            return false
        }

        // Add event listeners
        document.addEventListener('contextmenu', handleContextMenu)
        document.addEventListener('keydown', handleKeyDown)
        document.addEventListener('copy', handleCopy)
        document.addEventListener('cut', handleCut)
        document.addEventListener('paste', handlePaste)
        document.addEventListener('selectstart', handleSelectStart)
        document.addEventListener('dragstart', handleDragStart)

        // Cleanup
        return () => {
            document.removeEventListener('contextmenu', handleContextMenu)
            document.removeEventListener('keydown', handleKeyDown)
            document.removeEventListener('copy', handleCopy)
            document.removeEventListener('cut', handleCut)
            document.removeEventListener('paste', handlePaste)
            document.removeEventListener('selectstart', handleSelectStart)
            document.removeEventListener('dragstart', handleDragStart)
        }
    }, [])

    return (
        <>
            <Head>
                <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1, viewport-fit=cover"
                />
                {!indexable && <meta name="robots" content="noindex" />}
            </Head>

            <GoogleAdSense publisherId={ADSENSE_PUBLISHER_ID} />

            <Component {...pageProps} />
        </>
    )
}
