import { useCallback, useSyncExternalStore } from 'react';
import type { User } from '@/types/moodflik';

export type FollowState = 'none' | 'pending' | 'approved';

/**
 * Follow state shared by every place a person appears (feed posts, people lists, profiles).
 * What the user did in this session is remembered, so a button that says "Requested" keeps saying
 * so when the same person shows up again on a screen that was loaded earlier. The server still has
 * the last word on a request the other person has answered (accepted or declined).
 */
const local = new Map<string, FollowState>();
const listeners = new Set<() => void>();
let version = 0;

/**
 * People the signed-in user has sent a still-unanswered request to (null until it has been loaded).
 * A "pending" flag on a person can also come from a request they sent *you*, so it only counts as
 * "Requested" when it is in this list.
 */
let sentTo: Set<string> | null = null;

/** People who follow the signed-in user, so "Follow" can read "Follow back" (null until loaded). */
let followerIds: Set<string> | null = null;

export function setFollowerIds(ids: string[]) {
  followerIds = new Set(ids);
  version += 1;
  listeners.forEach((listener) => listener());
}

export function setSentRequests(ids: string[]) {
  sentTo = new Set(ids);
  version += 1;
  listeners.forEach((listener) => listener());
}

const serverState = (user: User): FollowState => {
  if (user.isFollowing) return 'approved';
  if (user.followRequest !== 'pending') return 'none';
  return sentTo === null || sentTo.has(user.id) ? 'pending' : 'none';
};

/** `revision` is the store's version: passing it makes callers recompute when the store changes. */
export function followStateOf(user: User, revision = version): FollowState {
  void revision;
  const server = serverState(user);
  const remembered = local.get(user.id);
  if (remembered === undefined) return server;
  if (remembered === 'pending') {
    // Accepted or declined by the other person since we sent it.
    if (server === 'approved') return 'approved';
    if (user.followRequest === 'rejected') return 'none';
  }
  return remembered;
}

export function rememberFollow(userId: string, state: FollowState) {
  if (local.get(userId) === state) return;
  local.set(userId, state);
  version += 1;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Follow state for `user` that stays in step across screens. */
export function useFollowState(
  user: User | null | undefined,
): [FollowState, (state: FollowState) => void] {
  const revision = useSyncExternalStore(subscribe, () => version);
  const id = user?.id;
  const set = useCallback((state: FollowState) => id && rememberFollow(id, state), [id]);
  return [user ? followStateOf(user, revision) : 'none', set];
}

/** The wording for the button that starts following `user`: "Follow back" if they follow you. */
export function useFollowLabel(user: User | null | undefined): string {
  const revision = useSyncExternalStore(subscribe, () => version);
  return revision >= 0 && user && followerIds?.has(user.id) ? 'Follow back' : 'Follow';
}
