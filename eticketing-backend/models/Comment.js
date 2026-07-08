const db = require('../config/db');

class Comment {
    static async create({ ticketId, userId, message, attachmentUrl }) {
        const [result] = await db.query(
            'INSERT INTO comments (ticketId, userId, message, attachmentUrl) VALUES (?, ?, ?, ?)',
            [ticketId, userId, message, attachmentUrl || null]
        );
        return result.insertId;
    }

    static async findByTicketId(ticketId) {
        const [rows] = await db.query(`
            SELECT c.*, u.name as userName, u.role as userRole
            FROM comments c
            JOIN users u ON c.userId = u.id
            WHERE c.ticketId = ?
            ORDER BY c.createdAt ASC
        `, [ticketId]);
        return rows;
    }
}

module.exports = Comment;