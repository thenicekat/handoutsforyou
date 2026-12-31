import { placementYears } from '@/config/years_sems'
import { PlacementCTC } from '@/types'
import { withUser } from '@/utils/auth'
import { PLACEMENT_CTCS } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

const pageSize = 20
const orderBy: Record<
    string,
    (row: Omit<PlacementCTC, 'academic_year'>) => string | number
> = {
    Company: row => row.company,
    Campus: row => row.campus,
    Base: row => row.base,
    'Joining Bonus': row => row.joining_bonus,
    'Relocation Bonus': row => row.relocation_bonus,
    'Variable Bonus': row => row.variable_bonus,
    Other: row => row.monetary_value_of_benefits,
    'Total CTC': row =>
        row.base +
        row.joining_bonus +
        row.relocation_bonus +
        row.variable_bonus +
        row.monetary_value_of_benefits,
}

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
        !Object.hasOwn(orderBy, sort) ||
        (desc !== 'true' && desc !== 'false')
    ) {
        return res
            .status(422)
            .json({ message: 'Invalid search or page', error: true })
    }

    const { data, error } = await supabase
        .from(PLACEMENT_CTCS)
        .select(
            'company, campus, base, joining_bonus, relocation_bonus, variable_bonus, monetary_value_of_benefits, description'
        )
        .order('company')
        .eq('academic_year', year)
    if (error)
        return res
            .status(500)
            .json({ message: 'Unable to load placements', error: true })

    // Sort the full selection (including the computed total) before slicing.
    const query = q.trim().toLowerCase()
    const rows = data.filter(row => row.company.toLowerCase().includes(query))
    const value = orderBy[sort]
    rows.sort((a, b) => {
        const left = value(a)
        const right = value(b)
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
