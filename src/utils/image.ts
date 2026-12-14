const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BASE_HOST = API_URL.replace(/\/api\/?$/, '');

export function getImageUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_HOST}${clean}`;
}
