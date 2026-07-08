const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const userController = require('../controllers/userController');

// Semua route user harus auth, dan sebagian besar hanya admin
router.use(auth);

router.get('/', role('admin'), userController.getAllUsers);
router.get('/:id', role('admin'), userController.getUserById);
router.put('/:id', role('admin'), userController.updateUser);
router.delete('/:id', role('admin'), userController.deleteUser);

module.exports = router;