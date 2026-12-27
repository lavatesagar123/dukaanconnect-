import axios from 'axios';

const ACCESS_TOKEN_KEY = 'dc_access_token';
const REFRESH_TOKEN_KEY = 'dc_refresh_token';
const USER_ROLE_KEY = 'dc_user_role';

function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_ROLE_KEY);
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(USER_ROLE_KEY);
}

export function getAccessToken() {
  return (
    localStorage.getItem(ACCESS_TOKEN_KEY) ||
    sessionStorage.getItem(ACCESS_TOKEN_KEY) ||
    ''
  );
}

export function getUserRole() {
  return (
    localStorage.getItem(USER_ROLE_KEY) ||
    sessionStorage.getItem(USER_ROLE_KEY) ||
    ''
  );
}

export function logoutOwner() {
  clearTokens();
}

export async function loginOwner(identifier, password, rememberMe = false) {
  const response = await axios.post('/api/auth/login/', {
    identifier,
    password,
  });

  const data = response.data || {};
  clearTokens();

  const targetStorage = rememberMe ? localStorage : sessionStorage;
  if (data.access) {
    targetStorage.setItem(ACCESS_TOKEN_KEY, data.access);
  }
  if (data.refresh) {
    targetStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
  }
  if (data.user?.role) {
    targetStorage.setItem(USER_ROLE_KEY, data.user.role);
  }

  return data;
}

export async function registerOwner(formData) {
  const response = await axios.post('/api/auth/register/', formData);

  const data = response.data || {};
  clearTokens();

  if (data.access) {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, data.access);
  }
  if (data.refresh) {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
  }
  if (data.user?.role) {
    sessionStorage.setItem(USER_ROLE_KEY, data.user.role);
  }

  return data;
}

export async function getCurrentOwner() {
  const token = getAccessToken();
  const response = await axios.get('/api/auth/me/', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
}

export async function getDashboardSummary() {
  const token = getAccessToken();
  const response = await axios.get('/api/auth/dashboard/', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
}
