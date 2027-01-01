import { Resource } from '@/types'
import { axiosInstance } from '@/utils/axiosCache'
import {
    CursorArrowRippleIcon,
    DocumentDuplicateIcon,
} from '@heroicons/react/24/solid'
import { toast } from 'react-toastify'

type Props = {
    resource: Resource
    incrementEP: string
}

export default function CardWithScore({ resource, incrementEP }: Props) {
    async function openResource(action: 'view' | 'copy') {
        try {
            const { data } = await axiosInstance.post(
                `${incrementEP}?id=${resource.id}`
            )
            const link = data.data[0].link
            if (action === 'view') {
                window.open(link, '_blank', 'noopener,noreferrer')
                return
            }
            await navigator.clipboard.writeText(link)
            toast.info('Link copied!')
        } catch {
            toast.error(
                'Unable to open or copy this resource. Please try again later.'
            )
        }
    }

    return (
        <div
            className="card w-72 h-96 bg-base-100 text-base-content m-2"
            key={resource.name}
        >
            <div className="card-body">
                <h2 className="text-sm font-bold uppercase">
                    {resource.created_by}
                </h2>
                <h2 className="text-md font-bold uppercase flex">
                    {resource.score} Clicks{' '}
                    <CursorArrowRippleIcon className="w-4 h-4 m-1" />
                </h2>
                <p className="text-lg">{resource.name.toUpperCase()}</p>

                <div className="flex">
                    <button
                        className="btn btn-sm btn-primary m-1"
                        onClick={() => openResource('view')}
                    >
                        View
                    </button>

                    <button
                        className="btn btn-sm btn-primary m-1"
                        aria-label="Copy link"
                        onClick={() => openResource('copy')}
                    >
                        <DocumentDuplicateIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    )
}
