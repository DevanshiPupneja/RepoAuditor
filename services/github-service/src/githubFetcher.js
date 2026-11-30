// Public repository imports do not require authentication.

// Parse GitHub URL to extract owner and repo
function parseGitHubUrl(url) {
  const patterns = [
    /github\.com\/([^\/]+)\/([^\/]+)/,
    /github\.com\/([^\/]+)\/([^\/]+)\/tree\/.+/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return {
        owner: match[1],
        repo: match[2].replace(/\.git$/, ''),
      };
    }
  }
  
  throw new Error('Invalid GitHub URL');
}

// Fetch file tree from GitHub API
async function fetchRepoTree(owner, repo, branch = 'main') {
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'AI-Code-Reviewer'
  };
  

  
  // Try main branch first, fall back to master
  let response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    { headers }
  );
  
  if (!response.ok && branch === 'main') {
    response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/trees/master?recursive=1`,
      { headers }
    );
  }
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.tree.filter(item => item.type === 'blob');
}

// Fetch raw file content
async function fetchFileContent(owner, repo, path, branch = 'main') {
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    // Try master branch
    const masterUrl = `https://raw.githubusercontent.com/${owner}/${repo}/master/${path}`;
    const masterResponse = await fetch(masterUrl);
    if (!masterResponse.ok) {
      throw new Error(`Failed to fetch ${path}`);
    }
    return await masterResponse.text();
  }
  
  return await response.text();
}

// Detect language from file extension
function detectLanguage(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  const langMap = {
    js: 'JavaScript',
    jsx: 'JavaScript (JSX)',
    ts: 'TypeScript',
    tsx: 'TypeScript (TSX)',
    py: 'Python',
    java: 'Java',
    go: 'Go',
    rb: 'Ruby',
    php: 'PHP',
    cs: 'C#',
    cpp: 'C++',
    c: 'C',
    rs: 'Rust',
    swift: 'Swift',
    kt: 'Kotlin',
    html: 'HTML',
    css: 'CSS',
    sql: 'SQL',
    sh: 'Shell',
  };
  return langMap[ext] || null;
}

// Supported file extensions
const SUPPORTED_EXTENSIONS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'go', 'rb', 'php',
  'cs', 'cpp', 'c', 'rs', 'swift', 'kt', 'html', 'css', 'sql', 'sh'
]);

// Check if file should be included
function shouldIncludeFile(path) {
  // Skip common non-source directories
  const skipDirs = [
    'node_modules/', '.git/', 'dist/', 'build/', 'vendor/',
    '.next/', '.nuxt/', 'coverage/', '__pycache__/', '.venv/',
    'venv/', 'env/', '.env/', 'target/', '.idea/', '.vscode/'
  ];
  
  if (skipDirs.some(dir => path.startsWith(dir) || path.includes(`/${dir}`))) {
    return false;
  }
  
  // Check extension
  const ext = path.split('.').pop().toLowerCase();
  return SUPPORTED_EXTENSIONS.has(ext);
}

// Main function to fetch all files from a GitHub repo
async function fetchGitHubRepo(url, maxFiles = 20, maxTotalChars = 50000) {
  const { owner, repo } = parseGitHubUrl(url);
  
  console.log(`Fetching repo: ${owner}/${repo}`);
  
  // Get file tree
  const tree = await fetchRepoTree(owner, repo);
  
  // Filter to supported files
  const sourceFiles = tree
    .map(item => item.path)
    .filter(shouldIncludeFile)
    .slice(0, maxFiles);
  
  if (sourceFiles.length === 0) {
    throw new Error('No supported source files found in repository');
  }
  
  console.log(`Found ${sourceFiles.length} source files`);
  
  // Fetch all file contents with total size limit
  let totalChars = 0;
  const files = [];
  
  for (const path of sourceFiles) {
    try {
      const content = await fetchFileContent(owner, repo, path);
      
      // Check if adding this file would exceed the limit
      // But always allow at least one file (orchestrator will truncate if needed)
      if (files.length > 0 && totalChars + content.length > maxTotalChars) {
        console.log(`Reached size limit, stopping at ${files.length} files`);
        break;
      }
      
      const ext = path.split('.').pop().toLowerCase();
      files.push({
        filename: path,
        filepath: path,
        language: ext,
        content,
      });
      totalChars += content.length;
    } catch (err) {
      console.warn(`Failed to fetch ${path}:`, err.message);
    }
  }
  
  return files;
}

module.exports = { fetchGitHubRepo, parseGitHubUrl };

