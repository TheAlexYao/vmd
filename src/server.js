import express from 'express';
import { WebSocketServer } from 'ws';
import chokidar from 'chokidar';
import { marked } from 'marked';
import { createServer } from 'http';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'fs';
import { join, dirname, basename, extname, relative } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';
import { spawn } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Configuration
const PORT = process.env.VMD_PORT || 3333;
const VMD_CONFIG_DIR = join(homedir(), '.vmd');
const PROJECTS_FILE = join(VMD_CONFIG_DIR, 'projects.json');

// Ensure config directory exists
if (!existsSync(VMD_CONFIG_DIR)) {
  mkdirSync(VMD_CONFIG_DIR, { recursive: true });
}

// State
let currentProject = null;
let watcher = null;

// Load/save projects
function loadProjects() {
  if (existsSync(PROJECTS_FILE)) {
    try {
      return JSON.parse(readFileSync(PROJECTS_FILE, 'utf-8'));
    } catch (err) {
      return { projects: [], activeId: null };
    }
  }
  return { projects: [], activeId: null };
}

function saveProjects(data) {
  writeFileSync(PROJECTS_FILE, JSON.stringify(data, null, 2));
}

function getProjectInfo(path) {
  const name = basename(path);
  const configPath = join(path, '.vmd', 'config.json');
  let config = {};

  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, 'utf-8'));
    } catch (err) {}
  }

  // Count markdown files
  const files = getMarkdownFiles(path);

  return {
    id: Buffer.from(path).toString('base64'),
    path,
    name: config.projectName || name,
    theme: config.theme || 'default',
    fileCount: files.length,
    lastAccessed: new Date().toISOString(),
  };
}

// Initialize with CLI arg or find active project
function initializeProject() {
  const cliPath = process.argv[2];

  if (cliPath) {
    const fullPath = cliPath.startsWith('/') ? cliPath : join(process.cwd(), cliPath);
    if (existsSync(fullPath)) {
      currentProject = getProjectInfo(fullPath);

      // Add to projects list if not exists
      const data = loadProjects();
      const existing = data.projects.find(p => p.path === fullPath);
      if (!existing) {
        data.projects.unshift(currentProject);
      } else {
        existing.lastAccessed = new Date().toISOString();
      }
      data.activeId = currentProject.id;
      saveProjects(data);
    }
  } else {
    // Try to load last active project
    const data = loadProjects();
    if (data.activeId) {
      const project = data.projects.find(p => p.id === data.activeId);
      if (project && existsSync(project.path)) {
        currentProject = project;
      }
    }
  }

  // Default to current directory if nothing else
  if (!currentProject) {
    currentProject = getProjectInfo(process.cwd());
  }

  startWatcher();
}

// Express app
const app = express();
app.use(express.json());
const server = createServer(app);
const wss = new WebSocketServer({ server });

// Serve static files from public directory
app.use(express.static(join(__dirname, '../public')));

// Serve assets (images, etc.) from current project directory
app.get('/assets/*', (req, res) => {
  const assetPath = req.params[0];
  const fullPath = join(currentProject.path, assetPath);

  if (!existsSync(fullPath)) {
    return res.status(404).send('Asset not found');
  }

  res.sendFile(fullPath);
});

// API: Get all projects
app.get('/api/projects', (req, res) => {
  const data = loadProjects();
  res.json({
    projects: data.projects,
    activeId: currentProject?.id,
    current: currentProject,
  });
});

// API: Add a new project
app.post('/api/projects', (req, res) => {
  const { path: projectPath } = req.body;

  if (!projectPath || !existsSync(projectPath)) {
    return res.status(400).json({ error: 'Invalid path' });
  }

  const data = loadProjects();
  const existing = data.projects.find(p => p.path === projectPath);

  if (existing) {
    return res.json(existing);
  }

  const project = getProjectInfo(projectPath);
  data.projects.unshift(project);
  saveProjects(data);

  res.json(project);
});

// API: Remove a project
app.delete('/api/projects/:id', (req, res) => {
  const data = loadProjects();
  data.projects = data.projects.filter(p => p.id !== req.params.id);
  saveProjects(data);
  res.json({ success: true });
});

