import express from "express";
import { getMessages, sendMessage } from "../controllers/messageController.js";
import { protect } from "../middlewares/auth.js";

const router = express.Router();

//create message
router.post("/", protect, sendMessage);
//get message
router.get("/:conversationId", protect, getMessages);

export default router;
