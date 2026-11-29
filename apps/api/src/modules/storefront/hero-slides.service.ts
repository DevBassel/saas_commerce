import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { assertTenantSchemaName } from '../../database/data-source-options';
import { TenantManagerService } from '../tenants/services/tenant-manager.service';
import { resolveTenantScope } from '../tenants/utils/tenant-scope';
import type {
  CreateHeroSlideDto,
  UpdateHeroSlideDto,
} from './dto/hero-slide.dto';
import { HeroSlide } from './entities/hero-slide.entity';
import { HeroSlideImagesService } from './hero-slide-images.service';

const displayOrder = { sortOrder: 'ASC', id: 'ASC' } as const;

const managementView = ({
  id,
  title,
  paragraph,
  backgroundImage,
  buttons,
  sortOrder,
  isActive,
  createdAt,
  updatedAt,
}: HeroSlide) => ({
  id,
  title,
  paragraph,
  backgroundImage,
  buttons,
  sortOrder,
  isActive,
  createdAt,
  updatedAt,
});

@Injectable()
export class HeroSlidesService {
  constructor(
    private readonly tenants: TenantManagerService,
    private readonly images: HeroSlideImagesService,
  ) {}

  private repo() {
    return this.tenants.getRepository(HeroSlide, resolveTenantScope());
  }

  async findAll() {
    const rows = await (await this.repo()).find({ order: displayOrder });
    return rows.map(managementView);
  }

  async findActive() {
    const repo = await this.repo();
    const rows = await repo.find({
      where: { isActive: true },
      order: displayOrder,
      select: {
        id: true,
        title: true,
        paragraph: true,
        backgroundImage: true,
        buttons: true,
        sortOrder: true,
      },
    });
    return {
      data: rows.map(
        ({ id, title, paragraph, backgroundImage, buttons, sortOrder }) => ({
          id,
          title,
          paragraph,
          backgroundImage: backgroundImage!,
          buttons: buttons.map(({ label, href, variant }) => ({
            label,
            href,
            variant,
          })),
          sortOrder,
        }),
      ),
    };
  }

  async findOne(id: string) {
    const slide = await (await this.repo()).findOneBy({ id });
    if (!slide) throw new NotFoundException('Hero slide not found');
    return managementView(slide);
  }

  async create({ title, paragraph, buttons, sortOrder }: CreateHeroSlideDto) {
    const repo = await this.repo();
    const slide = repo.create({
      title,
      paragraph,
      buttons: buttons ?? [],
      sortOrder: sortOrder ?? 0,
      isActive: false,
      backgroundImage: null,
      backgroundImageKey: null,
    });
    return managementView(await repo.save(slide));
  }

  update(
    id: string,
    { title, paragraph, buttons, sortOrder }: UpdateHeroSlideDto,
  ) {
    if (
      [title, paragraph, buttons, sortOrder].every(
        (value) => value === undefined,
      )
    ) {
      throw new BadRequestException('Provide at least one hero slide field');
    }
    return this.edit(id, (slide) => {
      if (title !== undefined) slide.title = title;
      if (paragraph !== undefined) slide.paragraph = paragraph;
      if (buttons !== undefined) slide.buttons = buttons;
      if (sortOrder !== undefined) slide.sortOrder = sortOrder;
    });
  }

  setStatus(id: string, isActive: boolean) {
    return this.edit(id, (slide) => {
      if (isActive && !slide.backgroundImageKey) {
        throw new ConflictException({
          code: 'HERO_SLIDE_IMAGE_REQUIRED',
          message: 'Upload a background image before activating the slide',
        });
      }
      slide.isActive = isActive;
    });
  }

  private async edit(id: string, change: (slide: HeroSlide) => void) {
    const ds = await this.tenants.getDataSource(resolveTenantScope());
    return ds.transaction(async (manager) => {
      const slide = await manager.findOne(HeroSlide, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!slide) throw new NotFoundException('Hero slide not found');
      change(slide);
      return managementView(await manager.save(HeroSlide, slide));
    });
  }

  async reorder(slideIds: string[]) {
    const tenant = resolveTenantScope();
    const ds = await this.tenants.getDataSource(tenant);
    return ds.transaction(async (manager) => {
      // Row locks can't protect a full-list reorder from inserts (including the first slide).
      // PostgreSQL EXCLUSIVE still permits public reads but waits for writers and FOR UPDATE.
      const schema = assertTenantSchemaName(tenant.schemaName);
      await manager.query(
        `LOCK TABLE "${schema}"."hero_slides" IN EXCLUSIVE MODE`,
      );
      const repo = manager.getRepository(HeroSlide);
      const rows = await repo.find({
        select: { id: true, sortOrder: true },
      });
      const positions = new Map(
        slideIds.map((id, index) => [id.toLowerCase(), index]),
      );
      if (
        positions.size !== slideIds.length ||
        positions.size !== rows.length ||
        rows.some(({ id }) => !positions.has(id))
      ) {
        throw new BadRequestException(
          'slideIds must contain every current slide ID exactly once',
        );
      }
      for (const row of rows) {
        const sortOrder = positions.get(row.id)!;
        if (row.sortOrder !== sortOrder)
          await repo.update(row.id, { sortOrder });
      }
      return (await repo.find({ order: displayOrder })).map(managementView);
    });
  }

  async uploadImage(id: string, file?: Express.Multer.File) {
    return managementView(
      await this.images.upload(id, file, resolveTenantScope()),
    );
  }

  async deleteImage(id: string) {
    return managementView(
      await this.images.deleteImage(id, resolveTenantScope()),
    );
  }

  async remove(id: string) {
    return this.images.remove(id, resolveTenantScope());
  }
}
