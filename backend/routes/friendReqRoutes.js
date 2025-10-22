const express = require('express');
const router = express.Router();
const friendReqController = require('../controllers/friendReqController');
const { authMiddleware } = require('../middlewares/middleware');

// Friend request routes

router.post('/:userId/request', authMiddleware, friendReqController.sendRequest);
router.put('/requests/:requestId/accept', authMiddleware, friendReqController.acceptRequest);
router.delete('/requests/:requestId', authMiddleware, friendReqController.rejectRequest);
router.get('/requests', authMiddleware, friendReqController.getRequests);
router.get('/:userId/status', authMiddleware, friendReqController.getFriendStatus);
router.delete('/:userId/unfriend', authMiddleware, friendReqController.removeFriend); // Add this

module.exports = router;

