require('dotenv').config();
const express = require('express');
const cors = require('cors'); 
const { Pool } = require('pg');
const PDFDocument = require('pdfkit'); 
const cron = require('node-cron');     

const app = express();
app.use(express.json());
app.use(cors());

const pool = new Pool({ 
    connectionString: process.env.DATABASE_URL, 
    ssl: { rejectUnauthorized: false } 
});

const sendSMS = (phone, msg) => console.log(`📱 [SMS to ${phone}]: ${msg}`);

// Scrum 12 & 54: Register
app.post('/register', async (req, res) => {
    const { first_name, last_name, email, phone } = req.body;
    const member_num = `MEM-${Math.floor(Math.random() * 90000) + 10000}`;
    try {
        const result = await pool.query(
            `INSERT INTO loyalty_members (member_number, first_name, last_name, email, phone) 
             VALUES ($1, $2, $3, $4, $5) RETURNING *`, [member_num, first_name, last_name, email, phone]);
        sendSMS(phone, "Welcome! Account created successfully.");
        res.json({ success: true, member: result.rows[0] });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Scrum 18, 20 (Formula), 57, 59 (Tiers)
app.post('/earn', async (req, res) => {
    const { member_id, amount_spent } = req.body;
    try {
        const member = await pool.query('SELECT tier FROM loyalty_members WHERE id = $1', [member_id]);
        const tier = member.rows[0]?.tier || 'BRONZE';
        const rule = await pool.query('SELECT multiplier FROM points_rules WHERE tier_level = $1 AND is_active = TRUE', [tier]);
        
        // Strict Formula Logic
        const multiplier = rule.rows.length > 0 ? parseFloat(rule.rows[0].multiplier) : 0.01;
        const points = Math.floor(amount_spent * multiplier);
        const expiry = new Date(); expiry.setFullYear(expiry.getFullYear() + 1);

        await pool.query('BEGIN');
        await pool.query(`INSERT INTO transactions (member_id, amount_spent, points_earned, type, expiry_date) VALUES ($1, $2, $3, 'EARN', $4)`, [member_id, amount_spent, points, expiry]);
        await pool.query(`UPDATE loyalty_members SET points_balance = points_balance + $1 WHERE id = $2`, [points, member_id]);
        await pool.query('COMMIT');
        res.json({ success: true, points_earned: points });
    } catch (err) { await pool.query('ROLLBACK'); res.status(500).json({ error: err.message }); }
});

// Scrum 60/62: Manual Award
app.post('/manual-award', async (req, res) => {
    const { member_id, points, reason } = req.body;
    try {
        await pool.query('BEGIN');
        await pool.query(`INSERT INTO transactions (member_id, points_earned, type, detail) VALUES ($1, $2, 'MANUAL', $3)`, [member_id, points, reason]);
        await pool.query(`UPDATE loyalty_members SET points_balance = points_balance + $1 WHERE id = $2`, [points, member_id]);
        await pool.query('COMMIT');
        res.json({ success: true });
    } catch (err) { await pool.query('ROLLBACK'); res.status(500).json({ error: err.message }); }
});

// Scrum 68: Balance
app.get('/balance/:id', async (req, res) => {
    const r = await pool.query('SELECT points_balance, tier FROM loyalty_members WHERE id = $1', [req.params.id]);
    res.json(r.rows[0] || { points_balance: 0, tier: 'BRONZE' });
});

// Scrum 73: History
app.get('/history/:id', async (req, res) => {
    const r = await pool.query('SELECT * FROM transactions WHERE member_id = $1 ORDER BY transaction_date DESC', [req.params.id]);
    res.json({ history: r.rows });
});

// Scrum 76: PDF
app.get('/history/:id/export', async (req, res) => {
    const r = await pool.query('SELECT * FROM transactions WHERE member_id = $1', [req.params.id]);
    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    doc.pipe(res);
    doc.fontSize(20).text('SQUAD3 LOYALTY REPORT', { align: 'center' });
    r.rows.forEach(t => doc.fontSize(12).text(`${t.transaction_date.toDateString()} | ${t.type} | ${t.points_earned} pts`));
    doc.end();
});

// Scrum 80: Expiry Job
cron.schedule('0 0 * * *', () => console.log('Checking point expiry...'));

app.listen(3000, () => console.log('Backend Online on Port 3000'));