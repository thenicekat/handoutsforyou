import axiosInstance from '@/utils/axiosCache'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'

export function useYearData<T>(endpoint: string, initialYear: string) {
    const [year, setYear] = useState<string | null>(initialYear)
    const [data, setData] = useState<T[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        if (year === null) return
        const controller = new AbortController()
        const { signal } = controller
        setIsLoading(true)
        axiosInstance
            .get(endpoint, { params: { year }, signal })
            .then(response => {
                if (signal.aborted) return
                if (response.data.error) throw new Error(response.data.message)
                setData(response.data.data)
                setIsLoading(false)
            })
            .catch(error => {
                if (signal.aborted) return
                // A failed request must allow another attempt for the same year.
                setYear(null)
                setData([])
                setIsLoading(false)
                console.error('Failed to load year data', error)
                toast.error(`Failed to load data for ${year}`)
            })
        return () => controller.abort()
    }, [endpoint, year])

    return { data, isLoading, loadYear: setYear }
}

export function useHasCutoffs(type: 'ps1' | 'ps2') {
    const [hasResponses, setHasResponses] = useState(false)
    useEffect(() => {
        const controller = new AbortController()
        axiosInstance
            .get('/api/ps/cutoffs/my', {
                params: { type, summary: '1' },
                signal: controller.signal,
            })
            .then(({ data }) => setHasResponses(data.data.length > 0))
            .catch(error => {
                if (!controller.signal.aborted)
                    console.error('Failed to check user responses', error)
            })
        return () => controller.abort()
    }, [type])
    return hasResponses
}
