import { Body, Controller, Get, Param, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import type { AuthenticatedActor } from '@sailent/types';

import { CurrentActor } from '../../common/decorators/actor.decorator.js';
import {
  RequireAudience,
  RequirePermission,
} from '../../common/decorators/permissions.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { requestClientIp } from '../../common/security/internal-request.js';
import { PageBannersService } from './page-banners.service.js';
import {
  bannerPageParam,
  UpdatePageBannerDto,
  updatePageBannerSchema,
  type BannerPageParam,
  type UpdatePageBannerInput,
} from './dto/page-banners.dto.js';

/**
 * The interior pages' photo banners — administration (2026-12-05).
 *
 * `page.read` / `page.update`: the permissions of the section composer, whose
 * description is "Edit a page's sections and order". A banner is part of a
 * page's look in the same way, and the roles that edit the homepage's
 * sections are the ones the owner would expect here. No re-authentication:
 * like a section edit, it changes decoration, not money or identity. Every
 * save is audited (who, the page, the ids before and after).
 */
@ApiTags('admin: page banners')
@ApiBearerAuth('staff')
@RequireAudience('staff')
@Controller('admin/page-banners')
export class AdminPageBannersController {
  constructor(private readonly banners: PageBannersService) {}

  private context(request: Request) {
    return {
      // The trusted client address (Phase 12), never a raw X-Forwarded-For.
      ipAddress: requestClientIp(request),
      userAgent: request.headers['user-agent'],
      requestId: request.headers['x-request-id'] as string | undefined,
    };
  }

  @RequirePermission('page.read')
  @Get()
  @ApiOperation({ summary: 'Every banner page with its photos' })
  @ApiResponse({ status: 200, description: 'Each page with its photos in order' })
  @ApiResponse({ status: 403, description: 'Missing page.read' })
  list() {
    return this.banners.listAll();
  }

  @RequirePermission('page.update')
  @Put(':page')
  @ApiOperation({
    summary: "Replace one page's banner photos",
    description:
      'The whole list, in order: at most one public library image (the hero’s photo). An empty ' +
      'list clears the banner. Audited.',
  })
  @ApiBody({ type: UpdatePageBannerDto })
  @ApiResponse({ status: 200, description: 'The page with its photos after the save' })
  @ApiResponse({ status: 403, description: 'Missing page.update' })
  @ApiResponse({
    status: 409,
    description: 'MEDIA_BUSY: one of the images is being deleted or changed; nothing was saved',
  })
  @ApiResponse({
    status: 422,
    description: 'Not a banner page, more than one photo, a repeat, or a missing or private image',
  })
  replace(
    @Param(new ZodValidationPipe(bannerPageParam)) params: BannerPageParam,
    @Body(new ZodValidationPipe(updatePageBannerSchema)) body: UpdatePageBannerInput,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() request: Request,
  ) {
    return this.banners.replace(params.page, body, actor, this.context(request));
  }
}
