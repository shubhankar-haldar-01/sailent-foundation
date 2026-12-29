import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '../../common/decorators/public.decorator.js';
import { PageBannersService } from './page-banners.service.js';

/**
 * The photos of the interior pages' banners, for the public site (2026-12-05).
 *
 * One read for all eight pages, so the site caches one response. Only the url
 * and size of public library images: no ids, no alt text (the photos are
 * decoration beside the page's title), nothing about who chose them.
 */
@ApiTags('public: page banners')
@Controller('page-banners')
export class PublicPageBannersController {
  constructor(private readonly banners: PageBannersService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({ summary: 'The banner photos of each interior page, in order' })
  @ApiResponse({
    status: 200,
    description:
      'Every banner page, each with its photo as a list of at most one { url, width, height }; empty when none',
  })
  read() {
    return this.banners.listPublic();
  }
}
