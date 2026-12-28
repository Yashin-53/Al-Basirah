import assert from 'node:assert/strict';
import test from 'node:test';
import { Writable } from 'node:stream';
import { v2 as cloudinary } from 'cloudinary';
import Post from '../models/Post.js';
import Folder from '../models/Folder.js';
import User from '../models/User.js';
import { create, remove, update } from '../controllers/postController.js';
import { removeUser } from '../controllers/adminController.js';

const photo = (id) => ({ secure_url: `https://images.example/${id}.jpg`, public_id: id });
const request = (files = []) => ({
  body: { title: 'Article', description: 'Text', references: '[]' },
  params: { id: 'post-id' },
  files,
  user: { _id: 'user-id', role: 'admin' },
});
const response = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

function mockUploads(t, results) {
  let index = 0;
  t.mock.method(cloudinary.uploader, 'upload_stream', (options, callback) => new Writable({
    write(chunk, encoding, done) { done(); },
    final(done) {
      callback(null, results[index++]);
      done();
    },
  }));
}

function mockDeletes(t, events = []) {
  t.mock.method(cloudinary.uploader, 'destroy', async (publicId) => {
    events.push(publicId);
    return { result: 'ok' };
  });
  return events;
}

test('create stores Cloudinary photo details with the article', async (t) => {
  const uploaded = photo('new-photo');
  mockUploads(t, [uploaded]);
  t.mock.method(Post, 'create', async (value) => value);

  const res = response();
  await create(request([{ buffer: Buffer.from('photo') }]), res);

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body.images, [uploaded]);
});

test('create cleans uploaded photos when saving fails', async (t) => {
  const uploaded = photo('unsaved-photo');
  mockUploads(t, [uploaded]);
  const deleted = mockDeletes(t);
  t.mock.method(Post, 'create', async () => { throw new Error('save failed'); });

  await assert.rejects(create(request([{ buffer: Buffer.from('photo') }]), response()), /save failed/);
  assert.deepEqual(deleted, ['unsaved-photo']);
});

test('edit replaces old Cloudinary photos and keeps legacy filename cleanup safe', async (t) => {
  const uploaded = photo('replacement');
  mockUploads(t, [uploaded]);
  const deleted = mockDeletes(t);
  const post = {
    images: [photo('old-photo'), 'legacy.jpg'],
    set(value) { Object.assign(this, value); },
    async save() {},
  };
  t.mock.method(Post, 'findById', async () => post);

  const res = response();
  await update(request([{ buffer: Buffer.from('photo') }]), res);

  assert.deepEqual(post.images, [uploaded]);
  assert.deepEqual(deleted, ['old-photo']);
  assert.equal(res.body, post);
});

test('edit cleans newly uploaded photos when saving fails', async (t) => {
  const uploaded = photo('unsaved-replacement');
  mockUploads(t, [uploaded]);
  const deleted = mockDeletes(t);
  const post = {
    images: [photo('existing-photo')],
    set(value) { Object.assign(this, value); },
    async save() { throw new Error('save failed'); },
  };
  t.mock.method(Post, 'findById', async () => post);

  await assert.rejects(update(request([{ buffer: Buffer.from('photo') }]), response()), /save failed/);
  assert.deepEqual(deleted, ['unsaved-replacement']);
});

test('delete removes Cloudinary photos after deleting the article', async (t) => {
  const events = mockDeletes(t);
  const post = {
    images: [photo('deleted-photo')],
    async deleteOne() { events.push('article'); },
  };
  t.mock.method(Post, 'findById', async () => post);

  const res = response();
  await remove(request(), res);

  assert.deepEqual(events, ['article', 'deleted-photo']);
  assert.deepEqual(res.body, { ok: true });
});

test('admin user deletion removes photos from all their articles', async (t) => {
  const events = mockDeletes(t);
  const user = { role: 'user', async deleteOne() { events.push('user'); } };
  t.mock.method(User, 'findById', async () => user);
  t.mock.method(Post, 'find', async () => [{ images: [photo('author-photo')] }]);
  t.mock.method(Post, 'deleteMany', async () => {});
  t.mock.method(Post, 'updateMany', async () => {});
  t.mock.method(Folder, 'deleteMany', async () => {});

  const res = response();
  await removeUser(request(), res);

  assert.deepEqual(events, ['user', 'author-photo']);
  assert.deepEqual(res.body, { ok: true });
});
