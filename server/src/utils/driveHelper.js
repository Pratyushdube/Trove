export function extractGoogleDriveId(url = '') {
  if (!url) return null;
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/,
  ];
  for (const regex of patterns) {
    const match = url.match(regex);
    if (match) return match[1];
  }
  return null;
}

export function buildDriveLinks(url = '') {
  const id = extractGoogleDriveId(url);
  if (!id) {
    return {
      isGoogleDrive: false,
      viewUrl: url,
      directDownloadUrl: url,
    };
  }
  return {
    isGoogleDrive: true,
    fileId: id,
    viewUrl: `https://drive.google.com/file/d/${id}/view`,
    directDownloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
  };
}
