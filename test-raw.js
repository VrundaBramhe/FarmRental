const crypto = require('crypto');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

const timestamp = Math.round(Date.now() / 1000);
const str = 'folder=farm_rentals&timestamp=' + timestamp + apiSecret;
const signature = crypto.createHash('sha1').update(str).digest('hex');

const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
let postData = '--' + boundary + '\r\nContent-Disposition: form-data; name="folder"\r\n\r\nfarm_rentals\r\n';
postData += '--' + boundary + '\r\nContent-Disposition: form-data; name="timestamp"\r\n\r\n' + timestamp + '\r\n';
postData += '--' + boundary + '\r\nContent-Disposition: form-data; name="api_key"\r\n\r\n' + apiKey + '\r\n';
postData += '--' + boundary + '\r\nContent-Disposition: form-data; name="signature"\r\n\r\n' + signature + '\r\n';
postData += '--' + boundary + '\r\nContent-Disposition: form-data; name="file"; filename="test.jpg"\r\nContent-Type: image/jpeg\r\n\r\n';

const endData = '\r\n--' + boundary + '--\r\n';
const fileBuffer = fs.readFileSync("Famer's Perspective.jpg");

const options = {
  hostname: 'api.cloudinary.com',
  port: 443,
  path: '/v1_1/' + cloudName + '/image/upload',
  method: 'POST',
  headers: {
    'Content-Type': 'multipart/form-data; boundary=' + boundary,
    'Content-Length': Buffer.byteLength(postData) + fileBuffer.length + Buffer.byteLength(endData)
  }
};

const req = https.request(options, res => {
  let data = '';
  res.on('data', d => data += d);
  res.on('end', () => console.log('HTTP ' + res.statusCode, data));
});
req.on('error', e => console.error(e));
req.write(postData);
req.write(fileBuffer);
req.write(endData);
req.end();
