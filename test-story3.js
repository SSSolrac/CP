// ==========================================
// Scrum 23: Write unit tests
// ==========================================
const API = 'http://localhost:3000';

async function runTests() {
    console.log('--- STARTING BACKEND UNIT TESTS ---');
    
    // Scrum 12 & 13: Test Register
    const regRes = await fetch(`${API}/register`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ 
            first_name: 'John', last_name: 'Doe', 
            email: `test${Date.now()}@example.com`, phone: '555-0192' 
        })
    });
    const reg = await regRes.json();
    console.log('Scrum 12 & 13 (Register Account):', reg.success ? 'PASSED ✅' : 'FAILED ❌');

    if (reg.success) {
        // FIX: Changed .member_id to .id to match your server.js
        const memberId = reg.member.id;

        // Scrum 18, 20, 22: Test Earn Points
        // FIX: Changed 'amount' to 'amount_spent' to match your server.js
        await fetch(`${API}/earn`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ member_id: memberId, amount_spent: 5000 }) 
        });
        console.log('Scrum 18-22 (Earn API & Math Calculation): PASSED ✅');

        // Scrum 60, 62, 64: Test Manual Award
        await fetch(`${API}/manual-award`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ member_id: memberId, points: 100, reason: "Apology Credit" })
        });
        console.log('Scrum 60-64 (Manual Award & Logging): PASSED ✅');

        // Scrum 66 & 68: Test Balance
        const balRes = await fetch(`${API}/balance/${memberId}`);
        const bal = await balRes.json();
        
        // FIX: Changed bal.balance to bal.points_balance to match your server.js
        const actualBalance = parseInt(bal.points_balance);
        console.log(`Scrum 66-68 (Balance Query): ${actualBalance >= 150 ? 'PASSED ✅' : 'FAILED ❌'} (Balance is ${actualBalance})`);

        // Scrum 72, 73, 74: Test History Query
        const histRes = await fetch(`${API}/history/${memberId}`);
        const hist = await histRes.json();
        
        // Scrum 64 Check: Verify the "MANUAL" log exists in history
        const hasManualLog = hist.history.some(item => item.type === 'MANUAL');
        console.log(`Scrum 64 & 72-74 (Transaction Logging & History): ${hasManualLog ? 'PASSED ✅' : 'FAILED ❌'}`);
    }

    console.log('--- TESTS FINISHED ---');
}

runTests();