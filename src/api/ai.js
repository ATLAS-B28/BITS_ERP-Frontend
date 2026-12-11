import axios from 'axios';

const aiApi = axios.create({
  baseURL: '/ai',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

export const forecastApi = {
  getRevenueForecast: (periods = 30) =>
    aiApi.get(`/forecast/revenue?periods=${periods}`),

  getRevenueForecastEnhanced: (periods = 30) =>
    aiApi.get(`/forecast/revenue-enhanced?periods=${periods}`),

  getDemandForecast: (product = null, periods = 30) =>
    aiApi.get(`/forecast/demand?periods=${periods}${
      product ? `&product=${product}` : ''
    }`),

  getDemandForecastEnhanced: (product = null, periods = 30) =>
    aiApi.get(`/forecast/demand-enhanced?periods=${periods}${
      product ? `&product=${product}` : ''
    }`),

  getInventoryAnalytics: () =>
    aiApi.get('/forecast/inventory-analytics'),

  getInventoryProjection: () =>
    aiApi.get('/forecast/inventory-projection'),

  getBudgetBurn: () => aiApi.get('/forecast/budget-burn'),
getStockCover: (leadTime = 7) => aiApi.get(`/forecast/stock-cover?lead_time=${leadTime}`),
};

export const chatApi = {
  sendMessage: (messages) =>
    aiApi.post('/chat/', { messages }),

  getSuggestions: () =>
    aiApi.get('/chat/suggestions'),
};