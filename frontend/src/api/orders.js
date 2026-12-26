import axios from 'axios';
import { getAccessToken } from './auth';

function authHeaders() {
  return {
    Authorization: `Bearer ${getAccessToken()}`,
  };
}

export async function fetchOrders(statusFilter = '') {
  const params = {};
  if (statusFilter) {
    params.status = statusFilter;
  }
  const response = await axios.get('/api/orders/', {
    headers: authHeaders(),
    params,
  });
  return response.data;
}

export async function updateOrderStatus(id, payload) {
  const response = await axios.patch(`/api/orders/${id}/`, payload, {
    headers: authHeaders(),
  });
  return response.data;
}
