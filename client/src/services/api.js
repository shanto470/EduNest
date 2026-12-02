import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });

// Free Render servers sleep. If a request takes longer than 4 seconds, tell the UI to show a
// friendly "waking up" banner. It disappears when all requests finish.
let pending = 0;
let wakeTimer = null;
const setWaking = (on) => window.dispatchEvent(new CustomEvent('server:waking', { detail: on }));

// Attach the JWT and start the slow-request timer.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('edunest_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  pending += 1;
  if (!wakeTimer) wakeTimer = setTimeout(() => setWaking(true), 4000);
  return config;
});

const finish = () => {
  pending = Math.max(0, pending - 1);
  if (pending === 0) {
    clearTimeout(wakeTimer);
    wakeTimer = null;
    setWaking(false);
  }
};
api.interceptors.response.use(
  (res) => { finish(); return res; },
  (err) => { finish(); return Promise.reject(err); }
);

// Helpers. `get` returns the `data` field; the others return the whole { success, data, message }.
export const get = (url, config) => api.get(url, config).then((r) => r.data.data);
export const post = (url, body) => api.post(url, body).then((r) => r.data);
export const put = (url, body) => api.put(url, body).then((r) => r.data);
export const patch = (url, body) => api.patch(url, body).then((r) => r.data);
export const del = (url) => api.delete(url).then((r) => r.data);

// Turns any error into a message a student can understand.
export const errMsg = (err) =>
  err.response?.data?.message ||
  (err.code === 'ERR_NETWORK' ? 'Cannot reach the server. Check your internet or try again in a minute.' : err.message) ||
  'Something went wrong.';

export default api;
