import HandoutsPerYear from '@/components/HandoutsPerYear'
import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import CustomToastContainer from '@/components/ToastContainer'
import { getMetaConfig } from '@/config/meta'
import { HandoutFormData, HandoutsMap } from '@/types'
import axiosInstance from '@/utils/axiosCache'
import { googleDriveService } from '@/utils/googleDrive'
import { filterHandouts } from '@/utils/handouts'
import { GetStaticProps } from 'next'
import dynamic from 'next/dynamic'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'

const HandoutForm = dynamic(() => import('@/forms/HandoutForm'), {
    loading: () => <p>Loading...</p>,
})
const pageSize = 100

export const getStaticProps: GetStaticProps = async () => {
    try {
        const handoutsFolderId = process.env.GOOGLE_DRIVE_HANDOUTS_FOLDER_ID
        if (!handoutsFolderId) {
            throw new Error(
                'GOOGLE_DRIVE_HANDOUTS_FOLDER_ID environment variable is not set'
            )
        }

        const handoutsMap =
            await googleDriveService.getHandouts(handoutsFolderId)
        return {
            props: { handoutsMap },
            revalidate: 24 * 60 * 60, // Regenerate list of handouts every 24 hours.
        }
    } catch (error) {
        console.error('Error fetching handouts:', error)
        return {
            props: {
                handoutsMap: {},
                error: 'Failed to fetch handouts from Google Drive',
            },
            revalidate: 300, // Try again in 5 minutes on error.
        }
    }
}

export default function Handouts({
    handoutsMap,
    error,
}: {
    handoutsMap: HandoutsMap
    error?: string
}) {
    const [handouts, setHandouts] = useState(handoutsMap)
    const [search, setSearch] = useState('')
    const [actualSearch, setActualSearch] = useState('')

    const [showUploadForm, setShowUploadForm] = useState(false)
    const [uploading, setUploading] = useState(false)

    const [limit, setLimit] = useState(pageSize)
    const { visible, total } = useMemo(
        () => filterHandouts(handouts, actualSearch, limit),
        [handouts, actualSearch, limit]
    )

    const applySearch = () => {
        setLimit(pageSize)
        setActualSearch(search)
    }

    useEffect(() => {
        axiosInstance.get('/api/auth/check').catch(() => {})
    }, [])

    const handleUpload = async (data: HandoutFormData, reset: () => void) => {
        setUploading(true)

        try {
            if (!data.file) {
                toast.error('Please select a file to upload')
                setUploading(false)
                return
            }

            const formData = new FormData()
            formData.append('course', data.course)
            formData.append('semester', data.semester)
            formData.append('file', data.file)

            const response = await fetch('/api/courses/handouts/add', {
                method: 'POST',
                body: formData,
            })

            const responseData = await response.json()

            if (!responseData.error) {
                toast.success('Handout uploaded successfully!')
                setShowUploadForm(false)
                reset()
                // The static listing may predate the upload until its next regeneration.
                const { semester, fileId, fileName } = responseData.data
                setHandouts(current => ({
                    ...current,
                    [semester]: [
                        { id: fileId, name: fileName },
                        ...(current[semester] ?? []),
                    ],
                }))
            } else {
                toast.error(responseData.message || 'Failed to upload handout')
            }
        } catch (error) {
            toast.error('Error uploading handout: ' + error)
        } finally {
            setUploading(false)
        }
    }

    if (error) {
        return (
            <div className="grid place-items-center min-h-screen">
                <div className="text-center">
                    <h1 className="text-2xl text-red-500 mb-4">
                        Error Loading Handouts
                    </h1>
                    <p className="text-gray-600">{error}</p>
                </div>
            </div>
        )
    }

    return (
        <>
            <Meta {...getMetaConfig('courses/handouts')} />

            {showUploadForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-black rounded-lg p-6 w-full max-w-md mx-4">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-2xl font-bold">
                                Upload Handout
                            </h2>
                            <button
                                type="button"
                                className="text-gray-400 hover:text-white text-2xl"
                                onClick={() => setShowUploadForm(false)}
                                disabled={uploading}
                            >
                                ×
                            </button>
                        </div>
                        <HandoutForm
                            onSubmit={handleUpload}
                            isLoading={uploading}
                        />
                    </div>
                </div>
            )}

            <div className="grid place-items-center">
                <div className="w-[70vw] place-items-center flex flex-col justify-between">
                    <h1 className="text-4xl pt-[50px] pb-[20px] px-[35px] text-primary">
                        Handouts.
                    </h1>
                    <Menu />
                    <>
                        <input
                            type="text"
                            placeholder="Search..."
                            className="input input-secondary w-full max-w-xs"
                            onChange={e => setSearch(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') applySearch()
                            }}
                        />
                        <div className="flex flex-col md:flex-row gap-3 m-3 w-full max-w-xs">
                            <button
                                className="btn btn-outline flex-1"
                                onClick={applySearch}
                            >
                                Filter Handouts
                            </button>
                            <button
                                className="btn btn-outline flex-1"
                                onClick={() => setShowUploadForm(true)}
                            >
                                Upload Handout
                            </button>
                        </div>
                    </>
                </div>
            </div>

            <div className="px-2 md:px-20">
                {Object.entries(visible).map(([semester, handouts]) => (
                    <div key={semester}>
                        <HandoutsPerYear
                            handouts={handouts}
                            semester={semester}
                        />
                        <hr />
                    </div>
                ))}
                {!total && (
                    <p className="text-center text-primary">
                        No handouts found.
                    </p>
                )}
                {total > limit && (
                    <div className="flex justify-center my-6">
                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() =>
                                setLimit(current => current + pageSize)
                            }
                        >
                            Show more handouts ({limit} of {total})
                        </button>
                    </div>
                )}
            </div>

            <CustomToastContainer containerId="courseHandouts" />
        </>
    )
}
