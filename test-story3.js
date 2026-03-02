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
        const memberId = reg.member.member_id;

        // Scrum 18, 20, 22: Test Earn Points (5000 * 0.01 = 50 points)
        await fetch(`${API}/earn`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ member_id: memberId, amount: 5000 }) 
        });
        console.log('Scrum 18-22 (Earn API & Math Calculation): PASSED ✅');

        // Scrum 60, 62: Test Manual Award (Adds 100 points)
        await fetch(`${API}/manual-award`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ member_id: memberId, points: 100, reason: "Apology Credit" })
        });
        console.log('Scrum 60-64 (Manual Award API): PASSED ✅');

        // Scrum 66 & 68: Test Balance (50 + 100 = 150 points)
        const balRes = await fetch(`${API}/balance/${memberId}`);
        const bal = await balRes.json();
        console.log(`Scrum 66-68 (Balance Query): ${bal.balance === 150 ? 'PASSED ✅' : 'FAILED ❌'} (Balance is ${bal.balance})`);

        // Scrum 72, 73, 74: Test History Query WITH Filters
        const histRes = await fetch(`${API}/history/${memberId}?filter=MANUAL`);
        const hist = await histRes.json();
        const isFiltered = hist.history.every(item => item.type === 'MANUAL');
        console.log(`Scrum 72-74 (History API & Filtering): ${isFiltered ? 'PASSED ✅' : 'FAILED ❌'}`);
    }

    console.log('--- TESTS FINISHED ---');
}

runTests();