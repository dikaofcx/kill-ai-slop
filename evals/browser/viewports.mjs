export const DEFAULT_VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

export function parseViewports(value) {
  if (value === undefined || value === '') return DEFAULT_VIEWPORTS;
  if (typeof value !== 'string') throw new TypeError('viewport list must be a string');
  const entries = value.split(',').map((part) => part.trim());
  if (entries.some((part) => !part)) throw new TypeError('viewport list contains an empty entry');
  const viewports = entries.map((entry) => {
    const match = /^(\d{2,4})(?:[xX](\d{2,4}))?$/.exec(entry);
    if (!match) throw new TypeError(`invalid viewport "${entry}"; use WIDTH or WIDTHxHEIGHT`);
    const width = Number(match[1]);
    const height = Number(match[2] ?? 900);
    if (!Number.isInteger(width) || width < 240 || width > 7680) throw new TypeError(`viewport width must be from 240 to 7680: ${width}`);
    if (!Number.isInteger(height) || height < 320 || height > 4320) throw new TypeError(`viewport height must be from 320 to 4320: ${height}`);
    return { name: `custom-${width}x${height}`, width, height };
  });
  const keys = new Set(viewports.map(({ width, height }) => `${width}x${height}`));
  if (keys.size !== viewports.length) throw new TypeError('viewport list contains duplicates');
  return viewports;
}
