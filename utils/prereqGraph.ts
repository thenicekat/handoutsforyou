import type {
    ExtendedCoursePreReqGroup,
    NestedPrereqNode,
    PrereqItem,
} from '@/types'

// Prereq names don't always match course names verbatim ("RECOMBINA NT DNA TECH",
// "EEE/ INSTR F243 ...", "MEL G62 1 ..."), so courses are joined on their code.
const CODE_RE = /^([A-Z/ ]+?)\s*([FG])\s*(\d\s*\d\s*\d)/

/** "EEE/ INSTR F243 SIGNALS" -> ["EEE F243", "INSTR F243"] */
export function courseCodes(name: string): string[] {
    const m = name.match(CODE_RE)
    if (!m) return []
    const num = m[2] + m[3].replace(/\s/g, '')
    return m[1]
        .split('/')
        .map(d => d.trim())
        .filter(Boolean)
        .map(d => `${d} ${num}`)
}

type ReqNode = PrereqItem | NestedPrereqNode

export type PrereqGraph = {
    courses: Map<string, ExtendedCoursePreReqGroup>
    titles: Map<string, string>
    /** code -> codes of courses that list it as a prereq */
    dependents: Map<string, string[]>
    /** code -> codes of its direct prereqs */
    needs: Map<string, string[]>
}

const requirement = (c: ExtendedCoursePreReqGroup): ReqNode =>
    c.prereqs_nested ?? {
        type: c.completion_requirement === 'One' ? 'OR' : 'AND',
        items: c.prereqs,
    }

export function buildGraph(data: ExtendedCoursePreReqGroup[]): PrereqGraph {
    const g: PrereqGraph = {
        courses: new Map(),
        titles: new Map(),
        dependents: new Map(),
        needs: new Map(),
    }
    const title = (name: string) => name.replace(CODE_RE, '').trim()
    data.forEach(c => {
        const code = courseCodes(c.name)[0]
        if (code) {
            g.courses.set(code, c)
            g.titles.set(code, title(c.name))
        }
    })
    // A cross-listed prereq points at whichever of its codes exist.
    const resolve = (name: string) => {
        const codes = courseCodes(name)
        const known = codes.filter(c => g.courses.has(c))
        return known.length ? known : codes.slice(0, 1)
    }
    g.courses.forEach((c, code) => {
        const needs = new Set<string>()
        c.prereqs.forEach(p =>
            resolve(p.prereq_name).forEach(pc => {
                if (pc === code) return
                needs.add(pc)
                if (!g.titles.has(pc)) g.titles.set(pc, title(p.prereq_name))
            })
        )
        g.needs.set(code, Array.from(needs))
        needs.forEach(pc =>
            g.dependents.set(pc, [...(g.dependents.get(pc) ?? []), code])
        )
    })
    return g
}

/**
 * Courses you can no longer take if `failed` are not done: a course is blocked
 * when its AND/OR requirement tree can't be met. Excludes `failed` itself.
 */
export function blockedBy(g: PrereqGraph, failed: string[]): Set<string> {
    const out = new Set(failed)
    const met = (n: ReqNode): boolean => {
        if ('prereq_name' in n)
            return !courseCodes(n.prereq_name).some(c => out.has(c))
        if (n.items.length === 0) return true
        return n.type === 'OR' ? n.items.some(met) : n.items.every(met)
    }
    for (let changed = true; changed; ) {
        changed = false
        g.courses.forEach((c, code) => {
            if (!out.has(code) && !met(requirement(c))) {
                out.add(code)
                changed = true
            }
        })
    }
    failed.forEach(f => out.delete(f))
    return out
}

const MAX_DEPTH = 15 // guards against cycles in hand-entered data

/**
 * Groups everything reachable from `starts` by longest-path depth, so a course
 * needing both F242 and F311 sits one level after F311, not beside it.
 */
export function layers(
    starts: string[],
    next: (code: string) => string[]
): string[][] {
    const depth = new Map(starts.map(s => [s, 0]))
    for (let changed = true; changed; ) {
        changed = false
        Array.from(depth).forEach(([code, d]) =>
            next(code).forEach(n => {
                if (
                    d + 1 < MAX_DEPTH &&
                    d + 1 > (depth.get(n) ?? -1) &&
                    !starts.includes(n)
                ) {
                    depth.set(n, d + 1)
                    changed = true
                }
            })
        )
    }
    const out: string[][] = []
    depth.forEach((d, code) => (out[d] = [...(out[d] ?? []), code]))
    return out.map(level => level.sort())
}
