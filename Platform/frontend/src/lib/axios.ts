import axios from "axios";

const axiosInstance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    // Auth is bearer-token based (see the request interceptor), so the browser
    // does not need to send cookies. Leaving this true makes the browser require
    // `Access-Control-Allow-Credentials: true` on every CORS response, which
    // Laravel does not send while `supports_credentials` is false.
    withCredentials: false,
    headers: {
        "Content-Type":"application/json",
        "Accept":"application/json"
    }
});

// request interceptor
axiosInstance.interceptors.request.use(
    (config)=>{
        const token = localStorage.getItem('auth_token');

        if(token){
            config.headers.Authorization=`Bearer ${token}`;
        }
        return config;
    },
    (error)=>{
        return Promise.reject(error);
    }
);

export default axiosInstance