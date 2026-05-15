import axios from 'axios';

const API_BASE_URL = '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

export const samplesAPI = {
  upload: (character, file) => {
    const formData = new FormData();
    formData.append('character', character);
    formData.append('file', file);
    return api.post('/samples/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getAll: () => api.get('/samples'),
  delete: (id) => api.delete(`/samples/${id}`),
};

export const modelsAPI = {
  train: () => api.post('/models/train'),
  getAll: () => api.get('/models'),
  get: (id) => api.get(`/models/${id}`),
};

export const generationAPI = {
  generate: (text, styleParams) => api.post('/generation/generate', { text, style_params: styleParams }),
  getTask: (id) => api.get(`/generation/tasks/${id}`),
  download: (id) => `${API_BASE_URL}/generation/download/${id}`,
};

export default api;