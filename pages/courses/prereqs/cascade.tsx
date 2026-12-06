import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import { getMetaConfig } from '@/config/meta'
import { ExtendedCoursePreReqGroup } from '@/types'
import axiosInstance from '@/utils/axiosCache'
import { blockedBy, buildGraph, layers, PrereqGraph } from '@/utils/prereqGraph'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { GetStaticProps } from 'next'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

const MermaidDiagram = dynamic(() => import('@/components/MermaidDiagram'), {
    ssr: false,
})

const MAX_GRAPH_NODES = 60

export const getStaticProps: GetStaticProps = async () => {
    const fs = require('fs')
    const prereqs = JSON.parse(
        fs.readFileSync('./public/prereqs.json').toString()
    )
    return { props: { prereqs } }
}

// Levels are longest-path depths (the order you must take courses in), so a
// direct prereq that another prereq also needs sits further back.
const levelLabel = (kind: 'blocks' | 'needs', depth: number) =>
    `${depth} semester${depth > 1 ? 's' : ''} ${kind === 'blocks' ? 'later' : 'before'}`

const CourseChip = ({
    g,
    code,
    note,
    tone,
    onPick,
}: {
    g: PrereqGraph
    code: string
    note?: string
    tone: string
    onPick: (code: string) => void
}) => (
    <button
        onClick={() => onPick(code)}
        disabled={!g.courses.has(code)}
        title={g.courses.has(code) ? `Re-centre on ${code}` : 'No data'}
        className={`w-full text-left p-2 rounded-lg border shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:cursor-default disabled:hover:translate-y-0 ${tone}`}
    >
        <div className="font-bold text-sm">{code}</div>
        <div className="text-xs opacity-80">{g.titles.get(code)}</div>
        {note && <div className="text-[11px] opacity-60 mt-1">{note}</div>}
    </button>
)

const Levels = ({
    g,
    levels,
    kind,
    noteFor,
    onPick,
}: {
    g: PrereqGraph
    levels: string[][]
    kind: 'blocks' | 'needs'
    noteFor: (code: string) => string | undefined
    onPick: (code: string) => void
}) => (
    <div className="flex gap-4 overflow-x-auto pb-2">
        {levels.slice(1).map((level, i) => (
            <div key={i} className="min-w-[200px] flex-1 flex flex-col gap-2">
                <div className="badge badge-outline badge-sm self-start">
                    {levelLabel(kind, i + 1)} · {level.length}
                </div>
                {level.map(code => (
                    <CourseChip
                        key={code}
                        g={g}
                        code={code}
                        note={noteFor(code)}
                        tone={
                            kind === 'blocks'
                                ? 'bg-error/10 border-error/40'
                                : 'bg-base-100 border-base-300'
                        }
                        onPick={onPick}
                    />
                ))}
            </div>
        ))}
    </div>
)

const mermaidId = (code: string) => code.replace(/[^a-zA-Z0-9]/g, '_')

function cascadeMermaid(
    g: PrereqGraph,
    failed: string[],
    blocked: Set<string>
): string {
    const nodes = [...failed, ...Array.from(blocked)]
    const inSet = new Set(nodes)
    let out = 'graph LR\n'
    nodes.forEach(c => (out += `    ${mermaidId(c)}["${c}"]\n`))
    blocked.forEach(b =>
        (g.needs.get(b) ?? [])
            .filter(p => inSet.has(p))
            .forEach(p => (out += `    ${mermaidId(p)} --> ${mermaidId(b)}\n`))
    )
    failed.forEach(
        c =>
            (out += `    style ${mermaidId(c)} fill:#b91c1c,stroke:#ef4444,color:#fff\n`)
    )
    return out
}

