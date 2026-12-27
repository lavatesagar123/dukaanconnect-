import axios from 'axios';
import { getAccessToken } from './auth';

function authHeaders() {
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchMyStore() {
  const response = await axios.get('/api/shops/my-store/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function updateMyStore(formData) {
  const response = await axios.patch('/api/shops/my-store/', formData, {
    headers: authHeaders(),
  });
  return response.data;
}

export async function fetchPublicStore(slug, isPreview = false) {
  const params = isPreview ? { preview: '1' } : {};
  const response = await axios.get(`/api/shops/public/${slug}/`, {
    headers: authHeaders(),
    params,
  });
  return response.data;
}
