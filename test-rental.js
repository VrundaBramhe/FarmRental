async function test() {
    try {
        // 1. Register User 2
        console.log("Registering User 2...");
        const regRes = await fetch('http://localhost:3000/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName: "Renter User", phone: "1122334455", password: "password123" })
        });
        const regData = await regRes.json();
        const token2 = regData.token;
        console.log("User 2 Token:", token2.substring(0, 15) + "...");

        // 2. Fetch Equipment to get the ID
        console.log("Fetching equipment...");
        const eqRes = await fetch('http://localhost:3000/api/equipment');
        const eqData = await eqRes.json();
        const equipmentId = eqData.data[0]._id;
        console.log("Found equipment ID:", equipmentId);

        // 3. Request Rental
        console.log("Requesting rental...");
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dayAfter = new Date();
        dayAfter.setDate(dayAfter.getDate() + 2);

        const rentRes = await fetch('http://localhost:3000/api/rentals', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token2}`
            },
            body: JSON.stringify({
                equipmentId: equipmentId,
                startDate: tomorrow.toISOString().split('T')[0],
                endDate: dayAfter.toISOString().split('T')[0]
            })
        });
        const rentData = await rentRes.json();
        console.log("Rental response:", rentData);

        // 4. Verify My Rentals (User 2)
        console.log("Fetching My Rentals...");
        const myRentalsRes = await fetch('http://localhost:3000/api/rentals/my', {
            headers: { 'Authorization': `Bearer ${token2}` }
        });
        const myRentalsData = await myRentalsRes.json();
        console.log("My Rentals:", JSON.stringify(myRentalsData.data, null, 2));

    } catch(err) {
        console.error(err);
    }
}

test();
