import prereqs from '@/config/prereqs.json'
import { ChronicleMap } from '@/types'
import { withUser } from '@/utils/auth'
import { googleDriveService as drive } from '@/utils/googleDrive'
import { createHash } from 'node:crypto'

function folder(id?: string) {
    if (!id) throw new Error('Missing library folder')
    return id
}

const collections = {
    async handouts() {
        const files = await drive.getHandouts(
            folder(process.env.GOOGLE_DRIVE_HANDOUTS_FOLDER_ID)
        )
        return {
            handoutsMap: Object.fromEntries(
                Object.entries(files).sort(([a], [b]) => a.localeCompare(b))
            ),
        }
    },
    async ps() {
        return {
            psChronicles: {
                ...(await drive.getPSChronicles(
                    folder(process.env.GOOGLE_DRIVE_PS_CHRONICLES_FOLDER_ID)
                )),
            },
        }
    },
    async placements() {
        const [puChronicles, siChronicles] = await Promise.all([
            drive.getPlacementChronicles(
                folder(process.env.GOOGLE_DRIVE_PLACEMENT_CHRONICLES_FOLDER_ID)
            ),
            drive.getSIChronicles(
                folder(process.env.GOOGLE_DRIVE_SI_CHRONICLES_FOLDER_ID)
            ),
        ])
        return { puChronicles, siChronicles }
    },
}

async function loadLibrary(collection: keyof typeof collections) {
    const groups: Record<string, ChronicleMap> = await collections[collection]()
    const links = new Map<string, string>()
    for (const group of Object.values(groups)) {
        for (const files of Object.values(group)) {
            for (const file of files) {
                // Return a local reference, not a list of reusable Google Drive links.
                const key = createHash('sha256')
                    .update(file.id)
                    .digest('base64url')
                links.set(key, file.downloadUrl)
                file.id = key
                file.downloadUrl = `/api/library/${collection}?file=${key}`
            }
        }
    }
    return { groups, links }
}

// Share Drive reads between authorized requests on a warm instance only.
// withUser checks every request and keeps the HTTP response private.
const cache = new Map<
    string,
    { expires: number; data: ReturnType<typeof loadLibrary> }
>()

export default withUser('GET', async (req, res) => {
    const { collection, file } = req.query
    if (collection === 'prereqs')
        return res
            .status(200)
            .json({ error: false, message: 'success', data: { prereqs } })
    if (
        typeof collection !== 'string' ||
        !Object.hasOwn(collections, collection)
    ) {
        return res
            .status(404)
            .json({ error: true, message: 'Unknown collection' })
    }
    let entry = cache.get(collection)
    if (!entry || entry.expires <= Date.now()) {
        entry = {
            expires: Date.now() + 60 * 60 * 1000,
            data: loadLibrary(collection as keyof typeof collections),
        }
        cache.set(collection, entry)
    }
    try {
        const { groups: data, links } = await entry.data
        if (file !== undefined) {
            const url = typeof file === 'string' && links.get(file)
            if (!url)
                return res
                    .status(404)
                    .json({ error: true, message: 'File not found' })
            res.setHeader('Referrer-Policy', 'no-referrer')
            res.redirect(302, url)
            return
        }
        return res.status(200).json({ error: false, message: 'success', data })
    } catch {
        if (cache.get(collection) === entry) cache.delete(collection)
        return res
            .status(503)
            .json({ error: true, message: 'Unable to load library' })
    }
})
