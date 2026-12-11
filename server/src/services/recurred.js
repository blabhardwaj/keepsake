export const isRecurred = ({ resolutions, lastSeenAt }) =>
  Boolean(resolutions?.length) && lastSeenAt > resolutions.at(-1).resolvedAt;

export const recurredExpr = {
  $and: [
    { $gt: [{ $size: { $ifNull: ['$resolutions', []] } }, 0] },
    { $gt: ['$lastSeenAt', { $last: '$resolutions.resolvedAt' }] },
  ],
};
