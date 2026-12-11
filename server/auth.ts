import crypto from 'node:crypto';

export interface AccountRecord {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  address?: string | null;
  language?: string | null;
  password_hash: string;
  status: 'ACTIVE' | 'LOCKED' | 'PENDING' | 'DELETED';
  roles: string[];
  supplier_id?: string | null;
  supplier_status?: string | null;
  token_version: number;
  failed_login_count: number;
  created_at: string;
  last_login_at?: string;
}

export interface SupplierRecord {
  id: string;
  account_id: string;
  name: string;
  contact_email?: string | null;
  phone?: string | null;
  description?: string | null;
  website_url?: string | null;
  status: string;
  created_at: string;
}

interface RefreshSession {
  id: string;
  account_id: string;
  token_hash: string;
  expires_at: number;
  revoked_at?: number;
}

const accountsById = new Map<string, AccountRecord>();
const accountsByEmail = new Map<string, AccountRecord>();
const refreshSessions = new Map<string, RefreshSession>();
const suppliersById = new Map<string, SupplierRecord>();

const SECRET = process.env.JWT_SECRET_KEY || crypto.randomBytes(32).toString('hex');
const ACCESS_TTL_SECONDS = (Number(process.env.ACCESS_TOKEN_EXPIRE_MINUTES) || 30) * 60;
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

// Seed sample supplier matching server/locations.ts
const SUPPLIER_1_ID = '11111111-1111-4111-8111-111111111111';
const SUPPLIER_2_ID = '22222222-2222-4222-8222-222222222222';
suppliersById.set(SUPPLIER_1_ID, {
  id: SUPPLIER_1_ID,
  account_id: '00000000-0000-4000-8000-000000000011',
  name: 'Dalat Heritage Tours (Mẫu)',
  contact_email: 'sample-supplier@dalattravel.local',
  phone: '02633822342',
  description: 'Đối tác lữ hành và điểm tham quan sinh thái Đà Lạt.',
  status: 'APPROVED',
  created_at: '2026-12-01T08:00:00.000Z',
});
suppliersById.set(SUPPLIER_2_ID, {
  id: SUPPLIER_2_ID,
  account_id: '00000000-0000-4000-8000-000000000012',
  name: 'Cao Nguyên Coffee & Culture (Mẫu)',
  contact_email: 'coffee-partner@dalattravel.local',
  phone: '0938622234',
  description: 'Chuỗi không gian cà phê và ẩm thực địa phương Đà Lạt.',
  status: 'APPROVED',
  created_at: '2026-12-01T08:00:00.000Z',
});

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function signToken(payload: Record<string, unknown>, ttlSeconds: number): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }));
  const sig = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string): Record<string, unknown> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token format');
  }
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error('Invalid token signature');
  }
  const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
  if (typeof decoded.exp !== 'number' || decoded.exp <= Math.floor(Date.now() / 1000)) {
    throw new Error('Token expired');
  }
  return decoded;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export class AuthServiceError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function toPublicAccount(account: AccountRecord) {
  return {
    id: account.id,
    email: account.email,
    full_name: account.full_name,
    phone: account.phone ?? null,
    address: account.address ?? null,
    language: account.language ?? 'vi',
    supplier_status: account.supplier_status ?? null,
    status: account.status,
    roles: account.roles,
    created_at: account.created_at,
  };
}

export function registerTourist(email: string, password: string, fullName: string, phone?: string | null) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new AuthServiceError(422, 'Email không hợp lệ');
  }
  if (!password || password.length < 8) {
    throw new AuthServiceError(422, 'Mật khẩu phải có ít nhất 8 ký tự');
  }
  if (accountsByEmail.has(normalizedEmail)) {
    throw new AuthServiceError(409, 'Email đã được đăng ký');
  }

  const account: AccountRecord = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    full_name: fullName.trim() || normalizedEmail.split('@')[0],
    phone: phone ?? null,
    language: 'vi',
    password_hash: hashPassword(password),
    status: 'ACTIVE',
    roles: ['TOURIST'],
    token_version: 1,
    failed_login_count: 0,
    created_at: new Date().toISOString(),
  };

  accountsById.set(account.id, account);
  accountsByEmail.set(account.email, account);
  return toPublicAccount(account);
}

