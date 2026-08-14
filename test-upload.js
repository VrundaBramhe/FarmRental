const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZhN2Y0MzdhZGMwODdiOTdiNjk1ZTBmZCIsIm5hbWUiOiJUZXN0IFVzZXIiLCJwaG9uZSI6Ijk4NzY1NDMyMTAiLCJpYXQiOjE3ODY3MjUyNTEsImV4cCI6MTc4NjgxMTY1MX0.GPAjBgswEnpzSrTezTkzp11yQcrWo2LzgPZryvfzcQI";

async function test() {
    try {
        const formData = new FormData();
        formData.append('category', 'Tractor');
        formData.append('description', 'A nice tractor');
        formData.append('dailyPrice', '500');
        formData.append('district', 'Pune');

        const response = await fetch('http://localhost:3000/api/equipment', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();
        console.log(data);
    } catch(err) {
        console.error(err);
    }
}

test();
