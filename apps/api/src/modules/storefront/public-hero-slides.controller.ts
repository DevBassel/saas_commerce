import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/isPublic.decorator';
import { HeroSlidesService } from './hero-slides.service';

@Controller('storefront/hero-slides')
export class PublicHeroSlidesController {
  constructor(private readonly slides: HeroSlidesService) {}

  @Public()
  @Get()
  findActive() {
    return this.slides.findActive();
  }
}
