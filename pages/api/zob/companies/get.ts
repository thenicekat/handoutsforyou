import { withUser } from '@/utils/auth'
import { SI_COMPANIES } from '@/utils/constants'
import { supabase } from '@/utils/supabase'

export default withUser(
    'GET',
    async (req, res) => {
        const { year } = req.query

        if (!year) {
            res.status(422).json({
                message: 'Missing required fields',
                error: true,
                data: [],
            })
        } else {
            const { data, error } = await supabase
                .from(SI_COMPANIES)
                .select(
                    'name, year, eligibility, cgpa_cutoff, roles, stipend, otherdetails'
                )
                .eq('year', year)

            if (error) {
                console.error(error)
                res.status(500).json({
                    message: error.message,
                    data: [],
                    error: true,
                })
                return
            } else {
                res.status(200).json({
                    message: 'success',
                    data: data,
                    error: false,
                })
                return
            }
        }
    },
    'bulk'
)
