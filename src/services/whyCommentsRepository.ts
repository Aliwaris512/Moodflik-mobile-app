import type { Comment } from '@/types/moodflik';
import type { RequestOptions } from './api';
import { mapComment } from './mappers';

type Json = Record<string, unknown>;
type WhyRequest = <T = unknown>(path: string, options?: RequestOptions) => Promise<T>;

const recentCreates = new Map<string, { at: number; result: Promise<Comment> }>();

export function createWhyCommentsRepository(request: WhyRequest) {
  return {
    async list(postUuid: string): Promise<Comment[]> {
      const data = await request<Json[]>(`/why_comments/${postUuid}/`, {
        auth: true,
        fallbackError: 'We could not load Why comments.',
      });
      return data.map((raw) => mapComment(raw as never));
    },

    async create(postUuid: string, comment: string): Promise<Comment> {
      const text = comment.trim();
      const key = `${postUuid}|${text}`;
      const earlier = recentCreates.get(key);
      if (earlier && Date.now() - earlier.at < 30_000) return earlier.result;

      const result = request<{ comment?: Json; message?: string }>(`/why_comments/${postUuid}/`, {
        method: 'POST',
        auth: true,
        body: { comment: text },
        fallbackError: 'We could not post your Why comment.',
      }).then((response) => {
        if (!response.comment)
          throw new Error(response.message ?? 'We could not post your Why comment.');
        return mapComment(response.comment as never);
      });

      recentCreates.set(key, { at: Date.now(), result });
      result.catch(() => recentCreates.delete(key));
      return result;
    },
  };
}

export function appendWhyComment(comments: Comment[], comment: Comment): Comment[] {
  return comments.some((item) => item.id === comment.id) ? comments : [...comments, comment];
}
