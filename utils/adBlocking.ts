async function loadsImage(url: string) {
    const image = new Image()
    image.src = url
    try {
        await image.decode()
        return true
    } catch {
        return false
    }
}

// All three URLs serve the same local file. Only the query strings match
// different image filters. A general outage or one failed request is inconclusive.
export async function blocksAdImages(load = loadsImage) {
    const icon = '/images/favicon-16x16.png?path='
    if (await load(icon + '/ads/banners/icon.png')) return false
    if (!(await load(icon + '/images/icon.png'))) return false
    return !(await load(icon + '/ads/image/icon.png'))
}
