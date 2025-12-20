const express = require('express');
const axios = require('axios');
const { createClient } = require('redis');
const app = express();

app.use(express.static('public'));

const redisHost = process.env.REDIS_HOST || 'redis';
const redisUrl = `redis://${redisHost}:6379`;
const redisClient = createClient({ url: redisUrl });

redisClient.on('error', (err) => console.log('Redis Client Error', err));

(async () => {
  await redisClient.connect();
})();

/**
 * GitHub HTML Preview Server
 */
app.get('/', async (req, res) => {
  const queryKeys = Object.keys(req.query);
  if (queryKeys.length === 0) {
    return res.status(400).send('No GitHub URL provided');
  }

  const githubUrl = queryKeys[0];
  const proxyToken = queryKeys.length > 1 ? queryKeys[1] : null;

  try {
    let rawUrl = githubUrl;
    const headers = {};

    // Retrieve token from Redis
    if (proxyToken) {
        try {
            const githubToken = await redisClient.get(proxyToken);
            if (githubToken) {
                headers['Authorization'] = `token ${githubToken}`;
                console.log('Using GitHub token from Redis');
            } else {
                console.log('Proxy token not found or expired');
            }
        } catch (err) {
            console.error('Error retrieving token from Redis', err);
        }
    }

    // Determine the fetch URL
    // Format: https://github.com/USER/REPO/blob/BRANCH/PATH
    const githubRegex = /github\.com\/([^\/]+)\/([^\/]+)\/blob\/([^\/]+)\/(.+)/;
    const match = githubUrl.match(githubRegex);

    if (match && headers['Authorization']) {
        // If we have a token, use GitHub API to support private repos
        const [, user, repo, branch, path] = match;
        // Use the API URL format
        // Encode path components to handle special characters (e.g. Japanese)
        const encodedPath = path.split('/').map(encodeURIComponent).join('/');
        rawUrl = `https://api.github.com/repos/${user}/${repo}/contents/${encodedPath}?ref=${branch}`;
        headers['Accept'] = 'application/vnd.github.v3.raw';
        console.log(`Using GitHub API: ${rawUrl}`);
    } else {
        // Fallback or public repo
        rawUrl = githubUrl
          .replace('github.com', 'raw.githubusercontent.com')
          .replace('/blob/', '/');
        console.log(`Using Raw URL: ${rawUrl}`);
    }

    const response = await axios.get(rawUrl, {
      headers,
      responseType: 'text' // We want the raw HTML content
    });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' 'unsafe-eval' *; img-src * data:; style-src 'self' 'unsafe-inline' *;");
    
    res.send(response.data);
  } catch (error) {
    console.error('Error fetching HTML:', error.message);
    if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Data:', JSON.stringify(error.response.data).substring(0, 200));
    }
    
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
  console.log(`Preview server listening on ${PORT}`);
});
