import { get } from './api';
import {
  cityName,
  areaName,
  facilityList,
  hostelPlace,
  hostelTypeLabel,
  getCollegeImage,
  imageUrl,
  inr,
  rentFrom,
  humanise,
} from './format';
import type { Hostel, Institute, College } from './types';
export const kinds = ['hostels', 'institutes', 'colleges'] as const;
export type Kind = (typeof kinds)[number];
export type Listing = {
  id: string;
  name: string;
  to: string;
  kind: Kind;
  place: string;
  type: string;
  categories?: string[];
  photo?: string | null;
  verified: boolean;
  details: string[];
  amenities: string[];
  locations: string[];
  terms: string;
  year?: number;
  rent?: number | null;
  beds?: number;
  food?: boolean;
  km?: number;
  mode?: string;
  offer?: string;
};
const strings = (a: unknown[]) => [
  ...new Set(a.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim())),
];
function array<T>(a?: T[]): T[] {
  return Array.isArray(a) ? a.filter(Boolean) : [];
}
function listing(
  kind: Kind,
  record: Hostel &
    Institute &
    College & {
      verificationStatus?: string;
      offers?: { title: string; validFrom?: string; validTill: string; isActive: boolean }[];
    },
): Listing {
  const r = record;
  const item = {
    kind,
    id: r._id,
    name: r.name.trim(),
    to: '/' + kind + '/' + encodeURIComponent(kind === 'hostels' ? r.slug : r._id),
    verified: r.verificationStatus === 'verified',
    year: r.establishedYear,
  };
  if (kind === 'hostels') {
    const rooms = array(r.rooms),
      rent = rentFrom({ ...r, rooms });
    const beds = rooms
      .filter(
        (x) =>
          x.is_available !== false &&
          Number.isInteger(x.available_beds_count) &&
          Number(x.available_beds_count) > 0,
      )
      .reduce((n, x) => n + Number(x.available_beds_count), 0);
    const distances = array(r.nearby_distances?.institutes)
      .map((d) => d.distance_km ?? (d.unit === 'km' ? d.distance : undefined))
      .filter((n): n is number => typeof n === 'number' && n >= 0);
    const offer = array(r.offers).find(
      (o) =>
        o.isActive &&
        o.title &&
        (!o.validFrom || Date.parse(o.validFrom) <= Date.now()) &&
        Date.parse(o.validTill) > Date.now(),
    );
    return {
      ...item,
      place: hostelPlace(r),
      locations: strings([r.address?.city, r.address?.area, r.address?.subarea]),
      type: hostelTypeLabel(r.hostel_type),
      photo: array(r.photos).map(imageUrl).find(Boolean),
      details: strings(rooms.map((x) => x.room_type)).map(humanise),
      amenities: strings([
        ...array(r.in_room_amenities),
        ...array(r.common_amenities),
        ...array(r.building_amenities),
        ...array(r.utilities),
      ]).map(humanise),
      rent,
      terms: rent ? 'From ' + inr.format(rent) + ' / month' : 'Ask for rent',
      beds: r.is_open === false ? undefined : beds || undefined,
      food: array(r.meal_plans).length > 0,
      km: distances.length ? Math.min(...distances) : undefined,
      offer: offer?.title,
    };
  }
  if (kind === 'institutes') {
    const locations = strings([
      areaName(r),
      cityName(r),
      ...[r.location?.area, r.location?.city].filter(
        (x) => typeof x === 'string' && !/^[a-f0-9]{24}$/i.test(x),
      ),
    ]);
    const fees = array(r.courseFees);
    const mode = r.academicInfo?.onlineClasses;
    return {
      ...item,
      place: locations.join(', ') || r.location?.fullAddress || '',
      locations,
      categories: strings(array(r.categories)),
      type: r.category || array(r.instituteTypes)[0] || 'Institute',
      photo: [r.coverImage, ...array(r.galleryImages), r.logo].map(imageUrl).find(Boolean),
      details: strings([
        ...fees.map((x) => x.courseName),
        ...array(r.categories),
        ...array(r.subcategories),
        ...array(r.courseCategories),
      ]),
      amenities: facilityList(r),
      mode: mode === true ? 'Online' : mode === false ? 'Offline' : undefined,
      terms:
        strings(fees.map((x) => x.mode)).join(' · ') ||
        (r.establishedYear ? 'Est. ' + r.establishedYear : ''),
    };
  }
  const address =
    typeof r.contact?.address === 'string' ? r.contact.address.replace(/^Full Address:\s*/i, '') : '';
  return {
    ...item,
    place: address,
    locations: [],
    type: r.ownershipType || r.collegeType || 'College',
    photo: getCollegeImage(r),
    details: strings([
      ...array(r.ownerCourses).map((x) => x.name),
      ...array(r.coursesOffered).map((x) => (typeof x.course === 'object' ? x.course?.courseName : null)),
    ]),
    amenities: strings([...array(r.approvedBy), ...array(r.accreditation)]),
    terms: r.affiliationType || r.shortName || '',
  };
}
type Row = Parameters<typeof listing>[1] & { isApproved?: boolean; isActive?: boolean; status?: string };
export async function catalogue(kind: Kind, signal: AbortSignal, preview = false) {
  let total = 0;
  const items = new Map<string, Listing>();
  for (let page = 1; ; page++) {
    const path = kind === 'hostels' ? '/public/hostels' : kind === 'institutes' ? '/institutes' : '/collegeS';
    const response = await get<
      | Row[]
      | {
          data?: Row[];
          hostels?: Row[];
          pagination?: { total_pages?: number; pages?: number; total_results?: number; total?: number };
        }
    >(path + (kind === 'colleges' ? '' : '?limit=' + (preview ? 8 : 100) + '&page=' + page), signal);
    const rows = Array.isArray(response) ? response : (response.data ?? response.hostels);
    if (!Array.isArray(rows)) throw new Error('The directory returned an unexpected format.');
    const previous = items.size;
    for (const row of rows) {
      if (
        !row?._id ||
        typeof row.name !== 'string' ||
        !row.name.trim() ||
        row.isActive === false ||
        row.isApproved === false ||
        (kind === 'hostels' && (!row.slug || row.status !== 'approved'))
      )
        continue;
      try {
        items.set(row._id, listing(kind, row));
      } catch (err) {
        console.warn('Skipped an invalid listing', err instanceof Error ? err.name : 'Invalid data');
      }
    }
    if (rows.length && items.size === previous)
      throw new Error('No usable listings were returned for this page.');
    total = Array.isArray(response)
      ? items.size
      : (response.pagination?.total_results ?? response.pagination?.total ?? items.size);
    if (
      preview ||
      Array.isArray(response) ||
      page >= Number(response.pagination?.total_pages ?? response.pagination?.pages ?? 1) ||
      !rows.length
    )
      break;
  }
  return { rows: Array.from(items.values()), total };
}
export const searchText = (r: Listing) =>
  [r.name, r.place, r.type, r.terms, ...r.details, ...r.locations, ...r.amenities].join(' ').toLowerCase();
export const locations = (items: Listing[]) =>
  [...new Set(items.flatMap((i) => i.locations))].sort(
    (a, b) =>
      items.filter((i) => i.locations.includes(b)).length -
      items.filter((i) => i.locations.includes(a)).length,
  );
