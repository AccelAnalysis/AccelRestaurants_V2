import firebaseFunctionsTest from 'firebase-functions-test';

const testEnv = firebaseFunctionsTest();

const mockDocUpdate = jest.fn();
const mockDocGet = jest.fn();
const mockDocSet = jest.fn();
const mockCollectionAdd = jest.fn();
const mockCollectionWhereGet = jest.fn();

const mockDb = {
  doc: jest.fn((path: string) => ({
    path,
    get: (...args: unknown[]) => mockDocGet(path, ...args),
    update: (...args: unknown[]) => mockDocUpdate(path, ...args),
    set: (...args: unknown[]) => mockDocSet(path, ...args),
  })),
  collection: jest.fn((path: string) => ({
    path,
    add: (...args: unknown[]) => mockCollectionAdd(path, ...args),
    where: jest.fn(() => ({
      limit: jest.fn(() => ({ get: () => mockCollectionWhereGet(path) })),
      get: () => mockCollectionWhereGet(path),
    })),
  })),
};

jest.doMock('firebase-admin', () => {
  const firestore = jest.fn(() => mockDb);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (firestore as any).Timestamp = {
    now: () => ({ toMillis: () => 1700000000000, seconds: 1700000000 }),
    fromMillis: (ms: number) => {
      if (!Number.isFinite(ms)) throw new Error('Invalid Timestamp millis: NaN');
      return { toMillis: () => ms, seconds: Math.floor(ms / 1000) };
    },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (firestore as any).FieldValue = {
    serverTimestamp: jest.fn(() => ({ __type: 'serverTimestamp' })),
    arrayUnion: jest.fn((...values: unknown[]) => ({ __type: 'arrayUnion', values })),
    arrayRemove: jest.fn((...values: unknown[]) => ({ __type: 'arrayRemove', values })),
    increment: jest.fn((n: number) => ({ __type: 'increment', n })),
    delete: jest.fn(() => ({ __type: 'delete' })),
  };

  return {
    initializeApp: jest.fn(),
    firestore,
    storage: jest.fn(() => ({ bucket: jest.fn() })),
    auth: jest.fn(() => ({ getUser: jest.fn() })),
  };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const myFunctions = require('./index') as typeof import('./index');

describe('Cloud Functions Security & Billing Hardening', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    testEnv.cleanup();
  });

  test('sendInviteEmail should throw if not authenticated', async () => {
    const wrapped = testEnv.wrap(myFunctions.sendInviteEmail);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect((wrapped as any)({} as any, { auth: undefined } as any)).rejects.toThrow('User must be logged in');
  });

  test('sendInviteEmail should validate required fields before database access', async () => {
    const wrapped = testEnv.wrap(myFunctions.sendInviteEmail);
    const context = {
      auth: {
        uid: 'test-user',
        token: { email: 'test@example.com' },
      },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect((wrapped as any)({} as any, context as any)).rejects.toThrow('Missing required fields');
  });

  test('extractSubscriptionPeriodEnd reads Stripe 2025-12-15.clover items[0].current_period_end and guards NaN', () => {
    expect(
      myFunctions.extractSubscriptionPeriodEnd({
        items: { data: [{ current_period_end: 1800000000 }] },
      })
    ).toBe(1800000000);

    // Legacy fallback
    expect(myFunctions.extractSubscriptionPeriodEnd({ current_period_end: 1750000000 })).toBe(1750000000);

    // Missing / invalid values never produce NaN
    expect(myFunctions.extractSubscriptionPeriodEnd({ items: { data: [{}] } })).toBeNull();
    expect(myFunctions.extractSubscriptionPeriodEnd({ current_period_end: Number.NaN })).toBeNull();
    expect(myFunctions.extractSubscriptionPeriodEnd(null)).toBeNull();
  });

  test('buildSubscriptionUpdateFields hydrates clover period end, plan, subscriptionId, and add-ons', () => {
    const fields = myFunctions.buildSubscriptionUpdateFields({
      id: 'sub_123',
      customer: 'cus_abc',
      status: 'active',
      cancel_at_period_end: false,
      metadata: { orgId: 'org_1', purchasedScreens: '3', purchasedSeats: '2' },
      items: {
        data: [
          {
            current_period_end: 1800000000,
            price: {
              metadata: { planName: 'Growth' },
              product: { name: 'Growth Plan' },
            },
          },
        ],
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    expect(fields.subscriptionId).toBe('sub_123');
    expect(fields.stripeCustomerId).toBe('cus_abc');
    expect(fields.subscriptionStatus).toBe('active');
    expect(fields.plan).toBe('Growth');
    expect(fields.purchasedScreens).toBe(3);
    expect(fields.purchasedSeats).toBe(2);
    expect(fields.subscriptionPeriodEnd).toBeDefined();
  });

  test('handleSubscriptionUpdated resolves orgId via metadata fallback without throwing on clover payload', async () => {
    mockDocUpdate.mockResolvedValueOnce(undefined);
    await myFunctions.handleSubscriptionUpdated({
      id: 'sub_clover_1',
      customer: 'cus_new',
      status: 'active',
      cancel_at_period_end: false,
      metadata: { orgId: 'org_meta_1', purchasedScreens: '1' },
      items: { data: [{ current_period_end: 1800000000, price: { metadata: { planName: 'Basic' } } }] },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    expect(mockDocUpdate).toHaveBeenCalledWith(
      'organizations/org_meta_1',
      expect.objectContaining({
        subscriptionId: 'sub_clover_1',
        stripeCustomerId: 'cus_new',
        plan: 'Basic',
        purchasedScreens: 1,
        subscriptionStatus: 'active',
      })
    );
  });

  test('createStripeCheckoutSession rejects non-orgAdmin members and disallowed redirect URLs', async () => {
    const wrapped = testEnv.wrap(myFunctions.createStripeCheckoutSession);

    // Disallowed redirect URL
    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (wrapped as any)(
        {
          priceId: 'price_live_123',
          successUrl: 'https://evil.example/steal',
          cancelUrl: 'https://displays.accelanalysis.com/admin/subscription',
        },
        { auth: { uid: 'user_1', token: { firebase: { sign_in_provider: 'password' } } } }
      )
    ).rejects.toThrow('Invalid checkout redirect URL');

    // Regular member (not orgAdmin, not superAdmin)
    mockDocGet.mockImplementation(async (path: string) => {
      if (path === 'users/member_1') return { exists: true, data: () => ({ orgId: 'org_1', platformRole: 'user' }) };
      if (path === 'organizations/org_1/members/member_1') return { exists: true, data: () => ({ role: 'user', status: 'active' }) };
      return { exists: false, data: () => undefined };
    });

    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (wrapped as any)(
        {
          priceId: 'price_live_123',
          successUrl: 'https://displays.accelanalysis.com/admin/subscription?success=true',
          cancelUrl: 'https://displays.accelanalysis.com/admin/subscription?canceled=true',
        },
        { auth: { uid: 'member_1', token: { firebase: { sign_in_provider: 'password' } } } }
      )
    ).rejects.toThrow('Only organization administrators can manage billing');
  });

  test('createStripePortalSession rejects non-orgAdmin members', async () => {
    const wrapped = testEnv.wrap(myFunctions.createStripePortalSession);
    mockDocGet.mockImplementation(async (path: string) => {
      if (path === 'users/member_2') return { exists: true, data: () => ({ orgId: 'org_1', platformRole: 'user' }) };
      if (path === 'organizations/org_1/members/member_2') return { exists: true, data: () => ({ role: 'locationUser', status: 'active' }) };
      return { exists: false, data: () => undefined };
    });

    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (wrapped as any)(
        { returnUrl: 'https://displays.accelanalysis.com/admin/subscription' },
        { auth: { uid: 'member_2', token: { firebase: { sign_in_provider: 'password' } } } }
      )
    ).rejects.toThrow('Only organization administrators can manage billing');
  });

  test('DESIGN_SERVICES_ENABLED = false gates all designer Cloud Functions', async () => {
    expect(myFunctions.DESIGN_SERVICES_ENABLED).toBe(false);
    const ctx = { auth: { uid: 'admin_1', token: { email: 'admin@example.com' } } };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect((testEnv.wrap(myFunctions.sendDesignerInviteEmail) as any)({ inviteId: 'i', email: 'a@b.com', name: 'A' }, ctx)).rejects.toThrow('Design services are currently disabled');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect((testEnv.wrap(myFunctions.acceptDesignerInvite) as any)({ inviteId: 'i', token: 't' }, ctx)).rejects.toThrow('Design services are currently disabled');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect((testEnv.wrap(myFunctions.createStripeConnectAccountLink) as any)({ designerId: 'd', returnUrl: 'https://displays.accelanalysis.com' }, ctx)).rejects.toThrow('Design services are currently disabled');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect((testEnv.wrap(myFunctions.payoutDesigner) as any)({ jobId: 'j', designerId: 'd', amount: 100 }, ctx)).rejects.toThrow('Design services are currently disabled');
  });

  test('fetchSocialFeed requires non-anonymous auth and validates social account handle', async () => {
    const wrapped = testEnv.wrap(myFunctions.fetchSocialFeed);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await expect((wrapped as any)({ platform: 'instagram', account: 'valid_user' }, { auth: undefined })).rejects.toThrow('Authenticated user required');

    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (wrapped as any)(
        { platform: 'instagram', account: '../../me?fields=token#' },
        { auth: { uid: 'u1', token: { firebase: { sign_in_provider: 'password' } } } }
      )
    ).rejects.toThrow('Invalid social account handle');

    expect(myFunctions.isValidSocialHandle('bubba.n.franks_bbq')).toBe(true);
    expect(myFunctions.isValidSocialHandle('../etc/passwd')).toBe(false);
  });

  test('escapeHtml neutralizes HTML injection payloads for submitForm emails', () => {
    expect(myFunctions.escapeHtml('<script>alert("xss")</script>')).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(myFunctions.escapeHtml("O'Brien & Co.")).toBe('O&#39;Brien &amp; Co.');
  });
});
