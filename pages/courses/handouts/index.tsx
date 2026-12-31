import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import CustomToastContainer from '@/components/ToastContainer'
import { getMetaConfig } from '@/config/meta'
import HandoutForm from '@/forms/HandoutForm'
import { HandoutFormData } from '@/types'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { toast } from 'react-toastify'

const HandoutsPerYear = dynamic(() => import('@/components/HandoutsPerYear'), {
    loading: () => (
        <div className="grid place-items-center">
            <p className="text-lg m-3">Loading...</p>
        </div>
    ),
})

export default function Handouts({
    handoutsMap,
}: {
    handoutsMap: { [key: string]: any[] }
}) {
    const router = useRouter()
    const [search, setSearch] = useState('')
    const [actualSearch, setActualSearch] = useState('')

    const [showUploadForm, setShowUploadForm] = useState(false)
    const [uploading, setUploading] = useState(false)

    const filterHandouts = () => {
        setActualSearch(search)
    }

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
                router.replace(router.asPath)
            } else {
                toast.error(responseData.message || 'Failed to upload handout')
            }
        } catch (error) {
            toast.error('Error uploading handout: ' + error)
        } finally {
            setUploading(false)
        }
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
                        />
                        <div className="flex flex-col md:flex-row gap-3 m-3 w-full max-w-xs">
                            <button
                                className="btn btn-outline flex-1"
                                onClick={filterHandouts}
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
                {Object.keys(handoutsMap)
                    .reverse()
                    .map((handoutMap: string) => (
                        <div key={handoutMap}>
                            <HandoutsPerYear
                                handouts={handoutsMap[handoutMap]}
                                semester={handoutMap}
                                searchWord={actualSearch}
                            />
                            <hr />
                        </div>
                    ))}
            </div>

            <CustomToastContainer containerId="courseHandouts" />
        </>
    )
}
