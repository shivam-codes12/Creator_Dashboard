import Conversation from "../models/ConversationModel.js";
import MessagesModel from "../models/MessagesModel.js";

// Send a new message
export const sendMessage = async (req, res) => {
  try {
    const { conversationId, text } = req.body;
    const sender = req.user?._id;

    if (!conversationId || !text?.trim()) {
      return res
        .status(400)
        .json({ message: "conversationId and text are required" });
    }

    const conversation = await Conversation.findById(conversationId).select(
      "participants"
    );
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    const isParticipant = conversation.participants.some(
      (participantId) => participantId.toString() === sender.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({ message: "Access denied" });
    }

    const newMessage = new MessagesModel({
      conversationId,
      sender,
      text: text.trim(),
    });
    await newMessage.save();

    // Update last message in conversation
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: newMessage._id,
    });

    res.status(201).json(newMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get paginated messages in a conversation
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const authUserId = req.user?._id;
    let { page, limit } = req.query;

    const conversation = await Conversation.findById(conversationId).select(
      "participants"
    );
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    const isParticipant = conversation.participants.some(
      (participantId) => participantId.toString() === authUserId.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Defaults
    page = parseInt(page) || 1;
    limit = parseInt(limit) || 15;

    const skip = (page - 1) * limit;

    // Count total messages in this conversation
    const totalMessages = await MessagesModel.countDocuments({
      conversationId,
    });

    // Fetch messages (latest first)
    let messages = await MessagesModel.find({ conversationId })
      .populate("sender", "firstName lastName email username profilePic")
      .sort({ createdAt: -1 }) // newest first
      .skip(skip)
      .limit(limit);

    // Reverse so they display oldest → newest (chat style)
    messages = messages.reverse();

    res.status(200).json({
      totalMessages,
      currentPage: page,
      totalPages: Math.ceil(totalMessages / limit),
      messages,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