// API: Switch to a project
app.post('/api/projects/:id/activate', (req, res) => {
  const data = loadProjects();
  const project = data.projects.find(p => p.id === req.params.id);

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  if (!existsSync(project.path)) {
    return res.status(400).json({ error: 'Project path no longer exists' });
  }

  // Update current project
  currentProject = getProjectInfo(project.path);
  project.lastAccessed = new Date().toISOString();
  data.activeId = project.id;
  saveProjects(data);

  // Restart watcher for new project
  startWatcher();

  // Notify clients of project change
  broadcast({ type: 'project-changed', project: currentProject });

  res.json(currentProject);
});

// API: Get current project info
app.get('/api/current', (req, res) => {
  res.json(currentProject);
});

// API: Get all markdown files in current project (with optional tag filter)
app.get('/api/files', (req, res) => {
  const tagFilter = req.query.tag;
  let files = getMarkdownFiles(currentProject.path);

  // Add frontmatter to each file
  files = files.map(file => {
    try {
      const content = readFileSync(join(currentProject.path, file.path), 'utf-8');
      const { frontmatter } = parseFrontmatter(content);
      return { ...file, frontmatter };
    } catch (err) {
      return file;
    }
  });

  // Filter by tag if specified
  if (tagFilter) {
    files = files.filter(file => {
      const tags = file.frontmatter?.tags;
      if (!tags) return false;
      if (Array.isArray(tags)) return tags.includes(tagFilter);
      return tags === tagFilter;
    });
  }

  res.json(files);
});

// API: Get all unique tags across all files
app.get('/api/tags', (req, res) => {
  const files = getMarkdownFiles(currentProject.path);
  const tagCounts = {};

  for (const file of files) {
    try {
      const content = readFileSync(join(currentProject.path, file.path), 'utf-8');
      const { frontmatter } = parseFrontmatter(content);
      const tags = frontmatter?.tags;

      if (tags) {
        const tagList = Array.isArray(tags) ? tags : [tags];
        for (const tag of tagList) {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        }
      }
    } catch (err) {
      // Skip files we can't read
    }
  }

  // Return sorted by count
  const sortedTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([tag, count]) => ({ tag, count }));

  res.json(sortedTags);
});

