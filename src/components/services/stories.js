import api from './api';

// Home: o'zim + obuna bo'lganlarim (Instagram kabi)
export const getStories = () => api.get('/stories');

// Profil: shu foydalanuvchining faol hikoyalari
export const getUserStories = (userId) => api.get(`/stories/user/${userId}`);

export const createStory = (file, { caption = '', link = '', onProgress, signal } = {}) => {
  const formData = new FormData();
  formData.append('media', file);
  if (caption) formData.append('caption', caption);
  if (link) formData.append('link', link);
  return api.post('/stories', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    signal,
    timeout: 0, // katta video uzoq yuklanadi
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
};

export const viewStory = (id) => api.post(`/stories/${id}/view`).catch(() => {});

export const deleteStory = (id) => api.delete(`/stories/${id}`);
