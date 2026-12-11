import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  adminCreateAccount,
  AuthServiceError,
  bootstrapAdmin,
  bootstrapStarterAccounts,
  changeAccountPassword,
  getAccountFromBearer,
  getBootstrapStatus,
  getOptionalAccountFromBearer,
  getSupplierById,
  listAllAccounts,
  listAllSuppliers,
  loginAccount,
  logoutSession,
  refreshSessionToken,
  registerSupplier,
  registerTourist,
  setAccountStatus,
  toPublicAccount,
  updateAccountProfile,
  updateSupplierRecord,
} from './server/auth.ts';
import { CONSULTATION_HISTORY, generateAiConsultation, type ConsultationRequest } from './server/ai.ts';
import {
  AUDIT_LOGS_STORE,
  BOOKMARKS_STORE,
  CATEGORIES,
  getPublicLocationDetail,
  isValidUuid,
  listPublicLocations,
  PLANS_STORE,
  PREFERENCES_STORE,
  REVIEWS_STORE,
  SEEDED_LOCATIONS,
  serializeLocation,
  SERVICES_STORE,
} from './server/locations.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function problem(
  req: Request,
  res: Response,
  status: number,
  error: string,
  title: string,
  detail: string,
) {
  return res.status(status).json({
    type: `https://dalattravel.local/problems/${error}`,
    title,
    status,
    detail,
    instance: req.path,
    error,
    request_id: req.headers['x-request-id'] || crypto.randomUUID(),
  });
}

