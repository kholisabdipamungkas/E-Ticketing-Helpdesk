const Ticket = require('../models/Ticket');
const db = require('../config/db');

exports.getStats = async (req, res) => {
    try {
        const user = req.user;
        let stats;
        
        if (user.role === 'admin') {
            // Admin lihat semua statistik
            const [total] = await db.query('SELECT COUNT(*) as total FROM tickets');
            const [statusStats] = await db.query('SELECT status, COUNT(*) as count FROM tickets GROUP BY status');
            
            // Format menjadi map
            const statusMap = {};
            statusStats.forEach(row => {
                statusMap[row.status] = row.count;
            });
            
            stats = {
                total: total[0].total,
                open: statusMap['open'] || 0,
                in_progress: statusMap['in_progress'] || 0,
                resolved: statusMap['resolved'] || 0,
                closed: statusMap['closed'] || 0
            };
        } else if (user.role === 'helpdesk') {
            // Helpdesk lihat statistik tiket yang diassign ke dia + open
            const [total] = await db.query(
                'SELECT COUNT(*) as total FROM tickets WHERE assignedTo = ? OR status = "open"',
                [user.id]
            );
            const [statusStats] = await db.query(
                'SELECT status, COUNT(*) as count FROM tickets WHERE assignedTo = ? OR status = "open" GROUP BY status',
                [user.id]
            );
            const statusMap = {};
            statusStats.forEach(row => {
                statusMap[row.status] = row.count;
            });
            stats = {
                total: total[0].total,
                open: statusMap['open'] || 0,
                in_progress: statusMap['in_progress'] || 0,
                resolved: statusMap['resolved'] || 0,
                closed: statusMap['closed'] || 0
            };
        } else {
            // User biasa lihat statistik tiket sendiri
            const statsResult = await Ticket.getStats(user.id, 'user');
            const statusMap = {};
            statsResult.forEach(row => {
                statusMap[row.status] = parseInt(row.count);
            });
            const total = Object.values(statusMap).reduce((a, b) => a + b, 0);
            stats = {
                total: total,
                open: statusMap['open'] || 0,
                in_progress: statusMap['in_progress'] || 0,
                resolved: statusMap['resolved'] || 0,
                closed: statusMap['closed'] || 0
            };
        }
        
        res.json({ success: true, data: stats });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};