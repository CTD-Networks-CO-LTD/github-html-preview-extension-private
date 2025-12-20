const express = require('express');
const app = express();

app.use(express.static('public'));

// Simple preview endpoint: shows received query and token info for demo purposes
app.get('/', (req, res) => {
  const fullUrl = req.protocol + '://' + req.get('host') + req.originalUrl;
  const query = req.query;
  const html = `
    <html>
      <head><meta charset="utf-8"><title>Preview - Mock</title></head>
      <body>
        <h1>Github HTML Preview (Mock)</h1>
        <p>Request URL: ${fullUrl}</p>
        <h2>Query Parameters</h2>
        <pre>${JSON.stringify(query, null, 2)}</pre>
        <p>This mock preview server does not execute fetched tokens. It demonstrates where the extension will redirect.</p>
      </body>
    </html>
  `;
  res.send(html);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Mock Preview server listening on ${PORT}`);
});
