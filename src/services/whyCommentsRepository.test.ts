import { describe, expect, test } from 'bun:test';
import type { RequestOptions } from './api';
import { appendWhyComment, createWhyCommentsRepository } from './whyCommentsRepository';

const apiComment = {
  uuid: 'comment-1',
  post: 'post-1',
  user: 'user-1',
  username: 'maya',
  first_name: 'Maya',
  last_name: 'Jones',
  photo_url: null,
  comment: 'Here is my reason.',
  created_at: '2026-12-10 10:00:00',
};

describe('Why comments repository', () => {
  test('fetches Why comments from the dedicated authenticated endpoint', async () => {
    const calls: { path: string; options?: RequestOptions }[] = [];
    const repository = createWhyCommentsRepository(
      async <T>(path: string, options?: RequestOptions) => {
        calls.push({ path, options });
        return [apiComment] as T;
      },
    );

    const comments = await repository.list('post-1');

    expect(calls).toEqual([
      {
        path: '/why_comments/post-1/',
        options: { auth: true, fallbackError: 'We could not load Why comments.' },
      },
    ]);
    expect(comments[0]).toMatchObject({
      id: 'comment-1',
      postId: 'post-1',
      body: 'Here is my reason.',
      author: { id: 'user-1', username: 'maya', displayName: 'Maya Jones' },
    });
  });

  test('creates an authenticated Why comment without a user or author field', async () => {
    const calls: { path: string; options?: RequestOptions }[] = [];
    const repository = createWhyCommentsRepository(
      async <T>(path: string, options?: RequestOptions) => {
        calls.push({ path, options });
        return { comment: apiComment } as T;
      },
    );

    const created = await repository.create('post-1', '  Here is my reason.  ');

    expect(calls).toEqual([
      {
        path: '/why_comments/post-1/',
        options: {
          method: 'POST',
          auth: true,
          body: { comment: 'Here is my reason.' },
          fallbackError: 'We could not post your Why comment.',
        },
      },
    ]);
    expect(created.id).toBe('comment-1');
  });

  test('propagates authentication, not-found, and validation errors from the API', async () => {
    for (const message of ['Unauthorized', 'Not found', 'Comment may not be blank']) {
      const failure = Object.assign(new Error(message), {
        status: message === 'Unauthorized' ? 401 : message === 'Not found' ? 404 : 400,
      });
      const repository = createWhyCommentsRepository(
        async <T>(_path: string, _options?: RequestOptions): Promise<T> => {
          throw failure;
        },
      );

      await expect(repository.list(`post-${message}`)).rejects.toBe(failure);
      await expect(repository.create(`post-${message}`, 'Comment')).rejects.toBe(failure);
    }
  });

  test('appends a created comment once and derives the independent Why count', () => {
    const comment = {
      id: 'comment-1',
      postId: 'post-1',
      author: {
        id: 'user-1',
        username: 'maya',
        displayName: 'Maya Jones',
        bio: '',
        followers: 0,
        following: 0,
      },
      body: 'Here is my reason.',
      createdAt: 'now',
    };

    const first = appendWhyComment([], comment);
    const repeated = appendWhyComment(first, comment);

    expect(first).toHaveLength(1);
    expect(repeated).toHaveLength(1);
    expect(repeated[0].body).toBe('Here is my reason.');
  });
});
