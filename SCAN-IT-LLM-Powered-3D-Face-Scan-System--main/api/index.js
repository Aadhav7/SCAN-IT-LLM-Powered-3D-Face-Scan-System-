const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const mongoURI = process.env.MONGODB_URI || 'mongodb+srv://SCANadmin:Scan2025%24@cluster0.ks8aclq.mongodb.net/ScanIT?retryWrites=true&w=majority&appName=Cluster0';

let connectionPromise;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(mongoURI);
  }

  await connectionPromise;
}

const UserSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: { type: String, unique: true },
  password: String
});

const AdminSchema = new mongoose.Schema({
  email: { type: String, unique: true },
  password: String
});

const AttendanceSchema = new mongoose.Schema({
  email: String,
  date: String,
  name: String,
  inTime: String,
  outTime: String,
  status: String
});

const User = mongoose.models.User || mongoose.model('User', UserSchema);
const Admin = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);
const Attendance = mongoose.models.Attendance || mongoose.model('Attendance', AttendanceSchema);

function asyncRoute(handler) {
  return async (req, res) => {
    try {
      await connectDB();
      await handler(req, res);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error. Please try again later.' });
    }
  };
}

app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true });
});

app.post(['/api/signup', '/signup'], asyncRoute(async (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  if (!firstName || !lastName || !email || !password) {
    return res.status(400).json({ message: 'Please fill in all fields' });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: 'Email already registered' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({ firstName, lastName, email, password: hashedPassword });
  await newUser.save();

  res.status(200).json({ message: 'Signup successful' });
}));

app.post(['/api/login', '/login'], asyncRoute(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ message: 'User not found' });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: 'Incorrect password' });
  }

  const now = new Date();
  const date = now.toISOString().split('T')[0];
  const inTime = now.toTimeString().split(' ')[0];

  const existing = await Attendance.findOne({ email: user.email, date });
  if (!existing) {
    await Attendance.create({
      email: user.email,
      date,
      name: `${user.firstName} ${user.lastName}`,
      inTime,
      outTime: '',
      status: 'Present'
    });
  }

  res.status(200).json({
    message: 'Login successful',
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email
    }
  });
}));

app.post(['/api/admin-login', '/admin-login'], asyncRoute(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const admin = await Admin.findOne({ email });
  if (!admin) {
    return res.status(400).json({ message: 'Admin not found' });
  }

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    return res.status(401).json({ message: 'Incorrect password' });
  }

  res.status(200).json({
    message: 'Admin login successful',
    admin: {
      id: admin._id,
      email: admin.email
    }
  });
}));

app.get(['/api/attendance', '/attendance'], asyncRoute(async (req, res) => {
  const filter = {};

  if (req.query.email) {
    filter.email = req.query.email;
  }

  const records = await Attendance.find(filter).sort({ date: -1 });
  res.status(200).json(records);
}));

app.get(['/api/attendance/today', '/attendance/today'], asyncRoute(async (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const todayRecords = await Attendance.find({ date: today }).sort({ inTime: 1 });
  res.status(200).json(todayRecords);
}));

app.post(['/api/attendance', '/attendance'], asyncRoute(async (req, res) => {
  const { date, name, inTime, outTime, status, email } = req.body;

  const newRecord = new Attendance({ date, name, inTime, outTime, status, email });
  await newRecord.save();

  res.status(201).json({ message: 'Attendance saved' });
}));

module.exports = app;
