import api from './api';
import { coalesce } from './coalesce';

export const getConversations = () => api.get('/chat/conversations');
export const getMessages = (userId) => api.get(`/chat/messages/${userId}`);
export const sendMessage = (data) => api.post('/chat/send', data);

export const sendMedia = (userId, file, { onProgress, signal } = {}) => {
  const formData = new FormData();
  formData.append('media', file);
  return api.post(`/chat/media/${userId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    signal,
    // Katta video uzoq yuklanadi — umumiy timeout uni uzib qo'ymasin
    timeout: 0,
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress((e.loaded / e.total) * 100);
    },
  });
};

export const sendVoice = (userId, blob, duration) => {
  const formData = new FormData();
  const ext = /mp4|m4a|aac/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
  formData.append('media', blob, `voice.${ext}`);
  formData.append('duration', String(Math.round(duration || 0)));
  return api.post(`/chat/media/${userId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

export const reactMessage = (messageId, emoji) => api.post(`/chat/messages/${messageId}/react`, { emoji });
export const forwardMessage = (messageId, toUserId) => api.post(`/chat/messages/${messageId}/forward`, { toUserId });

export const markAsRead = (messageId) => api.put(`/chat/messages/${messageId}/read`);
export const replyMessage = (messageId, text) => api.post(`/chat/messages/${messageId}/reply`, { text });
export const getUnreadCount = coalesce(() => api.get('/chat/unread-count'));
export const editMessage = (messageId, text) => api.put(`/chat/messages/${messageId}`, { message: text });
export const deleteMessage = (messageId) => api.delete(`/chat/messages/${messageId}`);

// 🔥 YANGI: shu odamdan kelgan hamma xabarni bir so'rovda o'qildi qilish
export const markChatRead = (userId) => api.put(`/chat/read/${userId}`);
// Suhbatni butunlay o'chirish (ikkala tomonda)
export const deleteConversation = (userId) => api.delete(`/chat/conversations/${userId}`);

// 🔥 YANGI: MongoDB'dagi o'z ID'im (xabarlar "men yozdim / u yozdi" ajratishi uchun)
export const getChatMe = () => api.get('/chat/me');