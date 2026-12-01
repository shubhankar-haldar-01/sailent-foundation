import { cn } from '@sailent/ui';

import { UPLOAD_SPECS, type UploadSpecName } from '@/lib/admin/upload-specs';

/**
 * The formats, the size limit and the best dimensions for an upload, under
 * the control that picks the file (owner, 2026-12-01: "kindly mention the size
 * and the type of format"). Give the upload button `aria-describedby={id}` so
 * a screen reader hears it with the button.
 */
export function UploadSpecNote({
  spec,
  id,
  className,
}: {
  spec: UploadSpecName;
  id?: string;
  className?: string;
}) {
  const { formats, maxSize, best, tip } = UPLOAD_SPECS[spec];
  return (
    <p id={id} className={cn('text-caption text-muted-foreground leading-relaxed', className)}>
      <span className="text-foreground font-medium">{formats}</span>
      {' · up to '}
      <span className="text-foreground font-medium">{maxSize}</span>
      {' · best '}
      <span className="text-foreground font-medium">{best}</span>
      <span className="block">{tip}</span>
    </p>
  );
}
