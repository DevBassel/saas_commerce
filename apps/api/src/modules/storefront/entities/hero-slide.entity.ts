import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export const HERO_BUTTON_VARIANTS = ['default', 'outline'] as const;

export interface HeroSlideButton {
  label: string;
  href: string;
  variant: (typeof HERO_BUTTON_VARIANTS)[number];
}

@Entity('hero_slides')
@Index('IDX_hero_slides_display', ['isActive', 'sortOrder', 'id'])
@Check('CHK_hero_slides_order', 'sort_order >= 0')
@Check(
  'CHK_hero_slides_buttons',
  "jsonb_typeof(buttons) = 'array' AND jsonb_array_length(buttons) <= 2",
)
@Check(
  'CHK_hero_slides_image',
  '(background_image IS NULL AND background_image_key IS NULL AND image_size_bytes = 0 AND NOT is_active) OR (background_image IS NOT NULL AND background_image_key IS NOT NULL AND image_size_bytes > 0)',
)
export class HeroSlide {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'PK_hero_slides',
  })
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column('text')
  paragraph: string;

  @Column('text', { name: 'background_image', nullable: true })
  backgroundImage: string | null;

  @Column('text', { name: 'background_image_key', nullable: true })
  @Index('UQ_hero_slides_image_key', { unique: true })
  backgroundImageKey: string | null;

  @Column('integer', { name: 'image_size_bytes', default: 0 })
  imageSizeBytes: number;

  @Column('jsonb', { default: [] })
  buttons: HeroSlideButton[];

  @Column('integer', { name: 'sort_order', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_active', default: false })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