export function registerSupplier(payload: {
  email: string;
  password: string;
  business_name: string;
  contact_email?: string;
  phone?: string;
  description?: string;
  website_url?: string;
}) {
  const normalizedEmail = payload.email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new AuthServiceError(422, 'Email không hợp lệ');
  }
  if (!payload.password || payload.password.length < 8) {
    throw new AuthServiceError(422, 'Mật khẩu phải có ít nhất 8 ký tự');
  }
  if (accountsByEmail.has(normalizedEmail)) {
    throw new AuthServiceError(409, 'Email đã được đăng ký');
  }

  const accountId = crypto.randomUUID();
  const supplierId = crypto.randomUUID();
  const supplier: SupplierRecord = {
    id: supplierId,
    account_id: accountId,
    name: payload.business_name.trim(),
    contact_email: payload.contact_email || normalizedEmail,
    phone: payload.phone ?? null,
    description: payload.description ?? null,
    website_url: payload.website_url ?? null,
    status: 'PENDING',
    created_at: new Date().toISOString(),
  };
  suppliersById.set(supplierId, supplier);

  const account: AccountRecord = {
    id: accountId,
    email: normalizedEmail,
    full_name: supplier.name,
    phone: payload.phone ?? null,
    language: 'vi',
    password_hash: hashPassword(payload.password),
    status: 'ACTIVE',
    roles: ['SUPPLIER'],
    supplier_id: supplierId,
    supplier_status: 'PENDING',
    token_version: 1,
    failed_login_count: 0,
    created_at: supplier.created_at,
  };

  accountsById.set(account.id, account);
  accountsByEmail.set(account.email, account);
  return toPublicAccount(account);
}

export function bootstrapAdmin(payload: {
  email: string;
  password: string;
  full_name: string;
  bootstrap_secret: string;
}) {
  const expectedSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
  if (!expectedSecret) {
    throw new AuthServiceError(403, 'ADMIN_BOOTSTRAP_SECRET chưa được cấu hình');
  }
  if (payload.bootstrap_secret !== expectedSecret) {
    throw new AuthServiceError(403, 'Mã bí mật khởi tạo Admin không hợp lệ');
  }
  const hasAdmin = Array.from(accountsById.values()).some((a) => a.roles.includes('ADMIN'));
  if (hasAdmin) {
    throw new AuthServiceError(409, 'Hệ thống đã có tài khoản Quản trị viên');
  }
  const normalizedEmail = payload.email.trim().toLowerCase();
  const account: AccountRecord = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    full_name: payload.full_name.trim(),
    language: 'vi',
    password_hash: hashPassword(payload.password),
    status: 'ACTIVE',
    roles: ['ADMIN'],
    token_version: 1,
    failed_login_count: 0,
    created_at: new Date().toISOString(),
  };
  accountsById.set(account.id, account);
  accountsByEmail.set(account.email, account);
  return toPublicAccount(account);
}

export function loginAccount(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const account = accountsByEmail.get(normalizedEmail);
  if (!account || account.status !== 'ACTIVE') {
    throw new AuthServiceError(401, 'Email hoặc mật khẩu không chính xác');
  }
  if (!verifyPassword(password, account.password_hash)) {
    account.failed_login_count += 1;
    if (account.failed_login_count >= 5) {
      account.status = 'LOCKED';
    }
    throw new AuthServiceError(401, 'Email hoặc mật khẩu không chính xác');
  }

  account.failed_login_count = 0;
  account.last_login_at = new Date().toISOString();

  const sessionId = crypto.randomUUID();
  const accessToken = signToken(
    { sub: account.id, roles: account.roles, type: 'access', ver: account.token_version },
    ACCESS_TTL_SECONDS,
  );
  const refreshToken = signToken(
    { sub: account.id, sid: sessionId, type: 'refresh', ver: account.token_version },
    REFRESH_TTL_SECONDS,
  );

  refreshSessions.set(sessionId, {
    id: sessionId,
    account_id: account.id,
    token_hash: hashToken(refreshToken),
    expires_at: Date.now() + REFRESH_TTL_SECONDS * 1000,
  });

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: 'bearer',
  };
}

