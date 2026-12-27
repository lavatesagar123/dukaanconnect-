import axios from 'axios';
import { getAccessToken, logoutOwner } from './auth';

export function getAdminToken() {
  return getAccessToken();
}

export function clearAdminTokens() {
  logoutOwner();
}

function adminHeaders() {
  return {
    Authorization: `Bearer ${getAccessToken()}`,
  };
}

export async function fetchAdminMe() {
  const response = await axios.get('/api/platform-admin/auth/me/', {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function fetchAdminDashboard() {
  const response = await axios.get('/api/platform-admin/dashboard/', {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function fetchAdminShops(params = {}) {
  const response = await axios.get('/api/platform-admin/shops/', {
    headers: adminHeaders(),
    params,
  });
  return response.data;
}

export async function updateAdminShop(id, payload) {
  const response = await axios.patch(`/api/platform-admin/shops/${id}/`, payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function fetchAdminOwners(params = {}) {
  const response = await axios.get('/api/platform-admin/owners/', {
    headers: adminHeaders(),
    params,
  });
  return response.data;
}

export async function updateAdminOwner(id, payload) {
  const response = await axios.patch(`/api/platform-admin/owners/${id}/`, payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function fetchAdminCategories() {
  const response = await axios.get('/api/platform-admin/categories/', {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function createAdminCategory(payload) {
  const response = await axios.post('/api/platform-admin/categories/', payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function updateAdminCategory(id, payload) {
  const response = await axios.patch(`/api/platform-admin/categories/${id}/`, payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function fetchAdminPlans() {
  const response = await axios.get('/api/platform-admin/subscriptions/', {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function createAdminPlan(payload) {
  const response = await axios.post('/api/platform-admin/subscriptions/', payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function updateAdminPlan(id, payload) {
  const response = await axios.patch(`/api/platform-admin/subscriptions/${id}/`, payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function fetchAdminSettings() {
  const response = await axios.get('/api/platform-admin/settings/', {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function updateAdminSettings(payload) {
  const response = await axios.patch('/api/platform-admin/settings/', payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function changeAdminPassword(payload) {
  const response = await axios.post(
    '/api/platform-admin/settings/change-password/',
    payload,
    { headers: adminHeaders() }
  );
  return response.data;
}

export async function fetchAdminAuditLogs() {
  const response = await axios.get('/api/platform-admin/audit-logs/', {
    headers: adminHeaders(),
  });
  return response.data;
}
