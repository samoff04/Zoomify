import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [
        function requirePassword() {
          return !this.googleId;
        },
        'Password is required',
      ],
      minlength: 6,
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
    passwordSet: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    jobTitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: 60,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    preferences: {
      joinMuted: { type: Boolean, default: false },
      joinCameraOff: { type: Boolean, default: false },
      captions: { type: Boolean, default: false },
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    totalMeetings: {
      type: Number,
      default: 0,
    },
    totalMinutes: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password || typeof candidatePassword !== 'string') return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicJSON = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    avatar: this.avatar,
    jobTitle: this.jobTitle,
    bio: this.bio,
    preferences: {
      joinMuted: !!this.preferences?.joinMuted,
      joinCameraOff: !!this.preferences?.joinCameraOff,
      captions: !!this.preferences?.captions,
    },
    passwordSet: this.passwordSet !== false,
    isOnline: this.isOnline,
    totalMeetings: this.totalMeetings,
    totalMinutes: this.totalMinutes,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);