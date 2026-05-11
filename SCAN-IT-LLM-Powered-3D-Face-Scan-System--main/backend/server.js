const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const app = express();

app.use(cors());
app.use(express.json());

// MongoDB connection
const mongoURI = 'mongodb+srv://SCANadmin:Scan2025%24@cluster0.ks8aclq.mongodb.net/ScanIT?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(mongoURI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// === Schema Definitions ===
const UserSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: { type: String, unique: true },
  password: String
});
const User = mongoose.model('User', UserSchema);

const AdminSchema = new mongoose.Schema({
  email: { type: String, unique: true },
  password: String
});
const Admin = mongoose.model('Admin', AdminSchema);

const AttendanceSchema = new mongoose.Schema({
  email: String,
  date: String,
  name: String,
  inTime: String,
  outTime: String,
  status: String
});
const Attendance = mongoose.model('Attendance', AttendanceSchema);

// === ROUTES ===

// User Signup
app.post('/signup', async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: 'Email already registered' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ firstName, lastName, email, password: hashedPassword });
    await newUser.save();
    res.status(200).json({ message: 'Signup successful' });
  } catch (err) {
    console.error('❌ Signup error:', err);
    res.status(500).json({ message: 'Server error during signup' });
  }
});

// User Login + Auto Attendance Mark
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Incorrect password' });

    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const inTime = now.toTimeString().split(' ')[0];

    const existing = await Attendance.findOne({ email: user.email, date });
    if (!existing) {
      const attendance = new Attendance({
        email: user.email,
        date,
        name: `${user.firstName} ${user.lastName}`,
        inTime,
        outTime: '',
        status: 'Present'
      });
      await attendance.save();
      console.log('✅ Attendance recorded:', user.email, date);
    } else {
      console.log('ℹ️ Already marked present today:', user.email);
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
  } catch (err) {
    console.error('❌ Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Admin Login
app.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(400).json({ message: 'Admin not found' });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(401).json({ message: 'Incorrect password' });

    res.status(200).json({
      message: 'Admin login successful',
      admin: {
        id: admin._id,
        email: admin.email
      }
    });
  } catch (err) {
    console.error('❌ Admin login error:', err);
    res.status(500).json({ message: 'Server error during admin login' });
  }
});

// Get All or Filtered Attendance
app.get('/api/attendance', async (req, res) => {
  try {
    const filter = {};
    if (req.query.email) {
      filter.email = req.query.email;
    }

    const records = await Attendance.find(filter).sort({ date: -1 });
    res.status(200).json(records);
  } catch (err) {
    console.error('❌ Fetch attendance error:', err);
    res.status(500).json({ message: 'Failed to fetch attendance' });
  }
});

// ✅ NEW: Get Today’s Attendance Only
app.get('/api/attendance/today', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const todayRecords = await Attendance.find({ date: today }).sort({ inTime: 1 });
    res.status(200).json(todayRecords);
  } catch (err) {
    console.error('❌ Fetch today attendance error:', err);
    res.status(500).json({ message: 'Failed to fetch today attendance' });
  }
});

// Manual Attendance Record (optional)
app.post('/api/attendance', async (req, res) => {
  try {
    const { date, name, inTime, outTime, status, email } = req.body;
    const newRecord = new Attendance({ date, name, inTime, outTime, status, email });
    await newRecord.save();
    res.status(201).json({ message: 'Attendance saved' });
  } catch (err) {
    console.error('❌ Save attendance error:', err);
    res.status(500).json({ message: 'Error saving attendance' });
  }
});

// Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
