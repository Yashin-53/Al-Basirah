import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import routes from './routes/index.js';
import User from './models/User.js';

const { PORT = 5000, MONGO_URI, JWT_SECRET, CLOUDINARY_URL, ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
if (!MONGO_URI || !JWT_SECRET || !CLOUDINARY_URL) throw new Error('Set MONGO_URI, JWT_SECRET and CLOUDINARY_URL in server/.env');

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '200kb' }));
app.use('/uploads', express.static('uploads', { setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') }));
app.use('/api', routes);

// serve the React build in production
const dist = path.resolve('../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(400).json({ message: err.keyPattern?.owner ? 'Folder name already exists' : 'Username is already taken' });
  const known = ['ValidationError', 'CastError', 'MulterError'].includes(err.name);
  const status = err.status || (known ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.message });
});

await mongoose.connect(MONGO_URI);
if (ADMIN_USERNAME && ADMIN_PASSWORD && !(await User.exists({ role: 'admin' }))) {
  await User.create({
    username: ADMIN_USERNAME, password: await bcrypt.hash(ADMIN_PASSWORD, 10),
    name: 'Admin', country: 'India', role: 'admin',
  });
  console.log('Admin account created');
}
app.listen(PORT, () => console.log(`Server running on ${PORT}`));
