const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const commentController = require('../controllers/commentController');

router.use(auth);

router.post('/', commentController.addComment);
router.get('/ticket/:ticketId', commentController.getComments);

module.exports = router;