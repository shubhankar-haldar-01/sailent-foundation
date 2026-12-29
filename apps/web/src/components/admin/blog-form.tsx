'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Image as ImageIcon } from 'lucide-react';
import { Alert, Button, Input, Label } from '@sailent/ui';

import { ArticleEditor } from '@/components/admin/article-editor';
import { CoverImagePicker } from '@/components/admin/cover-image-picker';
import { Field, FormStatus, SubmitButton, TextArea } from '@/components/admin/form-shell';
import { useEditorGuard } from '@/lib/feedback/use-unsaved-changes-guard';
import {
  createBlogPost,
  setBlogStatus,
  updateBlogPost,
  type ActionState,
} from '@/lib/admin/actions';
import type { AdminBlogPost, AdminMedia } from '@/lib/admin/api';

/**
 * The blog editor.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A RICH-TEXT EDITOR OVER MARKDOWN (owner, 2026-11-22: "the latest modern,
 * market-standard editor, easy to use").
 *
 * The article is written in `ArticleEditor` (Tiptap): formatted as readers will
 * see it, with a toolbar, a menu on selected text and the usual shortcuts. It
 * is STILL STORED AS MARKDOWN — the editor writes it to the `content` field on
 * every change — so the server action, the API and the database are as they
 * were, and existing posts open unchanged.
 *
 * The SAFETY reasoning that chose Markdown in the first place stands: storing
 * HTML would mean sanitising it forever, while `lib/blog/markdown.tsx` turns
 * Markdown into React ELEMENTS and never into markup. The editor only makes
 * that Markdown easier to write; its schema holds exactly what the renderer
 * draws (`lib/blog/article-editor-schema.ts`) — headings, bold, italic, links,
 * lists, quotes, inline code and images, and not a page builder.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function BlogForm({
  post,
  mediaOptions = [],
}: {
  post?: AdminBlogPost;
  mediaOptions?: AdminMedia[];
}) {
  const action = post ? updateBlogPost : createBlogPost;
  const [state, formAction, pending] = React.useActionState<ActionState, FormData>(action, {});
  // A long editor: leaving with unsaved edits asks first (docs/ui-feedback.md).
  const guard = useEditorGuard(state);
  const router = useRouter();

  const [title, setTitle] = React.useState(post?.title ?? '');
  /*
    THE FEATURED IMAGE: the same upload section as products and campaigns
    (owner, 2026-11-22) — the shared `CoverImagePicker`, choose from the
    library or upload from the device. The post stores a MEDIA ID (a real
    foreign key, which is what lets the library refuse to delete an image an
    article uses), so the picker submits nothing itself (`name={null}`) and
    this keeps the id for the hidden field, and the URL to show.
  */
  const [featured, setFeatured] = React.useState<{ id: string; url: string | null } | null>(
    post?.featuredMediaId ? { id: post.featuredMediaId, url: post.featuredImageUrl } : null,
  );
  const chooseFeatured = (media: AdminMedia | null) => {
    // The picker's stand-in for an image it has not loaded is not a choice.
    if (media?.id === 'current-cover') return;
    // Only a public image can be shown on the site; the API refuses the rest.
    setFeatured(
      media && media.visibility === 'public' && media.url ? { id: media.id, url: media.url } : null,
    );
    // A hidden field changing fires no change event for the guard to see.
    guard.markDirty();
  };

  React.useEffect(() => {
    if (state.redirectTo) router.push(state.redirectTo);
    else if (state.ok) router.refresh();
  }, [state.ok, state.redirectTo, router]);

  /*
    NO URL, TAGS OR SEARCH FIELDS (owner, 2026-11-22: removed from the form).

    The form sends no `slug`, so the API makes one from the title when the post
    is created (`SlugService.allocate`, unique) and leaves it alone on every
    later save — editing the title never moves a post's address. The address
    is still shown in the admin list and behind "View live".

    Nor does it send `tags`, `metaTitle`, `metaDescription` or `canonicalUrl`
    (`blogFields` in `lib/admin/actions.ts` passes only the fields a form has),
    so a save leaves whatever a post already holds untouched. The public page
    falls back to the title, the summary and its own address.
  */
  const blockers = post?.publishBlockers ?? [];

  return (
    <form action={formAction} onChange={guard.markDirty} className="space-y-8">
      {guard.dialog}
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      {post ? <input type="hidden" name="previousSlug" value={post.slug} /> : null}
      <input type="hidden" name="featuredMediaId" value={featured?.id ?? ''} />

      {/*
        THE BLOCKERS STAND AT THE TOP whenever there are any, rather than
        appearing when publish is pressed. Discovering that an article cannot
        be published after writing it is the failure this avoids.
      */}
      {blockers.length > 0 ? (
        <Alert variant="warning" title="Not ready to publish">
          <ul className="list-disc space-y-1 pl-5">
            {blockers.map((blocker) => (
              <li key={blocker.code}>{blocker.message}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <FormStatus state={state} success="Post saved" />

      {/*
        ONE COLUMN, the width of the published article. With tags and the
        search fields gone the side column held only the featured image, about
        200px wide at 1024px — too narrow for the upload section — so the image
        sits in the flow, between the summary and the article. 56.125rem is the
        public page's 832px of text plus the editor's 2×32px padding and 2×1px
        border, so the editor breaks lines exactly where readers' lines break
        (2026-11-27; 680px of text until the article card was made 20% wider,
        owner, 2026-12-07).
      */}
      <div className="max-w-[56.125rem] space-y-6">
        <Field label="Title" name="title" required errors={state.fieldErrors}>
          <Input
            id="title"
            name="title"
            required
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>

        <Field
          label="Summary"
          name="excerpt"
          hint="One or two sentences. Shown under the title, on the blog listing and in search results."
          errors={state.fieldErrors}
        >
          <TextArea name="excerpt" rows={3} maxLength={500} defaultValue={post?.excerpt ?? ''} />
        </Field>

        <section
          aria-labelledby="featured-image-heading"
          className="border-border/80 bg-muted/20 space-y-4 rounded-xl border p-4"
        >
          <div className="border-border/60 border-b pb-3">
            <h4
              id="featured-image-heading"
              className="text-foreground flex items-center gap-2 text-sm font-medium"
            >
              <ImageIcon className="text-primary size-4" aria-hidden="true" />
              Featured image
            </h4>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Shown at the top of the article and on its card in the blog listing. Use a photograph
              at least 1,600 pixels wide.
            </p>
          </div>

          <CoverImagePicker
            name={null}
            label=""
            hint=""
            value={featured?.url ?? null}
            options={mediaOptions}
            error={state.fieldErrors?.featuredMediaId}
            activeBadge="Active featured image"
            onSelect={chooseFeatured}
          />
        </section>

        <div className="space-y-1.5">
          <Label id="article-label">Article</Label>
          <ArticleEditor
            name="content"
            labelId="article-label"
            describedBy={state.fieldErrors?.content ? 'content-error' : undefined}
            initialMarkdown={post?.content ?? ''}
            media={mediaOptions}
            onDirty={guard.markDirty}
          />
          {state.fieldErrors?.content ? (
            <p id="content-error" role="alert" className="text-destructive text-xs font-medium">
              {state.fieldErrors.content}
            </p>
          ) : null}
        </div>
      </div>

      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-6">
        <SubmitButton pending={pending}>{post ? 'Save changes' : 'Create draft'}</SubmitButton>
        <Button asChild variant="ghost">
          <Link href="/admin/blog">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}

/**
 * Publish, unpublish and archive.
 *
 * A SEPARATE FORM from the editor above, because it is a separate decision
 * with a separate permission and a re-authentication behind it. Putting a
 * publish control inside the save form invites publishing by reflex while
 * saving a half-finished edit.
 */
export function BlogStatusControls({ post }: { post: AdminBlogPost }) {
  const [state, formAction, pending] = React.useActionState<ActionState, FormData>(
    setBlogStatus,
    {},
  );
  const router = useRouter();
  const [target, setTarget] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) {
      setTarget(null);
      router.refresh();
    }
  }, [state.ok, router]);

  const blocked = post.publishBlockers.length > 0;

  /*
    TWO STEPS, AND THE STATUS TRAVELS IN A HIDDEN INPUT.

    The first version put `name="status" value="published"` on the submit
    buttons, which is standard HTML and did not work: the shared `Button`
    does not forward those attributes to the element it renders, so the action
    received no status and answered "The submitted data is not valid" — after
    the re-authentication had already been done, which made it look like the
    re-auth had failed.

    The confirmation step is what `story-form.tsx` does, and it is right on its
    own terms: publishing puts the organisation's name behind an article and
    archiving takes down something that may already be linked, so neither
    should happen on a single click. It also carries the optional reason that
    lands on the audit row.
  */
  if (!target) {
    return (
      <div className="border-border space-y-3 rounded-lg border p-4">
        <p className="text-body-sm font-medium">
          Status: <span className="capitalize">{post.status}</span>
        </p>

        <FormStatus state={state} success="Status updated" />

        <div className="flex flex-wrap gap-2">
          {post.status !== 'published' ? (
            <Button type="button" onClick={() => setTarget('published')} disabled={blocked}>
              Publish
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={() => setTarget('draft')}>
              Unpublish
            </Button>
          )}

          {post.status !== 'archived' ? (
            <Button type="button" variant="destructive" onClick={() => setTarget('archived')}>
              Delete
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={() => setTarget('draft')}>
              Restore as draft
            </Button>
          )}
        </div>

        {blocked ? (
          <p className="text-body-sm text-muted-foreground">
            Publishing is unavailable until the problems above are resolved.
          </p>
        ) : null}

        <p className="text-caption text-muted-foreground">
          Publishing and deleting ask you to confirm your password.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="border-border space-y-4 rounded-lg border p-5">
      <input type="hidden" name="id" value={post.id} />
      <input type="hidden" name="slug" value={post.slug} />
      <input type="hidden" name="status" value={target} />

      <FormStatus state={state} success="Status updated" />

      <h3 className="text-h4 font-medium">
        {target === 'published'
          ? 'Publish this post?'
          : target === 'archived'
            ? 'Delete this post?'
            : 'Take this post off the site?'}
      </h3>
      <p className="text-body-sm text-muted-foreground">
        {target === 'published'
          ? 'It becomes visible to everybody, under the organisation’s name, and is listed in the sitemap.'
          : 'It disappears from the public site and from the sitemap. Nothing is deleted.'}
      </p>

      <Field
        label="Reason"
        name="reason"
        errors={state.fieldErrors}
        hint="Optional, and recorded on the audit entry."
      >
        <Input id="reason" name="reason" minLength={3} />
      </Field>

      <div className="flex gap-2">
        <SubmitButton pending={pending} variant={target === 'archived' ? 'destructive' : undefined}>
          Confirm
        </SubmitButton>
        <Button type="button" variant="ghost" onClick={() => setTarget(null)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
