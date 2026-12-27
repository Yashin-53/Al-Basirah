import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, match: [/^[a-z0-9_]{3,20}$/, 'Username: 3-20 letters, numbers or _'] },
  password: { type: String, required: true, select: false },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  country: { type: String, required: true },
  address: { type: String, maxlength: 200 },
  email: { type: String, trim: true, match: [/^$|^\S+@\S+\.\S+$/, 'Enter a valid email'] },
  phone: { type: String, match: [/^$|^\+?[0-9 -]{7,15}$/, 'Enter a valid phone number'] },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  blocked: { type: Boolean, default: false },
}, { timestamps: true });

export default model('User', userSchema);
