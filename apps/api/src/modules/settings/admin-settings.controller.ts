import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import type { AuthenticatedActor } from '@sailent/types';

import { CurrentActor } from '../../common/decorators/actor.decorator.js';
import {
  RequireAudience,
  RequirePermission,
} from '../../common/decorators/permissions.decorator.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { SettingsService } from './settings.service.js';
import {
  UpdateSettingsDto,
  updateSettingsSchema,
  type UpdateSettingsInput,
} from './dto/settings.dto.js';
import { requestClientIp } from '../../common/security/internal-request.js';

/**
 * Site settings — staff only, and nothing here is public.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * NOT TO BE CONFUSED WITH `/me/settings`.
 *
 * That route is a DONOR's own preferences — email opt-in, and so on — on the
 * donor token audience. These are the organisation's settings on the staff
 * audience, and the two must never share a path, a permission or a service.
 * They are different data belonging to different people, and the only thing
 * they have in common is the word.
 *
 * `settings.read` is not public: `registration_details` holds the
 * organisation's PAN, which is a statutory identifier and not something to
 * hand out unauthenticated.
 *
 * THE UPDATE NEEDS NO PASSWORD RE-CONFIRMATION (owner, 2026-11-19). It was
 * `@Sensitive()`; the owner removed that, accepting that a signed-in session
 * left open can change the name and the numbers printed on every receipt.
 * What still guards it: `settings.update`, the staff audience, and an audit
 * entry for every change (who, what before, what after).
 *
 * A SAVE FROM A STALE FORM IS REFUSED (2026-11-28). The read returns an
 * `editFingerprints` map beside the values; a save that sends it back as
 * `expectedFingerprints` is refused (409 STALE_EDIT, nothing written) when a
 * setting it writes has been saved since. Why, and how: `SettingsService.update`.
 * ══════════════════════════════════════════════════════════════════════════
 */
@ApiTags('admin: settings')
@ApiBearerAuth('staff')
@RequireAudience('staff')
@Controller('admin')
export class AdminSettingsController {
  constructor(private readonly settings: SettingsService) {}

  private context(request: Request) {
    return {
      // The trusted client address (Phase 12), never a raw X-Forwarded-For.
      ipAddress: requestClientIp(request),
      userAgent: request.headers['user-agent'],
      requestId: request.headers['x-request-id'] as string | undefined,
    };
  }

  @RequirePermission('settings.read')
  @Get('settings')
  @ApiOperation({ summary: 'The organisation settings' })
  @ApiResponse({
    status: 200,
    description:
      'All six settings with their current values, and editFingerprints: one fingerprint per ' +
      'setting, which a save sends back as expectedFingerprints',
  })
  @ApiResponse({ status: 403, description: 'Missing settings.read' })
  read() {
    return this.settings.readForEditing();
  }

  @RequirePermission('settings.update')
  @Patch('settings')
  @ApiOperation({
    summary: 'Change one or more settings',
    description:
      'Needs settings.update; no re-authentication (owner, 2026-11-19). Every change is audited. ' +
      'Only the known keys are accepted; each value is validated against its own shape. ' +
      'expectedFingerprints (optional) is the editFingerprints the form was opened with; when ' +
      'sent, it must name every setting the save writes, and a save from a form opened before ' +
      'somebody else saved one of them is refused. A save that waits more than five seconds ' +
      'behind another save of the settings is refused with 409 CONFLICT, to be tried again.',
  })
  @ApiBody({ type: UpdateSettingsDto })
  @ApiResponse({
    status: 200,
    description: 'The settings after the change, with the editFingerprints of what this save wrote',
  })
  @ApiResponse({ status: 403, description: 'Missing settings.update' })
  @ApiResponse({
    status: 409,
    description: 'STALE_EDIT: saved by someone else since the form was opened; nothing was saved',
  })
  @ApiResponse({
    status: 422,
    description:
      'A value failed validation, or expectedFingerprints is malformed or misses a setting the save writes',
  })
  update(
    @Body(new ZodValidationPipe(updateSettingsSchema)) body: UpdateSettingsInput,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() request: Request,
  ) {
    return this.settings.update(body, actor, this.context(request));
  }
}
