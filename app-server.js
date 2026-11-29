require('dotenv').config(); // Load the .env file
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

http.createServer((req, res) => {
  let filePath = req.url.split('?')[0]; 
  
  // FIX 1: Better handling for the home page
  if (filePath === '/' || filePath === '') {
    filePath = '/index.html';
  }

  // FIX 2: Only add .html if it's a route without an extension (like /profile)
  if (path.extname(filePath) === '' && filePath !== '/env.js') {
    filePath += '.html';
  }

  // SPECIAL ROUTE: Send the keys to the frontend securely
  if (filePath === '/env.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript' });
    res.end(`
      window.ENV = {
        SUPABASE_URL: "${process.env.SUPABASE_URL}",
        SUPABASE_ANON_KEY: "${process.env.SUPABASE_ANON_KEY}"
      };
    `);
    return;
  }

  const extname = String(path.extname(filePath)).toLowerCase();
  const contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(__dirname + filePath, (error, content) => {
    if (error) {
      console.log("404 Error for:", filePath); // This will print in your terminal to help debug
      res.writeHead(404);
      res.end('File not found');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
}).listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});