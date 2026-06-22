import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  joinedAt: { type: Date, default: Date.now },
  leftAt: Date,
  isGuest: { type: Boolean, default: false },
});

const meetingSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      default: 'Instant Meeting',
      trim: true,
      maxlength: 100,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    participants: [participantSchema],
    status: {
      type: String,
      enum: ['waiting', 'active', 'ended'],
      default: 'waiting',
    },
    startedAt: Date,
    endedAt: Date,
    duration: {
      type: Number,
      default: 0,
    },
    aiNotes: {
      type: String,
      default: '',
    },
    isRecorded: {
      type: Boolean,
      default: false,
    },
    password: {
      type: String,
      default: '',
    },
    maxParticipants: {
      type: Number,
      default: 10,
    },
    chatMessages: [
      {
        sender: String,
        senderId: String,
        message: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('Meeting', meetingSchema);