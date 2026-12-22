import React, { useEffect, useState } from 'react';
import { adminApi, type AdminOverviewResponse } from '../../api/client';
import { AdminPanelSkeleton } from '../common/Skeleton';

export const OverviewPanel: React.FC = () => {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getOverview()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load overview.'));
  }, []);

  if (error) return <div className="admin-toast admin-toast--err">{error}</div>;
  if (!data) return <AdminPanelSkeleton rows={6} />;

  const ac = data.rooms.find((r) => r.slug === 'ac');
  const nonAc = data.rooms.find((r) => r.slug === 'non-ac');

  return (
    <div className="admin-panel-grid">
      <div className="admin-kpi-grid">
        <div className="admin-kpi">
          <span className="admin-kpi__label">Property Capacity</span>
          <span className="admin-kpi__value">{data.inventory.propertyTotal}</span>
          <small>Configured: {data.inventory.configuredTotal} / 27</small>
        </div>
        <div className="admin-kpi">
          <span className="admin-kpi__label">AC / Non-AC Split</span>
          <span className="admin-kpi__value">
            {ac?.totalCount ?? 0} / {nonAc?.totalCount ?? 0}
          </span>
          <small>Owner-configured rooms</small>
        </div>
        <div className="admin-kpi">
          <span className="admin-kpi__label">Available Rooms</span>
          <span className="admin-kpi__value">{data.inventory.available}</span>
        </div>
        <div className="admin-kpi">
          <span className="admin-kpi__label">Booked Rooms</span>
          <span className="admin-kpi__value">{data.inventory.booked}</span>
        </div>
        <div className="admin-kpi">
          <span className="admin-kpi__label">Maintenance</span>
          <span className="admin-kpi__value">{data.inventory.maintenance}</span>
        </div>
        <div className="admin-kpi">
          <span className="admin-kpi__label">Total Enquiries</span>
          <span className="admin-kpi__value">{data.enquiries.total}</span>
          <small>New: {data.enquiries.newCount}</small>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <h2>Recent Booking Enquiries</h2>
        </div>

        {data.enquiries.recent.length === 0 ? (
          <p style={{ color: 'var(--color-ink-muted)' }}>No booking enquiries recorded yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Mobile</th>
                  <th>Dates</th>
                  <th>Room</th>
                  <th>Rooms / Guests</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.enquiries.recent.map((eq) => (
                  <tr key={eq._id}>
                    <td>{eq.fullName}</td>
                    <td>{eq.mobile}</td>
                    <td>
                      {eq.checkIn.slice(0, 10)} → {eq.checkOut.slice(0, 10)}
                    </td>
                    <td>{eq.roomType === 'ac' ? 'AC' : 'Non-AC'}</td>
                    <td>
                      {eq.numRooms} / {eq.numGuests}
                    </td>
                    <td>
                      <span className="badge badge--info">{eq.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
