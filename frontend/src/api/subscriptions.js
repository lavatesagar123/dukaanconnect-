import axios from 'axios';
import { getAccessToken } from './auth';

function authHeaders() {
  return {
    Authorization: `Bearer ${getAccessToken()}`,
  };
}

export async function fetchPublicSubscriptionPlans() {
  const response = await axios.get('/api/platform-admin/subscriptions/public/');
  return response.data;
}

export async function fetchMySubscription() {
  const response = await axios.get('/api/platform-admin/my-subscription/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function requestSubscriptionChange(payload) {
  const response = await axios.post(
    '/api/platform-admin/my-subscription/change/',
    payload,
    { headers: authHeaders() }
  );
  return response.data;
}

export async function fetchPlatformSettings() {
  const response = await axios.get('/api/platform-admin/platform-settings/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function updatePlatformSettings(payload) {
  const response = await axios.patch(
    '/api/platform-admin/platform-settings/',
    payload,
    { headers: authHeaders() }
  );
  return response.data;
}

export async function fetchAdminShopSubscriptions() {
  const response = await axios.get('/api/platform-admin/shop-subscriptions/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function updateAdminShopSubscription(shopId, payload) {
  const response = await axios.patch(
    `/api/platform-admin/shop-subscriptions/${shopId}/`,
    payload,
    { headers: authHeaders() }
  );
  return response.data;
}
