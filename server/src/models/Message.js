import mongoose from 'mongoose';

// Each employee has one conversation, shared with all administrators.
const messageSchema = new mongoose.Schema(
  {
    // Whose conversation it is, whoever wrote the message.
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Stored, because the sender's role may change later.
    fromAdmin: { type: Boolean, required: true },
    text: { type: String, required: true },
    // Opened by the other side. One administrator reading it counts for all of them.
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

messageSchema.index({ employee: 1, _id: -1 });
messageSchema.index({ isRead: 1, fromAdmin: 1, employee: 1 });

// Populate `sender` first to include the name.
messageSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    fromAdmin: this.fromAdmin,
    senderName: this.sender?.fullName ?? null,
    text: this.text,
    createdAt: this.createdAt,
  };
};

export const Message = mongoose.model('Message', messageSchema);
