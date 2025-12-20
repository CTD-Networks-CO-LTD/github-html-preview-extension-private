const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { createClient } = require('redis');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const redisHost = process.env.REDIS_HOST || 'redis';
const redisUrl = `redis://${redisHost}:6379`;
const redisClient = createClient({ url: redisUrl });

redisClient.on('error', (err) => console.log('Redis Client Error', err));

(async () => {
  await redisClient.connect();
})();

app.post('/github-html-preview/token', async (req, res) => {
  // Expect { user, repo, tokenList }
  const { user, repo, tokenList } = req.body || {};
  
  if (!tokenList || tokenList.length === 0) {
      const token = `proxy-${Date.now()}`;
      return res.json({ token });
  }

  // Use the first token that doesn't look like a mock token.
  // Real GitHub tokens start with ghp_, gho_, github_pat_, or are just hex strings.
  // Our mock tokens start with 'oauth-'.
  let githubToken = tokenList.find(t => t && !t.startsWith('oauth-'));
  
  if (!githubToken) {
    // If only mock tokens or unknown tokens are available, use the first one.
    githubToken = tokenList[0];
  } else {
    console.log('Selected valid-looking token over mock token');
  }

  const proxyToken = `proxy-${Date.now()}-${Math.random().toString(36).substring(7)}`;
  
  // Store token in Redis with 1 hour expiration
  try {
      await redisClient.set(proxyToken, githubToken, { EX: 3600 });
      console.log('proxy token created', { user, repo, proxyToken });
      res.json({ token: proxyToken });
  } catch (err) {
      console.error('Error saving to Redis', err);
      res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/github-html-preview/github-oauth/token', async (req, res) => {
  const code = req.query.code || req.body.code;
  
  // Check if we have real OAuth credentials
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;

  if (clientId && clientSecret && code) {
    try {
      console.log('Attempting real GitHub OAuth exchange');
      const response = await axios.post('https://github.com/login/oauth/access_token', {
        client_id: clientId,
        client_secret: clientSecret,
        code: code
      }, {
        headers: {
          Accept: 'application/json'
        }
      });

      if (response.data && response.data.access_token) {
        console.log('Successfully exchanged code for token');
        return res.json({ token: response.data.access_token });
      } else {
        console.error('Failed to exchange code for token', response.data);
        // Fallback to mock or error? Let's error to be clear
        return res.status(401).json({ error: 'Failed to exchange token with GitHub' });
      }
    } catch (error) {
      console.error('Error exchanging token', error.message);
      return res.status(500).json({ error: 'Internal Server Error during OAuth exchange' });
    }
  }

  // Fallback to mock if no credentials configured
  const token = `oauth-${code || 'nocode'}-${Date.now()}`;
  console.log('Using mock oauth token (no CLIENT_ID configured)', { code });
  res.json({ token });
});

app.get('/github-html-preview/github-oauth/authorize', (req, res) => {
  // Simulate an OAuth authorization endpoint by redirecting back to redirectUri with a mock code
  const redirectUri = req.query.redirectUri;
  const mockCode = 'mockcode123';
  if (!redirectUri) {
    res.status(400).send('redirectUri required');
    return;
  }
  const separator = redirectUri.includes('?') ? '&' : '?';
  const redirectTo = `${redirectUri}${separator}code=${mockCode}`;
  console.log('authorize redirect to', redirectTo);
  res.redirect(redirectTo);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Mock API server listening on ${PORT}`);
});
