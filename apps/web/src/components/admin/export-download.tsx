'use client';

import * as React from 'react';

import { Alert } from '@sailent/ui';

/**
 * Starts an export the operator asked for before they had to confirm their
 * password (2026-11-29, owner: "fix them these are not working").
 *
 * The export link answers REAUTH_REQUIRED by sending the operator to the
 * password panel; once they confirm, the panel brings them back here with
 * `download=<dataset>`, and this starts that download once — the file arrives
 * and the page stays where it is. The parameter is then taken out of the
 * address (without a navigation, so this note stays on screen), so reloading
 * the page or sharing its link never downloads again.
 */
export function ExportDownload({
  href,
  label,
  cleanUrl,
}: {
  /** The export's own route, `/api/reports/export?…`. */
  href: string;
  /** The dataset's name, as the export buttons show it. */
  label: string;
  /** This page's address without `download`. */
  cleanUrl: string;
}) {
  const started = React.useRef(false);

  React.useEffect(() => {
    if (started.current) return;
    started.current = true;
    window.history.replaceState(window.history.state, '', cleanUrl);
    window.location.assign(href);
  }, [href, cleanUrl]);

  return (
    <Alert variant="success">
      Password confirmed. Your {label} export is downloading. If it does not start,{' '}
      <a href={href} className="font-semibold underline underline-offset-2">
        download it again
      </a>
      .
    </Alert>
  );
}
