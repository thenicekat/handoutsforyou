export const MAX_PYQ_BYTES = 4_500_000
// Reserve space for multipart boundaries, filenames and form fields.
const MULTIPART_BYTES = 4_000_000

type Details = { course: string; year: string; professor: string }

function requestBody(files: File[], details: Details): RequestInit {
    const [file] = files
    if (file.size > MULTIPART_BYTES) {
        // A full-size file needs the entire request body.
        return {
            headers: {
                'Content-Type': 'application/octet-stream',
                'X-PYQ-Upload': new URLSearchParams({
                    ...details,
                    name: file.name,
                    type: file.type,
                }).toString(),
            },
            body: file,
        }
    }

    const body = new FormData()
    for (const [key, value] of Object.entries(details)) body.append(key, value)
    for (const file of files) body.append('file', file)
    return { body }
}

export async function uploadPyqs(
    files: File[],
    details: Details,
    onProgress: (remaining: File[]) => void
) {
    const oversized = files.find(file => file.size > MAX_PYQ_BYTES)
    if (oversized) throw new Error(`${oversized.name} exceeds 4.5 MB.`)

    let start = 0
    while (start < files.length) {
        let end = start + 1
        let bytes = files[start].size
        while (
            end < files.length &&
            bytes + files[end].size <= MULTIPART_BYTES
        ) {
            bytes += files[end++].size
        }

        const response = await fetch('/api/courses/pyqs/add', {
            method: 'POST',
            ...requestBody(files.slice(start, end), details),
        })
        if (response.status === 413) {
            throw new Error(
                'Upload too large. Try smaller files (4.5 MB maximum per file).'
            )
        }
        const result = await response.json().catch(() => null)
        if (!response.ok || result?.error !== false) {
            throw new Error(result?.message || 'Failed to upload PYQ.')
        }
        start = end
        onProgress(files.slice(start))
    }
}
