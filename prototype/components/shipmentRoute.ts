// Own addresses for the two pages under the job list, so a refresh stays on them:
//   /shipment/<shipment-slug>              the jobs of one shipment
//   /shipment/<shipment-slug>/<job-number> one job's comparison table, e.g. /shipment/pl-without-invoice-no/SDM-0002

// Keeps letters and digits of any script (shipment names can be Thai).
export const toShipmentSlug = (name: string): string =>
  name.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

export const isShipmentPath = (pathname: string): boolean => /^\/shipment(\/|$)/.test(pathname);

export const buildShipmentPath = (shipmentName: string, jobNumber?: string): string =>
  `/shipment/${encodeURIComponent(toShipmentSlug(shipmentName))}${jobNumber ? `/${encodeURIComponent(jobNumber)}` : ''}`;

export const parseShipmentPath = (pathname: string): { slug: string; jobNumber: string | null } | null => {
  const found = pathname.replace(/\/+$/, '').match(/^\/shipment\/([^/]+)(?:\/([^/]+))?$/);
  if (!found) return null;
  try {
    return { slug: decodeURIComponent(found[1]), jobNumber: found[2] ? decodeURIComponent(found[2]) : null };
  } catch { return null; }   // a hand-typed address with a broken %xx
};

// The path comment pins use: the shipment pages are still "the job list screen" to them, so pins made
// before these addresses existed (stored as "/~job=...") keep showing and keep leading there.
export const appPath = (): string => {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return isShipmentPath(path) ? '/' : path;
};