// Helper: Parse YAML frontmatter from markdown
function parseFrontmatter(content) {
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
  const match = content.match(frontmatterRegex);

  if (!match) {
    return { frontmatter: null, body: content };
  }

  const yamlStr = match[1];
  const body = match[2];

  // Simple YAML parser for common frontmatter fields
  const frontmatter = {};
  const lines = yamlStr.split('\n');

  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    let value = line.slice(colonIndex + 1).trim();

    // Parse arrays: [tag1, tag2] or - tag1
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value.slice(1, -1).split(',').map(v => v.trim().replace(/['"]/g, ''));
    } else if (value.startsWith('"') || value.startsWith("'")) {
      value = value.slice(1, -1);
    }

    frontmatter[key] = value;
  }

  return { frontmatter, body };
}

// API: Get rendered markdown content with related docs
app.get('/api/content/:filepath(*)', (req, res) => {
  const filepath = join(currentProject.path, req.params.filepath);

  if (!existsSync(filepath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  try {
    const content = readFileSync(filepath, 'utf-8');
    const { frontmatter, body } = parseFrontmatter(content);
    const html = marked.parse(body);
    const stats = statSync(filepath);

    // Calculate reading time (avg 200 words per minute)
    const wordCount = body.split(/\s+/).filter(w => w.length > 0).length;
    const readingTime = Math.max(1, Math.ceil(wordCount / 200));

    // Find related docs
    const allFiles = getMarkdownFiles(currentProject.path);
    const currentDir = dirname(req.params.filepath);
    const related = findRelatedDocs(req.params.filepath, body, allFiles);

    res.json({
      path: req.params.filepath,
      name: basename(filepath),
      content: html,
      raw: content,
      modified: stats.mtime,
      related: related,
      frontmatter: frontmatter,
      wordCount: wordCount,
      readingTime: readingTime,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper: Find related documents
function findRelatedDocs(currentPath, content, allFiles) {
  const currentDir = dirname(currentPath);
  const currentName = basename(currentPath);
  const related = {
    sameFolder: [],
    linkedFrom: [],
    linksTo: [],
  };

  // Find markdown links in content: [text](path.md) or [text](./path.md)
  const linkRegex = /\[([^\]]+)\]\(([^)]+\.md)\)/gi;
  const links = [];
  let match;
  while ((match = linkRegex.exec(content)) !== null) {
    links.push(match[2]);
  }

  for (const file of allFiles) {
    if (file.path === currentPath) continue;

    const fileDir = dirname(file.path);

    // Same folder relationship
    if (fileDir === currentDir && currentDir !== '.') {
      related.sameFolder.push({
        path: file.path,
        name: file.name.replace('.md', ''),
        reason: `Also in /${currentDir}`,
      });
    }

    // Check if current doc links to this file
    for (const link of links) {
      const normalizedLink = link.replace(/^\.\//, '');
      if (file.path.endsWith(normalizedLink) || file.name === normalizedLink) {
        related.linksTo.push({
          path: file.path,
          name: file.name.replace('.md', ''),
          reason: 'Referenced in this doc',
        });
      }
    }

    // Check if this file links to current doc
    try {
      const otherContent = readFileSync(join(currentProject.path, file.path), 'utf-8');
      const otherLinks = [];
      let otherMatch;
      const otherRegex = /\[([^\]]+)\]\(([^)]+\.md)\)/gi;
      while ((otherMatch = otherRegex.exec(otherContent)) !== null) {
        otherLinks.push(otherMatch[2]);
      }

      for (const link of otherLinks) {
        const normalizedLink = link.replace(/^\.\//, '');
        if (currentPath.endsWith(normalizedLink) || currentName === normalizedLink) {
          related.linkedFrom.push({
            path: file.path,
            name: file.name.replace('.md', ''),
            reason: 'Links to this doc',
          });
          break;
        }
      }
    } catch (err) {
      // Skip files we can't read
    }
  }

  return related;
}

// API: Get project config (if exists)
app.get('/api/config', (req, res) => {
  const configPath = join(currentProject.path, '.vmd', 'config.json');

  if (existsSync(configPath)) {
    try {
      const config = JSON.parse(readFileSync(configPath, 'utf-8'));
      res.json(config);
    } catch (err) {
      res.json({ theme: 'default' });
    }
  } else {
    res.json({ theme: 'default' });
  }
});

// API: List available themes
app.get('/api/themes', (req, res) => {
  const themes = [];

  // Built-in themes
  const builtinDir = join(__dirname, '../public/themes');
  try {
    const files = readdirSync(builtinDir);
    for (const file of files) {
      if (file.endsWith('.css')) {
        themes.push({
          name: file.replace('.css', ''),
          type: 'builtin'
        });
      }
    }
  } catch (err) {}

  // Project-specific themes
  const projectThemeDir = join(currentProject.path, '.vmd', 'themes');
  if (existsSync(projectThemeDir)) {
    try {
      const files = readdirSync(projectThemeDir);
      for (const file of files) {
        if (file.endsWith('.css')) {
          const name = file.replace('.css', '');
          // Don't duplicate if same name as builtin
          if (!themes.find(t => t.name === name)) {
            themes.push({
              name,
              type: 'project'
            });
          }
        }
      }
    } catch (err) {}
  }

  res.json(themes);
});

// API: Get theme CSS
app.get('/api/theme/:name', (req, res) => {
  // First check project-specific theme
  const projectThemePath = join(currentProject.path, '.vmd', 'themes', `${req.params.name}.css`);
  // Then check built-in themes
  const builtinThemePath = join(__dirname, '../public/themes', `${req.params.name}.css`);

  const themePath = existsSync(projectThemePath) ? projectThemePath : builtinThemePath;

  if (existsSync(themePath)) {
    res.type('text/css').send(readFileSync(themePath, 'utf-8'));
  } else {
    res.status(404).send('Theme not found');
  }
});

// API: Save theme preference
app.post('/api/theme', (req, res) => {
  const { theme } = req.body;

  if (!theme) {
    return res.status(400).json({ error: 'No theme specified' });
  }

  const configDir = join(currentProject.path, '.vmd');
  const configPath = join(configDir, 'config.json');

  // Ensure .vmd directory exists
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
  }

  // Load existing config or create new
  let config = {};
  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, 'utf-8'));
    } catch (err) {}
  }

  // Update theme
  config.theme = theme;

  // Save config
  writeFileSync(configPath, JSON.stringify(config, null, 2));

  res.json({ success: true, theme });
});

// API: Open file in editor
app.post('/api/open-editor', (req, res) => {
  const { path: relativePath } = req.body;

  if (!relativePath) {
    return res.status(400).json({ success: false, error: 'No path provided' });
  }

  const fullPath = join(currentProject.path, relativePath);

  if (!existsSync(fullPath)) {
    return res.status(404).json({ success: false, error: 'File not found' });
  }

  // Try cursor first, then fall back to code
  const editors = ['cursor', 'code'];
  let editorOpened = false;

  for (const editor of editors) {
    try {
      const child = spawn(editor, [fullPath], {
        detached: true,
        stdio: 'ignore'
      });
      child.unref();
      editorOpened = true;
      console.log(`Opened ${relativePath} in ${editor}`);
      return res.json({ success: true, editor });
    } catch (err) {
      // Try next editor
      continue;
    }
  }

  if (!editorOpened) {
    return res.status(500).json({
      success: false,
      error: 'Could not open editor. Make sure VS Code or Cursor is installed and accessible via command line.'
    });
  }
});

// Helper: Recursively get all markdown files
function getMarkdownFiles(dir, baseDir = dir) {
  const files = [];

  try {
    const items = readdirSync(dir);

    for (const item of items) {
      // Skip hidden directories and node_modules
      if (item.startsWith('.') || item === 'node_modules') continue;

      const fullPath = join(dir, item);
      const stats = statSync(fullPath);

      if (stats.isDirectory()) {
        files.push(...getMarkdownFiles(fullPath, baseDir));
      } else if (extname(item).toLowerCase() === '.md') {
        files.push({
          path: relative(baseDir, fullPath),
          name: item,
          modified: stats.mtime,
          size: stats.size,
        });
      }
    }
  } catch (err) {
    console.error(`Error reading directory ${dir}:`, err.message);
  }

  return files;
}

// WebSocket: Broadcast file changes
wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

function broadcast(data) {
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(JSON.stringify(data));
    }
  });
}

