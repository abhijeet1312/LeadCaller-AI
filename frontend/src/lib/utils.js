export function formatPrice(price) {
  if (!price) return '—';
  if (price >= 10000000) return `₹${(price / 10000000).toFixed(1)} Cr`;
  if (price >= 100000) return `₹${(price / 100000).toFixed(1)} L`;
  return `₹${price.toLocaleString('en-IN')}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

export function formatTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit'
  });
}

export function formatDuration(seconds) {
  if (!seconds) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const STATUS_CONFIG = {
  new: { label: 'New', color: 'bg-blue-500/20 text-blue-400', dot: 'bg-blue-400' },
  calling: { label: 'Calling', color: 'bg-purple-500/20 text-purple-400', dot: 'bg-purple-400 animate-pulse' },
  hot: { label: 'Hot', color: 'bg-hot/20 text-hot', dot: 'bg-hot' },
  warm: { label: 'Warm', color: 'bg-warm/20 text-warm', dot: 'bg-warm' },
  cold: { label: 'Cold', color: 'bg-cold/20 text-cold', dot: 'bg-cold' },
  converted: { label: 'Converted', color: 'bg-success/20 text-success', dot: 'bg-success' },
  lost: { label: 'Lost', color: 'bg-danger/20 text-danger', dot: 'bg-danger' },
};

export const SOURCE_CONFIG = {
  '99acres': { label: '99acres', color: 'text-red-400' },
  magicbricks: { label: 'MagicBricks', color: 'text-orange-400' },
  housing: { label: 'Housing.com', color: 'text-yellow-400' },
  manual: { label: 'Manual', color: 'text-gray-400' },
  website: { label: 'Website', color: 'text-blue-400' },
  referral: { label: 'Referral', color: 'text-green-400' },
};
