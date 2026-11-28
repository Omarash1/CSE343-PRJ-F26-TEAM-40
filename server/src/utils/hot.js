// Reddit's "hot" formula. Shared with Member 3: call it again after every vote.
// - log10: the first 10 votes count as much as the next 90
// - seconds / 45000: every 12.5 hours a newer post gets +1 (= 10x more votes)
// - uses the creation time, not "now", so the value only changes when the score changes
//   -> we can store it in the post and put an index on it
function hotScore(score, createdAt) {
  const order = Math.log10(Math.max(Math.abs(score), 1));
  const sign = score > 0 ? 1 : score < 0 ? -1 : 0;
  const seconds = new Date(createdAt).getTime() / 1000 - 1134028003; // Reddit's start date
  return Number((sign * order + seconds / 45000).toFixed(7));
}

module.exports = { hotScore };