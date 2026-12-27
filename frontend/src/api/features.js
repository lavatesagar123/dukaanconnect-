import axios from 'axios';
import { getAccessToken } from './auth';

function authHeaders() {
  return {
    Authorization: `Bearer ${getAccessToken()}`,
  };
}

export async function createFeatureRequest(payload) {
  const response = await axios.post('/api/features/', payload, {
    headers: authHeaders(),
  });
  return response.data;
}

export async function fetchMyFeatureRequests() {
  const response = await axios.get('/api/features/mine/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function fetchCommunityFeatures(params = {}) {
  const response = await axios.get('/api/features/community/', {
    headers: authHeaders(),
    params,
  });
  return response.data;
}

export async function upvoteFeature(id) {
  const response = await axios.post(
    `/api/features/${id}/vote/`,
    {},
    { headers: authHeaders() }
  );
  return response.data;
}

export async function removeFeatureVote(id) {
  const response = await axios.delete(`/api/features/${id}/vote/`, {
    headers: authHeaders(),
  });
  return response.data;
}

export async function fetchAdminFeatures(params = {}) {
  const response = await axios.get('/api/features/admin/', {
    headers: authHeaders(),
    params,
  });
  return response.data;
}

export async function updateAdminFeature(id, payload) {
  const response = await axios.patch(`/api/features/admin/${id}/`, payload, {
    headers: authHeaders(),
  });
  return response.data;
}
