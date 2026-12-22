import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { ensureInitialData } from '../src/seed/defaultData.js';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';

let server: Server;
let baseUrl = '';
let adminCookie = '';

describe('Shri Dau Dada Guest House API', () => {
  before(async () => {
    await connectDatabase();
    await ensureInitialData();
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
  });

  it('serves initial public site-data with 10 confirmed facilities and 2 room categories', async () => {
    const res = await fetch(`${baseUrl}/api/public/site-data`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.rooms.length, 2);
    assert.equal(data.facilities.length, 10);
    assert.equal(data.settings.totalRooms, 27);
    assert.equal(data.settings.whatsappNumber, '+91 9997544294');
    assert.equal(data.settings.address.en, 'Dau Dada Guest House, Anyor (Govardhan), Mathura');
    assert.equal(
      data.settings.mapsDirectionsUrl,
      'https://www.google.com/maps/dir/?api=1&destination=27.4731875,77.4504375'
    );
    assert.equal(
      data.settings.mapsEmbedUrl,
      'https://maps.google.com/maps?q=27.4731875,77.4504375&t=&z=16&ie=UTF8&iwloc=&output=embed'
    );
  });

  it('rejects unauthenticated admin access', async () => {
    const res = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(res.status, 401);
  });

  it('authenticates owner login and sets HttpOnly session cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.adminEmail, password: env.adminPassword }),
    });
    assert.equal(res.status, 200);
    const setCookie = res.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('sddgh_admin_token='));
    adminCookie = setCookie.split(';')[0];
  });

  it('enforces <= 27 total rooms and AC > Non-AC pricing rules', async () => {
    const roomsRes = await fetch(`${baseUrl}/api/admin/rooms`, {
      headers: { Cookie: adminCookie },
    });
    const { rooms } = await roomsRes.json();
    const acRoom = rooms.find((r: { slug: string }) => r.slug === 'ac');
    const nonAcRoom = rooms.find((r: { slug: string }) => r.slug === 'non-ac');

    // Set Non-AC to 12 rooms, ₹1250
    const nonAcUpdate = await fetch(`${baseUrl}/api/admin/rooms/${nonAcRoom._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        pricePerNight: 1250,
        totalCount: 12,
        availableCount: 10,
        bookedCount: 2,
        maintenanceCount: 0,
      }),
    });
    assert.equal(nonAcUpdate.status, 200);

    // Reject AC price lower than or equal to Non-AC price
    const badPrice = await fetch(`${baseUrl}/api/admin/rooms/${acRoom._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        pricePerNight: 1200,
        totalCount: 15,
        availableCount: 15,
      }),
    });
    assert.equal(badPrice.status, 400);

    // Reject combined room count > 27 (12 + 16 = 28)
    const overCapacity = await fetch(`${baseUrl}/api/admin/rooms/${acRoom._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        pricePerNight: 1450,
        totalCount: 16,
        availableCount: 16,
      }),
    });
    assert.equal(overCapacity.status, 400);

    // Accept valid AC count (15 -> 12+15=27) & price (1450 > 1250)
    const validAc = await fetch(`${baseUrl}/api/admin/rooms/${acRoom._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        pricePerNight: 1450,
        totalCount: 15,
        availableCount: 15,
        bookedCount: 0,
        maintenanceCount: 0,
      }),
    });
    assert.equal(validAc.status, 200);
  });

  it('validates booking enquiry, saves to DB without deducting availability, and generates WhatsApp URL', async () => {
    const today = new Date();
    const checkIn = new Date(today.getTime() + 2 * 86400000).toISOString().slice(0, 10);
    const checkOut = new Date(today.getTime() + 4 * 86400000).toISOString().slice(0, 10);

    // Reject check-out <= check-in
    const invalidDates = await fetch(`${baseUrl}/api/public/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Raghav Sharma',
        mobile: '9876543210',
        checkIn: checkOut,
        checkOut: checkIn,
        roomType: 'ac',
        numRooms: 2,
        numGuests: 4,
      }),
    });
    assert.equal(invalidDates.status, 400);

    // Valid enquiry
    const res = await fetch(`${baseUrl}/api/public/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Raghav Sharma',
        mobile: '9876543210',
        checkIn,
        checkOut,
        roomType: 'ac',
        numRooms: 2,
        numGuests: 4,
        specialRequests: 'Ground floor preferred',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.ok(body.whatsappUrl.startsWith('https://wa.me/919997544294?text='));
    assert.ok(body.whatsappUrl.includes('Raghav%20Sharma'));

    // Verify AC room availability was NOT automatically deducted
    const pub = await (await fetch(`${baseUrl}/api/public/site-data`)).json();
    const ac = pub.rooms.find((r: { slug: string }) => r.slug === 'ac');
    assert.equal(ac.availableCount, 15);
  });

  it('propagates Admin updates to DB, public API, and serves unified SPA routes', async () => {
    const cfgRes = await fetch(`${baseUrl}/api/admin/site-config`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(cfgRes.status, 200);
    const { config } = await cfgRes.json();

    const updateCfg = await fetch(`${baseUrl}/api/admin/site-config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        content: {
          ...config.content,
          tagline: { en: 'Stay in the Divine Land of Govardhan.', hi: 'भक्ति की भूमि, सुकून का ठिकाना।' },
        },
      }),
    });
    assert.equal(updateCfg.status, 200);

    const pub = await (await fetch(`${baseUrl}/api/public/site-data`)).json();
    assert.equal(pub.content.tagline.hi, 'भक्ति की भूमि, सुकून का ठिकाना।');
    const ac = pub.rooms.find((r: { slug: string }) => r.slug === 'ac');
    assert.equal(ac.pricePerNight, 1450);

    // Verify unified SPA routes, SEO routes, 404 API, ownerNotes, and invalid ObjectId
    const enqListRes = await fetch(`${baseUrl}/api/admin/enquiries`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(enqListRes.status, 200);
    const { enquiries } = await enqListRes.json();
    assert.ok(enquiries.length >= 1);

    const noteRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiries[0]._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ status: 'Contacted', ownerNotes: 'Verified via call' }),
    });
    assert.equal(noteRes.status, 200);
    const noteBody = await noteRes.json();
    assert.equal(noteBody.enquiry.ownerNotes, 'Verified via call');
    assert.equal(noteBody.enquiry.status, 'Contacted');

    const badIdRes = await fetch(`${baseUrl}/api/admin/rooms/not-an-object-id`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ totalCount: 10 }),
    });
    assert.equal(badIdRes.status, 400);

    const api404 = await fetch(`${baseUrl}/api/non-existent-endpoint`);
    assert.equal(api404.status, 404);

    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    const robotsTxt = await robotsRes.text();
    assert.ok(robotsTxt.includes('Disallow: /admin'));

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);

    const homeHtml = await fetch(`${baseUrl}/`);
    assert.equal(homeHtml.status, 200);
    assert.equal(homeHtml.headers.get('x-content-type-options'), 'nosniff');
    const adminHtml = await fetch(`${baseUrl}/admin`);
    assert.equal(adminHtml.status, 200);

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
    });
    assert.equal(logoutRes.status, 200);
  });
});
