'use client';

import { useEffect } from 'react';
import { useFolders } from '@/hooks/use-folders';

/**
 * "Inbox (3) · OsmicMails" in the tab, like a desktop mail app, and the same
 * unread count on the installed app's icon where the platform supports it.
 */
export function useDocumentTitle(title) {
  const { data } = useFolders();
  const unread = data?.folders?.find((f) => f.role === 'inbox')?.unread || 0;

  useEffect(() => {
    if (!title) return undefined;
    const want = `${title}${unread ? ` (${unread})` : ''} · OsmicMails`;
    const apply = () => {
      if (document.title !== want) document.title = want;
    };
    apply();
    // Next.js re-applies the page's static metadata title after client navigation.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [title, unread]);

  useEffect(() => {
    if (unread) navigator.setAppBadge?.(unread).catch(() => {});
    else navigator.clearAppBadge?.().catch(() => {});
  }, [unread]);
}
