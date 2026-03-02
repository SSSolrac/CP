import React, { useState, useEffect } from 'react';
import PDFDownloadLink from '@react-pdf/renderer'; // Optional if you want PDF download
import { PDFDocument } from 'pdfkit-browser'; // Optional alternative

export default function Dashboard() {

  const [memberId, setMemberId] = useState("1");
  const [balance, setBalance] = useState({ points_balance: 0, tier: "BRONZE" });
  const [history, setHistory] = useState([]);
  const [rules, setRules] = useState([]);
  const [newRule, setNewRule] = useState({ rule_name: '', tier_level: '', multiplier: 0.01 });

  useEffect(() => {
    fetchMemberData();
    fetchRules();
  }, []);

  const fetchMemberData = async () => {
    const b = await fetch(`http://localhost:3000/balance/${memberId}`).then(r => r.json());
    const h = await fetch(`http://localhost:3000/history/${memberId}`).then(r => r.json());
    setBalance(b);
    setHistory(h.history || []);
  };

  const fetchRules = async () => {
    const r = await fetch('http://localhost:3000/rules').then(res => res.json());
    setRules(r.rules || []);
  };

  const tierColor = { BRONZE: "#CD7F32", SILVER: "#C0C0C0", GOLD: "#FFD700" };

  const addRule = async () => {
    if (!newRule.tier_level || !newRule.rule_name) return alert('Enter rule details');
    const res = await fetch('http://localhost:3000/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRule)
    }).then(r => r.json());
    if(res.success){
      fetchRules();
      setNewRule({ rule_name: '', tier_level: '', multiplier: 0.01 });
    }
  };

  return (
    <div style={{ display: "flex", fontFamily: "Inter, sans-serif" }}>

      {/* SIDEBAR */}
      <div style={{ width: "220px", background: "#0f172a", color: "white", padding: "20px", minHeight: "100vh" }}>
        <h2>Shelf Awareness</h2>
        <p style={{ opacity: 0.7 }}>Medical Logistics</p>
        <div style={{ marginTop: 40 }}>
          <p>Dashboard</p>
          <p>Procurement</p>
          <p>Warehouse</p>
          <p>Distribution</p>
          <p>Admin Panel</p>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ flex: 1, padding: "30px", background: "#f1f5f9" }}>

        <h1>Global Loyalty Dashboard</h1>
        <p>Real-time overview of member account</p>

        {/* METRIC CARDS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px", marginTop: "30px" }}>
          <Card title="Total Points" value={`${balance.points_balance} pts`} />
          <Card title="Member Tier" value={balance.tier} color={tierColor[balance.tier]} />
          <Card title="Transactions" value={history.length} />
          <Card title="Status" value="Active" />
        </div>

        {/* TIER BADGE */}
        <div style={{ marginTop: "30px", padding: "20px", background: "white", borderRadius: "12px" }}>
          <h3>Member Tier Status</h3>
          <div style={{
            padding: "10px 20px",
            display: "inline-block",
            borderRadius: "20px",
            background: tierColor[balance.tier],
            color: "black",
            fontWeight: "bold"
          }}>
            {balance.tier}
          </div>
        </div>

        {/* TRANSACTION HISTORY TABLE */}
        <div style={{ marginTop: "30px", background: "white", padding: "20px", borderRadius: "12px" }}>
          <h3>Transaction History</h3>
          <table style={{ width: "100%", marginTop: "10px" }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                <th>Date</th>
                <th>Type</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h: any, i) => (
                <tr key={i}>
                  <td>{new Date(h.transaction_date).toLocaleDateString()}</td>
                  <td>{h.type}</td>
                  <td>{h.points_earned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* RULES ADMIN PANEL (Scrum 56) */}
        <div style={{ marginTop: "30px", background: "white", padding: "20px", borderRadius: "12px" }}>
          <h3>Points Rules Admin Panel</h3>
          <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
            <input placeholder="Rule Name" value={newRule.rule_name}
              onChange={e => setNewRule({...newRule, rule_name: e.target.value})} />
            <select value={newRule.tier_level} onChange={e => setNewRule({...newRule, tier_level: e.target.value})}>
              <option value="">Select Tier</option>
              <option value="BRONZE">BRONZE</option>
              <option value="SILVER">SILVER</option>
              <option value="GOLD">GOLD</option>
            </select>
            <input type="number" step="0.01" placeholder="Multiplier" value={newRule.multiplier}
              onChange={e => setNewRule({...newRule, multiplier: parseFloat(e.target.value)})} />
            <button onClick={addRule}>Add Rule</button>
          </div>
          <table style={{ width: "100%", marginTop: "10px" }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                <th>ID</th>
                <th>Rule Name</th>
                <th>Tier</th>
                <th>Multiplier</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r:any) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.rule_name}</td>
                  <td>{r.tier_level}</td>
                  <td>{r.multiplier}</td>
                  <td>{r.is_active ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}

/* CARD COMPONENT */
function Card({ title, value, color = "#0ea5e9" }) {
  return (
    <div style={{
      background: "white",
      padding: "20px",
      borderRadius: "12px",
      boxShadow: "0 2px 6px rgba(0,0,0,0.05)"
    }}>
      <p style={{ opacity: 0.6 }}>{title}</p>
      <h2 style={{ color }}>{value}</h2>
    </div>
  );
}