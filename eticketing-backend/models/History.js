const db = require('../config/db');

class History {
    static async create({ ticketId, userId, action, oldValue, newValue }) {
        const [result] = await db.query(
            'INSERT INTO histories (ticketId, userId, action, oldValue, newValue) VALUES (?, ?, ?, ?, ?)',
            [ticketId, userId, action, oldValue || null, newValue || null]
        );
        return result.insertId;
    }

    static async findByTicketId(ticketId) {
        const [rows] = await db.query(`
            SELECT h.*, u.name as userName, u.role as userRole
            FROM histories h
            JOIN users u ON h.userId = u.id
            WHERE h.ticketId = ?
            ORDER BY h.createdAt ASC
        `, [ticketId]);
        return rows;
    }
}

module.exports = History;