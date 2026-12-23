import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { ensureInitialData } from '../src/seed/defaultData.js';
import { createApp } from '../src/app.js';
import { env, assertProdEnv } from '../src/config/env.js';
import {
  deletePrivateIdProofAsset,
  compressUploadedImage,
  hasValidImageMagicBytes,
  setPrivateIdStorageForTesting,
} from '../src/config/cloudinary.js';
import { AdminUser } from '../src/models/AdminUser.js';
import { Enquiry } from '../src/models/Enquiry.js';
import { PrivateIdProof } from '../src/models/PrivateIdProof.js';
import { cleanupExpiredIdProofs } from '../src/services/idProofRetention.js';
import { setMailTransportForTesting } from '../src/services/mailer.js';

let server: Server;
let baseUrl = '';
let adminCookie = '';
let validIdImage: Buffer;

describe('Shri Dau Dada Guest House API', () => {
  before(async () => {
    env.nodeEnv = 'test';
    env.useMemoryDb = true;
    env.mongodbUri = '';
    const sharpMod = (await import('sharp')).default;
    validIdImage = await sharpMod({
      create: { width: 2, height: 2, channels: 3, background: { r: 20, g: 34, b: 74 } },
    })
      .png()
      .toBuffer();
    if (!env.adminPassword) {
      env.adminPassword = 'OwnerTest#Govardhan2026!';
    }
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
    const proofs = await PrivateIdProof.find().select('+storage +storageKey');
    for (const proof of proofs) {
      await deletePrivateIdProofAsset(proof.storage, proof.storageKey);
    }
    await PrivateIdProof.deleteMany({});
    await disconnectDatabase();
  });

  it('serves initial public site-data with 10 confirmed facilities and 2 room categories', async () => {
    const res = await fetch(`${baseUrl}/api/public/site-data`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.rooms.length, 2);
    assert.equal(data.facilities.length, 10);
    assert.equal(data.settings.totalRooms, undefined);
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
    assert.equal(data.settings.socialLinks.instagram, 'https://www.instagram.com/shridaudada');
    assert.equal(data.settings.socialLinks.facebook, 'https://www.facebook.com/share/1CeRxRrhim/');
    assert.equal(data.settings.socialLinks.telegram, 'https://t.me/shridaudada');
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

    // Valid enquiry (no ID asked at enquiry stage)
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

    const duplicateSubmission = await fetch(`${baseUrl}/api/public/enquiries`, {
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
      }),
    });
    assert.equal(duplicateSubmission.status, 200);
    assert.equal((await duplicateSubmission.json()).enquiryId, body.enquiryId);

    // Verify AC room availability was NOT automatically deducted and public API omits room counts
    const pub = await (await fetch(`${baseUrl}/api/public/site-data`)).json();
    const acPub = pub.rooms.find((r: { slug: string }) => r.slug === 'ac');
    assert.equal(acPub.availableCount, undefined);
    const adminRooms = await (await fetch(`${baseUrl}/api/admin/rooms`, { headers: { Cookie: adminCookie } })).json();
    const acAdmin = adminRooms.rooms.find((r: { slug: string }) => r.slug === 'ac');
    assert.equal(acAdmin.availableCount, 15);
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

  it('rejects spoofed upload magic bytes, enforces CSRF Origin, and serializes concurrent room/booking writes', async () => {
    // 1. Magic-byte validation rejects spoofed non-image bytes
    const fakeJpg = Buffer.from('<html><script>alert(1)</script></html>');
    assert.equal(hasValidImageMagicBytes(fakeJpg, 'image/jpeg'), false);
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    assert.equal(hasValidImageMagicBytes(validPng, 'image/png'), true);

    // 2. Re-login for upload + concurrent inventory tests
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.adminEmail, password: env.adminPassword }),
    });
    assert.equal(loginRes.status, 200);
    const freshCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];

    // Upload spoofed payload through HTTP endpoint
    const form = new FormData();
    form.append('image', new Blob([fakeJpg], { type: 'image/jpeg' }), 'evil.jpg');
    const badUpload = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: freshCookie },
      body: form,
    });
    assert.equal(badUpload.status, 400);

    // 3. CSRF blocks foreign Origin on admin mutation
    const csrfBlocked = await fetch(`${baseUrl}/api/admin/rooms/bad-id`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: freshCookie,
        Origin: 'https://malicious.example.com',
      },
      body: JSON.stringify({ totalCount: 1 }),
    });
    assert.equal(csrfBlocked.status, 403);

    // 4. Concurrent room inventory updates cannot exceed 27 combined
    const { rooms } = await (
      await fetch(`${baseUrl}/api/admin/rooms`, { headers: { Cookie: freshCookie } })
    ).json();
    const ac = rooms.find((r: { slug: string }) => r.slug === 'ac');
    const nonAc = rooms.find((r: { slug: string }) => r.slug === 'non-ac');

    // Reset Non-AC to 10 first
    await fetch(`${baseUrl}/api/admin/rooms/${nonAc._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: freshCookie },
      body: JSON.stringify({ totalCount: 10, availableCount: 10, bookedCount: 0, maintenanceCount: 0 }),
    });

    // Fire AC=16 and Non-AC=16 concurrently; total=32 > 27 so second serialized update must fail
    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/admin/rooms/${ac._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: freshCookie },
        body: JSON.stringify({ totalCount: 16, availableCount: 16 }),
      }),
      fetch(`${baseUrl}/api/admin/rooms/${nonAc._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: freshCookie },
        body: JSON.stringify({ totalCount: 16, availableCount: 16 }),
      }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 400]);

    // 5. Concurrent duplicate booking race creates only 1 enquiry (1x 201 + 1x 200 duplicatePrevented)
    const today = new Date();
    const checkIn = new Date(today.getTime() + 5 * 86400000).toISOString().slice(0, 10);
    const checkOut = new Date(today.getTime() + 7 * 86400000).toISOString().slice(0, 10);
    const racePayload = JSON.stringify({
      fullName: 'Concurrent Guest',
      mobile: '9876543222',
      checkIn,
      checkOut,
      roomType: 'non-ac',
      numRooms: 1,
      numGuests: 2,
    });
    const [b1, b2] = await Promise.all([
      fetch(`${baseUrl}/api/public/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: racePayload,
      }),
      fetch(`${baseUrl}/api/public/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: racePayload,
      }),
    ]);
    const b1Body = await b1.json();
    const b2Body = await b2.json();
    assert.equal(
      [b1Body.duplicatePrevented, b2Body.duplicatePrevented].filter(Boolean).length,
      1
    );

    // 6. Logout-all invalidates active JWT session immediately via tokenVersion
    const outAll = await fetch(`${baseUrl}/api/auth/logout-all`, {
      method: 'POST',
      headers: { Cookie: freshCookie },
    });
    assert.equal(outAll.status, 200);
    const afterInvalidated = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: freshCookie },
    });
    assert.equal(afterInvalidated.status, 401);

    // 7. Production env validator throws if production secrets/admin creds are missing, weak, or legacy default
    const prevNodeEnv = env.nodeEnv;
    const prevJwt = env.jwtSecret;
    const prevMongo = env.mongodbUri;
    const prevOrigin = env.clientOrigin;
    const prevEmail = env.adminEmail;
    const prevPwd = env.adminPassword;
    const prevCloudinary = { ...env.cloudinary };

    env.nodeEnv = 'production';
    env.jwtSecret = 'a-very-long-production-jwt-secret-key-32-chars-minimum';
    env.mongodbUri = 'mongodb+srv://user:pass@cluster.mongodb.net/db';
    env.clientOrigin = 'https://shridaudadagh.in';
    env.adminEmail = 'owner@shridaudadagh.in';
    env.cloudinary.cloudName = 'test-cloud';
    env.cloudinary.apiKey = 'test-key';
    env.cloudinary.apiSecret = 'test-secret';

    env.adminPassword = '';
    assert.throws(() => assertProdEnv(), /ADMIN_PASSWORD/);
    env.adminPassword = 'ChangeMe@Braj2026!';
    assert.throws(() => assertProdEnv(), /ADMIN_PASSWORD/);
    env.adminPassword = 'weakpassword';
    assert.throws(() => assertProdEnv(), /ADMIN_PASSWORD/);
    env.adminPassword = 'Strong#BrajOwner2026';
    assert.doesNotThrow(() => assertProdEnv());

    env.nodeEnv = prevNodeEnv;
    env.jwtSecret = prevJwt;
    env.mongodbUri = prevMongo;
    env.clientOrigin = prevOrigin;
    env.adminEmail = prevEmail;
    env.adminPassword = prevPwd;
    Object.assign(env.cloudinary, prevCloudinary);

    // 8. Owner Change Password validates current password, strength rules, and invalidates older sessions
    const freshLogin2 = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.adminEmail, password: env.adminPassword }),
    });
    assert.equal(freshLogin2.status, 200);
    const oldCookie = (freshLogin2.headers.get('set-cookie') || '').split(';')[0];

    const wrongCurRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: oldCookie },
      body: JSON.stringify({ currentPassword: 'WrongPassword1!', newPassword: 'NewStrong#Password99' }),
    });
    assert.equal(wrongCurRes.status, 400);

    const weakNewRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: oldCookie },
      body: JSON.stringify({ currentPassword: env.adminPassword, newPassword: 'ChangeMe@Braj2026!' }),
    });
    assert.equal(weakNewRes.status, 400);

    const rotatedPwd = 'Updated#Govardhan2027!';
    const changeOkRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: oldCookie },
      body: JSON.stringify({ currentPassword: env.adminPassword, newPassword: rotatedPwd }),
    });
    assert.equal(changeOkRes.status, 200);
    const rotatedCookie = (changeOkRes.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(rotatedCookie.includes('sddgh_admin_token='));

    // Old session cookie must now be rejected (tokenVersion incremented)
    const oldSessionRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: oldCookie },
    });
    assert.equal(oldSessionRes.status, 401);

    // Rotated session works and login with new password works
    const newSessionRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: rotatedCookie },
    });
    assert.equal(newSessionRes.status, 200);

    const oldPwdLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.adminEmail, password: env.adminPassword }),
    });
    assert.equal(oldPwdLogin.status, 401);

    const newPwdLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.adminEmail, password: rotatedPwd }),
    });
    assert.equal(newPwdLogin.status, 200);
    const activeCookie = (newPwdLogin.headers.get('set-cookie') || '').split(';')[0];

    // 9. Phase 3: Admin updates amenities, stayInfo, yatraGuide, howToReach, faqs + public exposure
    const adminRooms2 = await (
      await fetch(`${baseUrl}/api/admin/rooms`, { headers: { Cookie: activeCookie } })
    ).json();
    const acRoom2 = adminRooms2.rooms.find((r: { slug: string }) => r.slug === 'ac');
    const amenityUpdate = await fetch(`${baseUrl}/api/admin/rooms/${acRoom2._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: activeCookie },
      body: JSON.stringify({
        amenities: [{ en: 'Attached Bathroom', hi: 'संलग्न बाथरूम' }],
      }),
    });
    assert.equal(amenityUpdate.status, 200);

    const cfgUpdate3 = await fetch(`${baseUrl}/api/admin/site-config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: activeCookie },
      body: JSON.stringify({
        stayInfo: {
          checkInTime: { en: '12:00 PM', hi: 'दोपहर 12:00 बजे' },
        },
        yatraGuide: {
          parikramaTips: { en: 'Start early morning.', hi: 'प्रातःकाल परिक्रमा प्रारंभ करें।' },
          darshanLastVerified: '2026-12-22',
          darshanTimings: [{ templeName: { en: 'Daan Ghati', hi: 'दान घाटी' }, timingText: { en: '5 AM - 10 PM', hi: 'सुबह 5 - रात 10' } }],
          festivals: [{ name: { en: 'Govardhan Puja', hi: 'गोवर्धन पूजा' }, note: { en: 'Kartik Shukla Pratipada', hi: 'कार्तिक शुक्ल प्रतिपदा' } }],
        },
        howToReach: {
          fromMathura: { distanceText: '24 km', note: { en: 'Auto/taxi available', hi: 'ऑटो/टैक्सी उपलब्ध' } },
        },
        faqs: [
          { question: { en: 'Is parking available?', hi: 'क्या पार्किंग उपलब्ध है?' }, answer: { en: 'Yes, guest parking is provided.', hi: 'जी हाँ, पार्किंग सुविधा उपलब्ध है।' } },
        ],
      }),
    });
    assert.equal(cfgUpdate3.status, 200);

    const pub3 = await (await fetch(`${baseUrl}/api/public/site-data`)).json();
    const acPub3 = pub3.rooms.find((r: { slug: string }) => r.slug === 'ac');
    assert.equal(acPub3.amenities.length, 1);
    assert.equal(pub3.stayInfo.checkInTime.en, '12:00 PM');
    assert.equal(pub3.yatraGuide.darshanLastVerified, '2026-12-22');
    assert.equal(pub3.howToReach.fromMathura.distanceText, '24 km');
    assert.equal(pub3.faqs.length, 1);

    const privacyRouteRes = await fetch(`${baseUrl}/privacy-policy`);
    assert.equal(privacyRouteRes.status, 200);

    const unknownUrlRes = await fetch(`${baseUrl}/definitely-unknown-route-xyz`);
    assert.equal(unknownUrlRes.status, 404);

    // 10. Non-blocking owner email notification: enquiry STILL saves (201) if mailer throws
    setMailTransportForTesting(async () => {
      throw new Error('Simulated SMTP outage');
    });
    const ci3 = new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10);
    const co3 = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const mailFailEnquiry = await fetch(`${baseUrl}/api/public/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Meera Devi',
        mobile: '9876543233',
        checkIn: ci3,
        checkOut: co3,
        roomType: 'ac',
        numRooms: 1,
        numGuests: 2,
      }),
    });
    assert.equal(mailFailEnquiry.status, 201);
    setMailTransportForTesting(null);

    // 11. Sharp image upload compression produces valid optimized WebP/PNG buffers
    const sharpMod = (await import('sharp')).default;
    const rawPng = await sharpMod({
      create: { width: 2400, height: 1200, channels: 3, background: { r: 20, g: 34, b: 74 } },
    })
      .png()
      .toBuffer();
    const compressedPng = await compressUploadedImage(rawPng, 'image/png');
    const meta = await sharpMod(compressedPng).metadata();
    assert.equal(meta.width, 1920);
  });

  it('enforces secure post-confirmation guest ID upload links, owner-only access, and retention cleanup', async () => {
    const mockCloudStore = new Map<string, { buffer: Buffer; mimeType: string }>();
    setPrivateIdStorageForTesting({
      upload: async (buffer, mimetype, storageKey, format) => {
        const fullKey = `mock-cloud/guest-id-docs/${storageKey}`;
        mockCloudStore.set(fullKey, { buffer, mimeType: mimetype });
        return { storageKey: fullKey, storage: 'cloudinary', format, mimeType: mimetype };
      },
      fetch: async (storageKey) => {
        const item = mockCloudStore.get(storageKey);
        if (!item) throw Object.assign(new Error('Not found'), { code: 'ENOENT' });
        return item.buffer;
      },
      delete: async (storageKey) => {
        mockCloudStore.delete(storageKey);
      },
    });

    try {
      const ownerLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: env.adminEmail, password: 'Updated#Govardhan2027!' }),
      });
      assert.equal(ownerLogin.status, 200);
      const ownerCookie = (ownerLogin.headers.get('set-cookie') || '').split(';')[0];

      // Create a staff account to verify staff is blocked from ID documents
      const bcrypt = (await import('bcryptjs')).default;
      await AdminUser.create({
        email: 'staff@shridaudadagh.in',
        name: 'Front Desk Staff',
        passwordHash: await bcrypt.hash('StaffPass#Braj2026', 10),
        role: 'staff',
        isActive: true,
      });
      const staffLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'staff@shridaudadagh.in', password: 'StaffPass#Braj2026' }),
      });
      assert.equal(staffLogin.status, 200);
      const staffCookie = (staffLogin.headers.get('set-cookie') || '').split(';')[0];

      const ci = new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10);
      const co = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
      const createEnq = await fetch(`${baseUrl}/api/public/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Vikram Singh',
          mobile: '9876543244',
          checkIn: ci,
          checkOut: co,
          roomType: 'ac',
          numRooms: 1,
          numGuests: 2,
          language: 'en',
        }),
      });
      assert.equal(createEnq.status, 201);
      const { enquiryId } = await createEnq.json();

      // 1. Wrong token returns 404 with uniform message + phone
      const wrongTokenRes = await fetch(`${baseUrl}/api/public/id-upload/invalid_token_12345`);
      assert.equal(wrongTokenRes.status, 404);
      const wrongBody = await wrongTokenRes.json();
      assert.ok(wrongBody.contactNumber);

      // 2. Owner confirms booking -> generates 48h upload link + WhatsApp URL
      const confirmRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ status: 'Confirmed' }),
      });
      assert.equal(confirmRes.status, 200);
      const confirmBody = await confirmRes.json();
      assert.equal(confirmBody.enquiry.idUploadStatus, 'Link created');
      assert.ok(confirmBody.idUploadLink.includes('/upload-id/'));
      assert.ok(confirmBody.whatsappIdUrl.startsWith('https://wa.me/919876543244?text='));
      const token1 = confirmBody.idUploadLink.split('/upload-id/')[1];

      // Confirming again must NOT silently create a second link
      const reconfirmRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ status: 'Confirmed' }),
      });
      assert.equal(reconfirmRes.status, 200);
      assert.equal((await reconfirmRes.json()).idUploadLink, undefined);

      // 3. Valid token returns booking summary
      const infoRes = await fetch(`${baseUrl}/api/public/id-upload/${token1}`);
      assert.equal(infoRes.status, 200);
      const info = await infoRes.json();
      assert.equal(info.firstName, 'Vikram');
      assert.equal(info.bookingStatus, 'Confirmed');
      assert.equal(info.numGuests, 2);

      // 4. Rejects Aadhaar, spoofed magic bytes, and oversized (> 5 MB) file without burning link
      const aadhaarForm = new FormData();
      aadhaarForm.append('image', new Blob([Uint8Array.from(validIdImage)], { type: 'image/png' }), 'id.png');
      aadhaarForm.append('guestNumber', '1');
      aadhaarForm.append('idType', 'aadhaar');
      const aadhaarRes = await fetch(`${baseUrl}/api/public/id-upload/${token1}/file`, {
        method: 'POST',
        body: aadhaarForm,
      });
      assert.equal(aadhaarRes.status, 400);

      const fakeForm = new FormData();
      fakeForm.append('image', new Blob([Buffer.from('not-an-image')], { type: 'image/png' }), 'fake.png');
      fakeForm.append('guestNumber', '1');
      fakeForm.append('idType', 'voter_id');
      const fakeRes = await fetch(`${baseUrl}/api/public/id-upload/${token1}/file`, {
        method: 'POST',
        body: fakeForm,
      });
      assert.equal(fakeRes.status, 400);

      const bigForm = new FormData();
      bigForm.append('image', new Blob([Buffer.alloc(5 * 1024 * 1024 + 100)], { type: 'image/png' }), 'big.png');
      bigForm.append('guestNumber', '1');
      bigForm.append('idType', 'voter_id');
      const bigRes = await fetch(`${baseUrl}/api/public/id-upload/${token1}/file`, {
        method: 'POST',
        body: bigForm,
      });
      assert.equal(bigRes.status, 400);

      // 5. Upload valid front ID for Guest 1
      const okForm = new FormData();
      okForm.append('image', new Blob([Uint8Array.from(validIdImage)], { type: 'image/png' }), 'voter.png');
      okForm.append('guestNumber', '1');
      okForm.append('idType', 'voter_id');
      okForm.append('side', 'front');
      const up1 = await fetch(`${baseUrl}/api/public/id-upload/${token1}/file`, {
        method: 'POST',
        body: okForm,
      });
      assert.equal(up1.status, 201);
      const { fileToken: f1 } = await up1.json();

      // Too many guests rejected without burning link
      const tooManyRes = await fetch(`${baseUrl}/api/public/id-upload/${token1}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent: true,
          consentVersion: 'v2-test',
          guests: [
            { guestNumber: 1, guestName: 'Vikram Singh', idType: 'voter_id', frontFileToken: f1 },
            { guestNumber: 2, guestName: 'Guest Two', idType: 'passport', frontFileToken: f1 },
            { guestNumber: 3, guestName: 'Guest Three', idType: 'passport', frontFileToken: f1 },
          ],
        }),
      });
      assert.equal(tooManyRes.status, 400);

      // 6. Parallel submit: only ONE succeeds (200), second gets 404
      const submitPayload = JSON.stringify({
        consent: true,
        consentVersion: 'v2-test',
        guests: [{ guestNumber: 1, guestName: 'Vikram Singh', idType: 'voter_id', frontFileToken: f1 }],
      });
      const [s1, s2] = await Promise.all([
        fetch(`${baseUrl}/api/public/id-upload/${token1}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: submitPayload,
        }),
        fetch(`${baseUrl}/api/public/id-upload/${token1}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: submitPayload,
        }),
      ]);
      assert.deepEqual([s1.status, s2.status].sort(), [200, 404]);

      // 7. Reuse after submit fails (404)
      const reuseRes = await fetch(`${baseUrl}/api/public/id-upload/${token1}`);
      assert.equal(reuseRes.status, 404);

      // 8. Admin access without login -> 401; Staff role -> 403; Owner -> 200 with no-store & audit log
      const noAuthRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}/id-proofs`);
      assert.equal(noAuthRes.status, 401);

      const staffListRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}/id-proofs`, {
        headers: { Cookie: staffCookie },
      });
      assert.equal(staffListRes.status, 403);

      const ownerListRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}/id-proofs`, {
        headers: { Cookie: ownerCookie },
      });
      assert.equal(ownerListRes.status, 200);
      const { proofs, auditLogs } = await ownerListRes.json();
      assert.equal(proofs.length, 1);
      assert.equal(auditLogs[0].action, 'view_list');

      const streamRes = await fetch(
        `${baseUrl}/api/admin/enquiries/${enquiryId}/id-proofs/${proofs[0].proofId}`,
        { headers: { Cookie: ownerCookie } }
      );
      assert.equal(streamRes.status, 200);
      assert.equal(streamRes.headers.get('cache-control'), 'private, no-store');

      // 9. Request re-upload revokes old link & creates new link; expiry & automatic deletion work
      const reuploadRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}/id-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ mode: 'reupload' }),
      });
      assert.equal(reuploadRes.status, 200);
      const token2 = (await reuploadRes.json()).idUploadLink.split('/upload-id/')[1];
      assert.notEqual(token2, token1);

      await Enquiry.updateOne(
        { _id: enquiryId },
        { $set: { idUploadTokenExpiresAt: new Date(Date.now() - 1000) } }
      );
      const expiredTokenRes = await fetch(`${baseUrl}/api/public/id-upload/${token2}`);
      assert.equal(expiredTokenRes.status, 404);

      await PrivateIdProof.updateOne(
        { _id: proofs[0].proofId },
        { $set: { expiresAt: new Date(Date.now() - 1000) } }
      );
      assert.equal(await cleanupExpiredIdProofs(), 1);
      assert.equal(mockCloudStore.size, 0);

      // 10. Cancelling booking revokes active link
      const newLinkRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}/id-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ mode: 'new' }),
      });
      const token3 = (await newLinkRes.json()).idUploadLink.split('/upload-id/')[1];
      const cancelRes = await fetch(`${baseUrl}/api/admin/enquiries/${enquiryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
        body: JSON.stringify({ status: 'Cancelled' }),
      });
      assert.equal(cancelRes.status, 200);
      assert.equal((await fetch(`${baseUrl}/api/public/id-upload/${token3}`)).status, 404);
    } finally {
      setPrivateIdStorageForTesting(null);
    }
  });
});
