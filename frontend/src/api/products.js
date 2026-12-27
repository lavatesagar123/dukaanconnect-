import axios from 'axios';
import { getAccessToken } from './auth';

function authHeaders() {
  return {
    Authorization: `Bearer ${getAccessToken()}`,
  };
}

export async function fetchCategories() {
  const response = await axios.get('/api/products/categories/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function createCategory(name) {
  const response = await axios.post(
    '/api/products/categories/',
    { name },
    { headers: authHeaders() }
  );
  return response.data;
}

export async function fetchProducts() {
  const response = await axios.get('/api/products/', {
    headers: authHeaders(),
  });
  return response.data;
}

export async function createProduct(formData) {
  const response = await axios.post('/api/products/', formData, {
    headers: authHeaders(),
  });
  return response.data;
}

export async function updateProduct(id, formData) {
  const response = await axios.patch(`/api/products/${id}/`, formData, {
    headers: authHeaders(),
  });
  return response.data;
}

export async function deleteProduct(id) {
  await axios.delete(`/api/products/${id}/`, {
    headers: authHeaders(),
  });
}

export async function searchProductImages(query, page = 1) {
  const response = await axios.get('/api/products/image-search/', {
    headers: authHeaders(),
    params: { q: query, page },
  });
  return response.data;
}
