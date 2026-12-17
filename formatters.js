/**
 * Resolves a stored imageUrl (Data URL, blob URL, or relative path) for display.
 */
export function resolveAssetUrl(url) {
  if (!url) return '';
  if (
    url.startsWith('data:') ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('blob:')
  ) {
    return url;
  }
  return url.startsWith('/') ? url : `/${url}`;
}

/**
 * Formats an ISO date string into a readable date/time label.
 */
export function formatDateTime(value) {
  if (!value) return 'N/A';
  return new Date(value).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * Formats an ISO date string into a compact date label for charts.
 */
export function formatShortDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Returns Tailwind badge classes based on Hair Health Visual Score.
 */
export function getScoreTone(score) {
  if (score === null || score === undefined) {
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }
  if (score >= 75) {
    return 'bg-blue-50 text-blue-700 border-blue-200';
  }
  if (score >= 50) {
    return 'bg-purple-50 text-purple-700 border-purple-200';
  }
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

/**
 * Extracts a clean error message from an Error object.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}
