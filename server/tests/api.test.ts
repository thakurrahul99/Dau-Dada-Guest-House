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
} from '../src/config/cloudinary.js';
import { PrivateIdProof } from '../src/models/PrivateIdProof.js';
import { cleanupExpiredIdProofs } from '../src/services/idProofRetention.js';
import { setMailTransportForTesting } from '../src/services/mailer.js';

let server: Server;
let baseUrl = '';
let adminCookie = '';
let validIdImage: Buffer;

async function uploadIdProof(guestNumber: number): Promise<string> {
  const form = new FormData();
  form.append(
    'image',
    new Blob([Uint8Array.from(validIdImage)], { type: 'image/png' }),
    'identity.png'
  );
  form.append('guestNumber', String(guestNumber));
  form.append('idType', 'masked_aadhaar');
  const response = await fetch(`${baseUrl}/api/public/id-proofs`, {
    method: 'POST',
    body: form,
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(typeof body.uploadToken, 'string');
  assert.equal(body.url, undefined);
  assert.equal(body.storageKey, undefined);
  return body.uploadToken;
}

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

    const proofTokens = await Promise.all(
      Array.from({ length: 4 }, (_, index) => uploadIdProof(index + 1))
    );

    const missingConsent = await fetch(`${baseUrl}/api/public/enquiries`, {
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
        idProofUploads: proofTokens,
        idProofConsent: false,
      }),
    });
    assert.equal(missingConsent.status, 400);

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
        idProofUploads: proofTokens,
        idProofConsent: true,
        specialRequests: 'Ground floor preferred',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.ok(body.whatsappUrl.startsWith('https://wa.me/919997544294?text='));
    assert.ok(body.whatsappUrl.includes('Raghav%20Sharma'));
    assert.ok(body.whatsappUrl.includes('ID%20proofs'));

    const replacementProofTokens = await Promise.all(
      Array.from({ length: 4 }, (_, index) => uploadIdProof(index + 1))
    );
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
        idProofUploads: replacementProofTokens,
        idProofConsent: true,
      }),
    });
    assert.equal(duplicateSubmission.status, 200);
    assert.equal((await duplicateSubmission.json()).enquiryId, body.enquiryId);

    const unauthenticatedProofs = await fetch(
      `${baseUrl}/api/admin/enquiries/${body.enquiryId}/id-proofs`
    );
    assert.equal(unauthenticatedProofs.status, 401);
    const proofListResponse = await fetch(
      `${baseUrl}/api/admin/enquiries/${body.enquiryId}/id-proofs`,
      { headers: { Cookie: adminCookie } }
    );
    assert.equal(proofListResponse.status, 200);
    const { proofs } = await proofListResponse.json();
    assert.equal(proofs.length, 4);
    assert.equal(JSON.stringify(proofs).includes('storageKey'), false);
    const privateProof = await PrivateIdProof.findById(proofs[0].proofId).select('+storageKey');
    assert.ok(privateProof);
    const publicFileAttempt = await fetch(`${baseUrl}/uploads/${privateProof.storageKey}`);
    assert.equal(publicFileAttempt.status, 404);
    const unauthenticatedImage = await fetch(
      `${baseUrl}/api/admin/enquiries/${body.enquiryId}/id-proofs/${proofs[0].proofId}`
    );
    assert.equal(unauthenticatedImage.status, 401);
    const imageResponse = await fetch(
      `${baseUrl}/api/admin/enquiries/${body.enquiryId}/id-proofs/${proofs[0].proofId}`,
      { headers: { Cookie: adminCookie } }
    );
    assert.equal(imageResponse.status, 200);
    assert.equal(imageResponse.headers.get('cache-control'), 'private, no-store');
    assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()), validIdImage);

    await PrivateIdProof.updateOne(
      { _id: proofs[0].proofId },
      { $set: { expiresAt: new Date(Date.now() - 1000) } }
    );
    assert.equal(await cleanupExpiredIdProofs(), 1);
    const expiredImage = await fetch(
      `${baseUrl}/api/admin/enquiries/${body.enquiryId}/id-proofs/${proofs[0].proofId}`,
      { headers: { Cookie: adminCookie } }
    );
    assert.equal(expiredImage.status, 404);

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
      idProofUploads: await Promise.all([uploadIdProof(1), uploadIdProof(2)]),
      idProofConsent: true,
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
        idProofUploads: await Promise.all([uploadIdProof(1), uploadIdProof(2)]),
        idProofConsent: true,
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
});
