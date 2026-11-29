import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { HeroSlidePermissionKey } from './constants/hero-slide-permissions.enum';
import {
  CreateHeroSlideDto,
  ReorderHeroSlidesDto,
  UpdateHeroSlideDto,
  UpdateHeroSlideStatusDto,
  UploadHeroSlideImageDto,
} from './dto/hero-slide.dto';
import { HeroSlidesService } from './hero-slides.service';

const SlideId = () =>
  Param('id', new ParseUUIDPipe({ version: '4' }), {
    transform: (id: string) => id.toLowerCase(),
  });

@Controller('store/hero-slides')
export class ManageHeroSlidesController {
  constructor(private readonly heroSlides: HeroSlidesService) {}

  @Get()
  @Permissions([HeroSlidePermissionKey.READ])
  findAll() {
    return this.heroSlides.findAll();
  }

  @Post()
  @Permissions([HeroSlidePermissionKey.MANAGE])
  create(@Body() dto: CreateHeroSlideDto) {
    return this.heroSlides.create(dto);
  }

  @Patch('reorder')
  @Permissions([HeroSlidePermissionKey.MANAGE])
  reorder(@Body() dto: ReorderHeroSlidesDto) {
    return this.heroSlides.reorder(dto.slideIds);
  }

  @Post('upload-image')
  @Permissions([HeroSlidePermissionKey.MANAGE])
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['slideId', 'file'],
      properties: {
        slideId: { type: 'string', format: 'uuid' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  uploadImage(
    @Body() dto: UploadHeroSlideImageDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.heroSlides.uploadImage(dto.slideId, file);
  }

  @Get(':id')
  @Permissions([HeroSlidePermissionKey.READ])
  findOne(@SlideId() id: string) {
    return this.heroSlides.findOne(id);
  }

  @Patch(':id/status')
  @Permissions([HeroSlidePermissionKey.MANAGE])
  setStatus(@SlideId() id: string, @Body() dto: UpdateHeroSlideStatusDto) {
    return this.heroSlides.setStatus(id, dto.isActive);
  }

  @Patch(':id')
  @Permissions([HeroSlidePermissionKey.MANAGE])
  update(@SlideId() id: string, @Body() dto: UpdateHeroSlideDto) {
    return this.heroSlides.update(id, dto);
  }

  @Delete(':id/image')
  @Permissions([HeroSlidePermissionKey.MANAGE])
  deleteImage(@SlideId() id: string) {
    return this.heroSlides.deleteImage(id);
  }

  @Delete(':id')
  @Permissions([HeroSlidePermissionKey.MANAGE])
  remove(@SlideId() id: string) {
    return this.heroSlides.remove(id);
  }
}
