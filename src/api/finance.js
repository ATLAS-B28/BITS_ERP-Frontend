import api from './axios';

export const financeApi = {
  getLedger: () =>
    api.get('/finance/ledger'),

  getLedgerByType: (type) =>
    api.get(`/finance/ledger/${type}`),

  getSummary: (month) =>
    api.get('/finance/summary', { params: month ? { month } : {} }),

  // budgets
  getBudgets: () =>
    api.get('/finance/budgets'),

  getBudgetsByModule: (module) =>
    api.get(`/finance/budgets/module/${module}`),

  getBudgetStatus: (module) =>
    api.get(`/finance/budgets/status/${module}`),

  getCategories: (module) =>
    api.get('/finance/categories', { params: module ? { module } : {} }),

  createBudget: (data) =>
    api.post('/finance/budgets', data),

  approveBudget: (id) =>
    api.patch(`/finance/budgets/${id}/approve`),

  closeBudget: (id) =>
    api.patch(`/finance/budgets/${id}/close`),

  adjustBudget: (id, data) =>
    api.patch(`/finance/budgets/${id}/adjust`, data),

  getAvailableBudgets: (module = 'PROCUREMENT') =>
    api.get('/finance/budgets/available', { params: { module } }),

  // projections
  calculateProjection: (basisMonths = 3) =>
    api.post(`/finance/projections/calculate?basisMonths=${basisMonths}`),

  getProjections: () =>
    api.get('/finance/projections'),

  updateActual: (id, amount) =>
    api.patch(`/finance/projections/${id}/actual?amount=${amount}`),
};