import User from '../models/User.js';
import Post from '../models/Post.js';
import Folder from '../models/Folder.js';
import { deletePhotos } from '../services/cloudinary.js';

export async function overview(req, res) {
  const [users, posts] = await Promise.all([User.find().sort('-createdAt').lean(), Post.countDocuments()]);
  res.json({ users, posts });
}

const findUser = async (req) => {
  const user = await User.findById(req.params.id);
  return user && user.role !== 'admin' ? user : null;
};

export async function toggleBlock(req, res) {
  const user = await findUser(req);
  if (!user) return res.status(400).json({ message: 'Cannot change this account' });
  user.blocked = !user.blocked;
  await user.save();
  res.json({ ok: true });
}

export async function removeUser(req, res) {
  const user = await findUser(req);
  if (!user) return res.status(400).json({ message: 'Cannot delete this account' });
  const posts = await Post.find({ author: user._id });
  const images = posts.flatMap((post) => post.images);
  await Folder.deleteMany({ owner: user._id });
  await Post.deleteMany({ author: user._id });
  await Post.updateMany({}, { $pull: { likes: user._id, comments: { user: user._id } } }, { timestamps: false });
  await user.deleteOne();
  await deletePhotos(images);
  res.json({ ok: true });
}
