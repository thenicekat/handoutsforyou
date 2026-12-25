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
    const incrementScore = () => {
        axiosInstance
            .post(`${incrementEP}?id=${resource.id}`)
            .catch(error => console.error('Error incrementing score:', error))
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
                    <a
                        className="btn btn-sm btn-primary m-1"
                        href={resource.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={incrementScore}
                    >
                        View
                    </a>

                    <button
                        className="btn btn-sm btn-primary m-1"
                        onClick={() => {
                            incrementScore()
                            navigator.clipboard.writeText(resource.link)
                            toast.info('Link copied!')
                        }}
                    >
                        <DocumentDuplicateIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    )
}
