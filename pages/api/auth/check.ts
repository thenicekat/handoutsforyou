import { withUser } from '@/utils/auth'

export default withUser(
    'GET',
    async (req, res) => {
        return res.status(200).json({
            error: false,
            message: 'User authenticated',
            data: null,
        })
    },
    null
)
