import { Module } from '@nestjs/common';

import { AdminPageBannersController } from './admin-page-banners.controller.js';
import { PageBannersService } from './page-banners.service.js';
import { PublicPageBannersController } from './public-page-banners.controller.js';

/**
 * The interior pages' photo banners (migration 0046). Depends on the globals
 * only (`DatabaseModule`, `AuditModule`); the media lock helpers are plain
 * functions.
 */
@Module({
  controllers: [AdminPageBannersController, PublicPageBannersController],
  providers: [PageBannersService],
})
export class PageBannersModule {}
