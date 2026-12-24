import defaultConfig from '../../public/gifts.json';

export async function loadGiftConfig() {
  try {
    const res = await fetch('./gifts.json', { cache: 'no-cache' });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.gifts) && data.gifts.length > 0) {
        return data;
      }
    }
  } catch {
    // Fallback to bundled config
  }
  return defaultConfig;
}
