import React, { useState } from 'react';

export default function App() {
  const [memberId, setMemberId] = useState('1');
  const [balance, setBalance] = useState({ points_balance: 0, tier: 'BRONZE' });
  const [history, setHistory] = useState([]);

  const sync = async () => {
    const b = await fetch(`http://localhost:3000/balance/${memberId}`).then(r => r.json());
    const h = await fetch(`http://localhost:3000/history/${memberId}`).then(r => r.json());
    setBalance(b);
    setHistory(h.history || []);
  };

  return (
    <div style={{ padding: '40px', background: '#f8fafc', minHeight: '100vh', fontFamily: 'Inter' }}>
      <h1 style={{ color: '#06b6d4' }}>Shelf Awareness Command</h1>
      
      {/* Scrum 69 & 70: UI Display */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
        <div style={cardStyle}><h2>{balance.points_balance} pts</h2><p>Balance</p></div>
        <div style={cardStyle}><h2>{balance.tier}</h2><p>Member Tier</p></div>
      </div>

      <div style={cardStyle}>
        <h3>Admin Tools</h3>
        <input value={memberId} onChange={e => setMemberId(e.target.value)} placeholder="Member ID" style={inputStyle} />
        <button onClick={sync} style={btnStyle}>Fetch Data</button>
        <button onClick={() => window.open(`http://localhost:3000/history/${memberId}/export`)} style={{...btnStyle, background: '#0ea5e9'}}>Download PDF (S76)</button>
      </div>

      {/* Scrum 74: History */}
      <table style={{ width: '100%', marginTop: '30px', background: 'white', borderRadius: '12px', borderCollapse: 'collapse' }}>
        <thead><tr style={{ textAlign: 'left', borderBottom: '2px solid #eee' }}><th style={{padding:'15px'}}>Date</th><th>Type</th><th>Points</th></tr></thead>
        <tbody>
          {history.map((h: any, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{padding:'15px'}}>{new Date(h.transaction_date).toLocaleDateString()}</td>
              <td>{h.type}</td>
              <td style={{ fontWeight: 'bold', color: '#06b6d4' }}>{h.points_earned}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const cardStyle = { background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', flex: 1 };
const inputStyle = { padding: '10px', borderRadius: '6px', border: '1px solid #ddd', marginRight: '10px' };
const btnStyle = { padding: '10px 20px', background: '#06b6d4', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };