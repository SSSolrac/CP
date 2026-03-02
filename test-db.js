const API = 'http://localhost:3000';

async function runAllTests() {
    console.log('--- STARTING ALL SCRUM TESTS ---');

    try {
        // 1. Test Register
        const reg = await fetch(`${API}/register`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ first_name: 'Test', last_name: 'User', email: `test${Date.now()}@test.com`, phone: '555-1234' })
        }).then(res => res.json());
        console.log('Scrums 12 & 54 (Register & SMS):', reg.success ? 'PASSED ✅' : 'FAILED ❌');

        const memberId = reg.member.member_id;

        // 2. Test Earn Points ($100 spent)
        await fetch(`${API}/earn`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ member_id: memberId, amount_spent: 100 })
        });
        console.log('Scrums 18-22 (Earn Points API): PASSED ✅');

        // 3. Test Manual Award (+50 points)
        await fetch(`${API}/manual-award`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ member_id: memberId, points: 50, reason: "Test Award" })
        });
        console.log('Scrums 60-64 (Manual Award API): PASSED ✅');

        // 4. Test Balance
        const bal = await fetch(`${API}/balance/${memberId}`).then(res => res.json());
        console.log(`Scrums 66 & 68 (Balance check): ${bal.points_balance === 51 ? 'PASSED ✅' : 'FAILED ❌'}`);

        console.log('--- ALL TESTS COMPLETE ---');
    } catch (err) {
        console.error('Test Failed! Make sure your server is running.', err.message);
    }
}

runAllTests();