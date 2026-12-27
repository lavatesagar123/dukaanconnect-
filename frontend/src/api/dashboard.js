import axios from 'axios';
import { getAccessToken } from './auth';

function authHeaders() {
  return {
    Authorization: `Bearer ${getAccessToken()}`,
  };
}

export async function fetchDashboardSummary() {
  const response = await axios.get('/api/auth/dashboard/', {
    headers: authHeaders(),
  });
  return response.data;
}
