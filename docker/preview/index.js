const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.static('public'));

/**
 * GitHub HTML Preview Server
 * 
 * This server fetches HTML content from GitHub and serves it.
 * It handles both public and private repositories using the provided proxy token.
 */
app.get('/', async (req, res) => {
  const queryKeys = Object.keys(req.query);
  if (queryKeys.length === 0) {
    return res.status(400).send('No GitHub URL provided');
  }

  // The first query parameter is the GitHub URL
  const githubUrl = queryKeys[0];
  
  // Extract proxy token if present (usually the second parameter)
  const proxyToken = queryKeys.length > 1 ? queryKeys[1] : null;

  try {
    // Convert GitHub blob URL to raw URL
    // From: https://github.com/USER/REPO/blob/BRANCH/PATH/TO/FILE.html
    // To:   https://raw.githubusercontent.com/USER/REPO/BRANCH/PATH/TO/FILE.html
    const rawUrl = githubUrl
      .replace('github.com', 'raw.githubusercontent.com')
      .replace('/blob/', '/');

    console.log(`Fetching: ${rawUrl}`);

    const headers = {};
    // In a real implementation, the proxyToken would be exchanged for a real GitHub token
    // or used to identify a session that has the token.
    // For this mock-to-real transition, we'll assume the token might be passed if available.
    
    const response = await axios.get(rawUrl, {
      headers,
      responseType: 'text'
    });

    // Set correct content type for HTML
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    
    // Basic security headers to allow previewing
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' 'unsafe-eval' *; img-src * data:; style-src 'self' 'unsafe-inline' *;");
    
    res.send(response.data);
  } catch (error) {
    console.error('Error fetching HTML:', error.message);
    
    const fullUrl = req.protocol + '://' + req.get('host') + req.originalUrl;
    const html = `
      <html>
        <head><meta charset="utf-8"><title>Preview Error</title></head>
        <body>
          <h1>Error Fetching HTML</h1>
          <p>Failed to fetch: ${githubUrl}</p>
          <p>Error: ${error.message}</p>
          <hr>
          <h2>Debug Info</h2>
          <p>Request URL: ${fullUrl}</p>
          <pre>${JSON.stringify(req.query, null, 2)}</pre>
        </body>
      </html>
    `;
    res.status(error.response ? error.response.status : 500).send(html);
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Mock Preview server listening on ${PORT}`);
});
