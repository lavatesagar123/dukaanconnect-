import axios from 'axios';
import { getAccessToken } from './auth';

export async function fetchPaymentsSummary(paymentStatus = '') {
  const params = {};
  if (paymentStatus) {
    params.payment_status = paymentStatus;
  }
  const response = await axios.get('/api/orders/payments/', {
    headers: {
      Authorization: `Bearer ${getAccessToken()}`,
    },
    params,
  });
  return response.data;
}
