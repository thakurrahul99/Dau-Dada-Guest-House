import type {
  AdminIdProof,
  AdminUser,
  EnquiryRecord,
  EnquiryStatus,
  Facility,
  FaqItem,
  GalleryItem,
  GuestReviewItem,
  HowToReach,
  IdAccessLogEntry,
  IdentityDocumentType,
  IdUploadSessionInfo,
  NearbyPlace,
  PropertySettings,
  PublicSiteData,
  RoomCategory,
  SiteContent,
  StayInfo,
  YatraGuide,
} from '../types/site';

function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
  if (!raw) return '/api';
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return `${normalized}/api`;
}

const API_BASE = resolveApiBase();

async function request<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<T> {
  const { timeoutMs, signal: externalSignal, ...fetchInit } = init;
  const isFormData = fetchInit.body instanceof FormData;
  const controller = new AbortController();
  let timedOut = false;

  const timer =
    typeof timeoutMs === 'number' && timeoutMs > 0
      ? window.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      ...fetchInit,
      signal: controller.signal,
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(fetchInit.headers || {}),
      },
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      const errPayload = contentType.includes('application/json')
        ? await res.json().catch(() => ({}))
        : {};
      throw new Error(errPayload?.error || `Request failed (${res.status})`);
    }
    if (!contentType.includes('application/json')) {
      throw new Error('Backend API did not return JSON.');
    }
    const payload = await res.json();
    return payload as T;
  } catch (err) {
    if (timedOut) {
      throw new Error('Request timed out while contacting the server. Please try again in a few seconds.');
    }
    if (err instanceof TypeError) {
      throw new Error(
        'Unable to connect to the booking server right now. Please try again in a few seconds or message us directly on WhatsApp.'
      );
    }
    throw err;
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

export const publicApi = {
  getSiteData: async (signal?: AbortSignal) => {
    const res = await request<PublicSiteData>('/public/site-data', { timeoutMs: 8000, signal });
    if (!res || !Array.isArray(res.rooms) || !Array.isArray(res.facilities)) {
      throw new Error('Invalid site data payload.');
    }
    return res;
  },
  submitEnquiry: (body: {
    fullName: string;
    mobile: string;
    checkIn: string;
    checkOut: string;
    roomType: 'ac' | 'non-ac';
    numRooms: number;
    numGuests: number;
    specialRequests: string;
    language: 'en' | 'hi';
  }) =>
    request<{
      enquiryId: string;
      duplicatePrevented: boolean;
      whatsappUrl: string;
      message: string;
    }>('/public/enquiries', {
      method: 'POST',
      timeoutMs: 35000,
      body: JSON.stringify(body),
    }),
  getIdUploadInfo: (token: string) =>
    request<IdUploadSessionInfo>(`/public/id-upload/${encodeURIComponent(token)}`),
  uploadIdProofFile: (
    token: string,
    payload: {
      file: File;
      guestNumber: number;
      idType: IdentityDocumentType;
      side: 'front' | 'back';
      guestName?: string;
    },
    onProgress?: (percent: number) => void
  ): Promise<{ fileToken: string; guestNumber: number; idType: IdentityDocumentType; side: 'front' | 'back' }> => {
    const form = new FormData();
    form.append('image', payload.file);
    form.append('guestNumber', String(payload.guestNumber));
    form.append('idType', payload.idType);
    form.append('side', payload.side);
    if (payload.guestName) form.append('guestName', payload.guestName);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/public/id-upload/${encodeURIComponent(token)}/file`);
      xhr.withCredentials = true;
      xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

      if (xhr.upload && onProgress) {
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable && event.total > 0) {
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        });
      }

      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(data);
          } else {
            reject(new Error(data?.error || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('Network error while uploading identity document.'));
      xhr.send(form);
    });
  },
  submitIdUpload: (
    token: string,
    body: {
      consent: boolean;
      consentVersion: string;
      guests: Array<{
        guestNumber: number;
        guestName: string;
        idType: IdentityDocumentType;
        frontFileToken: string;
        backFileToken?: string;
      }>;
    }
  ) =>
    request<{ ok: boolean; submittedGuests: number; submittedFiles: number }>(
      `/public/id-upload/${encodeURIComponent(token)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    ),
};

export const authApi = {
  login: (email: string, password: string) =>
    request<{ admin: AdminUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  logoutAll: () => request<{ ok: boolean }>('/auth/logout-all', { method: 'POST' }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  me: () => request<{ admin: AdminUser }>('/auth/me'),
};

export interface AdminOverviewResponse {
  inventory: {
    propertyTotal: number;
    configuredTotal: number;
    available: number;
    booked: number;
    maintenance: number;
  };
  rooms: RoomCategory[];
  enquiries: {
    total: number;
    newCount: number;
    byStatus: Record<string, number>;
    recent: EnquiryRecord[];
  };
}

export const adminApi = {
  getOverview: () => request<AdminOverviewResponse>('/admin/overview'),

  uploadImage: (file: File, subfolder: 'rooms' | 'gallery' | 'places' | 'brand') => {
    const form = new FormData();
    form.append('image', file);
    form.append('subfolder', subfolder);
    return request<{ url: string; publicId: string; storage: string }>('/admin/upload', {
      method: 'POST',
      body: form,
    });
  },

  getRooms: () =>
    request<{ rooms: RoomCategory[]; maxPropertyRooms: number }>('/admin/rooms'),
  updateRoom: (id: string, data: Partial<RoomCategory>) =>
    request<{ room: RoomCategory }>(`/admin/rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  getEnquiries: (params: {
    status?: string;
    search?: string;
    sort?: string;
    roomType?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.sort) qs.set('sort', params.sort);
    if (params.roomType) qs.set('roomType', params.roomType);
    return request<{ enquiries: EnquiryRecord[]; privateStorageAvailable?: boolean }>(
      `/admin/enquiries?${qs.toString()}`
    );
  },
  updateEnquiry: (id: string, data: { status?: EnquiryStatus; ownerNotes?: string }) =>
    request<{
      enquiry: EnquiryRecord;
      idUploadLink?: string;
      whatsappIdUrl?: string;
      whatsappIdMessage?: string;
      privateStorageDisabled?: boolean;
      privateStorageMessage?: string;
    }>(`/admin/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  generateIdUploadLink: (id: string, mode: 'new' | 'reupload' = 'new') =>
    request<{
      enquiry: EnquiryRecord;
      idUploadLink: string;
      whatsappIdUrl: string;
      whatsappIdMessage: string;
      expiresAt: string;
    }>(`/admin/enquiries/${id}/id-link`, {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
  verifyEnquiryIds: (id: string) =>
    request<{ enquiry: EnquiryRecord }>(`/admin/enquiries/${id}/id-status`, {
      method: 'PATCH',
      body: JSON.stringify({ idUploadStatus: 'Verified' }),
    }),
  deleteEnquiryIds: (id: string) =>
    request<{ ok: boolean; deletedCount: number; enquiry: EnquiryRecord }>(
      `/admin/enquiries/${id}/id-proofs`,
      { method: 'DELETE' }
    ),
  getEnquiryIdProofs: (id: string) =>
    request<{ proofs: AdminIdProof[]; auditLogs: IdAccessLogEntry[] }>(
      `/admin/enquiries/${id}/id-proofs`
    ),
  enquiryIdProofUrl: (enquiryId: string, proofId: string) =>
    `${API_BASE}/admin/enquiries/${enquiryId}/id-proofs/${proofId}`,

  getGallery: () => request<{ items: GalleryItem[] }>('/admin/gallery'),
  createGalleryItem: (data: Omit<GalleryItem, '_id'>) =>
    request<{ item: GalleryItem }>('/admin/gallery', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateGalleryItem: (id: string, data: Partial<GalleryItem>) =>
    request<{ item: GalleryItem }>(`/admin/gallery/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  reorderGallery: (orderedIds: string[]) =>
    request<{ items: GalleryItem[] }>('/admin/gallery/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    }),
  deleteGalleryItem: (id: string) =>
    request<{ ok: boolean }>(`/admin/gallery/${id}`, { method: 'DELETE' }),

  getFacilities: () => request<{ facilities: Facility[] }>('/admin/facilities'),
  createFacility: (data: Omit<Facility, '_id' | 'key'>) =>
    request<{ facility: Facility }>('/admin/facilities', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateFacility: (id: string, data: Partial<Facility>) =>
    request<{ facility: Facility }>(`/admin/facilities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  reorderFacilities: (orderedIds: string[]) =>
    request<{ facilities: Facility[] }>('/admin/facilities/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    }),
  deleteFacility: (id: string) =>
    request<{ ok: boolean }>(`/admin/facilities/${id}`, { method: 'DELETE' }),

  getNearbyPlaces: () => request<{ places: NearbyPlace[] }>('/admin/nearby-places'),
  createNearbyPlace: (data: Omit<NearbyPlace, '_id'>) =>
    request<{ place: NearbyPlace }>('/admin/nearby-places', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateNearbyPlace: (id: string, data: Partial<NearbyPlace>) =>
    request<{ place: NearbyPlace }>(`/admin/nearby-places/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteNearbyPlace: (id: string) =>
    request<{ ok: boolean }>(`/admin/nearby-places/${id}`, { method: 'DELETE' }),

  getSiteConfig: () =>
    request<{
      config: {
        content: SiteContent;
        settings: PropertySettings;
        stayInfo: StayInfo;
        yatraGuide: YatraGuide;
        howToReach: HowToReach;
        faqs: FaqItem[];
        guestReviews?: GuestReviewItem[];
      };
    }>('/admin/site-config'),
  updateSiteConfig: (data: {
    content?: Partial<SiteContent>;
    settings?: Partial<PropertySettings>;
    stayInfo?: Partial<StayInfo>;
    yatraGuide?: Partial<YatraGuide>;
    howToReach?: Partial<HowToReach>;
    faqs?: FaqItem[];
    guestReviews?: GuestReviewItem[];
  }) =>
    request<{
      config: {
        content: SiteContent;
        settings: PropertySettings;
        stayInfo: StayInfo;
        yatraGuide: YatraGuide;
        howToReach: HowToReach;
        faqs: FaqItem[];
        guestReviews?: GuestReviewItem[];
      };
    }>('/admin/site-config', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};
