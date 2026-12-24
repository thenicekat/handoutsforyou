import type { HandoutsMap } from '@/types'

export function filterHandouts(
    handouts: HandoutsMap,
    search: string,
    limit: number
) {
    const query = search.trim().toLowerCase()
    const visible: HandoutsMap = {}
    let total = 0
    for (const semester of Object.keys(handouts).sort((a, b) =>
        b.localeCompare(a)
    )) {
        const matches = query
            ? handouts[semester].filter(file =>
                  file.name.toLowerCase().includes(query)
              )
            : handouts[semester]
        if (matches.length && total < limit) {
            visible[semester] = matches.slice(0, limit - total)
        }
        total += matches.length
    }
    return { visible, total }
}
