import { PartialType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  HERO_BUTTON_VARIANTS,
  type HeroSlideButton,
} from '../entities/hero-slide.entity';

const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const isProvided = (_: unknown, value: unknown) => value !== undefined;
const lowercaseUuid = (value: unknown) =>
  typeof value === 'string' ? value.toLowerCase() : value;

class HeroSlideButtonDto implements HeroSlideButton {
  @Transform(trimText)
  @IsString()
  @Length(1, 80)
  label: string;

  @IsString()
  @MaxLength(2048)
  @Matches(/^\/(?!\/)[^\\\s\p{Cc}]*$/u, {
    message:
      'href must be a root-relative storefront link without whitespace, backslashes, or control characters',
  })
  href: string;

  @IsIn(HERO_BUTTON_VARIANTS)
  variant: HeroSlideButton['variant'];
}

export class CreateHeroSlideDto {
  @Transform(trimText)
  @IsString()
  @Length(1, 255)
  title: string;

  @Transform(trimText)
  @IsString()
  @Length(1, 4000)
  paragraph: string;

  @ValidateIf(isProvided)
  @IsArray()
  @ArrayMaxSize(2)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => HeroSlideButtonDto)
  buttons?: HeroSlideButtonDto[];

  @ValidateIf(isProvided)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  sortOrder?: number;
}

export class UpdateHeroSlideDto extends PartialType(CreateHeroSlideDto, {
  skipNullProperties: false,
}) {}

export class UpdateHeroSlideStatusDto {
  @IsBoolean()
  isActive: boolean;
}

export class ReorderHeroSlidesDto {
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value) ? value.map(lowercaseUuid) : value,
  )
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayUnique()
  slideIds: string[];
}

export class UploadHeroSlideImageDto {
  @Transform(({ value }: { value: unknown }) => lowercaseUuid(value))
  @IsUUID('4')
  slideId: string;
}
