import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/client';
import type { EnquiryRecord, EnquiryStatus } from '../../types/site';

const STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'Confirmed', 'Cancelled', 'Completed'];

export const EnquiriesPanel: React.FC = () => {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    adminApi
      .getEnquiries({ status: statusFilter, search, sort })
      .then((res) => setEnquiries(res.enquiries))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load enquiries.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter, sort]);

  const handleStatusChange = async (id: string, status: EnquiryStatus) => {
    try {
      const res = await adminApi.updateEnquiry(id, { status });
      setEnquiries((prev) => prev.map((e) => (e._id === id ? res.enquiry : e)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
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

      {error && <div className="admin-toast admin-toast--err">{error}</div>}

      {loading ? (
        <p>Loading enquiries...</p>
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
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((eq) => (
                <tr key={eq._id}>
                  <td>
                    <strong>{eq.fullName}</strong>
                    {eq.specialRequests && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
                        Note: {eq.specialRequests}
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
                  <td>{new Date(eq.createdAt).toLocaleDateString()}</td>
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
