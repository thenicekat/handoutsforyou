import type { Resource, ResourceByCategory } from '@/types'
import axiosInstance from '@/utils/axiosCache'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'

export function useResources(endpoint: string) {
    const [items, setItems] = useState<Resource[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [query, setQuery] = useState('')

    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        axiosInstance
            .get(endpoint, { signal })
            .then(({ data }) => {
                if (data.error) throw new Error(data.message)
                setItems(data.data)
            })
            .catch(() => {
                if (!signal.aborted) toast.error('Failed to fetch resources')
            })
            .finally(() => {
                if (!signal.aborted) setIsLoading(false)
            })
        return () => controller.abort()
    }, [endpoint])

    const resources = useMemo(() => {
        const result: ResourceByCategory = Object.create(null)
        const search = query.trim().toLowerCase()
        for (const item of items) {
            if (search && !item.name.toLowerCase().includes(search)) continue
            const group = (result[item.category] ??= [])
            group.push(item)
        }
        return result
    }, [items, query])

    return { resources, isLoading, setQuery }
}
