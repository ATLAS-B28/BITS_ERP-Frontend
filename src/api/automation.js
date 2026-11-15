import api from './axios';

export const automationApi = {
  getSettings: () =>
    api.get('/automation/settings'),

  updateSettings: (settings) =>
    api.put('/automation/settings', { settings }),
};

export const notificationApi = {
  getAll: () =>
    api.get('/notifications'),

  getUnread: () =>
    api.get('/notifications/unread'),

  getUnreadCount: () =>
    api.get('/notifications/unread-count'),

  markRead: (id) =>
    api.patch(`/notifications/${id}/read`),

  markAllRead: () =>
    api.patch('/notifications/read-all'),
};
