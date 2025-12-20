---
title: VMD Architecture
author: Alex Yao
date: 2025-12-20
tags: [architecture, documentation, design]
---

# VMD Architecture

A high-level overview of how Visual Markdown works.

## Overview

VMD is a single-page application with a Node.js backend serving a static HTML/JS frontend.

```mermaid
flowchart TB
    subgraph Backend["Node.js Server"]
        Express[Express HTTP]
        WebSocket[WebSocket]
        Chokidar[File Watcher]
        Marked[Markdown Parser]
    end

    subgraph Frontend["Browser SPA"]
        UI[Magazine UI]
        Prism[Prism.js]
        Mermaid[Mermaid.js]
    end

    Chokidar -->|file events| WebSocket
    WebSocket -->|live updates| Frontend
    Express -->|serve files| Frontend
    Marked -->|parse content| Express
```

## Key Components

### Express Server
Serves static files and provides REST APIs:
- `/api/files` - List markdown files
- `/api/content/:path` - Get parsed markdown
- `/api/projects` - Project management
- `/api/themes` - Theme switching
- `/api/tags` - Tag filtering

### File Watcher
Uses Chokidar to watch for file changes and notify clients via WebSocket.

### Markdown Parser
Uses Marked.js to convert markdown to HTML, with custom extensions for:
- Mermaid diagrams
- Syntax highlighting via Prism.js
- Frontmatter parsing

## Data Flow

1. User opens VMD in browser
2. Frontend fetches file list via `/api/files`
3. User clicks a file
4. Frontend fetches content via `/api/content/:path`
5. Content is rendered with Prism.js and Mermaid.js
6. User edits file in external editor
7. Chokidar detects change
8. WebSocket pushes update to browser
9. Frontend re-renders content
