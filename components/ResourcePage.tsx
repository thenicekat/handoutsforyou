import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import { getMetaConfig } from '@/config/meta'
import { resources } from '@/config/resourceGuides'
import { placementYears } from '@/config/years_sems'
import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { ReactNode, useEffect, useState } from 'react'

export function hasResourceGuide(path: string) {
    return Object.hasOwn(resources, path)
}

function resourceMeta(path: string) {
    if (path === '/zob/sicompanies') return getMetaConfig('si')
    if (path === '/higherstudies/resources')
        return getMetaConfig('higherstudies')
    return getMetaConfig(path.slice(1))
}

type Access =
    | 'pending'
    | 'guest'
    | 'forbidden'
    | 'limited'
    | 'failed'
    | Record<string, unknown>

// Render the same guide for all guests. Mount the tool only after the API
// authorizes access, so its own requests cannot redirect a guest to /error.
export default function ResourcePage({
    path,
    children,
}: {
    path: string
    children: (props: Record<string, unknown>) => ReactNode
}) {
    const { title, description } = resourceMeta(path)
    const { guide, related, endpoint = '/api/auth/check' } = resources[path]
    const [access, setAccess] = useState<Access>('pending')
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        const controller = new AbortController()
        async function checkAccess(): Promise<Access> {
            const response = await fetch(endpoint, {
                signal: controller.signal,
            })
            if (response.status === 401) return 'guest'
            if (response.status === 403) return 'forbidden'
            if (response.status === 429) return 'limited'
            if (!response.ok) return 'failed'
            const result = await response.json()
            return result.error === false ? (result.data ?? {}) : 'failed'
        }
        checkAccess()
            .catch(() => 'failed' as const)
            .then(result => {
                if (!controller.signal.aborted) setAccess(result)
            })
        return () => controller.abort()
    }, [endpoint, attempt])

    if (typeof access === 'object') return <>{children(access)}</>

    return (
        <>
            <Meta title={title} description={description} />
            <Menu />
            <main className="mx-auto max-w-3xl px-5 py-10 text-white">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    {title}
                </h1>
                <p className="mt-4 text-lg leading-relaxed">{description}</p>
                {path === '/zob/ctcs' && (
                    <p className="mt-3 text-sm text-teal-100">
                        Placement seasons · {placementYears.join(' · ')}
                    </p>
                )}
                <div className="my-8 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-black/25 p-5">
                    <p role="status" className="max-w-sm">
                        {access === 'limited'
                            ? 'Request limit reached. Please wait before trying again.'
                            : access === 'failed'
                              ? 'We couldn’t load this resource. Please try again.'
                              : access === 'forbidden'
                                ? 'Use a BITS student or alumni account to open this resource.'
                                : 'Sign in with your BITS email to open this resource.'}
                    </p>
                    {access === 'failed' || access === 'limited' ? (
                        <button
                            className="btn btn-accent"
                            onClick={() => {
                                setAccess('pending')
                                setAttempt(n => n + 1)
                            }}
                        >
                            Try again
                        </button>
                    ) : (
                        <button
                            disabled={access === 'pending'}
                            className="btn btn-accent"
                            onClick={() =>
                                signIn('google', { callbackUrl: path })
                            }
                        >
                            {access === 'pending'
                                ? 'Checking access…'
                                : 'Sign in with Google'}
                        </button>
                    )}
                </div>
                {guide.map(([heading, text]) => (
                    <section key={heading} className="mb-6">
                        <h2 className="text-xl font-semibold">{heading}</h2>
                        <p className="mt-2 leading-7 text-gray-100">{text}</p>
                    </section>
                ))}
                <nav
                    aria-label="Related resources"
                    className="border-t border-white/30 pt-5"
                >
                    <h2 className="mb-2 text-xl font-semibold">
                        Related resources
                    </h2>
                    {related.map(href => (
                        <Link
                            key={href}
                            href={href}
                            className="block py-1 text-teal-100 underline underline-offset-4"
                        >
                            {resourceMeta(href).title}
                        </Link>
                    ))}
                </nav>
            </main>
        </>
    )
}
