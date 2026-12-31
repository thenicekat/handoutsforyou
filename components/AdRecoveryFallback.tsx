import { blocksAdImages } from '@/utils/adBlocking'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export default function AdRecoveryFallback() {
    const [blocked, setBlocked] = useState(false)

    useEffect(() => {
        // Measure a separate element. AdSense can collapse an unfilled slot.
        const probe = document.createElement('div')
        probe.className = 'ad-slot ad-unit ad-banner-container adsbox'
        probe.style.cssText = 'position:fixed;left:-100px;width:1px;height:1px'
        probe.setAttribute('aria-hidden', 'true')
        document.body.appendChild(probe)

        let active = true
        const timer = window.setTimeout(async () => {
            const style = getComputedStyle(probe)
            const hidden =
                !probe.isConnected ||
                style.display === 'none' ||
                style.visibility === 'hidden'
            probe.remove()
            if (!hidden && !(await blocksAdImages())) return
            if (!active || !navigator.onLine) return

            // Let Google's own recovery dialog take precedence when visible.
            if (document.querySelector('.fc-ab-root')?.getClientRects().length)
                return
            setBlocked(true)
        }, 750)

        return () => {
            active = false
            window.clearTimeout(timer)
            probe.remove()
        }
    }, [])

    return blocked ? createPortal(<RecoveryDialog />, document.body) : null
}

function RecoveryDialog() {
    const ref = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        const dialog = ref.current
        if (!dialog?.showModal) return
        const root = document.documentElement
        const overflow = root.style.overflow
        dialog.showModal()
        root.style.overflow = 'hidden'
        return () => {
            dialog.close()
            root.style.overflow = overflow
        }
    }, [])

    return (
        <dialog
            ref={ref}
            aria-labelledby="recovery-title"
            aria-describedby="recovery-description"
            onCancel={event => event.preventDefault()}
            className="m-0 h-full max-h-none w-full max-w-none bg-gradient-to-r from-[#16505d] to-[#208a9a] p-0 text-white"
        >
            <div className="grid min-h-full place-items-center p-5">
                <div className="w-full max-w-md rounded-2xl bg-zinc-900 p-7 shadow-xl">
                    <p className="mb-6 text-xl font-bold text-teal-300">h4u.</p>
                    <h1 id="recovery-title" className="text-2xl font-semibold">
                        Allow ads to keep h4u free
                    </h1>
                    <p id="recovery-description" className="my-4 text-zinc-300">
                        Ads help cover hosting costs. Pause your ad blocker for
                        this site, then reload to continue.
                    </p>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="btn btn-accent mt-2 w-full normal-case"
                    >
                        I’ve disabled it — Retry
                    </button>
                </div>
            </div>
        </dialog>
    )
}
