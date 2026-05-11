require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const mongoURI = process.env.MONGODB_URI || process.env.MONGO_URI;

if (!mongoURI) {
  console.error('MongoDB URI must be set in MONGODB_URI.');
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

// Admin schema & model
const AdminSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true }
});
const Admin = mongoose.model('Admin', AdminSchema);

// Function to create admin user
async function createAdmin(email, password) {
  if (!email || !password) {
    console.error('❌ Email and password are required.');
    return mongoose.disconnect();
  }

  try {
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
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

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Admin email and password must be set in ADMIN_EMAIL and ADMIN_PASSWORD.');
  process.exit(1);
}

// Run the script
createAdmin(ADMIN_EMAIL, ADMIN_PASSWORD);
