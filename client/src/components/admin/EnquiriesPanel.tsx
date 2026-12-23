import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, ShieldCheck, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/client';
import type {
  AdminIdProof,
  EnquiryRecord,
  EnquiryStatus,
  IdAccessLogEntry,
  IdUploadStatus,
} from '../../types/site';
import { AdminPanelSkeleton } from '../common/Skeleton';

interface EnquiriesPanelProps {
  adminRole: 'owner' | 'staff';
}

interface GeneratedLinkBanner {
  enquiryId: string;
  guestName: string;
  idUploadLink: string;
  whatsappIdUrl: string;
  whatsappIdMessage: string;
}

const STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'Confirmed', 'Cancelled', 'Completed'];

const ID_TYPE_LABELS: Record<AdminIdProof['idType'], string> = {
  voter_id: 'Voter ID',
  driving_licence: 'Driving Licence',
  passport: 'Passport',
};

const ID_STATUS_BADGE: Record<IdUploadStatus, string> = {
  'Not sent': 'badge--neutral',
  'Link created': 'badge--warn',
  Submitted: 'badge--info',
  Verified: 'badge--ok',
  'Re-upload requested': 'badge--warn',
  Expired: 'badge--err',
};

export const EnquiriesPanel: React.FC<EnquiriesPanelProps> = ({ adminRole }) => {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [privateStorageAvailable, setPrivateStorageAvailable] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [openProofsId, setOpenProofsId] = useState<string | null>(null);
  const [proofsByEnquiry, setProofsByEnquiry] = useState<Record<string, AdminIdProof[]>>({});
  const [logsByEnquiry, setLogsByEnquiry] = useState<Record<string, IdAccessLogEntry[]>>({});
  const [loadingProofsId, setLoadingProofsId] = useState<string | null>(null);
  const [linkBanner, setLinkBanner] = useState<GeneratedLinkBanner | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const isOwner = adminRole === 'owner';

  const load = () => {
    setLoading(true);
    setFeedback(null);
    adminApi
      .getEnquiries({ status: statusFilter, search, sort })
      .then((res) => {
        setEnquiries(res.enquiries);
        setPrivateStorageAvailable(res.privateStorageAvailable ?? true);
      })
      .catch((err) =>
        setFeedback({
          type: 'err',
          msg: err instanceof Error ? err.message : 'Unable to load enquiries.',
        })
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter, sort]);

  const handleStatusChange = async (id: string, status: EnquiryStatus) => {
    setFeedback(null);
    try {
      const res = await adminApi.updateEnquiry(id, { status });
      setEnquiries((prev) => prev.map((e) => (e._id === id ? res.enquiry : e)));

      if (res.idUploadLink && res.whatsappIdUrl && res.whatsappIdMessage) {
        setLinkBanner({
          enquiryId: id,
          guestName: res.enquiry.fullName,
          idUploadLink: res.idUploadLink,
          whatsappIdUrl: res.whatsappIdUrl,
          whatsappIdMessage: res.whatsappIdMessage,
        });
        setCopiedId(false);
      } else if (status === 'Cancelled') {
        if (linkBanner?.enquiryId === id) setLinkBanner(null);
        setProofsByEnquiry((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }

      setFeedback({
        type: res.privateStorageDisabled ? 'err' : 'ok',
        msg: res.privateStorageMessage || `Status updated to ${status}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Failed to update status.',
      });
    }
  };

  const handleGenerateLink = async (eq: EnquiryRecord, mode: 'new' | 'reupload') => {
    setFeedback(null);
    try {
      const res = await adminApi.generateIdUploadLink(eq._id, mode);
      setEnquiries((prev) => prev.map((e) => (e._id === eq._id ? res.enquiry : e)));
      setLinkBanner({
        enquiryId: eq._id,
        guestName: eq.fullName,
        idUploadLink: res.idUploadLink,
        whatsappIdUrl: res.whatsappIdUrl,
        whatsappIdMessage: res.whatsappIdMessage,
      });
      setCopiedId(false);
      setFeedback({
        type: 'ok',
        msg:
          mode === 'reupload'
            ? `Re-upload link generated for ${eq.fullName}. Previous link revoked.`
            : `New 48-hour ID upload link generated for ${eq.fullName}. Previous link revoked.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to generate ID upload link.',
      });
    }
  };

  const handleVerifyIds = async (eq: EnquiryRecord) => {
    setFeedback(null);
    try {
      const res = await adminApi.verifyEnquiryIds(eq._id);
      setEnquiries((prev) => prev.map((e) => (e._id === eq._id ? res.enquiry : e)));
      setFeedback({ type: 'ok', msg: `IDs marked as Verified for ${eq.fullName}.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to verify IDs.',
      });
    }
  };

  const handleDeleteIds = async (eq: EnquiryRecord) => {
    if (!window.confirm(`Permanently delete all uploaded ID files for ${eq.fullName}?`)) return;
    setFeedback(null);
    try {
      const res = await adminApi.deleteEnquiryIds(eq._id);
      setEnquiries((prev) => prev.map((e) => (e._id === eq._id ? res.enquiry : e)));
      setProofsByEnquiry((prev) => ({ ...prev, [eq._id]: [] }));
      setFeedback({ type: 'ok', msg: `Deleted ${res.deletedCount} ID file(s) for ${eq.fullName}.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to delete ID files.',
      });
    }
  };

  const handleNoteChange = (id: string, ownerNotes: string) => {
    setEnquiries((prev) => prev.map((e) => (e._id === id ? { ...e, ownerNotes } : e)));
  };

  const handleSaveNote = async (eq: EnquiryRecord) => {
    setFeedback(null);
    setSavingNoteId(eq._id);
    try {
      const res = await adminApi.updateEnquiry(eq._id, { ownerNotes: eq.ownerNotes || '' });
      setEnquiries((prev) => prev.map((e) => (e._id === eq._id ? res.enquiry : e)));
      setFeedback({ type: 'ok', msg: `Owner note saved for ${eq.fullName}.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Failed to save owner note.',
      });
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleToggleProofs = async (enquiryId: string) => {
    if (!isOwner) return;
    if (openProofsId === enquiryId) {
      setOpenProofsId(null);
      return;
    }

    setOpenProofsId(enquiryId);
    setLoadingProofsId(enquiryId);
    setFeedback(null);
    try {
      const res = await adminApi.getEnquiryIdProofs(enquiryId);
      setProofsByEnquiry((prev) => ({ ...prev, [enquiryId]: res.proofs }));
      setLogsByEnquiry((prev) => ({ ...prev, [enquiryId]: res.auditLogs || [] }));
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to load identity documents.',
      });
      setOpenProofsId(null);
    } finally {
      setLoadingProofsId(null);
    }
  };

  const handleCopyLink = async () => {
    if (!linkBanner) return;
    await navigator.clipboard.writeText(linkBanner.idUploadLink).catch(() => undefined);
    setCopiedId(true);
  };

  return (
    <div className="admin-card">
      <div className="admin-card__header">
        <h2>Booking Enquiries</h2>
        <div className="admin-toolbar">
          <input
            type="search"
            placeholder="Search name or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
          />
          <button type="button" className="btn btn--outline-dark btn--sm" onClick={load}>
            Search
          </button>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="checkin">By Check-in Date</option>
          </select>
        </div>
      </div>

      {!privateStorageAvailable && (
        <div className="admin-toast admin-toast--err">
          Private ID document storage (Cloudinary) is not configured in production. Secure ID upload
          links are disabled until <code>CLOUDINARY_*</code> variables are set.
        </div>
      )}

      {feedback && (
        <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
      )}

      {linkBanner && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid rgba(20, 34, 74, 0.2)',
            background: '#faf6ee',
            display: 'grid',
            gap: '0.6rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <strong>Ready WhatsApp ID Upload Message for {linkBanner.guestName}</strong>
            <button
              type="button"
              className="btn btn--outline-dark btn--sm"
              onClick={() => setLinkBanner(null)}
            >
              Dismiss
            </button>
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}>
            {linkBanner.whatsappIdMessage}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <a
              href={linkBanner.whatsappIdUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary btn--sm"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>Send on WhatsApp</span>
            </a>
            <button type="button" className="btn btn--outline-dark btn--sm" onClick={handleCopyLink}>
              {copiedId ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedId ? 'Copied Link' : 'Copy Link'}</span>
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <AdminPanelSkeleton rows={5} />
      ) : enquiries.length === 0 ? (
        <p style={{ color: 'var(--color-ink-muted)' }}>No enquiries match your filters.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Mobile</th>
                <th>Stay Dates</th>
                <th>Category</th>
                <th>Rooms / Guests</th>
                <th>Guest ID Verification</th>
                <th>Owner Notes</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((eq) => {
                const idStatus = eq.idUploadStatus || 'Not sent';
                return (
                  <tr key={eq._id}>
                    <td>
                      <strong>{eq.fullName}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-subtle)' }}>
                        {new Date(eq.createdAt).toLocaleDateString()}
                      </div>
                      {eq.specialRequests && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                          Request: {eq.specialRequests}
                        </div>
                      )}
                    </td>
                    <td>
                      <a
                        href={`https://wa.me/${eq.mobile.replace(/[^\d]/g, '').replace(/^(\d{10})$/, '91$1')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--color-burgundy)', fontWeight: 600 }}
                      >
                        {eq.mobile}
                      </a>
                    </td>
                    <td>
                      {eq.checkIn.slice(0, 10)} → {eq.checkOut.slice(0, 10)}
                    </td>
                    <td>{eq.roomType === 'ac' ? 'AC' : 'Non-AC'}</td>
                    <td>
                      {eq.numRooms} / {eq.numGuests}
                    </td>
                    <td>
                      <div style={{ display: 'grid', gap: '0.4rem', minWidth: '210px' }}>
                        <span className={`badge ${ID_STATUS_BADGE[idStatus]}`}>{idStatus}</span>

                        {!isOwner ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                            Owner-only document access
                          </span>
                        ) : (
                          <>
                            {eq.status === 'Confirmed' && privateStorageAvailable && (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="btn btn--outline-dark btn--sm"
                                  onClick={() => void handleGenerateLink(eq, 'new')}
                                >
                                  Generate New Link
                                </button>
                                {(idStatus === 'Submitted' || idStatus === 'Verified') && (
                                  <button
                                    type="button"
                                    className="btn btn--outline-dark btn--sm"
                                    onClick={() => void handleGenerateLink(eq, 'reupload')}
                                  >
                                    Request Re-upload
                                  </button>
                                )}
                              </div>
                            )}

                            {idStatus === 'Submitted' && (
                              <button
                                type="button"
                                className="btn btn--primary btn--sm"
                                onClick={() => void handleVerifyIds(eq)}
                              >
                                <ShieldCheck size={13} aria-hidden="true" />
                                <span>Mark Verified</span>
                              </button>
                            )}

                            {eq.idProofCount > 0 && (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                                <button
                                  type="button"
                                  className="btn btn--outline-dark btn--sm"
                                  onClick={() => void handleToggleProofs(eq._id)}
                                >
                                  {loadingProofsId === eq._id
                                    ? 'Loading...'
                                    : openProofsId === eq._id
                                    ? 'Hide IDs'
                                    : `View IDs (${eq.idProofCount})`}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--outline-dark btn--sm"
                                  style={{ color: '#a82c2c' }}
                                  onClick={() => void handleDeleteIds(eq)}
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}

                            {openProofsId === eq._id && proofsByEnquiry[eq._id] && (
                              <div style={{ fontSize: '0.78rem', paddingTop: '0.25rem' }}>
                                <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                                  {proofsByEnquiry[eq._id].map((proof) => (
                                    <li key={proof.proofId} style={{ marginBottom: '0.2rem' }}>
                                      <a
                                        href={adminApi.enquiryIdProofUrl(eq._id, proof.proofId)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: 'var(--color-burgundy)', fontWeight: 600 }}
                                      >
                                        {proof.guestName || `Guest ${proof.guestNumber}`} ·{' '}
                                        {ID_TYPE_LABELS[proof.idType]} ({proof.side || 'front'})
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                                {logsByEnquiry[eq._id] && logsByEnquiry[eq._id].length > 0 && (
                                  <div style={{ marginTop: '0.4rem', color: 'var(--color-ink-muted)', fontSize: '0.72rem' }}>
                                    <strong>Audit Log:</strong>
                                    {logsByEnquiry[eq._id].slice(0, 5).map((log) => (
                                      <div key={log._id}>
                                        {log.action} by {log.adminEmail} (
                                        {new Date(log.createdAt).toLocaleString()})
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', minWidth: '180px' }}>
                        <input
                          type="text"
                          aria-label={`Owner notes for ${eq.fullName}`}
                          value={eq.ownerNotes || ''}
                          maxLength={500}
                          placeholder="Add internal note..."
                          onChange={(e) => handleNoteChange(eq._id, e.target.value)}
                          style={{
                            flex: 1,
                            minWidth: '110px',
                            padding: '0.35rem 0.55rem',
                            borderRadius: '4px',
                            border: '1px solid var(--color-sandstone-muted)',
                            fontSize: '0.8rem',
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn--outline-dark btn--sm"
                          disabled={savingNoteId === eq._id}
                          onClick={() => handleSaveNote(eq)}
                        >
                          {savingNoteId === eq._id ? '...' : 'Save'}
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'grid', gap: '0.35rem' }}>
                        {(eq.status === 'New' || eq.status === 'Contacted') && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => void handleStatusChange(eq._id, 'Confirmed')}
                          >
                            Confirm Booking
                          </button>
                        )}
                        <select
                          aria-label={`Status for ${eq.fullName}`}
                          value={eq.status}
                          onChange={(e) => handleStatusChange(eq._id, e.target.value as EnquiryStatus)}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
