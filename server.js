import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import PDFDocument from 'pdfkit';
import cron from 'node-cron';

const { Pool } = pg;

const app = express();
app.use(express.json());
app.use(cors());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// =======================================================
// Helper: Tier Logic (Scrum 57–59)
// 0–250 = BRONZE
// 251–750 = SILVER
// 751+ = GOLD
// =======================================================
async function updateMemberTier(member_id) {

  const result = await pool.query(
    `SELECT points_balance FROM loyalty_members
     WHERE member_id = $1`,
    [member_id]
  );

  const points = result.rows[0]?.points_balance || 0;

  let newTier = 'BRONZE';

  if (points > 750) {
    newTier = 'GOLD';
  } else if (points > 250) {
    newTier = 'SILVER';
  }

  await pool.query(
    `UPDATE loyalty_members
     SET tier = $1
     WHERE member_id = $2`,
    [newTier, member_id]
  );
}

// =======================================================
// Scrum 12 – Register Member
// Scrum 54 – Welcome Notification
// =======================================================
app.post('/register', async (req, res) => {

  const { first_name, last_name, email, phone } = req.body;

  const member_number =
    `MEM-${Math.floor(Math.random() * 90000) + 10000}`;

  try {
    const result = await pool.query(
      `INSERT INTO loyalty_members
      (member_number, first_name, last_name, email, phone)
      VALUES ($1,$2,$3,$4,$5)
      RETURNING *`,
      [member_number, first_name, last_name, email, phone]
    );

    console.log(`SMS sent to ${phone}: Welcome!`);

    res.json({ success: true, member: result.rows[0] });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================================================
// Scrum 20,21,22 – Earn Points
// Scrum 57–59 – Tier rule engine
// Scrum 78 – Expiry date
// =======================================================
app.post('/earn', async (req, res) => {

  const { member_id, amount_spent } = req.body;

  try {

    const member = await pool.query(
      `SELECT tier FROM loyalty_members
       WHERE member_id = $1`,
      [member_id]
    );

    const tier = member.rows[0]?.tier || 'BRONZE';

    const rule = await pool.query(
      `SELECT multiplier FROM points_rules
       WHERE tier_level = $1 AND is_active = TRUE`,
      [tier]
    );

    const multiplier =
      rule.rows.length > 0
        ? parseFloat(rule.rows[0].multiplier)
        : 0.01;

    const points = Math.floor(amount_spent * multiplier);

    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);

    await pool.query('BEGIN');

    await pool.query(
      `INSERT INTO loyalty_transactions
       (member_id, amount_spent, points_earned, type, expiry_date)
       VALUES ($1,$2,$3,'EARN',$4)`,
      [member_id, amount_spent, points, expiry]
    );

    await pool.query(
      `UPDATE loyalty_members
       SET points_balance = points_balance + $1
       WHERE member_id = $2`,
      [points, member_id]
    );

    await updateMemberTier(member_id);

    await pool.query('COMMIT');

    res.json({ success: true, points_earned: points });

  } catch (err) {
    await pool.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// =======================================================
// Scrum 60,62,64 – Manual Award
// Scrum 65 – Notification
// =======================================================
app.post('/manual-award', async (req, res) => {

  const { member_id, points, reason } = req.body;

  try {

    await pool.query('BEGIN');

    await pool.query(
      `INSERT INTO loyalty_transactions
       (member_id, points_earned, type, detail)
       VALUES ($1,$2,'MANUAL',$3)`,
      [member_id, points, reason]
    );

    await pool.query(
      `UPDATE loyalty_members
       SET points_balance = points_balance + $1
       WHERE member_id = $2`,
      [points, member_id]
    );

    await updateMemberTier(member_id);

    const member = await pool.query(
      `SELECT phone FROM loyalty_members
       WHERE member_id = $1`,
      [member_id]
    );

    console.log(
      `SMS sent to ${member.rows[0].phone}: ${points} points awarded`
    );

    await pool.query('COMMIT');

    res.json({ success: true });

  } catch (err) {
    await pool.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// =======================================================
// Scrum 68 – Check Balance
// =======================================================
app.get('/balance/:id', async (req, res) => {

  const result = await pool.query(
    `SELECT points_balance, tier
     FROM loyalty_members
     WHERE member_id = $1`,
    [req.params.id]
  );

  res.json(result.rows[0]);
});

// =======================================================
// Scrum 73,74,75 – History + Filter + Pagination
// =======================================================
app.get('/history/:id', async (req, res) => {

  const { type, page = 1, limit = 5 } = req.query;
  const offset = (page - 1) * limit;

  let query =
    `SELECT * FROM loyalty_transactions
     WHERE member_id = $1`;

  const params = [req.params.id];

  if (type) {
    query += ` AND type = $2`;
    params.push(type);
  }

  query +=
    ` ORDER BY transaction_date DESC
      LIMIT ${limit} OFFSET ${offset}`;

  const result = await pool.query(query, params);

  res.json({ history: result.rows });
});

// =======================================================
// Scrum 76 – Export History to PDF
// =======================================================
app.get('/history/:id/export', async (req, res) => {

  const result = await pool.query(
    `SELECT * FROM loyalty_transactions
     WHERE member_id = $1`,
    [req.params.id]
  );

  const doc = new PDFDocument();

  res.setHeader('Content-Type', 'application/pdf');
  doc.pipe(res);

  doc.fontSize(18).text('LOYALTY TRANSACTION REPORT');

  result.rows.forEach(t => {
    doc.text(
      `${new Date(t.transaction_date).toDateString()}
       | ${t.type}
       | ${t.points_earned} pts`
    );
  });

  doc.end();
});

// =======================================================
// Scrum 79,80 – Scheduled Expiry Job
// =======================================================
cron.schedule('0 0 * * *', async () => {

  const expired = await pool.query(`
    SELECT id AS transaction_id, member_id, points_earned
    FROM loyalty_transactions
    WHERE expiry_date < CURRENT_DATE
    AND type = 'EARN'
    AND expired_processed IS DISTINCT FROM TRUE
  `);

  for (let t of expired.rows) {

    await pool.query('BEGIN');

    await pool.query(
      `UPDATE loyalty_members
       SET points_balance = points_balance - $1
       WHERE member_id = $2`,
      [t.points_earned, t.member_id]
    );

    await pool.query(
      `INSERT INTO loyalty_transactions
       (member_id, points_earned, type, detail)
       VALUES ($1,$2,'EXPIRE','Points expired')`,
      [t.member_id, -t.points_earned]
    );

    await pool.query(
      `UPDATE loyalty_transactions
       SET expired_processed = TRUE
       WHERE id = $1`,
      [t.transaction_id]
    );

    await updateMemberTier(t.member_id);

    await pool.query('COMMIT');
  }

  console.log('Expiry job executed');
});

// =======================================================
// Scrum 56 – Points Rules Configuration API
// =======================================================

// Create a new points rule
app.post('/rules', async (req, res) => {
  const { rule_name, tier_level, multiplier, is_active = true } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO points_rules (rule_name, tier_level, multiplier, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [rule_name, tier_level, multiplier, is_active]
    );

    res.json({ success: true, rule: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update an existing points rule
app.put('/rules/:id', async (req, res) => {
  const { id } = req.params;
  const { rule_name, tier_level, multiplier, is_active } = req.body;

  try {
    const result = await pool.query(
      `UPDATE points_rules
       SET rule_name = COALESCE($1, rule_name),
           tier_level = COALESCE($2, tier_level),
           multiplier = COALESCE($3, multiplier),
           is_active = COALESCE($4, is_active)
       WHERE id = $5
       RETURNING *`,
      [rule_name, tier_level, multiplier, is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    res.json({ success: true, rule: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all points rules
app.get('/rules', async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM points_rules ORDER BY tier_level`);
    res.json({ rules: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================================================
app.listen(3000, () => console.log('Loyalty Backend Running on port 3000'));