export function refreshSessionToken(refreshToken: string) {
  let payload: Record<string, unknown>;
  try {
    payload = verifyToken(refreshToken);
  } catch {
    throw new AuthServiceError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
  }
  if (payload.type !== 'refresh' || typeof payload.sid !== 'string' || typeof payload.sub !== 'string') {
    throw new AuthServiceError(401, 'Token làm mới không hợp lệ');
  }
  const session = refreshSessions.get(payload.sid);
  const account = accountsById.get(payload.sub);
  if (
    !account ||
    account.status !== 'ACTIVE' ||
    !session ||
    session.revoked_at ||
    session.expires_at <= Date.now() ||
    session.token_hash !== hashToken(refreshToken) ||
    payload.ver !== account.token_version
  ) {
    throw new AuthServiceError(401, 'Phiên đăng nhập không hợp lệ');
  }

  session.revoked_at = Date.now();
  const nextSessionId = crypto.randomUUID();
  const nextAccess = signToken(
    { sub: account.id, roles: account.roles, type: 'access', ver: account.token_version },
    ACCESS_TTL_SECONDS,
  );
  const nextRefresh = signToken(
    { sub: account.id, sid: nextSessionId, type: 'refresh', ver: account.token_version },
    REFRESH_TTL_SECONDS,
  );
  refreshSessions.set(nextSessionId, {
    id: nextSessionId,
    account_id: account.id,
    token_hash: hashToken(nextRefresh),
    expires_at: Date.now() + REFRESH_TTL_SECONDS * 1000,
  });

  return {
    access_token: nextAccess,
    refresh_token: nextRefresh,
    token_type: 'bearer',
  };
}

export function logoutSession(refreshToken: string) {
  let payload: Record<string, unknown>;
  try {
    payload = verifyToken(refreshToken);
  } catch {
    throw new AuthServiceError(401, 'Token làm mới không hợp lệ');
  }
  if (typeof payload.sid !== 'string') {
    throw new AuthServiceError(401, 'Token làm mới không hợp lệ');
  }
  const session = refreshSessions.get(payload.sid);
  if (!session || session.revoked_at) {
    throw new AuthServiceError(401, 'Phiên đăng nhập đã kết thúc');
  }
  session.revoked_at = Date.now();
}

export function getAccountFromBearer(authHeader: string | undefined): AccountRecord {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AuthServiceError(401, 'Chưa cung cấp thông tin xác thực');
  }
  const token = authHeader.slice(7).trim();
  let payload: Record<string, unknown>;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AuthServiceError(401, 'Token không hợp lệ hoặc đã hết hạn');
  }
  if (payload.type !== 'access' || typeof payload.sub !== 'string') {
    throw new AuthServiceError(401, 'Token truy cập không hợp lệ');
  }
  const account = accountsById.get(payload.sub);
  if (!account || account.status !== 'ACTIVE' || payload.ver !== account.token_version) {
    throw new AuthServiceError(401, 'Tài khoản không khả dụng');
  }
  return account;
}

export function getOptionalAccountFromBearer(authHeader: string | undefined): AccountRecord | null {
  if (!authHeader) return null;
  return getAccountFromBearer(authHeader);
}

export function updateAccountProfile(
  accountId: string,
  payload: { full_name?: string; phone?: string; address?: string; language?: string },
) {
  const account = accountsById.get(accountId);
  if (!account) throw new AuthServiceError(404, 'Không tìm thấy tài khoản');
  if (payload.full_name !== undefined) account.full_name = payload.full_name;
  if (payload.phone !== undefined) account.phone = payload.phone;
  if (payload.address !== undefined) account.address = payload.address;
  if (payload.language !== undefined) account.language = payload.language;
  return toPublicAccount(account);
}

export function changeAccountPassword(accountId: string, currentPassword: string, newPassword: string) {
  const account = accountsById.get(accountId);
  if (!account || account.status !== 'ACTIVE') {
    throw new AuthServiceError(401, 'Tài khoản không khả dụng');
  }
  if (!verifyPassword(currentPassword, account.password_hash)) {
    throw new AuthServiceError(401, 'Mật khẩu hiện tại không đúng');
  }
  if (!newPassword || newPassword.length < 8) {
    throw new AuthServiceError(422, 'Mật khẩu mới phải có ít nhất 8 ký tự');
  }
  account.password_hash = hashPassword(newPassword);
  account.token_version += 1;
}

export function getSupplierById(supplierId: string): SupplierRecord | undefined {
  return suppliersById.get(supplierId);
}

export function listAllSuppliers(): SupplierRecord[] {
  return Array.from(suppliersById.values());
}

export function updateSupplierRecord(supplierId: string, patch: Partial<SupplierRecord>): SupplierRecord {
  const sup = suppliersById.get(supplierId);
  if (!sup) throw new AuthServiceError(404, 'Không tìm thấy nhà cung cấp');
  Object.assign(sup, patch);
  return sup;
}

