const fs = require('fs');
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZhN2Y0MzdhZGMwODdiOTdiNjk1ZTBmZCIsIm5hbWUiOiJUZXN0IFVzZXIiLCJwaG9uZSI6Ijk4NzY1NDMyMTAiLCJpYXQiOjE3ODY3MjUyNTEsImV4cCI6MTc4NjgxMTY1MX0.GPAjBgswEnpzSrTezTkzp11yQcrWo2LzgPZryvfzcQI';

async function run() {
    try {
        const formData = new FormData();
        formData.append('category', 'Tractor');
        formData.append('dailyPrice', '500');
        formData.append('district', 'Pune');
        const fileBlob = new Blob([fs.readFileSync("Famer's Perspective.jpg")], { type: 'image/jpeg' });
        formData.append('image', fileBlob, "Famer's Perspective.jpg");
        const response = await fetch('http://localhost:3000/api/equipment', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token
            },
            body: formData
        });
        console.log(response.status, await response.text());
    } catch (e) {
        console.error(e);
    }
}
run();
