/**
 * Video URL Parser - Utility to detect and parse video URLs in text
 * Supports YouTube, Vimeo, and direct video links
 */

export interface VideoLink {
  url: string;
  platform: 'youtube' | 'vimeo' | 'direct';
  videoId: string;
  embedUrl: string;
  thumbnailUrl?: string;
}

/**
 * Parse video URL and extract platform-specific information
 */
export function parseVideoUrl(url: string): VideoLink | null {
  try {
    // YouTube
    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const youtubeMatch = url.match(youtubeRegex);
    if (youtubeMatch) {
      const videoId = youtubeMatch[1];
      return {
        url,
        platform: 'youtube',
        videoId,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
      };
    }

    // Vimeo
    const vimeoRegex = /vimeo\.com\/(\d+)/;
    const vimeoMatch = url.match(vimeoRegex);
    if (vimeoMatch) {
      const videoId = vimeoMatch[1];
      return {
        url,
        platform: 'vimeo',
        videoId,
        embedUrl: `https://player.vimeo.com/video/${videoId}`,
        thumbnailUrl: undefined // Vimeo requires API call for thumbnail
      };
    }

    // Direct video URL
    if (url.match(/\.(mp4|webm|ogg)$/i)) {
      return {
        url,
        platform: 'direct',
        videoId: url,
        embedUrl: url,
        thumbnailUrl: undefined
      };
    }

    return null;
  } catch (error) {
    console.error('Error parsing video URL:', error);
    return null;
  }
}

/**
 * Detect video URLs in text and convert to hyperlinks
 */
export function autolinkVideoUrls(text: string): string {
  const urlRegex = /(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|vimeo\.com\/)[^\s]+)/g;
  
  return text.replace(urlRegex, (match) => {
    const videoInfo = parseVideoUrl(match);
    if (videoInfo) {
      return `<a href="${match}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">${match}</a>`;
    }
    return match;
  });
}

/**
 * Extract all video URLs from text
 */
export function extractVideoUrls(text: string): VideoLink[] {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const matches = text.match(urlRegex) || [];
  
  return matches
    .map(url => parseVideoUrl(url))
    .filter((link): link is VideoLink => link !== null);
}

/**
 * Validate if a string is a valid video URL
 */
export function isValidVideoUrl(url: string): boolean {
  return parseVideoUrl(url) !== null;
}

/**
 * Get video thumbnail URL
 */
export function getVideoThumbnail(url: string): string | null {
  const videoInfo = parseVideoUrl(url);
  return videoInfo?.thumbnailUrl || null;
}


