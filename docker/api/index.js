const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.post('/github-html-preview/token', (req, res) => {
  // Expect { user, repo, tokenList }
  const { user, repo, tokenList } = req.body || {};
  // Simple mock: return a short-lived proxy token (for demo only)
  const token = `proxy-${Date.now()}`;
  console.log('proxy token requested', { user, repo, tokens: tokenList });
  res.json({ token });
});

app.post('/github-html-preview/github-oauth/token', (req, res) => {
  // Accept code as query param and return a mock oauth token
  const code = req.query.code || req.body.code;
  const token = `oauth-${code || 'nocode'}-${Date.now()}`;
  console.log('oauth token exchange', { code });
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
