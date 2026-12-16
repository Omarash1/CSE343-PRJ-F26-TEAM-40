// Small helpers to show numbers and dates the way Reddit does.

// 5 -> "5", 1234 -> "1.2k", 1500000 -> "1.5m"
export function formatCount(n) {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "m";
  if (abs >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}

// A date -> "just now", "5 min. ago", "3 hr. ago", "2 days ago", "4 mo. ago", "1 yr. ago"
export function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min. ago`;
  if (hours < 24) return `${hours} hr. ago`;
  if (days < 30) return days === 1 ? "1 day ago" : `${days} days ago`;
  if (months < 12) return `${months} mo. ago`;
  return `${years} yr. ago`;
}

// "https://www.bbc.com/news/123" -> "bbc.com"
export function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
