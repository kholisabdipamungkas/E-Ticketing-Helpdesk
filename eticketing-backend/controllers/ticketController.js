const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const History = require('../models/History');
const User = require('../models/User');

// Get all tickets (with role-based filtering)
exports.getTickets = async (req, res) => {
    try {
        const { status } = req.query;
        const user = req.user; // { id, email, role }
        
        let tickets;
        if (user.role === 'admin') {
            // Admin lihat semua
            tickets = await Ticket.findAll({ status });
        } else if (user.role === 'helpdesk') {
            // Helpdesk lihat tiket yang diassign ke dia + tiket open (bisa diambil)
            // Untuk sederhana, kita tampilkan semua, tapi nanti di frontend difilter.
            // Tapi lebih baik: helpdesk lihat tiket yang assignedTo = id mereka ATAU status open (belum diassign)
            const [allTickets] = await db.query(`
                SELECT t.*, u.name as creatorName, a.name as assigneeName
                FROM tickets t
                LEFT JOIN users u ON t.createdBy = u.id
                LEFT JOIN users a ON t.assignedTo = a.id
                WHERE (t.assignedTo = ? OR t.status = 'open')
                ${status && status !== 'all' ? 'AND t.status = ?' : ''}
                ORDER BY t.createdAt DESC
            `, status && status !== 'all' ? [user.id, status] : [user.id]);
            tickets = allTickets;
        } else {
            // User biasa: lihat tiket yang dibuat sendiri
            tickets = await Ticket.findAll({ status, userId: user.id, role: 'user' });
        }
        
        res.json({ success: true, data: tickets });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Get single ticket by ID (include comments)
exports.getTicketById = async (req, res) => {
    try {
        const { id } = req.params;
        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        const comments = await Comment.findByTicketId(id);
        const histories = await History.findByTicketId(id);
        
        res.json({ 
            success: true, 
            data: { ...ticket, comments, histories } 
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Create ticket
exports.createTicket = async (req, res) => {
    try {
        const { title, description, category, priority, attachmentUrl } = req.body;
        const userId = req.user.id;
        
        // Validasi simple
        if (!title || !description || !category || !priority) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }
        
        const ticketId = await Ticket.create({
            title,
            description,
            category,
            priority,
            createdBy: userId,
            attachmentUrl
        });
        
        // Catat history
        await History.create({
            ticketId,
            userId,
            action: 'created',
            newValue: 'Ticket created'
        });
        
        const newTicket = await Ticket.findById(ticketId);
        res.status(201).json({ success: true, message: 'Ticket created successfully', data: newTicket });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Update status (Hanya untuk helpdesk & admin)
exports.updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;
        
        // Cek permission: hanya helpdesk dan admin
        if (userRole !== 'admin' && userRole !== 'helpdesk') {
            return res.status(403).json({ success: false, message: 'Only admin/helpdesk can update status' });
        }
        
        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        
        const oldStatus = ticket.status;
        await Ticket.updateStatus(id, status);
        
        // Catat history
        await History.create({
            ticketId: id,
            userId,
            action: 'status_changed',
            oldValue: oldStatus,
            newValue: status
        });
        
        const updatedTicket = await Ticket.findById(id);
        res.json({ success: true, message: 'Status updated', data: updatedTicket });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Assign ticket (HANYA ADMIN)
exports.assignTicket = async (req, res) => {
    try {
        const { id } = req.params;
        const { assignedTo } = req.body; // user ID
        const userId = req.user.id;
        const userRole = req.user.role;
        
        // HANYA ADMIN yang bisa assign
        if (userRole !== 'admin') {
            return res.status(403).json({ success: false, message: 'Only admin can assign tickets' });
        }
        
        const ticket = await Ticket.findById(id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        
        // Cek apakah assignedTo adalah user yang valid (helpdesk atau admin)
        const targetUser = await User.findById(assignedTo);
        if (!targetUser) {
            return res.status(404).json({ success: false, message: 'User to assign not found' });
        }
        // Boleh assign ke helpdesk atau admin
        if (targetUser.role !== 'helpdesk' && targetUser.role !== 'admin') {
            return res.status(400).json({ success: false, message: 'Can only assign to helpdesk or admin' });
        }
        
        const oldAssignee = ticket.assignedTo;
        await Ticket.assign(id, assignedTo);
        
        // Catat history
        await History.create({
            ticketId: id,
            userId,
            action: 'assigned',
            oldValue: oldAssignee ? `User ID ${oldAssignee}` : 'Unassigned',
            newValue: `User ID ${assignedTo} (${targetUser.name})`
        });
        
        const updatedTicket = await Ticket.findById(id);
        res.json({ success: true, message: 'Ticket assigned successfully', data: updatedTicket });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};