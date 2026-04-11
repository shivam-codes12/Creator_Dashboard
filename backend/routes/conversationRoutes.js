import express from "express";
import { getConversations } from "../controllers/conversationController.js";
import { protect } from "../middlewares/auth.js";

const router = express.Router();

router.get("/:userId", protect, getConversations);

export default router;
