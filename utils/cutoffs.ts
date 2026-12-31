import { withUser } from './auth'
import { PS1_RESPONSES, PS2_RESPONSES } from './constants'
import { supabase } from './supabase'

const pageSize = 1000
const fields = 'id, id_number, name, station, cgpa, allotment_round, public'

export function listCutoffs(
    table: typeof PS1_RESPONSES | typeof PS2_RESPONSES
) {
    const columns =
        table === PS1_RESPONSES
            ? fields
            : `${fields}, stipend, offshoot, offshoot_total, offshoot_type`
    return withUser(
        'GET',
        async (req, res) => {
            const { year } = req.query
            if (typeof year !== 'string' || !year) {
                return res
                    .status(422)
                    .json({ message: 'Missing year', error: true, data: [] })
            }

            const rows = []
            for (let offset = 0; ; offset += pageSize) {
                const { data, error } = await supabase
                    .from(table)
                    .select(columns)
                    .eq('year_and_sem', year)
                    .order('created_at', { ascending: false })
                    .order('id', { ascending: false })
                    .range(offset, offset + pageSize - 1)
                    .overrideTypes<
                        {
                            public: boolean
                            id_number: string | null
                            name: string | null
                        }[],
                        { merge: false }
                    >()

                if (error) {
                    return res.status(500).json({
                        message: 'Unable to load cutoffs',
                        data: [],
                        error: true,
                    })
                }
                for (const row of data) {
                    if (!row.public) {
                        const id = row.id_number
                        row.id_number =
                            id?.length === 13
                                ? id.slice(0, 8) + 'XXXX' + id.slice(12)
                                : 'REDACTED'
                        row.name = 'REDACTED'
                    }
                    rows.push(row)
                }
                if (data.length < pageSize) break
            }
            res.status(200).json({
                message: 'success',
                data: rows,
                error: false,
            })
        },
        'bulk'
    )
}
