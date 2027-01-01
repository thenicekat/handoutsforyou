import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import { getMetaConfig } from '@/config/meta'
import { resources } from '@/config/resourceGuides'
import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { ReactNode, useEffect, useState } from 'react'

export function hasResourceGuide(path: string) {
    return Object.hasOwn(resources, path)
}

const messages = {
    guest: 'Sign in with your BITS email to open this resource.',
    forbidden: 'Use a BITS student or alumni account to open this resource.',
    limited: 'Request limit reached. Please wait before trying again.',
    failed: 'We couldn’t load this resource. Please try again.',
}
type Access = 'pending' | keyof typeof messages | Record<string, unknown>

// Render the same guide for all guests. Mount the tool only after the API
// authorizes access, so its own requests cannot redirect a guest to /error.
export default function ResourcePage({
    path,
    children,
}: {
    path: string
    children: (props: Record<string, unknown>) => ReactNode
}) {
    const { guide, metaKey, endpoint = '/api/auth/check' } = resources[path]
    const { title, description } = getMetaConfig(metaKey ?? path.slice(1))
    const [access, setAccess] = useState<Access>('pending')

    useEffect(() => {
        if (access !== 'pending') return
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
    }, [endpoint, access])

    if (typeof access === 'object') return <>{children(access)}</>

    const retry = access === 'failed' || access === 'limited'
    return (
        <>
            <Meta title={title} description={description} />
            <Menu />
            <main className="mx-auto max-w-3xl px-5 py-10 text-white">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                    {title}
                </h1>
                <p className="mt-4 text-lg leading-relaxed">{description}</p>
                <p className="mt-4 leading-7 text-gray-100">{guide}</p>
                {path === '/courses/prereqs' && (
                    <Link href="/courses/prereqs/cascade" className="underline">
                        Explore the prerequisite cascade
                    </Link>
                )}
                <div className="my-8 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-black/25 p-5">
                    <p role="status" className="max-w-sm">
                        {messages[access === 'pending' ? 'guest' : access]}
                    </p>
                    <button
                        disabled={access === 'pending'}
                        className="btn btn-accent"
                        onClick={() => {
                            if (retry) setAccess('pending')
                            else signIn('google', { callbackUrl: path })
                        }}
                    >
                        {retry ? 'Try again' : 'Sign in with Google'}
                    </button>
                </div>
            </main>
        </>
    )
}
