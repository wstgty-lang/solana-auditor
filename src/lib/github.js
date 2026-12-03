import { withTimeout } from './limiter.js';

const API = 'https://api.github.com';

export function createGithubClient(token, timeoutMs) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'solana-auditor',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  async function request(path) {
    const response = await withTimeout(fetch(`${API}${path}`, { headers }), timeoutMs, 'GitHub request');
    if (!response.ok) throw new Error(`GitHub ${response.status}: ${await response.text()}`);
    return response.json();
  }

  return {
    async getRepository(repo, ref = 'HEAD') {
      const metadata = await request(`/repos/${repo}`);
      if (!metadata.public) throw new Error(`Refusing non-public repository: ${repo}`);
      const encodedRef = encodeURIComponent(ref);
      const tree = await request(`/repos/${repo}/git/trees/${encodedRef}?recursive=1`);
      if (tree.truncated) throw new Error(`Repository tree is too large: ${repo}`);
      return tree;
    },
    async getBlob(repo, sha) {
      const blob = await request(`/repos/${repo}/git/blobs/${sha}`);
      if (blob.encoding !== 'base64') throw new Error('Unsupported GitHub blob encoding');
      return Buffer.from(blob.content, 'base64').toString('utf8');
    },
  };
}
