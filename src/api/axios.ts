import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000/api/v1',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => Promise.reject(error));

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export const getStaticUrl = (path: string | null) => {
    if (!path) return '';
    if (path.startsWith('http')) {
        // HTTPS saytda HTTP rasm yuklashni oldini olish (Mixed Content fix)
        if (window.location.protocol === 'https:' && path.startsWith('http:')) {
            return path.replace('http:', 'https:');
        }
        return path;
    }
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    // Backend baseURL'dan domain qismini ajratib olamiz
    const baseUrl = api.defaults.baseURL || 'http://localhost:8000/api/v1';
    const domain = baseUrl.split('/api/v1')[0];
    return `${domain}${cleanPath}`;
};

export default api;