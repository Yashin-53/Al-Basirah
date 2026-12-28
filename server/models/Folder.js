import { Schema, model } from 'mongoose';

const folderSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

folderSchema.index({ owner: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default model('Folder', folderSchema);
