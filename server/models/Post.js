import { Schema, model } from 'mongoose';

const userRef = { type: Schema.Types.ObjectId, ref: 'User' };

const postSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, maxlength: 30000 },
  language: { type: String, default: 'English' },
  references: [{ _id: false, text: { type: String, maxlength: 200 }, link: { type: String, match: [/^$|^https?:\/\//, 'Links must start with http'] } }],
  images: [Schema.Types.Mixed],
  author: { ...userRef, required: true },
  folder: { type: Schema.Types.ObjectId, ref: 'Folder', default: null },
  likes: [userRef],
  comments: [{ user: userRef, text: { type: String, required: true, maxlength: 1000 }, date: { type: Date, default: Date.now } }],
}, { timestamps: true });

export default model('Post', postSchema);
