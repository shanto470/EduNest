import { CURRENCY } from './constants.js';

export const formatPrice = (price) => (price > 0 ? `${CURRENCY} ${price}` : 'Free');
export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
export const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
export const placeholderThumb = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="100%" height="100%" fill="#e0e7ff"/><text x="50%" y="50%" font-family="sans-serif" font-size="40" fill="#6366f1" text-anchor="middle" dominant-baseline="middle">EduNest</text></svg>'
);
