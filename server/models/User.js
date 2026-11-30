const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const ROLES = ['admin', 'teacher', 'student'];
const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: { values: ROLES, message: 'Role must be admin, teacher or student' },
      default: 'student',
    },
    rollNumber: {
      type: String,
      trim: true,
      uppercase: true,
      required: [
        function requiredForStudent() {
          return this.role === 'student';
        },
        'Roll number is required for students',
      ],
      match: [/^[A-Z0-9-]{3,20}$/, 'Roll number must be 3-20 letters, digits or dashes'],
    },
    department: { type: String, trim: true, maxlength: [80, 'Department cannot exceed 80 characters'] },
    isActive: { type: Boolean, default: true },
    // Incremented on logout to revoke every outstanding refresh token.
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true }
);

// Indexes: unique roll numbers (only when present) + fast role-filtered listings.
userSchema.index({ rollNumber: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, name: 1 });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
User.ROLES = ROLES;
module.exports = User;