function handleAuthErr(req: Request, res: Response, err: unknown) {
  if (err instanceof AuthServiceError) {
    return problem(req, res, err.status, 'business_error', 'Auth error', err.message);
  }
  throw err;
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  const healthHandler = (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'DaLatTravel API', version: '2.0.0' });
  };
  app.get('/api/v1/health', healthHandler);
  app.get('/health', healthHandler);

  // Categories & Districts
  app.get('/api/v1/location/categories', (_req: Request, res: Response) => {
    res.json(CATEGORIES);
  });
  app.get('/api/v1/location/districts', (_req: Request, res: Response) => {
    const districts = Array.from(new Set(SEEDED_LOCATIONS.map((l) => l.district).filter(Boolean))).sort();
    res.json(districts);
  });

  // Locations CRUD
  app.get('/api/v1/location', (req: Request, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const typeId = typeof req.query.type_id === 'string' ? req.query.type_id : undefined;
    const district = typeof req.query.district === 'string' ? req.query.district : undefined;
    const supplierId = typeof req.query.supplier_id === 'string' ? req.query.supplier_id : undefined;
    const featuredOnly = req.query.featured_only === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'name';
    const minPrice = req.query.min_price ? Number(req.query.min_price) : undefined;
    const maxPrice = req.query.max_price ? Number(req.query.max_price) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const offset = req.query.offset ? Number(req.query.offset) : 0;

    res.json(
      listPublicLocations({
        search,
        type_id: typeId,
        district,
        supplier_id: supplierId,
        featured_only: featuredOnly,
        min_price: minPrice,
        max_price: maxPrice,
        limit,
        offset,
        sort,
      }),
    );
  });

  app.get('/api/v1/location/:locationId', (req: Request, res: Response) => {
    const locationId = String(req.params.locationId ?? '');
    if (!isValidUuid(locationId)) {
      return problem(req, res, 400, 'http_error', 'Invalid location id', 'Mã địa điểm không hợp lệ');
    }
    let accountId: string | null = null;
    try {
      accountId = getOptionalAccountFromBearer(req.headers.authorization)?.id ?? null;
    } catch {
      accountId = null;
    }
    const detail = getPublicLocationDetail(locationId, accountId);
    if (!detail) {
      return problem(req, res, 404, 'business_error', 'Location not found', 'Không tìm thấy địa điểm');
    }
    return res.json(detail);
  });

  app.post('/api/v1/location', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      if (!account.roles.includes('SUPPLIER') && !account.roles.includes('ADMIN')) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Chỉ nhà cung cấp mới được tạo địa điểm');
      }
      const b = req.body ?? {};
      const now = new Date().toISOString();
      const loc = {
        id: crypto.randomUUID(),
        supplier_id: account.supplier_id || '11111111-1111-4111-8111-111111111111',
        name: String(b.name || 'Địa điểm mới'),
        short_description: String(b.short_description || ''),
        address: String(b.address || 'Đà Lạt'),
        district: String(b.district || 'Phường 1'),
        description: String(b.description || b.short_description || ''),
        price_min: Number(b.price_min ?? 0),
        price_max: Number(b.price_max ?? 0),
        latitude: 11.94,
        longitude: 108.44,
        opening_time: String(b.opening_time || '07:00'),
        closing_time: String(b.closing_time || '21:00'),
        phone: String(b.phone || ''),
        website_url: b.website_url ? String(b.website_url) : undefined,
        image_url: '/images/dalat-hero.jpg',
        status: account.roles.includes('ADMIN') ? ('ACTIVE' as const) : ('PENDING' as const),
        is_featured: false,
        is_sample: false,
        category_ids: Array.isArray(b.category_ids) ? b.category_ids.map(String) : [],
        tags: [],
        created_at: now,
        updated_at: now,
      };
      SEEDED_LOCATIONS.unshift(loc);
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: account.id,
        action: 'LOCATION_CREATED',
        target_type: 'location',
        target_id: loc.id,
        metadata_json: { name: loc.name, status: loc.status },
        created_at: now,
      });
      return res.status(201).json(serializeLocation(loc));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  app.patch('/api/v1/location/:locationId', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      if (!account.roles.includes('SUPPLIER') && !account.roles.includes('ADMIN')) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Không có quyền chỉnh sửa địa điểm');
      }
      const loc = SEEDED_LOCATIONS.find((l) => l.id === req.params.locationId);
      if (!loc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
      const isAdmin = account.roles.includes('ADMIN');
      if (!isAdmin && (!account.supplier_id || loc.supplier_id !== account.supplier_id)) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Bạn không có quyền chỉnh sửa địa điểm này');
      }
      const b = req.body ?? {};
      if (b.name !== undefined) loc.name = String(b.name);
      if (b.address !== undefined) loc.address = String(b.address);
      if (b.district !== undefined) loc.district = String(b.district || '');
      if (b.short_description !== undefined) loc.short_description = String(b.short_description || '');
      if (b.description !== undefined) loc.description = String(b.description || '');
      if (b.price_min !== undefined) loc.price_min = Number(b.price_min);
      if (b.price_max !== undefined) loc.price_max = Number(b.price_max);
      if (b.opening_time !== undefined) loc.opening_time = String(b.opening_time || '07:00');
      if (b.closing_time !== undefined) loc.closing_time = String(b.closing_time || '21:00');
      if (b.phone !== undefined) loc.phone = String(b.phone || '');
      if (b.website_url !== undefined) loc.website_url = b.website_url ? String(b.website_url) : undefined;
      if (Array.isArray(b.category_ids)) loc.category_ids = b.category_ids.map(String);
      loc.updated_at = new Date().toISOString();
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: account.id,
        action: 'LOCATION_UPDATED',
        target_type: 'location',
        target_id: loc.id,
        metadata_json: { name: loc.name },
        created_at: loc.updated_at,
      });
      return res.json(serializeLocation(loc));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  app.delete('/api/v1/location/:locationId', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      if (!account.roles.includes('SUPPLIER') && !account.roles.includes('ADMIN')) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Không có quyền xóa địa điểm');
      }
      const idx = SEEDED_LOCATIONS.findIndex((l) => l.id === req.params.locationId);
      if (idx < 0) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
      const loc = SEEDED_LOCATIONS[idx];
      const isAdmin = account.roles.includes('ADMIN');
      if (!isAdmin && (!account.supplier_id || loc.supplier_id !== account.supplier_id)) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Bạn không có quyền thao tác địa điểm này');
      }
      const permanent = req.query.permanent === 'true';
      if (permanent) {
        const usedInPlan = Array.from(PLANS_STORE.values()).some((plans) =>
          plans.some(
            (p) =>
              Array.isArray(p.details) &&
              p.details.some((d: Record<string, unknown>) => d.location_id === loc.id),
          ),
        );
        if (usedInPlan) {
          return problem(
            req,
            res,
            409,
            'conflict',
            'Conflict',
            'Địa điểm đang nằm trong lịch trình du khách; vui lòng dùng tính năng Ẩn địa điểm',
          );
        }
        SEEDED_LOCATIONS.splice(idx, 1);
        for (let i = SERVICES_STORE.length - 1; i >= 0; i -= 1) {
          if (SERVICES_STORE[i].location_id === loc.id) SERVICES_STORE.splice(i, 1);
        }
        for (let i = REVIEWS_STORE.length - 1; i >= 0; i -= 1) {
          if (REVIEWS_STORE[i].location_id === loc.id) REVIEWS_STORE.splice(i, 1);
        }
        AUDIT_LOGS_STORE.unshift({
          id: crypto.randomUUID(),
          actor_account_id: account.id,
          action: 'LOCATION_DELETED',
          target_type: 'location',
          target_id: loc.id,
          metadata_json: { name: loc.name },
          created_at: new Date().toISOString(),
        });
        return res.status(204).send();
      }
      loc.status = 'HIDDEN';
      loc.updated_at = new Date().toISOString();
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: account.id,
        action: 'LOCATION_HIDDEN',
        target_type: 'location',
        target_id: loc.id,
        created_at: loc.updated_at,
      });
      return res.status(204).send();
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  app.post('/api/v1/location/:locationId/restore', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      if (!account.roles.includes('SUPPLIER') && !account.roles.includes('ADMIN')) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Không có quyền khôi phục địa điểm');
      }
      const loc = SEEDED_LOCATIONS.find((l) => l.id === req.params.locationId);
      if (!loc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
      const isAdmin = account.roles.includes('ADMIN');
      if (!isAdmin && (!account.supplier_id || loc.supplier_id !== account.supplier_id)) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Bạn không có quyền khôi phục địa điểm này');
      }
      loc.status = isAdmin ? 'ACTIVE' : 'PENDING';
      loc.updated_at = new Date().toISOString();
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: account.id,
        action: 'LOCATION_RESTORED',
        target_type: 'location',
        target_id: loc.id,
        metadata_json: { status: loc.status },
        created_at: loc.updated_at,
      });
      return res.json(serializeLocation(loc));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  app.post(
    '/api/v1/location/:locationId/images',
    express.raw({ type: 'multipart/form-data', limit: '5mb' }),
    (req: Request, res: Response) => {
      try {
        const account = getAccountFromBearer(req.headers.authorization);
        if (!account.roles.includes('SUPPLIER') && !account.roles.includes('ADMIN')) {
          return problem(req, res, 403, 'forbidden', 'Forbidden', 'Không có quyền tải ảnh địa điểm');
        }
        const loc = SEEDED_LOCATIONS.find((l) => l.id === req.params.locationId);
        if (!loc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
        const isAdmin = account.roles.includes('ADMIN');
        if (!isAdmin && (!account.supplier_id || loc.supplier_id !== account.supplier_id)) {
          return problem(req, res, 403, 'forbidden', 'Forbidden', 'Bạn không có quyền tải ảnh cho địa điểm này');
        }
        const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const contentTypeHeader = String(req.headers['content-type'] || '');
        const boundaryMatch = contentTypeHeader.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
        let dataUrl = loc.image_url || '/images/dalat-hero.jpg';
        if (boundaryMatch && rawBuf.length > 0) {
          const boundary = `--${boundaryMatch[1] || boundaryMatch[2]}`;
          const parts = rawBuf.toString('latin1').split(boundary);
          for (const part of parts) {
            const sepIdx = part.indexOf('\r\n\r\n');
            if (sepIdx < 0) continue;
            const partHeaders = part.slice(0, sepIdx);
            if (!/name="file"/i.test(partHeaders)) continue;
            const mimeMatch = partHeaders.match(/Content-Type:\s*(image\/(?:jpeg|png|webp))/i);
            if (!mimeMatch) {
              return problem(req, res, 422, 'validation_error', 'Invalid file', 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP');
            }
            const bodyLatin1 = part.slice(sepIdx + 4).replace(/\r\n$/, '');
            const fileBytes = Buffer.from(bodyLatin1, 'latin1');
            if (fileBytes.length > 0) {
              dataUrl = `data:${mimeMatch[1].toLowerCase()};base64,${fileBytes.toString('base64')}`;
              loc.image_url = dataUrl;
              loc.updated_at = new Date().toISOString();
            }
            break;
          }
        }
        return res.status(201).json({
          id: crypto.randomUUID(),
          location_id: loc.id,
          image_url: dataUrl,
          alt_text: loc.name,
          is_primary: true,
          is_ai_generated: false,
          display_order: 0,
          created_at: new Date().toISOString(),
        });
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    },
  );

  // Auth routes
  const authPrefix = ['/auth', '/api/v1/auth'];
  for (const prefix of authPrefix) {
    app.get(`${prefix}/bootstrap-status`, (_req: Request, res: Response) => {
      return res.json(getBootstrapStatus());
    });
    app.post(`${prefix}/bootstrap-starter`, (req: Request, res: Response) => {
      try {
        const created = bootstrapStarterAccounts(req.body ?? {});
        AUDIT_LOGS_STORE.unshift({
          id: crypto.randomUUID(),
          actor_account_id: created[0]?.id ?? null,
          action: 'STARTER_ACCOUNTS_BOOTSTRAPPED',
          target_type: 'account',
          target_id: created[0]?.id ?? null,
          metadata_json: { emails: created.map((c) => c.email) },
          created_at: new Date().toISOString(),
        });
        return res.status(201).json(created);
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.post(`${prefix}/register`, (req: Request, res: Response) => {
      try {
        const { email = '', password = '', full_name = '', phone = null } = req.body ?? {};
        return res.status(201).json(registerTourist(String(email), String(password), String(full_name), phone));
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.post(`${prefix}/register-supplier`, (req: Request, res: Response) => {
      try {
        return res.status(201).json(registerSupplier(req.body ?? {}));
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.post(`${prefix}/admin-bootstrap`, (req: Request, res: Response) => {
      try {
        return res.status(201).json(bootstrapAdmin(req.body ?? {}));
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.post(`${prefix}/login`, (req: Request, res: Response) => {
      try {
        const { email = '', password = '' } = req.body ?? {};
        return res.json(loginAccount(String(email), String(password)));
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.post(`${prefix}/refresh`, (req: Request, res: Response) => {
      try {
        const { refresh_token = '' } = req.body ?? {};
        return res.json(refreshSessionToken(String(refresh_token)));
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.post(`${prefix}/logout`, (req: Request, res: Response) => {
      try {
        const { refresh_token = '' } = req.body ?? {};
        logoutSession(String(refresh_token));
        return res.status(204).send();
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.get(`${prefix}/me`, (req: Request, res: Response) => {
      try {
        return res.json(toPublicAccount(getAccountFromBearer(req.headers.authorization)));
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.patch(`${prefix}/profile`, (req: Request, res: Response) => {
      try {
        const account = getAccountFromBearer(req.headers.authorization);
        return res.json(updateAccountProfile(account.id, req.body ?? {}));
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
    app.post(`${prefix}/change-password`, (req: Request, res: Response) => {
      try {
        const account = getAccountFromBearer(req.headers.authorization);
        const { current_password = '', new_password = '' } = req.body ?? {};
        changeAccountPassword(account.id, String(current_password), String(new_password));
        return res.status(204).send();
      } catch (err) {
        return handleAuthErr(req, res, err);
      }
    });
  }

  // Bookmarks
  app.get('/api/v1/bookmarks', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const ids = Array.from(BOOKMARKS_STORE.get(account.id) ?? []);
      const items = ids
        .map((locId) => SEEDED_LOCATIONS.find((l) => l.id === locId))
        .filter((l): l is NonNullable<typeof l> => Boolean(l))
        .map((loc) => ({
          id: `${account.id}:${loc.id}`,
          location_id: loc.id,
          created_at: new Date().toISOString(),
          location: serializeLocation(loc),
        }));
      return res.json(items);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.post('/api/v1/bookmarks/:locationId', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const loc = SEEDED_LOCATIONS.find((l) => l.id === req.params.locationId);
      if (!loc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
      const set = BOOKMARKS_STORE.get(account.id) ?? new Set<string>();
      set.add(loc.id);
      BOOKMARKS_STORE.set(account.id, set);
      return res.status(201).json({
        id: `${account.id}:${loc.id}`,
        location_id: loc.id,
        created_at: new Date().toISOString(),
        location: serializeLocation(loc),
      });
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.delete('/api/v1/bookmarks/:locationId', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      BOOKMARKS_STORE.get(account.id)?.delete(String(req.params.locationId));
      return res.status(204).send();
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  // Reviews
  app.get('/api/v1/reviews/recent', (req: Request, res: Response) => {
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 6));
    res.json(REVIEWS_STORE.filter((r) => r.status === 'VISIBLE').slice(0, limit));
  });
  app.get('/api/v1/reviews/location/:locationId', (req: Request, res: Response) => {
    res.json(REVIEWS_STORE.filter((r) => r.location_id === req.params.locationId && r.status === 'VISIBLE'));
  });
  app.post('/api/v1/reviews', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const { location_id, rating, comment } = req.body ?? {};
      const loc = SEEDED_LOCATIONS.find((l) => l.id === location_id);
      if (!loc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
      const rev = {
        id: crypto.randomUUID(),
        tourist_id: account.id,
        tourist_name: account.full_name,
        location_id: loc.id,
        location_name: loc.name,
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        comment: comment ? String(comment) : '',
        status: 'VISIBLE' as const,
        is_sample: false,
        created_at: new Date().toISOString(),
      };
      REVIEWS_STORE.unshift(rev);
      return res.status(201).json(rev);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.delete('/api/v1/reviews/:reviewId', (req: Request, res: Response) => {
    try {
      getAccountFromBearer(req.headers.authorization);
      const idx = REVIEWS_STORE.findIndex((r) => r.id === req.params.reviewId);
      if (idx >= 0) REVIEWS_STORE.splice(idx, 1);
      return res.status(204).send();
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  // Plans
  app.get('/api/v1/plans', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      return res.json(PLANS_STORE.get(account.id) ?? []);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.post('/api/v1/plans', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const b = req.body ?? {};
      const now = new Date().toISOString();
      const plan = {
        id: crypto.randomUUID(),
        tourist_id: account.id,
        name: String(b.name || 'Lịch trình mới'),
        start_date: String(b.start_date || now.slice(0, 10)),
        end_date: String(b.end_date || now.slice(0, 10)),
        total_cost: 0,
        status: String(b.status || 'ACTIVE'),
        created_at: now,
        updated_at: now,
        details: [],
      };
      const list = PLANS_STORE.get(account.id) ?? [];
      list.unshift(plan);
      PLANS_STORE.set(account.id, list);
      return res.status(201).json(plan);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/plans/:planId', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const list = PLANS_STORE.get(account.id) ?? [];
      const plan = list.find((p) => p.id === req.params.planId);
      if (!plan) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy lịch trình');
      Object.assign(plan, req.body ?? {}, { updated_at: new Date().toISOString() });
      return res.json(plan);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.delete('/api/v1/plans/:planId', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const list = PLANS_STORE.get(account.id) ?? [];
      PLANS_STORE.set(account.id, list.filter((p) => p.id !== req.params.planId));
      return res.status(204).send();
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.post('/api/v1/plans/:planId/items', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const plan = (PLANS_STORE.get(account.id) ?? []).find((p) => p.id === req.params.planId) as
        | { details: Array<Record<string, unknown>>; total_cost: number }
        | undefined;
      if (!plan) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy lịch trình');
      const b = req.body ?? {};
      const loc = SEEDED_LOCATIONS.find((l) => l.id === b.location_id);
      if (!loc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
      plan.details.push({
        id: crypto.randomUUID(),
        plan_id: req.params.planId,
        location_id: loc.id,
        location_name: loc.name,
        location_address: loc.address,
        visit_date: String(b.visit_date),
        start_time: b.start_time ?? null,
        end_time: b.end_time ?? null,
        note: b.note ?? null,
        cost: Number(b.cost ?? 0),
        description: b.description ?? null,
        order_index: Number(b.order_index ?? plan.details.length),
      });
      plan.total_cost = plan.details.reduce((acc, d) => acc + Number(d.cost || 0), 0);
      return res.status(201).json(plan);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.delete('/api/v1/plans/:planId/items/:itemId', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const plan = (PLANS_STORE.get(account.id) ?? []).find((p) => p.id === req.params.planId) as
        | { details: Array<Record<string, unknown>>; total_cost: number }
        | undefined;
      if (!plan) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy lịch trình');
      plan.details = plan.details.filter((d) => d.id !== req.params.itemId);
      plan.total_cost = plan.details.reduce((acc, d) => acc + Number(d.cost || 0), 0);
      return res.json(plan);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  // Preferences
  app.get('/api/v1/preferences', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      return res.json(
        PREFERENCES_STORE.get(account.id) ?? {
          preferred_cuisine: null,
          budget: null,
          duration_days: null,
          number_of_people: null,
          travel_type: null,
          preferred_activities: [],
          preferred_categories: [],
        },
      );
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.put('/api/v1/preferences', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const data = { ...(req.body ?? {}), id: account.id };
      PREFERENCES_STORE.set(account.id, data);
      return res.json(data);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  // AI routes
  app.post('/api/v1/ai/consult', async (req: Request, res: Response) => {
    try {
      const account = getOptionalAccountFromBearer(req.headers.authorization);
      const body = req.body ?? {};
      const budget = Number(body.budget);
      const duration_days = Number(body.duration_days);
      const number_of_people = Number(body.number_of_people);
      if (Number.isNaN(budget) || budget < 0) {
        return problem(req, res, 422, 'validation_error', 'Invalid budget', 'Ngân sách không hợp lệ');
      }
      if (!Number.isInteger(duration_days) || duration_days < 1 || duration_days > 30) {
        return problem(req, res, 422, 'validation_error', 'Invalid duration', 'Số ngày từ 1 đến 30');
      }
      const reqData: ConsultationRequest = {
        start_date: body.start_date ?? null,
        duration_days,
        budget,
        preferences: Array.isArray(body.preferences) ? body.preferences.map(String) : [],
        number_of_people: Number.isInteger(number_of_people) ? number_of_people : 2,
        companion_type: body.companion_type ?? null,
        transport: body.transport ?? null,
        time_of_day: body.time_of_day ?? null,
        priority_location_ids: Array.isArray(body.priority_location_ids)
          ? body.priority_location_ids.map(String)
          : [],
        departure_point: body.departure_point ?? null,
      };
      return res.json(await generateAiConsultation(reqData, account?.id ?? null));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  app.get('/api/v1/ai/history', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const list = Array.from(CONSULTATION_HISTORY.values()).filter((c) => c.account_id === account.id);
      return res.json(list);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  app.post('/api/v1/ai/consultations/:consultationId/save-plan', (req: Request, res: Response) => {
    try {
      const account = getAccountFromBearer(req.headers.authorization);
      const consultation = CONSULTATION_HISTORY.get(String(req.params.consultationId));
      if (!consultation) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy phiên tư vấn');
      const startDate = String(req.body?.start_date || new Date().toISOString().slice(0, 10));
      const now = new Date().toISOString();
      const details = consultation.proposals.map((p, idx) => ({
        id: crypto.randomUUID(),
        plan_id: 'pending',
        location_id: p.location_id,
        location_name: p.location_name,
        location_address: p.location_address,
        visit_date: startDate,
        start_time: p.start_time ?? null,
        end_time: p.end_time ?? null,
        note: p.reason,
        cost: p.estimated_cost,
        description: p.session_period,
        order_index: idx,
      }));
      const plan = {
        id: crypto.randomUUID(),
        tourist_id: account.id,
        name: String(req.body?.name || 'Lịch trình Đà Lạt AI'),
        start_date: startDate,
        end_date: startDate,
        total_cost: details.reduce((acc, d) => acc + d.cost, 0),
        status: 'ACTIVE',
        created_at: now,
        updated_at: now,
        details,
      };
      const list = PLANS_STORE.get(account.id) ?? [];
      list.unshift(plan);
      PLANS_STORE.set(account.id, list);
      return res.json(plan);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  // Supplier endpoints
  app.get('/api/v1/providers/me', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.supplier_id) return problem(req, res, 404, 'not_found', 'Not found', 'Chưa có hồ sơ nhà cung cấp');
      return res.json(getSupplierById(acc.supplier_id));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/providers/me', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.supplier_id) return problem(req, res, 404, 'not_found', 'Not found', 'Chưa có hồ sơ nhà cung cấp');
      return res.json(updateSupplierRecord(acc.supplier_id, req.body ?? {}));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/providers/overview', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      const locs = SEEDED_LOCATIONS.filter((l) => l.supplier_id === acc.supplier_id);
      const myLocIds = new Set(locs.map((l) => l.id));
      const svcs = SERVICES_STORE.filter((s) => s.supplier_id === acc.supplier_id);
      const revs = REVIEWS_STORE.filter((r) => myLocIds.has(r.location_id));
      const visibleRevs = revs.filter((r) => r.status !== 'HIDDEN');
      const avgRating = visibleRevs.length
        ? Math.round((visibleRevs.reduce((sum, r) => sum + r.rating, 0) / visibleRevs.length) * 10) / 10
        : 0;
      const breakdown: Record<string, number> = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
      for (const r of visibleRevs) {
        const key = String(r.rating);
        if (key in breakdown) breakdown[key] += 1;
      }
      let totalBookmarks = 0;
      for (const set of BOOKMARKS_STORE.values()) {
        for (const locId of set) {
          if (myLocIds.has(locId)) totalBookmarks += 1;
        }
      }
      return res.json({
        total_locations: locs.length,
        active_locations: locs.filter((l) => l.status === 'ACTIVE').length,
        pending_locations: locs.filter((l) => l.status === 'PENDING').length,
        hidden_locations: locs.filter((l) => l.status === 'HIDDEN').length,
        total_services: svcs.length,
        active_services: svcs.filter((s) => s.is_active).length,
        total_reviews: revs.length,
        avg_rating: avgRating,
        total_bookmarks: totalBookmarks,
        rating_breakdown: breakdown,
      });
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/providers/locations', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      const locs = SEEDED_LOCATIONS.filter((l) => l.supplier_id === acc.supplier_id);
      return res.json(locs.map(serializeLocation));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/providers/services', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      return res.json(SERVICES_STORE.filter((s) => s.supplier_id === acc.supplier_id));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.post('/api/v1/providers/services', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.supplier_id) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Chưa có hồ sơ nhà cung cấp');
      const b = req.body ?? {};
      if (b.location_id) {
        const ownedLoc = SEEDED_LOCATIONS.find((l) => l.id === b.location_id);
        if (!ownedLoc || ownedLoc.supplier_id !== acc.supplier_id) {
          return problem(req, res, 403, 'forbidden', 'Forbidden', 'Địa điểm không thuộc quyền sở hữu của bạn');
        }
      }
      const svc = {
        id: crypto.randomUUID(),
        supplier_id: acc.supplier_id,
        location_id: b.location_id ?? null,
        name: String(b.name || 'Dịch vụ mới'),
        description: b.description ?? null,
        price: Number(b.price ?? 0),
        unit: String(b.unit || 'người'),
        is_active: typeof b.is_active === 'boolean' ? b.is_active : true,
        created_at: new Date().toISOString(),
      };
      SERVICES_STORE.unshift(svc);
      return res.status(201).json(svc);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/providers/services/:serviceId', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      const svc = SERVICES_STORE.find((s) => s.id === req.params.serviceId);
      if (!svc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy dịch vụ');
      if (!acc.supplier_id || svc.supplier_id !== acc.supplier_id) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Bạn không có quyền sửa dịch vụ này');
      }
      const b = req.body ?? {};
      if (b.location_id !== undefined) {
        if (b.location_id) {
          const ownedLoc = SEEDED_LOCATIONS.find((l) => l.id === b.location_id);
          if (!ownedLoc || ownedLoc.supplier_id !== acc.supplier_id) {
            return problem(req, res, 403, 'forbidden', 'Forbidden', 'Địa điểm không thuộc quyền sở hữu của bạn');
          }
        }
        svc.location_id = b.location_id || null;
      }
      if (b.name !== undefined) svc.name = String(b.name);
      if (b.description !== undefined) svc.description = b.description ? String(b.description) : null;
      if (b.price !== undefined) svc.price = Number(b.price);
      if (b.unit !== undefined) svc.unit = String(b.unit);
      if (typeof b.is_active === 'boolean') svc.is_active = b.is_active;
      return res.json(svc);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.delete('/api/v1/providers/services/:serviceId', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      const idx = SERVICES_STORE.findIndex((s) => s.id === req.params.serviceId);
      if (idx < 0) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy dịch vụ');
      if (!acc.supplier_id || SERVICES_STORE[idx].supplier_id !== acc.supplier_id) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Bạn không có quyền xóa dịch vụ này');
      }
      SERVICES_STORE.splice(idx, 1);
      return res.status(204).send();
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/providers/reviews', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      const myLocIds = new Set(SEEDED_LOCATIONS.filter((l) => l.supplier_id === acc.supplier_id).map((l) => l.id));
      return res.json(REVIEWS_STORE.filter((r) => myLocIds.has(r.location_id)));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.post('/api/v1/providers/reviews/:reviewId/report', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      const rev = REVIEWS_STORE.find((r) => r.id === req.params.reviewId);
      if (!rev) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy đánh giá');
      const loc = SEEDED_LOCATIONS.find((l) => l.id === rev.location_id);
      if (!acc.supplier_id || !loc || loc.supplier_id !== acc.supplier_id) {
        return problem(req, res, 403, 'forbidden', 'Forbidden', 'Bạn chỉ có thể báo cáo đánh giá trên địa điểm của mình');
      }
      rev.status = 'REPORTED';
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: acc.id,
        action: 'REVIEW_REPORTED_BY_SUPPLIER',
        target_type: 'review',
        target_id: rev.id,
        metadata_json: { location_id: rev.location_id },
        created_at: new Date().toISOString(),
      });
      return res.json(rev);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  // Admin endpoints
  const buildStats = () => ({
    total_accounts: listAllAccounts().length,
    total_tourists: listAllAccounts().filter((a) => a.roles.includes('TOURIST')).length,
    total_suppliers: listAllSuppliers().length,
    pending_suppliers: listAllSuppliers().filter((s) => s.status === 'PENDING').length,
    total_locations: SEEDED_LOCATIONS.length,
    active_locations: SEEDED_LOCATIONS.filter((l) => l.status === 'ACTIVE').length,
    pending_locations: SEEDED_LOCATIONS.filter((l) => l.status === 'PENDING').length,
    total_reviews: REVIEWS_STORE.length,
    reported_reviews: REVIEWS_STORE.filter((r) => r.status === 'REPORTED').length,
    total_plans: Array.from(PLANS_STORE.values()).reduce((a, b) => a + b.length, 0),
    total_ai_consultations: CONSULTATION_HISTORY.size,
  });

  app.get('/api/v1/admin/stats', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      return res.json(buildStats());
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/admin/overview', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const categories = CATEGORIES.map((c) => ({
        ...c,
        location_count: SEEDED_LOCATIONS.filter((l) => l.category_ids.includes(c.id)).length,
      }));
      const by_category = categories.map((c) => ({ label: c.name, count: c.location_count }));
      const distMap = new Map<string, number>();
      for (const loc of SEEDED_LOCATIONS) {
        if (loc.district) distMap.set(loc.district, (distMap.get(loc.district) ?? 0) + 1);
      }
      const by_district = Array.from(distMap.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count);

      const allAccounts = listAllAccounts();
      const accMap = new Map(allAccounts.map((a) => [a.id, a]));
      const recent_plans: Array<Record<string, unknown>> = [];
      for (const [ownerId, plans] of PLANS_STORE.entries()) {
        const owner = accMap.get(ownerId);
        for (const p of plans as Array<Record<string, unknown>>) {
          recent_plans.push({
            id: p.id,
            name: p.name,
            tourist_name: owner?.full_name || 'Du khách',
            tourist_email: owner?.email || '',
            start_date: p.start_date,
            end_date: p.end_date,
            total_cost: p.total_cost,
            status: p.status,
            stop_count: Array.isArray(p.details) ? p.details.length : 0,
            created_at: p.created_at,
          });
        }
      }

      const recent_consultations = Array.from(CONSULTATION_HISTORY.values())
        .map((c) => ({
          id: c.id,
          question: c.question,
          response: c.response,
          model_name: c.model_name,
          proposal_count: c.proposals.length,
          created_at: c.created_at,
        }))
        .reverse()
        .slice(0, 20);

      return res.json({
        stats: buildStats(),
        by_category,
        by_district,
        categories,
        recent_plans,
        recent_consultations,
      });
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/admin/accounts', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      return res.json(listAllAccounts());
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.post('/api/v1/admin/accounts', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const created = adminCreateAccount(req.body ?? {});
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: acc.id,
        action: 'ADMIN_CREATED_ACCOUNT',
        target_type: 'account',
        target_id: created.id,
        metadata_json: { email: created.email, roles: created.roles },
        created_at: new Date().toISOString(),
      });
      return res.status(201).json(created);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/admin/accounts/:id/status', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const updated = setAccountStatus(String(req.params.id), req.body?.status);
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: acc.id,
        action: 'ACCOUNT_STATUS_UPDATED',
        target_type: 'account',
        target_id: updated.id,
        metadata_json: { status: updated.status },
        created_at: new Date().toISOString(),
      });
      return res.json(updated);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/admin/suppliers', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      return res.json(listAllSuppliers());
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/admin/suppliers/:id/status', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const updated = updateSupplierRecord(String(req.params.id), { status: req.body?.status });
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: acc.id,
        action: 'SUPPLIER_MODERATED',
        target_type: 'supplier',
        target_id: updated.id,
        metadata_json: { status: updated.status },
        created_at: new Date().toISOString(),
      });
      return res.json(updated);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/admin/locations', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      return res.json(SEEDED_LOCATIONS.map(serializeLocation));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/admin/locations/:id/status', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const loc = SEEDED_LOCATIONS.find((l) => l.id === req.params.id);
      if (!loc) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy địa điểm');
      loc.status = req.body?.status ?? loc.status;
      if (typeof req.body?.is_featured === 'boolean') loc.is_featured = req.body.is_featured;
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: acc.id,
        action: 'LOCATION_MODERATED',
        target_type: 'location',
        target_id: loc.id,
        metadata_json: { status: loc.status, is_featured: loc.is_featured },
        created_at: new Date().toISOString(),
      });
      return res.json(serializeLocation(loc));
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.post('/api/v1/admin/categories', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const cat = { id: crypto.randomUUID(), name: String(req.body?.name), description: String(req.body?.description || '') };
      CATEGORIES.push(cat);
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: acc.id,
        action: 'CATEGORY_CREATED',
        target_type: 'location_type',
        target_id: cat.id,
        metadata_json: { name: cat.name },
        created_at: new Date().toISOString(),
      });
      return res.status(201).json(cat);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/admin/categories/:id', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const cat = CATEGORIES.find((c) => c.id === req.params.id);
      if (!cat) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy danh mục');
      if (req.body?.name) cat.name = String(req.body.name);
      if (req.body?.description !== undefined) cat.description = String(req.body.description || '');
      return res.json(cat);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.delete('/api/v1/admin/categories/:id', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const linked = SEEDED_LOCATIONS.some((l) => l.category_ids.includes(String(req.params.id)));
      if (linked) return problem(req, res, 409, 'conflict', 'Conflict', 'Không thể xóa danh mục đang có địa điểm liên kết');
      const idx = CATEGORIES.findIndex((c) => c.id === req.params.id);
      if (idx < 0) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy danh mục');
      CATEGORIES.splice(idx, 1);
      return res.status(204).send();
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/admin/reviews', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      return res.json(REVIEWS_STORE);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.patch('/api/v1/admin/reviews/:id/status', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      const rev = REVIEWS_STORE.find((r) => r.id === req.params.id);
      if (!rev) return problem(req, res, 404, 'not_found', 'Not found', 'Không tìm thấy đánh giá');
      rev.status = req.body?.status ?? rev.status;
      AUDIT_LOGS_STORE.unshift({
        id: crypto.randomUUID(),
        actor_account_id: acc.id,
        action: 'REVIEW_MODERATED',
        target_type: 'review',
        target_id: rev.id,
        metadata_json: { status: rev.status },
        created_at: new Date().toISOString(),
      });
      return res.json(rev);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });
  app.get('/api/v1/admin/audit-logs', (req: Request, res: Response) => {
    try {
      const acc = getAccountFromBearer(req.headers.authorization);
      if (!acc.roles.includes('ADMIN')) return problem(req, res, 403, 'forbidden', 'Forbidden', 'Cần quyền Admin');
      return res.json(AUDIT_LOGS_STORE);
    } catch (err) {
      return handleAuthErr(req, res, err);
    }
  });

  // Frontend serving (Vite dev middleware or static dist in production)
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(__dirname, 'frontend/vite.config.ts'),
      root: path.resolve(__dirname, 'frontend'),
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'frontend/dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    console.error('[server error]', err);
    return problem(req, res, 500, 'internal_server_error', 'Internal server error', 'Hệ thống tạm thời gặp sự cố');
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DaLat Travel server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
