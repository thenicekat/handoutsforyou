import type { PlacementCTC } from '@/types'

// Use the same values for server-side sorting, the table and mobile cards.
export const placementColumns: Record<
    string,
    (row: PlacementCTC) => string | number | null
> = {
    Company: row => row.company,
    Campus: row => row.campus,
    Base: row => row.base,
    'Joining Bonus': row => row.joining_bonus,
    'Relocation Bonus': row => row.relocation_bonus,
    'Variable Bonus': row => row.variable_bonus,
    Other: row => row.monetary_value_of_benefits,
    'Total CTC': row =>
        (row.base ?? 0) +
        (row.joining_bonus ?? 0) +
        (row.relocation_bonus ?? 0) +
        (row.variable_bonus ?? 0) +
        (row.monetary_value_of_benefits ?? 0),
}
