import axios from 'axios'

const axiosInstance = axios.create({ timeout: 10000 })

axiosInstance.interceptors.response.use(
    response => response,
    error => {
        const status = error?.response?.status
        if (status === 401 || status === 403) {
            if (typeof window !== 'undefined') {
                window.location.assign('/error?error=Unauthorized')
            }
        }
        if (status === 503) {
            if (typeof window !== 'undefined') {
                window.location.assign('/contribute')
            }
        }
        return Promise.reject(error)
    }
)

export { axiosInstance }
export default axiosInstance
