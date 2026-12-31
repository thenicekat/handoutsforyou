import { placementColumns } from '@/config/placementColumns'
import { placementYears } from '@/config/years_sems'
import type { PlacementCTC } from '@/types'
import { withUser } from '@/utils/auth'
import { PLACEMENT_CTCS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

const pageSize = 20
export default withUser('GET', async (req, res) => {
    const {
        year,
        q = '',
        page = '0',
        sort = 'Company',
        desc = 'false',
    } = req.query
    if (
        typeof year !== 'string' ||
        !placementYears.includes(year) ||
        typeof q !== 'string' ||
        q.length > 100 ||
        typeof page !== 'string' ||
        !/^\d{1,5}$/.test(page) ||
        typeof sort !== 'string' ||
        !Object.hasOwn(placementColumns, sort) ||
        (desc !== 'true' && desc !== 'false')
    ) {
        return res
            .status(422)
            .json({ message: 'Invalid search or page', error: true })
    }

    // Supabase caps each read. Sort across batches before slicing the result.
    const rows: PlacementCTC[] = []
    const query = q.trim().toLowerCase()
    const batchSize = 1000
    for (let offset = 0; ; offset += batchSize) {
        const { data, error } = await supabase
            .from(PLACEMENT_CTCS)
            .select(
                'company, campus, base, joining_bonus, relocation_bonus, variable_bonus, monetary_value_of_benefits, description'
            )
            .eq('academic_year', year)
            .order('company')
            .order('campus')
            .order('base')
            .range(offset, offset + batchSize - 1)
        if (error)
            return res
                .status(500)
                .json({ message: 'Unable to load placements', error: true })
        for (const row of data) {
            if (row.company.toLowerCase().includes(query)) rows.push(row)
        }
        if (data.length < batchSize) break
    }

    const value = placementColumns[sort]
    rows.sort((a, b) => {
        const left = value(a)
        const right = value(b)
        if (left === right) return 0
        if (left == null) return 1
        if (right == null) return -1
        const comparison =
            typeof left === 'number' && typeof right === 'number'
                ? left - right
                : String(left).localeCompare(String(right))
        return desc === 'true' ? -comparison : comparison
    })
    const start = Number(page) * pageSize
    return res.status(200).json({
        message: 'success',
        error: false,
        data: {
            rows: rows.slice(start, start + pageSize),
            pages: Math.ceil(rows.length / pageSize),
        },
    })
})