// Start/restart file watcher for current project
function startWatcher() {
  // Close existing watcher
  if (watcher) {
    watcher.close();
  }

  console.log(`Watching: ${currentProject.path}`);

  watcher = chokidar.watch(join(currentProject.path, '**/*.md'), {
    ignored: /(^|[\/\\])(\.|node_modules)/,
    persistent: true,
  });

  watcher
    .on('change', (filepath) => {
      console.log(`File changed: ${filepath}`);
      broadcast({ type: 'change', path: relative(currentProject.path, filepath) });
    })
    .on('add', (filepath) => {
      console.log(`File added: ${filepath}`);
      broadcast({ type: 'add', path: relative(currentProject.path, filepath) });
    })
    .on('unlink', (filepath) => {
      console.log(`File removed: ${filepath}`);
      broadcast({ type: 'remove', path: relative(currentProject.path, filepath) });
    });
}

// Initialize and start server
initializeProject();

server.listen(PORT, () => {
  const projectDisplay = currentProject.path.length > 38
    ? '...' + currentProject.path.slice(-35)
    : currentProject.path.padEnd(38);

  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   ██╗   ██╗███╗   ███╗██████╗                            ║
║   ██║   ██║████╗ ████║██╔══██╗                           ║
║   ██║   ██║██╔████╔██║██║  ██║                           ║
║   ╚██╗ ██╔╝██║╚██╔╝██║██║  ██║                           ║
║    ╚████╔╝ ██║ ╚═╝ ██║██████╔╝                           ║
║     ╚═══╝  ╚═╝     ╚═╝╚═════╝                            ║
║                                                           ║
║   Visual Markdown Viewer                                  ║
║                                                           ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║   Project:  ${currentProject.name.padEnd(40)}║
║   Path:     ${projectDisplay}  ║
║   Server:   http://localhost:${PORT}                         ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
`);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  if (watcher) watcher.close();
  server.close();
  process.exit(0);
});
