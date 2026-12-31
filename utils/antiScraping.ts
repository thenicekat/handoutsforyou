// This exemption only prevents a client-side redirect. It never authorizes data access.
export function isSearchCrawler(userAgent: string) {
    return /\b(?:Googlebot(?:-Image|-Video|-News)?|Google-InspectionTool|GoogleOther|AdsBot-Google(?:-Mobile)?|Mediapartners-Google|bingbot|BingPreview|DuckDuckBot|Applebot|Slurp|Bravebot)\b/i.test(
        userAgent
    )
}

/**
 * Detects if the user is using automated tools or bots
 */
export const detectBot = (): boolean => {
    if (typeof window === 'undefined') return false

    const botPatterns = [
        /bot/i,
        /spider/i,
        /crawl/i,
        /scrape/i,
        /headless/i,
        /phantom/i,
        /selenium/i,
        /puppeteer/i,
        /playwright/i,
    ]

    const userAgent = navigator.userAgent

    if (isSearchCrawler(userAgent)) return false

    // Check user agent
    if (botPatterns.some(pattern => pattern.test(userAgent))) {
        return true
    }

    // Check for headless browser indicators
    if (
        // @ts-ignore
        navigator.webdriver ||
        // @ts-ignore
        window.document.documentElement.getAttribute('webdriver') ||
        // @ts-ignore
        window.callPhantom ||
        // @ts-ignore
        window._phantom ||
        // @ts-ignore
        window.phantom
    ) {
        return true
    }

    // Check for automation tools
    // @ts-ignore
    if (window.chrome && window.chrome.runtime) {
        // Likely a Chrome extension or automation
        // @ts-ignore
        if (!window.chrome.runtime.onMessage) {
            return true
        }
    }

    return false
}

/**
 * Monitors for suspicious activity (rapid clicking/typing)
 * Note: DevTools detection is handled by disable-devtool library
 */
export const monitorSuspiciousActivity = () => {
    if (typeof window === 'undefined') return

    let clickCount = 0
    let keyPressCount = 0
    const timeWindow = 5000 // 5 seconds

    const resetCounters = () => {
        clickCount = 0
        keyPressCount = 0
    }

    // Monitor rapid clicking
    const onClick = () => {
        clickCount++
        if (clickCount > 50) {
            console.warn('Suspicious activity detected: Rapid clicking')
            // You could redirect or block the user here
        }
    }

    // Monitor rapid key pressing
    const onKeyPress = () => {
        keyPressCount++
        if (keyPressCount > 100) {
            console.warn('Suspicious activity detected: Rapid key pressing')
            // You could redirect or block the user here
        }
    }

    document.addEventListener('click', onClick)
    document.addEventListener('keypress', onKeyPress)
    const timer = window.setInterval(resetCounters, timeWindow)
    return () => {
        window.clearInterval(timer)
        document.removeEventListener('click', onClick)
        document.removeEventListener('keypress', onKeyPress)
    }
}
