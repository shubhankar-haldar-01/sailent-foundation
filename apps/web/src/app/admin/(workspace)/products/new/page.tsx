import { notFound } from 'next/navigation';

import { Card, CardContent, CardHeader, CardTitle, PageHeader } from '@sailent/ui';

import { AdminBackButton } from '@/components/admin/admin-back-button';
import { ProductForm } from '@/components/products/product-form';
import { listMedia } from '@/lib/admin/api';
import { can, currentActor } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  const actor = await currentActor();

  if (!can(actor, 'product.create')) notFound();

  // The image picker's first page; the form works without it.
  const media = can(actor, 'media.read')
    ? await listMedia({ visibility: 'public', limit: 100 }).catch(() => null)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="New product"
        breadcrumb={<AdminBackButton href="/admin/products">Back to products</AdminBackButton>}
        description="Define a tangible impact item or service package. Once added, it can be attached to any active appeal."
      />

      <Card className="border-border max-w-2xl">
        <CardHeader className="border-border border-b pb-4">
          <CardTitle className="text-base font-semibold">Product specifications</CardTitle>
          <p className="text-caption text-muted-foreground mt-1">
            Specify the default benchmark price, measure unit (e.g. kit, ration pack, scholarship),
            public description and product image.
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <ProductForm mediaOptions={media?.items ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
