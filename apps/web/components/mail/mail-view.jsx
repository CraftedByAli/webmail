'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { parseMailRoute, viewHref, ROLE_VIEWS } from '@/utils/mail-routes';
import { useResolvedFolder } from '@/hooks/use-folders';
import { MailList } from '@/components/mail/mail-list';
import { ThreadView } from '@/components/mail/thread-view';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { useIsDesktop } from '@/hooks/use-media-query';
import { usePreferences } from '@/hooks/use-session';
import { EmptyState } from '@/components/ui/empty-state';

/**
 * Routes the /mail/* URL to the list, a conversation, or — on wide screens —
 * both side by side (the reading pane).
 */
export function MailView() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = useMemo(
    () => (Array.isArray(params.slug) ? params.slug : params.slug ? [params.slug] : []),
    [params.slug]
  );
  const route = useMemo(() => parseMailRoute(slug, searchParams), [slug, searchParams]);
  const resolved = useResolvedFolder(route);

  const title =
    route.view === 'search'
      ? 'Search results'
      : route.view === 'folder'
        ? resolved.folder?.name || route.folderPath
        : ROLE_VIEWS[route.view]?.label || 'Inbox';
  const reading = !!(route.threadUids || route.messageUid);
  // While reading, ThreadView names the tab after the subject.
  useDocumentTitle(reading ? null : title);
  const baseHref = viewHref({ view: route.view, folderPath: route.folderPath, query: route.query });

  // The list beside an open conversation must not follow the conversation's
  // ?folder= (starred and search span folders), so resolve it without it.
  const listRoute = useMemo(
    () => ({ ...route, threadUids: null, messageUid: null, folderOverride: null }),
    [route]
  );
  const listResolved = useResolvedFolder(listRoute);
  const prefs = usePreferences();
  const pane = useIsDesktop() && prefs?.inbox?.readingPane !== false && route.role !== 'drafts';

  const thread = reading ? (
    <ThreadView
      key={`${resolved.path}:${(route.threadUids || [route.messageUid]).join('-')}`}
      folder={resolved.path}
      uids={route.threadUids}
      messageUid={route.messageUid}
      backHref={baseHref}
      roles={resolved.roles}
      inPane={pane}
    />
  ) : null;

  if (reading && !pane) return thread;

  const list = (
    <MailList
      key={`${route.view}:${listResolved.path}:${route.query}`}
      title={title}
      route={listRoute}
      folder={listResolved.path}
      folderReady={listResolved.ready}
      roles={listResolved.roles}
      folders={listResolved.folders}
      baseHref={baseHref}
      pane={pane}
      open={reading ? { folder: resolved.path, route } : null}
    />
  );
  if (!pane) return list;

  return (
    <div className="flex h-full min-h-0" data-testid="reading-pane-layout">
      <div className="border-line flex w-[clamp(22rem,38%,32rem)] shrink-0 flex-col border-r">
        {list}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        {thread || (
          <EmptyState
            title="No conversation selected"
            description="Pick a conversation from the list to read it here."
          />
        )}
      </div>
    </div>
  );
}
