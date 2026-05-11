require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Use .env URI or fallback (make sure .env is set properly)
const mongoURI = process.env.MONGO_URI || 'mongodb+srv://SCANadmin:Scan2025%24@cluster0.ks8aclq.mongodb.net/ScanIT?retryWrites=true&w=majority&appName=Cluster0';

if (!mongoURI) {
  console.error('❌ MongoDB URI is missing.');
  process.exit(1);
}

// Connect to MongoDB
mongoose.connect(mongoURI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => {
  console.error('❌ MongoDB connection error:', err.message);
  process.exit(1);
});

// Admin schema
const AdminSchema = new mongoose.Schema({
  email: {
    type: String,
    unique: true,
    required: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  }
});

const Admin = mongoose.model('Admin', AdminSchema);

async function createAdmin(email, password) {
  if (!email || !password) {
    console.error('❌ Email and password are required.');
    return mongoose.disconnect();
  }

  try {
    const existing = await Admin.findOne({ email });
    if (existing) {
      console.log('⚠️ Admin already exists:', email);
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      const newAdmin = new Admin({ email, password: hashedPassword });
      await newAdmin.save();
      console.log(`✅ Admin created: ${email}`);
    }
  } catch (err) {
    console.error('❌ Error during admin creation:', err.message);
  } finally {
    mongoose.disconnect();
  }
}

// Admin credentials
const ADMIN_EMAIL = 'iamaathavan07@gmail.com';
const ADMIN_PASSWORD = 'Scan123';

// Run seeding
createAdmin(ADMIN_EMAIL, ADMIN_PASSWORD);
