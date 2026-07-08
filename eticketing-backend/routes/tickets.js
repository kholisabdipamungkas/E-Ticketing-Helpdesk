const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const ticketController = require('../controllers/ticketController');

// Semua route di bawah ini membutuhkan auth
router.use(auth);

router.get('/', ticketController.getTickets);
router.get('/:id', ticketController.getTicketById);
router.post('/', ticketController.createTicket);
router.put('/:id/status', ticketController.updateStatus); // helpdesk/admin
router.put('/:id/assign', role('admin'), ticketController.assignTicket); // HANYA ADMIN

module.exports = router;