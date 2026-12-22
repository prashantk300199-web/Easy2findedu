import { guidanceBase, serviceBase } from './endpoint';
import type { Blog, College, Hostel, Institute, NamedRef, Pagination } from './types';

const BASE = serviceBase;

// Export the base URL for use in other components
export const API_BASE_URL = BASE;

export async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const server=import.meta.env.DEV && import.meta.env.VITE_PREVIEW_INSTITUTES==='true' && /^\/institutes(?:[/?]|$)/.test(path) ? guidanceBase : BASE;
  const res = await fetch(server+path, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000), headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  const body = await res.json();
  if (body?.success === false || body?.data == null) throw new Error('The server returned an incomplete response.');
  return body.data as T;
}

function invalid(): never { throw new Error('The catalogue format has changed. Please retry later.') }
function records<T extends {_id: string; name: string}>(values:T[]):T[]{
  if(!Array.isArray(values)) return invalid()
  const valid=values.filter(v=>typeof v?._id==='string' && typeof v?.name==='string' && v.name.trim())
  if (valid.length !== values.length) {
    console.warn('Some incomplete listings could not be displayed.',values.length-valid.length)
    if(!valid.length) return invalid()
  }
  return valid
}

export interface Page<T> {
  items: T[];
  pagination?: Pagination;
}

// The upstream institutes endpoint has no text search, so the catalogue is
// fetched whole (18 records today) and searched/sorted in the browser.
export function fetchInstitutes(limit = 100, signal?: AbortSignal): Promise<Page<Institute>> {
  return get<{ data: Institute[]; pagination?: Pagination }>(`/institutes?limit=${limit}`, signal).then((d) => ({
    items: records(d.data),
    pagination: d.pagination,
  }));
}

export function fetchInstitute(id: string, signal?: AbortSignal): Promise<Institute> {
  return get<Institute>(`/institutes/${id}`, signal).then(v=>records([v])[0]);
}

export function fetchCities(signal?: AbortSignal): Promise<NamedRef[]> {
  return get<NamedRef[]>('/institutes/cities', signal);
}

// The colleges route is spelled with a capital S upstream and returns a bare array.
export function fetchColleges(signal?: AbortSignal): Promise<College[]> {
  return get<College[]>('/collegeS', signal).then(records);
}

export function fetchCollege(id: string, signal?: AbortSignal): Promise<College> {
  return get<College>(`/collegeS/${id}`, signal).then(v=>records([v])[0]);
}

export function fetchBlogs(limit = 3, signal?: AbortSignal): Promise<Blog[]> {
  return get<{ blogs: Blog[] }>(`/blogs?limit=${limit}`, signal).then((d) => Array.isArray(d.blogs) ? d.blogs.filter(b=>b?.title) : invalid());
}

export function fetchHostelCount(signal?: AbortSignal): Promise<number> {
  return get<{ pagination?: { total_results?: number } }>('/public/hostels?limit=1', signal)
    .then((d) => d.pagination?.total_results ?? 0);
}

export interface HostelPage {
  items: Hostel[];
  total: number;
}

export function fetchHostels(limit = 100, signal?: AbortSignal): Promise<HostelPage> {
  return get<{ hostels: Hostel[]; pagination?: { total_results?: number } }>(
    `/public/hostels?limit=${limit}`,
    signal,
  ).then((d) => ({ items: records(d.hostels), total: d.pagination?.total_results ?? d.hostels?.length ?? 0 }));
}

export function fetchHostel(slug: string, signal?: AbortSignal): Promise<Hostel> {
  return get<Hostel | { hostel: Hostel }>(`/public/hostels/${slug}`, signal).then((d) =>
    'hostel' in (d as Record<string, unknown>) ? (d as { hostel: Hostel }).hostel : (d as Hostel),
  ).then(v=>records([v])[0]);
}