export function listAllAccounts() {
  return Array.from(accountsById.values()).map(toPublicAccount);
}

export function setAccountStatus(accountId: string, status: AccountRecord['status']) {
  const acc = accountsById.get(accountId);
  if (!acc) throw new AuthServiceError(404, 'Không tìm thấy tài khoản');
  acc.status = status;
  return toPublicAccount(acc);
}

export function getBootstrapStatus() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@dalattravel.local').trim().toLowerCase();
  const supEmail = (process.env.SEED_SUPPLIER_EMAIL || 'supplier@dalattravel.local').trim().toLowerCase();
  const touEmail = (process.env.SEED_TOURIST_EMAIL || 'tourist@dalattravel.local').trim().toLowerCase();
  const hasAdmin = Array.from(accountsById.values()).some((a) => a.roles.includes('ADMIN'));
  return {
    has_admin: hasAdmin,
    requires_secret: false,
    accounts: [
      { role: 'ADMIN', email: adminEmail, exists: accountsByEmail.has(adminEmail) },
      { role: 'SUPPLIER', email: supEmail, exists: accountsByEmail.has(supEmail) },
      { role: 'TOURIST', email: touEmail, exists: accountsByEmail.has(touEmail) },
    ],
  };
}

export function bootstrapStarterAccounts(payload: {
  password: string;
  admin_email?: string;
  supplier_email?: string;
  tourist_email?: string;
  bootstrap_secret?: string;
}) {
  const hasAdmin = Array.from(accountsById.values()).some((a) => a.roles.includes('ADMIN'));
  if (hasAdmin) {
    throw new AuthServiceError(409, 'Hệ thống đã có tài khoản Quản trị viên');
  }
  if (!payload.password || payload.password.length < 8) {
    throw new AuthServiceError(422, 'Mật khẩu phải có ít nhất 8 ký tự');
  }

  const passwordHash = hashPassword(payload.password);
  const now = new Date().toISOString();
  const created: ReturnType<typeof toPublicAccount>[] = [];

  const adminEmail = (payload.admin_email || 'admin@dalattravel.local').trim().toLowerCase();
  if (accountsByEmail.has(adminEmail)) {
    throw new AuthServiceError(409, `Email ${adminEmail} đã tồn tại`);
  }
  const adminAcc: AccountRecord = {
    id: crypto.randomUUID(),
    email: adminEmail,
    full_name: 'Quản trị viên DaLatTravel',
    language: 'vi',
    password_hash: passwordHash,
    status: 'ACTIVE',
    roles: ['ADMIN'],
    token_version: 1,
    failed_login_count: 0,
    created_at: now,
  };
  accountsById.set(adminAcc.id, adminAcc);
  accountsByEmail.set(adminAcc.email, adminAcc);
  created.push(toPublicAccount(adminAcc));

  const supEmail = (payload.supplier_email || 'supplier@dalattravel.local').trim().toLowerCase();
  if (supEmail !== adminEmail && !accountsByEmail.has(supEmail)) {
    const supId = crypto.randomUUID();
    const supAccId = crypto.randomUUID();
    suppliersById.set(supId, {
      id: supId,
      account_id: supAccId,
      name: 'Dalat Pine Heritage Partner',
      contact_email: supEmail,
      phone: '02633822342',
      description: 'Tài khoản nhà cung cấp dịch vụ du lịch Đà Lạt.',
      status: 'APPROVED',
      created_at: now,
    });
    const supAcc: AccountRecord = {
      id: supAccId,
      email: supEmail,
      full_name: 'Dalat Pine Heritage Partner',
      phone: '02633822342',
      language: 'vi',
      password_hash: passwordHash,
      status: 'ACTIVE',
      roles: ['SUPPLIER'],
      supplier_id: supId,
      supplier_status: 'APPROVED',
      token_version: 1,
      failed_login_count: 0,
      created_at: now,
    };
    accountsById.set(supAcc.id, supAcc);
    accountsByEmail.set(supAcc.email, supAcc);
    created.push(toPublicAccount(supAcc));
  }

  const touEmail = (payload.tourist_email || 'tourist@dalattravel.local').trim().toLowerCase();
  if (touEmail !== adminEmail && touEmail !== supEmail && !accountsByEmail.has(touEmail)) {
    const touAcc: AccountRecord = {
      id: crypto.randomUUID(),
      email: touEmail,
      full_name: 'Du khách Đà Lạt',
      language: 'vi',
      password_hash: passwordHash,
      status: 'ACTIVE',
      roles: ['TOURIST'],
      token_version: 1,
      failed_login_count: 0,
      created_at: now,
    };
    accountsById.set(touAcc.id, touAcc);
    accountsByEmail.set(touAcc.email, touAcc);
    created.push(toPublicAccount(touAcc));
  }

  return created;
}

