import axios from 'axios';
import { getAccessToken } from './auth';

function authHeaders() {
  return {
    Authorization: `Bearer ${getAccessToken()}`,
  };
}

export async function fetchShopSettings() {
  const response = await axios.get('/api/auth/settings/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function updateShopSettings(formData) {
  const response = await axios.patch('/api/auth/settings/', formData, {
    headers: authHeaders(),
  });
  return response.data;
}

export async function changeOwnerPassword(payload) {
  const response = await axios.post('/api/auth/change-password/', payload, {
    headers: authHeaders(),
  });
  return response.data;
}
