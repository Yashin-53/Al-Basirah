import Post from '../models/Post.js';
import Folder from '../models/Folder.js';
import { deletePhotos, uploadPhotos } from '../services/cloudinary.js';

const author = 'name username country';
const canEdit = (user, ownerId) => user.role === 'admin' || user._id.equals(ownerId);
const deny = (res, status = 403, message = 'Not allowed') => res.status(status).json({ message });
const fields = (body) => ({
  title: body.title,
  description: body.description,
  language: body.language,
  references: JSON.parse(body.references || '[]').filter((r) => r.text || r.link),
});

async function postFolder(value, owner) {
  if (!value) return null;
  const folder = await Folder.findOne({ _id: value, owner });
  if (!folder) {
    const error = new Error('Folder must belong to the article author');
    error.status = 400;
    throw error;
  }
  return folder._id;
}

export async function list(req, res) {
  const { q, language, author: by, folder, exclude } = req.query;
  const filter = {};
  if (q) {
    const text = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: text }, { description: text }];
  }
  if (language) filter.language = String(language);
  if (by) filter.author = String(by);
  if (exclude) filter._id = { $ne: String(exclude) };
  if (folder === 'none') filter.folder = null;
  else if (folder) filter.folder = String(folder);
  const page = Math.max(1, Number(req.query.page) || 1);
  const posts = await Post.find(filter).sort('-createdAt').skip((page - 1) * 10).limit(11).populate('author', author).populate('folder', 'name').lean();
  res.json({ posts: posts.slice(0, 10), more: posts.length > 10 });
}

export async function get(req, res) {
  const post = await Post.findById(req.params.id).populate('author', author).populate('folder', 'name owner').populate('comments.user', author);
  if (!post) return deny(res, 404, 'Article not found');
  res.json(post);
}

export async function create(req, res) {
  const values = fields(req.body);
  values.folder = await postFolder(req.body.folder, req.user._id);
  const images = await uploadPhotos(req.files);
  let post;
  try {
    post = await Post.create({ ...values, author: req.user._id, images });
  } catch (err) {
    try {
      await deletePhotos(images);
    } catch (cleanupError) {
      throw new AggregateError([err, cleanupError], 'Article save failed and uploaded photo cleanup also failed');
    }
    throw err;
  }
  res.status(201).json(post);
}

export async function update(req, res) {
  const values = fields(req.body);
  const post = await Post.findById(req.params.id);
  if (!post || !canEdit(req.user, post.author)) return deny(res);
  if (req.body.folder !== undefined) values.folder = await postFolder(req.body.folder, post.author);

  const added = await uploadPhotos(req.files);
  const old = [...post.images];
  try {
    post.set(values);
    if (added.length) post.images = added;
    await post.save();
  } catch (err) {
    try {
      await deletePhotos(added);
    } catch (cleanupError) {
      throw new AggregateError([err, cleanupError], 'Article save failed and uploaded photo cleanup also failed');
    }
    throw err;
  }
  if (added.length) await deletePhotos(old);
  res.json(post);
}

export async function remove(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post || !canEdit(req.user, post.author)) return deny(res);
  const images = [...post.images];
  await post.deleteOne();
  await deletePhotos(images);
  res.json({ ok: true });
}

export async function like(req, res) {
  const liked = await Post.exists({ _id: req.params.id, likes: req.user._id });
  await Post.updateOne({ _id: req.params.id }, { [liked ? '$pull' : '$addToSet']: { likes: req.user._id } }, { timestamps: false });
  return get(req, res);
}

export async function comment(req, res) {
  const post = await Post.findById(req.params.id);
  if (!post) return deny(res, 404, 'Article not found');
  post.comments.push({ user: req.user._id, text: req.body?.text });
  await post.save({ timestamps: false });
  return get(req, res);
}

export async function removeComment(req, res) {
  const post = await Post.findById(req.params.id);
  const item = post?.comments.id(req.params.commentId);
  if (!item || !(canEdit(req.user, item.user) || req.user._id.equals(post.author))) return deny(res);
  item.deleteOne();
  await post.save({ timestamps: false });
  return get(req, res);
}