export default function PrereqCascade({
    prereqs,
}: {
    prereqs: ExtendedCoursePreReqGroup[]
}) {
    const g = useMemo(() => buildGraph(prereqs), [prereqs])
    const [selected, setSelected] = useState<string[]>([])
    const [query, setQuery] = useState('')

    useEffect(() => {
        async function checkAuth() {
            await axiosInstance.get('/api/auth/check')
        }
        checkAuth()
    }, [])

    const options = useMemo(
        () => Array.from(g.courses.keys()).map(c => `${c} ${g.titles.get(c)}`),
        [g]
    )

    const onQuery = (value: string) => {
        const code = Array.from(g.courses.keys()).find(
            c =>
                value.toUpperCase() === c || value === `${c} ${g.titles.get(c)}`
        )
        if (!code) return setQuery(value)
        setQuery('')
        if (!selected.includes(code)) setSelected([...selected, code])
    }

    const blocked = useMemo(() => blockedBy(g, selected), [g, selected])
    const cascade = useMemo(
        () =>
            layers(selected, c =>
                (g.dependents.get(c) ?? []).filter(d => blocked.has(d))
            ),
        [g, selected, blocked]
    )
    const direct = useMemo(
        () =>
            Array.from(
                new Set(selected.flatMap(c => g.dependents.get(c) ?? []))
            )
                .filter(c => !selected.includes(c))
                .sort(),
        [g, selected]
    )
    const focus = selected[selected.length - 1]
    const needs = useMemo(
        () => (focus ? layers([focus], c => g.needs.get(c) ?? []) : []),
        [g, focus]
    )

    const notDone = new Set([...selected, ...Array.from(blocked)])
    const blockedNote = (code: string) => {
        const via = (g.needs.get(code) ?? []).filter(p => notDone.has(p))
        return via.length ? `needs ${via.join(', ')}` : undefined
    }
    const recentre = (code: string) => setSelected([code])

    return (
        <div>
            <Meta {...getMetaConfig('courses/prereqs/cascade')} />

            <div className="grid place-items-center">
                <div className="w-[70vw] place-items-center flex flex-col justify-between">
                    <h1 className="text-4xl pt-[50px] pb-[20px] px-[35px] text-primary">
                        Prereq Cascade.
                    </h1>

                    <Menu />

                    <p className="text-sm opacity-70 text-center max-w-xl mb-4">
                        Pick the courses you failed or haven&apos;t done to see
                        everything they block, semester by semester. Click any
                        course to re-centre on it.{' '}
                        <Link href="/courses/prereqs" className="link">
                            Back to all prereqs
                        </Link>
                    </p>

                    <input
                        type="text"
                        list="cascade-courses"
                        placeholder="Add a course, e.g. PHY F242"
                        className="input input-secondary w-full max-w-md"
                        value={query}
                        onChange={e => onQuery(e.target.value)}
                    />
                    <datalist id="cascade-courses">
                        {options.map(o => (
                            <option key={o} value={o} />
                        ))}
                    </datalist>

                    {selected.length > 0 && (
                        <div className="flex flex-wrap gap-2 justify-center mt-4">
                            {selected.map(c => (
                                <span
                                    key={c}
                                    className="badge badge-error gap-1 py-3"
                                >
                                    {c}
                                    <button
                                        aria-label={`Remove ${c}`}
                                        onClick={() =>
                                            setSelected(
                                                selected.filter(s => s !== c)
                                            )
                                        }
                                    >
                                        <XMarkIcon className="h-4 w-4" />
                                    </button>
                                </span>
                            ))}
                            <button
                                className="btn btn-ghost btn-xs"
                                onClick={() => setSelected([])}
                            >
                                Clear
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="container mx-auto px-4 py-8 flex flex-col gap-6">
                {selected.length === 0 ? (
                    <div className="text-center py-16 opacity-60">
                        <p className="text-lg">
                            Start by adding a course above.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="stats stats-vertical md:stats-horizontal bg-base-300/50 shadow mx-auto">
                            <div className="stat">
                                <div className="stat-title">
                                    Directly require it
                                </div>
                                <div className="stat-value text-warning">
                                    {direct.length}
                                </div>
                            </div>
                            <div className="stat">
                                <div className="stat-title">
                                    Blocked in total
                                </div>
                                <div className="stat-value text-error">
                                    {blocked.size}
                                </div>
                            </div>
                            <div className="stat">
                                <div className="stat-title">Levels deep</div>
                                <div className="stat-value">
                                    {cascade.length - 1}
                                </div>
                            </div>
                        </div>

                        <section className="card bg-base-300/50 p-4 md:p-6">
                            <h2 className="text-xl font-bold text-primary mb-1">
                                What it blocks
                            </h2>
                            <p className="text-xs opacity-60 mb-4">
                                Courses you can&apos;t take until the selected
                                ones are done (pre- and co-requisites). A course
                                with an OR alternative you still have is not
                                counted as blocked.
                            </p>
                            {blocked.size === 0 ? (
                                <p className="opacity-70">
                                    Nothing is blocked. 🎉
                                </p>
                            ) : (
                                <Levels
                                    g={g}
                                    levels={cascade}
                                    kind="blocks"
                                    noteFor={blockedNote}
                                    onPick={recentre}
                                />
                            )}
                        </section>

                        {direct.some(c => !blocked.has(c)) && (
                            <section className="card bg-base-300/50 p-4 md:p-6">
                                <h2 className="text-xl font-bold text-primary mb-1">
                                    Also lists it, but has an alternative
                                </h2>
                                <p className="text-xs opacity-60 mb-4">
                                    These accept another course in its place (OR
                                    requirement).
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                    {direct
                                        .filter(c => !blocked.has(c))
                                        .map(code => (
                                            <CourseChip
                                                key={code}
                                                g={g}
                                                code={code}
                                                tone="bg-warning/10 border-warning/40"
                                                onPick={recentre}
                                            />
                                        ))}
                                </div>
                            </section>
                        )}

                        {blocked.size > 0 && (
                            <details className="collapse collapse-arrow bg-base-300/50">
                                <summary className="collapse-title text-xl font-bold text-primary">
                                    Show as graph
                                </summary>
                                <div className="collapse-content overflow-x-auto max-w-4xl mx-auto w-full">
                                    {blocked.size + selected.length <=
                                    MAX_GRAPH_NODES ? (
                                        <MermaidDiagram
                                            content={cascadeMermaid(
                                                g,
                                                selected,
                                                blocked
                                            )}
                                        />
                                    ) : (
                                        <p className="opacity-70">
                                            Too many courses to draw; use the
                                            levels above.
                                        </p>
                                    )}
                                </div>
                            </details>
                        )}

                        <section className="card bg-base-300/50 p-4 md:p-6">
                            <h2 className="text-xl font-bold text-primary mb-1">
                                What {focus} needs
                            </h2>
                            <p className="text-xs opacity-60 mb-4">
                                Every course in its prerequisite chain. See the{' '}
                                <Link href="/courses/prereqs" className="link">
                                    prereqs page
                                </Link>{' '}
                                for AND/OR details.
                            </p>
                            {needs.length <= 1 ? (
                                <p className="opacity-70">
                                    No prerequisites. 🎉
                                </p>
                            ) : (
                                <Levels
                                    g={g}
                                    levels={needs}
                                    kind="needs"
                                    noteFor={() => undefined}
                                    onPick={recentre}
                                />
                            )}
                        </section>
                    </>
                )}
            </div>
        </div>
    )
}
