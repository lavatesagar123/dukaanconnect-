import axios from 'axios';

const CART_TOKEN_PREFIX = 'dc_cart_token_';

function generateCartToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cart_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function getCartToken(shopSlug) {
  const key = `${CART_TOKEN_PREFIX}${shopSlug}`;
  try {
    let token = window.localStorage.getItem(key);
    if (!token) {
      token = generateCartToken();
      window.localStorage.setItem(key, token);
    }
    return token;
  } catch {
    return generateCartToken();
  }
}

export async function fetchCart(shopSlug) {
  const cartToken = getCartToken(shopSlug);
  const response = await axios.get(`/api/orders/public/${shopSlug}/cart/`, {
    params: { cart_token: cartToken },
  });
  return response.data;
}

export async function addCartItem(shopSlug, productId, quantity = 1) {
  const cartToken = getCartToken(shopSlug);
  const response = await axios.post(
    `/api/orders/public/${shopSlug}/cart/items/`,
    {
      cart_token: cartToken,
      product_id: productId,
      quantity,
    }
  );
  return response.data;
}

export async function updateCartItemQuantity(shopSlug, itemId, quantity) {
  const cartToken = getCartToken(shopSlug);
  const response = await axios.patch(
    `/api/orders/public/${shopSlug}/cart/items/${itemId}/`,
    {
      cart_token: cartToken,
      quantity,
    }
  );
  return response.data;
}

export async function removeCartItem(shopSlug, itemId) {
  const cartToken = getCartToken(shopSlug);
  const response = await axios.delete(
    `/api/orders/public/${shopSlug}/cart/items/${itemId}/`,
    {
      params: { cart_token: cartToken },
    }
  );
  return response.data;
}

export async function submitCheckout(shopSlug, payload) {
  const cartToken = getCartToken(shopSlug);
  const response = await axios.post(
    `/api/orders/public/${shopSlug}/checkout/`,
    {
      ...payload,
      cart_token: cartToken,
    }
  );
  return response.data;
}
