import Folder from '../models/Folder.js';
import Post from '../models/Post.js';

const deny = (res, status = 403, message = 'Not allowed') => res.status(status).json({ message });
const canManage = (user, owner) => user.role === 'admin' || String(user._id) === String(owner);

export async function list(req, res) {
  const folders = await Folder.find({ owner: req.params.id }).sort('name').lean();
  const [counts, noFolderCount] = await Promise.all([
    folders.length ? Post.aggregate([
      { $match: { author: folders[0].owner, folder: { $in: folders.map((folder) => folder._id) } } },
      { $group: { _id: '$folder', count: { $sum: 1 } } },
    ]) : Promise.resolve([]),
    Post.countDocuments({ author: req.params.id, folder: null }),
  ]);
  const byFolder = new Map(counts.map(({ _id, count }) => [String(_id), count]));
  res.json({
    folders: folders.map((folder) => ({ ...folder, articleCount: byFolder.get(String(folder._id)) || 0 })),
    noFolderCount,
  });
}

export async function get(req, res) {
  const folder = await Folder.findById(req.params.id).populate('owner', 'name username');
  if (!folder) return deny(res, 404, 'Folder not found');
  res.json(folder);
}

export async function create(req, res) {
  const owner = req.params.id;
  if (!canManage(req.user, owner)) return deny(res);
  const folder = await Folder.create({ name: req.body.name, owner });
  res.status(201).json(folder);
}

export async function update(req, res) {
  const folder = await Folder.findById(req.params.id);
  if (!folder || !canManage(req.user, folder.owner)) return deny(res, folder ? 403 : 404, 'Folder not found or not allowed');
  folder.name = req.body.name;
  await folder.save();
  res.json(folder);
}

export async function remove(req, res) {
  const folder = await Folder.findById(req.params.id);
  if (!folder || !canManage(req.user, folder.owner)) return deny(res, folder ? 403 : 404, 'Folder not found or not allowed');
  await Post.updateMany({ folder: folder._id }, { $set: { folder: null } }, { timestamps: false });
  await folder.deleteOne();
  res.json({ ok: true });
}
