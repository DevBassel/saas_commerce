import {
  BadRequestException,
  ClassSerializerInterceptor,
  type INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { MulterModule } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { NextFunction, Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import type { App } from 'supertest/types';
import { ResponseCacheInterceptor } from '../../../common/cache/response-cache.interceptor';
import { TenantCacheService } from '../../../common/cache/tenant-cache.service';
import { RoleKey } from '../../../common/constants/RoleKey.enum';
import { EmailVerifiedGuard } from '../../auth/guards/email-verified.guard';
import { JwtGuard } from '../../auth/guards/jwt.guard';
import { PermissionGuard } from '../../auth/guards/permission.guard';
import { TenantGuard } from '../../auth/guards/tenant.guard';
import { TenantMiddleware } from '../../auth/tenant.middleware';
import {
  SEED_PERMISSIONS,
  SEED_ROLE_PERMISSIONS,
} from '../../rbac/constants/seed-data';
import { SubscriptionGuard } from '../../subscriptions/guards/subscription.guard';
import { SubscriptionEntitlementsService } from '../../subscriptions/services/subscription-entitlements.service';
import { TenantStatus } from '../../tenants/enums/tenantStatus.enum';
import { TenantManagerService } from '../../tenants/services/tenant-manager.service';
import { TenantResolutionService } from '../../tenants/services/tenant-resolution.service';
import { TenantService } from '../../tenants/tenant.service';
import type { TenantRef } from '../../tenants/utils/tenant.utils';
import { UsersService } from '../../users/users.service';
import { HeroSlidePermissionKey } from '../constants/hero-slide-permissions.enum';
import { HeroSlide } from '../entities/hero-slide.entity';
import { HeroSlideImagesService } from '../hero-slide-images.service';
import { HeroSlidesService } from '../hero-slides.service';
import { ManageHeroSlidesController } from '../manage-hero-slides.controller';
import { PublicHeroSlidesController } from '../public-hero-slides.controller';

const MANAGE = '/api/v1/store/hero-slides';
const PUBLIC = '/api/v1/storefront/hero-slides';
const ID = 'aaaaaaaa-abcd-4abc-8abc-aaaaaaaaaaa1';
const DRAFT_ID = 'aaaaaaaa-abcd-4abc-8abc-aaaaaaaaaaa2';
const NOT_V4 = 'aaaaaaaa-abcd-5abc-8abc-aaaaaaaaaaa1';
const content = { title: 'Season', paragraph: 'New arrivals' };
const button = {
  label: 'Shop',
  href: '/products?q=red#list',
  variant: 'outline',
} as const;
const image = Buffer.from('multipart file bytes');
const card = (slug: string) => ({
  ...content,
  id: ID,
  title: `${slug} offer`,
  backgroundImage: `/${slug}.webp`,
  buttons: [button],
  sortOrder: 0,
});

const tenants = ['alpha', 'beta'].map((slug, i) => ({
  slug,
  id: i + 1,
  schemaName: `tenant_${slug}`,
  status: TenantStatus.ACTIVE,
}));
const { READ, MANAGE: WRITE } = HeroSlidePermissionKey;
const actor = (
  id: number,
  role: RoleKey,
  direct: HeroSlidePermissionKey[] = [],
) => ({
  id,
  emailVerified: true,
  tokenVersion: 0,
  role: {
    key: role,
    permissions: SEED_ROLE_PERMISSIONS[role].map((key) => ({ key })),
  },
  permissions: direct.map((key) => ({ key })),
});
const users = {
  customer: actor(1, RoleKey.CUSTOMER),
  reader: actor(2, RoleKey.CUSTOMER, [READ]),
  writer: actor(3, RoleKey.CUSTOMER, [WRITE]),
  admin: actor(4, RoleKey.ADMIN),
  owner: actor(5, RoleKey.STORE_OWNER),
  unverified: { ...actor(6, RoleKey.STORE_OWNER), emailVerified: false },
};
const jwtOptions = { issuer: 'slide-spec', audience: 'slide-api' };
const jwt = new JwtService({
  secret: 'local-hero-slide-http-spec',
  signOptions: jwtOptions,
});
const token = (who: keyof typeof users, tenant = tenants[0]) =>
  jwt.sign({
    type: 'access',
    id: users[who].id,
    role: users[who].role.key,
    tokenVersion: 0,
    tenantId: tenant.id,
    tenantSchema: tenant.schemaName,
  });

describe('hero slide HTTP contracts', () => {
  let app: INestApplication;
  let http: App;
  const rowsBySchema = new Map<string, HeroSlide[]>();
  const rowsFor = (tenant: TenantRef) => rowsBySchema.get(tenant.schemaName)!;
  const findRows = jest.fn(
    (
      tenant: TenantRef,
      {
        where,
        order,
      }: {
        where?: { isActive: boolean };
        order?: { sortOrder?: string; id?: string };
      },
    ) => {
      const rows = rowsFor(tenant).filter(
        (row) => !where || row.isActive === where.isActive,
      );
      if (order?.sortOrder === 'ASC' && order.id === 'ASC')
        rows.sort(
          (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id),
        );
      return rows;
    },
  );
  const slides = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    reorder: jest.fn(),
    uploadImage: jest.fn(),
    deleteImage: jest.fn(),
    setStatus: jest.fn(),
    remove: jest.fn(),
    findActive: jest.fn(),
  };
  const guards = [
    TenantGuard,
    JwtGuard,
    EmailVerifiedGuard,
    PermissionGuard,
    SubscriptionGuard,
    ThrottlerGuard,
  ];
  const lookupUser = jest.fn(({ id }: { id: number }) =>
    Object.values(users).find((user) => user.id === id),
  );

  beforeAll(async () => {
    const manager = {
      getRepository: (entity: unknown, tenant: TenantRef) => {
        if (entity !== HeroSlide) throw new Error('Unexpected repository');
        return {
          find: (options: Parameters<typeof findRows>[1]) =>
            findRows(tenant, options),
          findOneBy: ({ id }: { id: string }) =>
            rowsFor(tenant).find((row) => row.id === id),
        };
      },
      getDataSource: (tenant: TenantRef) => ({
        transaction: (write: (tx: unknown) => unknown) =>
          write({
            findOne: (_: unknown, { where }: { where: { id: string } }) => {
              const row = rowsFor(tenant).find((item) => item.id === where.id);
              return row && { ...row };
            },
            save: (_: unknown, row: HeroSlide) => {
              const rows = rowsFor(tenant);
              rows[rows.findIndex((item) => item.id === row.id)] = row;
              return row;
            },
          }),
      }),
    };
    const images = {
      remove: (id: string, tenant: TenantRef) => {
        rowsBySchema.set(
          tenant.schemaName,
          rowsFor(tenant).filter((row) => row.id !== id),
        );
        return { deleted: true };
      },
    };
    const module = await Test.createTestingModule({
      imports: [
        MulterModule.register({ limits: { fileSize: 1024 } }),
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 1000 }]),
      ],
      controllers: [ManageHeroSlidesController, PublicHeroSlidesController],
      providers: [
        ...guards,
        TenantResolutionService,
        TenantMiddleware,
        { provide: TenantCacheService, useValue: {} },
        ResponseCacheInterceptor,
        { provide: HeroSlidesService, useValue: slides },
        { provide: 'committedSlides', useClass: HeroSlidesService },
        { provide: TenantManagerService, useValue: manager },
        { provide: HeroSlideImagesService, useValue: images },
        {
          provide: TenantService,
          useValue: {
            findById: (id: number) => tenants.find((t) => t.id === id),
            findBySlug: (slug: string) => tenants.find((t) => t.slug === slug),
            findBySubdomain: (slug: string) =>
              tenants.find((t) => t.slug === slug),
          },
        },
        { provide: UsersService, useValue: { findOne: lookupUser } },
        { provide: SubscriptionEntitlementsService, useValue: {} },
        { provide: JwtService, useValue: jwt },
        {
          provide: PinoLogger,
          useValue: { debug: jest.fn(), warn: jest.fn(), error: jest.fn() },
        },
        {
          provide: ConfigService,
          useValue: new ConfigService({
            app: {
              apiPrefix: 'api',
              apiVersion: 'v1',
              rootDomain: 'stores.test',
            },
            jwt: { accessSecret: 'local-hero-slide-http-spec', ...jwtOptions },
          }),
        },
      ],
    }).compile();
    const real = module.get<HeroSlidesService>('committedSlides');
    slides.findActive.mockImplementation(() => real.findActive());
    slides.findAll.mockImplementation(() => real.findAll());
    slides.findOne.mockImplementation((id: string) => real.findOne(id));
    slides.setStatus.mockImplementation(
      (...args: Parameters<typeof real.setStatus>) => real.setStatus(...args),
    );
    slides.update.mockImplementation(
      (...args: Parameters<typeof real.update>) => real.update(...args),
    );
    slides.remove.mockImplementation((id: string) => real.remove(id));
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    const middleware = app.get(TenantMiddleware);
    app.use((req: Request, res: Response, next: NextFunction) => {
      void middleware.use(req, res, next).catch(next);
    });
    app.useGlobalGuards(...guards.map((guard) => module.get(guard)));
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalInterceptors(
      app.get(ResponseCacheInterceptor),
      new ClassSerializerInterceptor(app.get(Reflector)),
    );
    await app.init();
    http = app.getHttpServer() as App;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    for (const tenant of tenants) {
      tenant.status = TenantStatus.ACTIVE;
      const row = Object.assign(new HeroSlide(), card(tenant.slug), {
        isActive: true,
        backgroundImageKey: 'internal-storage-key',
        imageSizeBytes: 129,
        createdAt: new Date(0),
        updatedAt: new Date(0),
      });
      rowsBySchema.set(tenant.schemaName, [
        row,
        { ...row, id: DRAFT_ID, isActive: false },
      ]);
    }
  });
  afterAll(async () => {
    await app?.close();
  });

  type Verb = 'get' | 'post' | 'patch' | 'delete';
  const manage = (method: Verb, suffix = '', who?: keyof typeof users) => {
    const req = request(http)
      [method](MANAGE + suffix)
      .set('x-tenant-slug', 'alpha');
    return who ? req.auth(token(who), { type: 'bearer' }) : req;
  };
  const publicSlides = (slug: string) =>
    request(http).get(PUBLIC).set('x-tenant-slug', slug);
  const expectSlides = (slug: string, data = [card(slug)]) =>
    publicSlides(slug)
      .expect(200)
      .expect('X-Cache', 'BYPASS')
      .expect('Cache-Control', 'private, no-store')
      .expect({ data });
  const routes: [Verb, string, object | null][] = [
    ['get', '', null],
    ['get', `/${ID}`, null],
    ['post', '', content],
    ['patch', `/${ID}`, { title: 'Changed' }],
    ['patch', `/${ID}/status`, { isActive: false }],
    ['patch', '/reorder', { slideIds: [DRAFT_ID, ID] }],
    ['post', '/upload-image', null],
    ['delete', `/${ID}/image`, null],
    ['delete', `/${ID}`, null],
  ];
  it.each(routes)(
    '%s %s requires its own permission, not merely a verified tenant JWT',
    async (method, suffix, body) => {
      await manage(method, suffix).expect(401);
      await manage(method, suffix, 'customer').expect(403);
      const read = method === 'get';
      await manage(method, suffix, read ? 'writer' : 'reader').expect(403);
      const allowed = manage(method, suffix, read ? 'reader' : 'writer');
      if (suffix === '/upload-image')
        allowed.field('slideId', ID).attach('file', image, 'slide.png');
      else if (body) allowed.send(body);
      await allowed
        .expect(method === 'post' ? 201 : 200)
        .expect('X-Cache', 'BYPASS');
    },
  );

  it('seeds both management keys for owner and admin, neither for customer', async () => {
    for (const key of ['hero-slides:read', 'hero-slides:manage']) {
      expect(SEED_PERMISSIONS.map((p) => p.key)).toContain(key);
      expect(SEED_ROLE_PERMISSIONS[RoleKey.CUSTOMER]).not.toContain(key);
    }
    for (const who of ['owner', 'admin'] as const) {
      await manage('get', '', who).expect(200);
      await manage('post', '', who).send(content).expect(201);
    }
    await manage('get', `/${ID}`, 'reader')
      .expect(200)
      .expect({
        ...card('alpha'),
        isActive: true,
        createdAt: new Date(0).toISOString(),
        updatedAt: new Date(0).toISOString(),
      });
  });

  it('requires a resolved active tenant on every anonymous read', async () => {
    await expectSlides('alpha');
    await request(http).get(PUBLIC).query({ tenant: 'alpha' }).expect(400);
    await request(http)
      .get(MANAGE)
      .auth(token('owner'), { type: 'bearer' })
      .expect(400);
    await publicSlides('unknown').expect(404);
    await request(http)
      .get(PUBLIC)
      .set('Host', 'alpha.stores.test')
      .expect(200)
      .expect('X-Cache', 'BYPASS');
    tenants[0].status = TenantStatus.INACTIVE;
    await publicSlides('alpha').expect(403);
    expect(slides.findActive).toHaveBeenCalledTimes(2);
    expect(lookupUser).not.toHaveBeenCalled();
  });

  it('rejects a signed token for a different tenant and an unverified owner', async () => {
    await manage('get')
      .auth(token('owner', tenants[1]), { type: 'bearer' })
      .expect(403);
    expect(lookupUser).not.toHaveBeenCalled();
    await manage('get', '', 'unverified').expect(403);
    expect(slides.findAll).not.toHaveBeenCalled();
  });

  it('trims copy, accepts the size limits, both button variants and safe query/fragment links', async () => {
    const dto = {
      title: 'a'.repeat(255),
      paragraph: 'b'.repeat(4000),
      sortOrder: 2147483647,
      buttons: [
        button,
        { ...button, label: 'c'.repeat(80), variant: 'default' },
      ],
    };
    await manage('post', '', 'writer')
      .send({
        ...dto,
        title: ` ${dto.title} `,
        paragraph: `\t${dto.paragraph}\n`,
        buttons: [{ ...button, label: ' Shop ' }, dto.buttons[1]],
      })
      .expect(201);
    expect(slides.create).toHaveBeenCalledWith(dto);
    await manage('patch', `/${ID.toUpperCase()}`, 'writer')
      .send({ buttons: [] })
      .expect(200);
    expect(slides.update).toHaveBeenCalledWith(ID, { buttons: [] });
    await manage('patch', `/${ID}`, 'writer').send({}).expect(400);
  });

  it.each<[string, object]>([
    ['missing title', { title: undefined }],
    ['missing paragraph', { paragraph: undefined }],
    ['blank title', { title: '  ' }],
    ['long title', { title: 'x'.repeat(256) }],
    ['blank paragraph', { paragraph: '\t' }],
    ['long paragraph', { paragraph: 'x'.repeat(4001) }],
    ['negative order', { sortOrder: -1 }],
    ['fractional order', { sortOrder: 1.5 }],
    ['numeric string', { sortOrder: '3' }],
    ['order overflow', { sortOrder: 2147483648 }],
    ['button count', { buttons: [button, button, button] }],
    ['non-array buttons', { buttons: button }],
    ['nested array', { buttons: [[button]] }],
    ['non-object button', { buttons: ['link'] }],
    ['null button', { buttons: [null] }],
    ['missing button fields', { buttons: [{}] }],
    ...[
      { variant: 'primary' },
      { label: ' ' },
      { label: 'x'.repeat(81) },
      { extra: true },
      ...[
        'products',
        '//outside.test',
        'https://outside.test',
        '/bad\\path',
        '/bad\npath',
      ].map((href) => ({ href })),
    ].map((override): [string, object] => [
      JSON.stringify(override),
      { buttons: [{ ...button, ...override }] },
    ]),
    ...Object.entries({
      id: DRAFT_ID,
      tenantId: 2,
      tenantSchema: 'tenant_beta',
      isActive: true,
      backgroundImage: '/other.webp',
      backgroundImageKey: 'untrusted',
      imageSizeBytes: 1,
    }).map(([key, value]): [string, object] => [key, { [key]: value }]),
  ])('rejects invalid creation: %s', async (_name, invalid) => {
    await manage('post', '', 'writer')
      .send({ ...content, ...invalid })
      .expect(400);
    expect(slides.create).not.toHaveBeenCalled();
  });

  it.each(['title', 'paragraph', 'sortOrder', 'buttons'])(
    'rejects explicit null %s on create and patch',
    async (key) => {
      await manage('post', '', 'writer')
        .send({ ...content, [key]: null })
        .expect(400);
      await manage('patch', `/${ID}`, 'writer')
        .send({ [key]: null })
        .expect(400);
      expect(slides.update).not.toHaveBeenCalled();
    },
  );

  it('requires boolean status and UUID v4; routes static reorder before the id handler', async () => {
    for (const isActive of [null, 'false', 0]) {
      await manage('patch', `/${ID}/status`, 'writer')
        .send({ isActive })
        .expect(400);
    }
    await manage('get', `/${NOT_V4}`, 'reader').expect(400);
    for (const slideIds of [[ID, ID.toUpperCase()], [NOT_V4], null, ID]) {
      await manage('patch', '/reorder', 'writer')
        .send({ slideIds })
        .expect(400);
    }
    expect(slides.reorder).not.toHaveBeenCalled();
    await manage('patch', '/reorder', 'writer')
      .send({ slideIds: [DRAFT_ID, ID.toUpperCase()] })
      .expect(200);
    expect(slides.reorder).toHaveBeenCalledWith([DRAFT_ID, ID]);
    rowsBySchema.set(tenants[0].schemaName, []);
    await manage('patch', '/reorder', 'writer')
      .send({ slideIds: [] })
      .expect(200);
    expect(slides.reorder).toHaveBeenLastCalledWith([]);
    expect(slides.update).not.toHaveBeenCalled();
  });

  it('binds multipart slideId and file; rejects unknown fields, invalid IDs and oversized uploads', async () => {
    const upload = () => manage('post', '/upload-image', 'writer');
    await upload().attach('file', image, 'slide.png').expect(400);
    await upload()
      .field('slideId', NOT_V4)
      .attach('file', image, 'slide.png')
      .expect(400);
    await upload()
      .field('slideId', ID)
      .field('objectKey', 'untrusted')
      .attach('file', image, 'slide.png')
      .expect(400);
    await upload()
      .field('slideId', ID)
      .attach('other', image, 'slide.png')
      .expect(400);
    await upload()
      .field('slideId', ID)
      .attach('file', Buffer.alloc(1025), 'large.png')
      .expect(413);
    expect(slides.uploadImage).not.toHaveBeenCalled();
    slides.uploadImage.mockRejectedValueOnce(
      new BadRequestException('Missing file'),
    );
    await upload().field('slideId', ID).expect(400);
    expect(slides.uploadImage).toHaveBeenCalledWith(ID, undefined);
    await upload()
      .field('slideId', ID.toUpperCase())
      .attach('file', image, 'slide.png')
      .expect(201);
    expect(slides.uploadImage).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({
        fieldname: 'file',
        originalname: 'slide.png',
        buffer: image,
      }),
    );
  });

  it('reads active slides in display order for the requested tenant on every GET', async () => {
    const [first, second] = rowsFor(tenants[0]);
    first.sortOrder = 1;
    second.isActive = true;
    const alpha = card('alpha');
    const ordered = [
      { ...alpha, id: DRAFT_ID },
      { ...alpha, sortOrder: 1 },
    ];
    await expectSlides('alpha', ordered);
    await expectSlides('beta');
    await expectSlides('alpha', ordered);
    expect(findRows).toHaveBeenCalledTimes(3);
  });

  it('reflects edits, visibility changes and deletion on the next GET without changing another tenant', async () => {
    await expectSlides('alpha');
    await expectSlides('beta');
    const edited = { ...card('alpha'), title: 'Updated offer' };
    await manage('patch', `/${ID}`, 'writer')
      .send({ title: edited.title })
      .expect(200);
    await expectSlides('alpha', [edited]);
    await manage('patch', `/${ID}/status`, 'writer')
      .send({ isActive: false })
      .expect(200);
    await expectSlides('alpha', []);
    await expectSlides('beta');
    await manage('patch', `/${ID}/status`, 'writer')
      .send({ isActive: true })
      .expect(200);
    await expectSlides('alpha', [edited]);
    await manage('delete', `/${ID}`, 'writer').expect(200);
    await expectSlides('alpha', []);
    await expectSlides('beta');
  });
});
