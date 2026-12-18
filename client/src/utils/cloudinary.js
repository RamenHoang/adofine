// Request a resized, auto-format/quality version of a Cloudinary image.
// Originals are often several thousand px wide; grid thumbnails don't need that.
export const cloudinaryThumb = (url, width = 800) => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  // Skip if a transformation is already present right after /upload/
  if (/\/upload\/[a-z]{1,3}_[^/]+\//.test(url)) return url;
  return url.replace('/upload/', `/upload/c_limit,w_${width},f_auto,q_auto/`);
};