export function adminCreateAccount(payload: {
  email: string;
  password: string;
  full_name: string;
  role: 'TOURIST' | 'SUPPLIER' | 'ADMIN';
  phone?: string;
}) {
  const normalizedEmail = payload.email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new AuthServiceError(422, 'Email không hợp lệ');
  }
  if (!payload.password || payload.password.length < 8) {
    throw new AuthServiceError(422, 'Mật khẩu phải có ít nhất 8 ký tự');
  }
  if (accountsByEmail.has(normalizedEmail)) {
    throw new AuthServiceError(409, 'Email đã được đăng ký');
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  let supplierId: string | null = null;
  let supplierStatus: string | null = null;

  if (payload.role === 'SUPPLIER') {
    supplierId = crypto.randomUUID();
    supplierStatus = 'APPROVED';
    suppliersById.set(supplierId, {
      id: supplierId,
      account_id: id,
      name: payload.full_name.trim(),
      contact_email: normalizedEmail,
      phone: payload.phone ?? null,
      status: 'APPROVED',
      created_at: now,
    });
  }

  const account: AccountRecord = {
    id,
    email: normalizedEmail,
    full_name: payload.full_name.trim(),
    phone: payload.phone ?? null,
    language: 'vi',
    password_hash: hashPassword(payload.password),
    status: 'ACTIVE',
    roles: [payload.role],
    supplier_id: supplierId,
    supplier_status: supplierStatus,
    token_version: 1,
    failed_login_count: 0,
    created_at: now,
  };
  accountsById.set(account.id, account);
  accountsByEmail.set(account.email, account);
  return toPublicAccount(account);
}

// Optional env-driven account seeding at startup (never hardcodes passwords)
(() => {
  const entries: Array<{
    role: 'ADMIN' | 'SUPPLIER' | 'TOURIST';
    email: string;
    password?: string;
    fullName: string;
  }> = [
    {
      role: 'ADMIN',
      email: process.env.SEED_ADMIN_EMAIL || 'admin@dalattravel.local',
      password: process.env.SEED_ADMIN_PASSWORD,
      fullName: 'Quản trị viên DaLatTravel',
    },
    {
      role: 'SUPPLIER',
      email: process.env.SEED_SUPPLIER_EMAIL || 'supplier@dalattravel.local',
      password: process.env.SEED_SUPPLIER_PASSWORD,
      fullName: 'Dalat Pine Heritage Partner',
    },
    {
      role: 'TOURIST',
      email: process.env.SEED_TOURIST_EMAIL || 'tourist@dalattravel.local',
      password: process.env.SEED_TOURIST_PASSWORD,
      fullName: 'Du khách Đà Lạt',
    },
  ];
  const now = new Date().toISOString();
  for (const item of entries) {
    const normalizedEmail = item.email.trim().toLowerCase();
    if (!normalizedEmail || !item.password || accountsByEmail.has(normalizedEmail)) continue;
    const id = crypto.randomUUID();
    let supplierId: string | null = null;
    let supplierStatus: string | null = null;
    if (item.role === 'SUPPLIER') {
      supplierId = crypto.randomUUID();
      supplierStatus = 'APPROVED';
      suppliersById.set(supplierId, {
        id: supplierId,
        account_id: id,
        name: item.fullName,
        contact_email: normalizedEmail,
        phone: '02633822342',
        description: 'Tài khoản nhà cung cấp dịch vụ du lịch Đà Lạt.',
        status: 'APPROVED',
        created_at: now,
      });
    }
    const account: AccountRecord = {
      id,
      email: normalizedEmail,
      full_name: item.fullName,
      phone: item.role === 'SUPPLIER' ? '02633822342' : null,
      language: 'vi',
      password_hash: hashPassword(item.password),
      status: 'ACTIVE',
      roles: [item.role],
      supplier_id: supplierId,
      supplier_status: supplierStatus,
      token_version: 1,
      failed_login_count: 0,
      created_at: now,
    };
    accountsById.set(account.id, account);
    accountsByEmail.set(account.email, account);
  }
})();
