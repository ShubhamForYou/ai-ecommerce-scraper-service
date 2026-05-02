export type Platform = 'AMAZON' | 'FLIPKART' | 'MEESHO' | 'UNKNOWN';

export function detectPlatform(url: string): Platform {
  const normalizedUrl = url.toLowerCase();

  if (normalizedUrl.includes('amazon.')) return 'AMAZON';
  if (normalizedUrl.includes('flipkart.')) return 'FLIPKART';
  if (normalizedUrl.includes('meesho.')) return 'MEESHO';

  return 'UNKNOWN';
}