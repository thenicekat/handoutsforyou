export const MAX_PYQ_BYTES = 4_500_000
export const sizeMessage = `Maximum file size is ${MAX_PYQ_BYTES / 1_000_000} MB.`

const fileTypes: Record<string, string> = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

export function pyqType(name: string, declaredType: string) {
    const extension = name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase()
    if (!extension || !Object.hasOwn(fileTypes, extension)) return null
    const type = fileTypes[extension]
    // Some mobile file pickers omit the MIME type.
    if (
        declaredType &&
        declaredType !== 'application/octet-stream' &&
        declaredType !== type
    )
        return null
    return type
}

export function fileError(file: File) {
    if (file.size > MAX_PYQ_BYTES) return sizeMessage
    if (!file.size || !pyqType(file.name, file.type))
        return 'Select a non-empty PDF, Word or Excel file.'
}

export async function uploadPyqs(
    files: File[],
    details: { course: string; year: string; professor: string },
    onProgress: (remaining: File[]) => void
) {
    for (let index = 0; index < files.length; index++) {
        const file = files[index]
        const error = fileError(file)
        if (error) throw new Error(`${file.name}: ${error}`)

        // Keep the entire request body available for the file, including at 4.5 MB.
        const query = new URLSearchParams({ ...details, name: file.name })
        const response = await fetch(`/api/courses/pyqs/add?${query}`, {
            method: 'POST',
            body: file,
        })
        if (response.status === 413) throw new Error(sizeMessage)
        const result = await response.json().catch(() => null)
        if (!response.ok || result?.error !== false) {
            throw new Error(result?.message || `Failed to upload ${file.name}.`)
        }
        onProgress(files.slice(index + 1))
    }
}
