const Comment = require('../models/Comment');
const History = require('../models/History');
const Ticket = require('../models/Ticket');

// Add comment to ticket
exports.addComment = async (req, res) => {
    try {
        const { ticketId, message, attachmentUrl } = req.body;
        const userId = req.user.id;
        
        if (!ticketId || !message) {
            return res.status(400).json({ success: false, message: 'Ticket ID and message are required' });
        }
        
        // Cek apakah tiket ada
        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        
        const commentId = await Comment.create({
            ticketId,
            userId,
            message,
            attachmentUrl
        });
        
        // Catat history
        await History.create({
            ticketId,
            userId,
            action: 'comment_added',
            newValue: 'Added a comment'
        });
        
        const newComment = await Comment.findByTicketId(ticketId);
        // Ambil comment terakhir
        const comment = newComment[newComment.length - 1];
        
        res.status(201).json({ success: true, message: 'Comment added', data: comment });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Get comments by ticket ID (biasanya sudah di include di detail ticket, tapi bisa juga endpoint sendiri)
exports.getComments = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const comments = await Comment.findByTicketId(ticketId);
        res.json({ success: true, data: comments });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};