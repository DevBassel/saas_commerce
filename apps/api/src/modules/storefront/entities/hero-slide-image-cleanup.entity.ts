import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

// No slide foreign key: cleanup must survive deletion of the slide itself.
@Entity('hero_slide_image_cleanup')
export class HeroSlideImageCleanup {
  @PrimaryColumn('text', {
    name: 'object_key',
    primaryKeyConstraintName: 'PK_hero_slide_image_cleanup',
  })
  objectKey: string;

  @Column('uuid', { name: 'slide_id' })
  slideId: string;

  @Column('integer', { default: 0 })
  attempts: number;

  @Index('IDX_hero_slide_cleanup_due')
  @Column('timestamptz', { name: 'retry_at', default: () => 'now()' })
  retryAt: Date;
}
