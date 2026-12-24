import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  joinedAt: { type: Date, default: Date.now },
  leftAt: Date,
  seconds: { type: Number, default: 0 },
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
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    scheduledFor: Date,
    actionItems: [
      {
        text: { type: String, maxlength: 240 },
        done: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    transcript: [
      {
        speaker: String,
        text: String,
        at: Date,
      },
    ],
    airtime: [
      {
        name: String,
        seconds: Number,
      },
    ],
    polls: [
      {
        question: String,
        options: [{ text: String, votes: Number }],
      },
    ],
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