import type {
  Comments,
  PaginatedPostShowList,
  PostShow as GeneratedPostShow,
  ThreadCommentListResponse,
  ThreadOfPost,
} from '@/api/generated/types.gen';

export type { Comments, PaginatedPostShowList, ThreadOfPost };
export type PostShow = GeneratedPostShow & {
  why_comments_count?: number;
  has_why_question?: boolean;
  why_reacted?: 'like' | 'dislike' | null;
  why_like_count?: number | null;
  why_dislike_count?: number | null;
};
export type ThreadComment = NonNullable<ThreadCommentListResponse['data']>[number];

/** Mutable copy of a feed post; the TanStack DB collection stores these. */
export type PostEntity = { -readonly [K in keyof PostShow]: PostShow[K] };

export type PostKind = 'like' | 'dislike';
export type Reaction = 'like' | 'dislike';
