# VMD Implementation Plan

A document demonstrating how VMD renders project plans and PRDs.

## Overview

VMD (Visual Markdown) is a beautiful, magazine-style Markdown viewer designed for AI-assisted development workflows.

```mermaid
graph LR
    A[Claude Code] -->|generates| B[Markdown Files]
    B -->|watched by| C[VMD]
    C -->|renders| D[Beautiful Docs]
```

## Goals

1. **Zero friction** - Just run and view, no setup required
2. **Live updates** - See changes as you type
3. **Beautiful output** - Magazine-style, not documentation-style
4. **Multi-project** - Switch between projects seamlessly

## Technical Architecture

```mermaid
graph TB
    subgraph Backend["Node.js Backend"]
        CLI[CLI Entry]
        Server[Express Server]
        Watcher[Chokidar Watcher]
        Parser[Marked Parser]
        WS[WebSocket Server]
    end

    subgraph Frontend["Browser Frontend"]
        UI[Magazine UI]
        Sidebar[File Navigator]
        TOC[Table of Contents]
        Prism[Syntax Highlighter]
        Mermaid[Diagram Renderer]
    end

    subgraph Storage["Persistence"]
        Projects[(~/.vmd/projects.json)]
        Themes[Theme CSS Files]
    end

    CLI --> Server
    Server --> Watcher
    Watcher -->|file change| WS
    WS -->|push| Frontend
    Parser --> Server
    Projects --> Server
    Themes --> Frontend
```

## Implementation Phases

### Phase 1: Core Viewer
- [x] Express server with static file serving
- [x] Markdown parsing with marked.js
- [x] Basic HTML/CSS frontend
- [x] File listing sidebar

### Phase 2: Live Reload
- [x] WebSocket server integration
- [x] Chokidar file watching
- [x] Real-time content updates
- [x] Connection status indicator

### Phase 3: Navigation
- [x] In-document table of contents
- [x] Scroll spy for active heading
- [x] Collapsible folder groups
- [x] File search/filter

### Phase 4: Code Features
- [x] Prism.js syntax highlighting
- [x] Mermaid diagram rendering
- [x] Open in editor button
- [x] Tomorrow Night theme

### Phase 5: Multi-Project
- [x] Projects configuration file
- [x] Project switcher dropdown
- [x] Projects gallery page
- [x] Dynamic project switching

### Phase 6: Polish
- [x] Keyboard navigation (j/k, /, ?)
- [x] Magazine-style typography
- [x] Related documents section
- [x] Asset serving for images

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/projects` | GET | List all projects |
| `/api/projects` | POST | Add new project |
| `/api/projects/:id` | DELETE | Remove project |
| `/api/projects/:id/activate` | POST | Switch to project |
| `/api/files` | GET | List markdown files |
| `/api/content/:path` | GET | Get rendered content |
| `/api/open-editor` | POST | Open file in editor |
| `/assets/*` | GET | Serve project assets |

## File Structure

```
vmd/
├── src/
│   ├── server.js      # Main Express + WebSocket server
│   └── cli.js         # CLI entry point
├── public/
│   ├── index.html     # Single-page application
│   └── themes/        # Built-in CSS themes
│       ├── default.css
│       ├── paper.css
│       ├── ocean.css
│       ├── ember.css
│       └── sunwave.css
├── example/           # Demo project
│   ├── .vmd/
│   │   └── config.json
│   ├── README.md
│   └── plan.md
├── package.json
└── README.md
```

## Future Enhancements

- [ ] Full-text search across all documents
- [ ] Document relationship graph visualization
- [ ] Reading time estimates
- [ ] Print-optimized styles
- [ ] Export to PDF
- [ ] Custom keyboard shortcuts
- [ ] Plugin system for extensions

## Success Metrics

> The project is successful when viewing markdown feels as delightful as reading a magazine, not like reading source code.

---

*Last updated: 2025-12-20*
