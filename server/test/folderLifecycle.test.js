import assert from 'node:assert/strict';
import test from 'node:test';
import Folder from '../models/Folder.js';
import Post from '../models/Post.js';
import { update } from '../controllers/postController.js';
import { remove } from '../controllers/folderController.js';

const response = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});
const request = (body = {}) => ({
  body: { title: 'Article', description: 'Text', references: '[]', ...body },
  params: { id: 'post-id' },
  files: [],
  user: { _id: 'admin-id', role: 'admin' },
});

test('admin cannot move an article into a folder owned by someone else', async (t) => {
  const post = { author: 'author-id', images: [], set() { throw new Error('Article should not be changed'); } };
  t.mock.method(Post, 'findById', async () => post);
  t.mock.method(Folder, 'findOne', async (filter) => {
    assert.deepEqual(filter, { _id: 'foreign-folder', owner: 'author-id' });
    return null;
  });

  await assert.rejects(update(request({ folder: 'foreign-folder' }), response()), /Folder must belong to the article author/);
});

test('editing moves an article to a folder owned by its author', async (t) => {
  const destination = { _id: 'destination-folder' };
  const post = {
    author: 'author-id', images: [],
    set(value) { Object.assign(this, value); },
    async save() {},
  };
  t.mock.method(Post, 'findById', async () => post);
  t.mock.method(Folder, 'findOne', async (filter) => {
    assert.deepEqual(filter, { _id: 'destination-folder', owner: 'author-id' });
    return destination;
  });

  await update(request({ folder: 'destination-folder' }), response());

  assert.equal(post.folder, destination._id);
});

test('deleting a folder detaches articles without deleting them', async (t) => {
  const events = [];
  const folder = {
    _id: 'folder-id',
    owner: 'owner-id',
    async deleteOne() { events.push('folder'); },
  };
  t.mock.method(Folder, 'findById', async () => folder);
  t.mock.method(Post, 'updateMany', async (...args) => { events.push(args); });

  const res = response();
  await remove({
    params: { id: 'folder-id' },
    user: { _id: 'admin-id', role: 'admin' },
  }, res);

  assert.deepEqual(events, [
    [{ folder: 'folder-id' }, { $set: { folder: null } }, { timestamps: false }],
    'folder',
  ]);
  assert.deepEqual(res.body, { ok: true });
});
