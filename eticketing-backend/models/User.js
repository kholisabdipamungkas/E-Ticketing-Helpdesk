const db = require('../config/db');

class User {
    static async create({ name, email, password, role = 'user' }) {
        const [result] = await db.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, password, role]
        );
        return result.insertId;
    }

    static async findByEmail(email) {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0];
    }

    static async findById(id) {
        const [rows] = await db.query('SELECT id, name, email, role, avatarUrl, isActive, createdAt FROM users WHERE id = ?', [id]);
        return rows[0];
    }

    static async update(id, data) {
        const fields = [];
        const values = [];
        for (const [key, val] of Object.entries(data)) {
            if (val !== undefined) {
                fields.push(`${key} = ?`);
                values.push(val);
            }
        }
        values.push(id);
        await db.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    }

    static async getAll() {
        const [rows] = await db.query('SELECT id, name, email, role, avatarUrl, isActive, createdAt FROM users');
        return rows;
    }

    static async delete(id) {
        await db.query('DELETE FROM users WHERE id = ?', [id]);
    }
}

module.exports = User;