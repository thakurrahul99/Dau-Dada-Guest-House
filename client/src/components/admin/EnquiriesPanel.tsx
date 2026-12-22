import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/client';
import type { AdminIdProof, EnquiryRecord, EnquiryStatus } from '../../types/site';
import { AdminPanelSkeleton } from '../common/Skeleton';

const STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'Confirmed', 'Cancelled', 'Completed'];
const ID_TYPE_LABELS: Record<AdminIdProof['idType'], string> = {
  masked_aadhaar: 'Masked Aadhaar',
  passport: 'Passport',
  national_id: 'Foreign national ID',
  other: 'Other government ID',
};

export const EnquiriesPanel: React.FC = () => {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [openProofsId, setOpenProofsId] = useState<string | null>(null);
  const [proofsByEnquiry, setProofsByEnquiry] = useState<Record<string, AdminIdProof[]>>({});
  const [loadingProofsId, setLoadingProofsId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const load = () => {
    setLoading(true);
    setFeedback(null);
    adminApi
      .getEnquiries({ status: statusFilter, search, sort })
      .then((res) => setEnquiries(res.enquiries))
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
      setFeedback({ type: 'ok', msg: `Status updated to ${status}.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Failed to update status.',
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
    if (openProofsId === enquiryId) {
      setOpenProofsId(null);
      return;
    }

    setOpenProofsId(enquiryId);
    if (proofsByEnquiry[enquiryId]) return;

    setLoadingProofsId(enquiryId);
    setFeedback(null);
    try {
      const res = await adminApi.getEnquiryIdProofs(enquiryId);
      setProofsByEnquiry((prev) => ({ ...prev, [enquiryId]: res.proofs }));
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

      {feedback && (
        <div className={`admin-toast admin-toast--${feedback.type}`}>{feedback.msg}</div>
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
                <th>ID Proofs</th>
                <th>Owner Notes</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((eq) => (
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
                    {eq.idProofCount > 0 ? (
                      <div style={{ minWidth: '150px' }}>
                        <button
                          type="button"
                          className="btn btn--outline-dark btn--sm"
                          onClick={() => void handleToggleProofs(eq._id)}
                        >
                          {loadingProofsId === eq._id
                            ? 'Loading...'
                            : openProofsId === eq._id
                            ? 'Hide ID proofs'
                            : `View ID proofs (${eq.idProofCount})`}
                        </button>
                        {openProofsId === eq._id && proofsByEnquiry[eq._id] && (
                          <ul style={{ margin: '0.45rem 0 0', paddingLeft: '1rem' }}>
                            {proofsByEnquiry[eq._id].map((proof) => (
                              <li key={proof.proofId} style={{ marginBottom: '0.25rem' }}>
                                <a
                                  href={adminApi.enquiryIdProofUrl(eq._id, proof.proofId)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ color: 'var(--color-burgundy)', fontSize: '0.78rem' }}
                                >
                                  Guest {proof.guestNumber} · {ID_TYPE_LABELS[proof.idType]}
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : (
                      '—'
                    )}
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
