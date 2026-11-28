import { Global, Module } from '@nestjs/common';

import { EditFingerprintService } from './edit-fingerprint.service.js';
import { FieldEncryptionService } from './field-encryption.service.js';

/** Cross-cutting security services (Phase 12). Global, like auditing. */
@Global()
@Module({
  providers: [FieldEncryptionService, EditFingerprintService],
  exports: [FieldEncryptionService, EditFingerprintService],
})
export class SecurityModule {}
