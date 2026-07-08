const db = require('../config/db');

class Ticket {
    static async create({ title, description, category, priority, createdBy, attachmentUrl }) {
        const [result] = await db.query(
            `INSERT INTO tickets (title, description, category, priority, createdBy, attachmentUrl) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [title, description, category, priority, createdBy, attachmentUrl || null]
        );
        return result.insertId;
    }

    static async findById(id) {
        const [rows] = await db.query(`
            SELECT t.*, 
                   u.name as creatorName, 
                   a.name as assigneeName
            FROM tickets t
            LEFT JOIN users u ON t.createdBy = u.id
            LEFT JOIN users a ON t.assignedTo = a.id
            WHERE t.id = ?
        `, [id]);
        return rows[0];
    }

    static async findAll({ status, userId, role }) {
        let sql = `
            SELECT t.*, 
                   u.name as creatorName, 
                   a.name as assigneeName
            FROM tickets t
            LEFT JOIN users u ON t.createdBy = u.id
            LEFT JOIN users a ON t.assignedTo = a.id
            WHERE 1=1
        `;
        const params = [];
        if (status && status !== 'all') {
            sql += ' AND t.status = ?';
            params.push(status);
        }
        if (role === 'user' && userId) {
            sql += ' AND t.createdBy = ?';
            params.push(userId);
        }
        sql += ' ORDER BY t.createdAt DESC';
        const [rows] = await db.query(sql, params);
        return rows;
    }

    static async findByHelpdesk(helpdeskId, status) {
        let sql = `
            SELECT t.*, u.name as creatorName, a.name as assigneeName
            FROM tickets t
            LEFT JOIN users u ON t.createdBy = u.id
            LEFT JOIN users a ON t.assignedTo = a.id
            WHERE (t.assignedTo = ? OR t.status = 'open')
        `;
        const params = [helpdeskId];
        if (status && status !== 'all') {
            sql += ' AND t.status = ?';
            params.push(status);
        }
        sql += ' ORDER BY t.createdAt DESC';
        const [rows] = await db.query(sql, params);
        return rows;
    }

    static async updateStatus(id, status) {
        await db.query('UPDATE tickets SET status = ? WHERE id = ?', [status, id]);
    }

    static async assign(id, assignedTo) {
        await db.query('UPDATE tickets SET assignedTo = ?, status = "in_progress" WHERE id = ?', [assignedTo, id]);
    }

    static async getStats(userId, role) {
        let sql = 'SELECT status, COUNT(*) as count FROM tickets';
        const params = [];
        if (role === 'user' && userId) {
            sql += ' WHERE createdBy = ?';
            params.push(userId);
        }
        sql += ' GROUP BY status';
        const [rows] = await db.query(sql, params);
        return rows;
    }
}

module.exports = Ticket;