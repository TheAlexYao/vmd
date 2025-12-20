# VMD - Visual Markdown

A beautiful, magazine-style Markdown viewer for AI-assisted development. Turn your plans, PRDs, and documentation into visually stunning pages.

![VMD Screenshot](/assets/screenshot.png)

## Why VMD?

When working with Claude Code, you generate lots of Markdown - plans, design docs, PRDs. Reading raw `.md` files is painful. Tools like Obsidian require setup and customization. VMD gives you:

- **Beautiful rendering** - Magazine-style layouts, not documentation sites
- **Live reload** - Edit files, see changes instantly
- **Project switching** - Manage multiple projects from one interface
- **Zero config** - Just run and open

## Quick Start

```bash
cd ~/projects/vmd
npm install
npm start ~/path/to/your/project
```

Then open `http://localhost:3333`

## Features

### Core
- **Live Reload** - WebSocket-based instant updates
- **File Watching** - Powered by chokidar
- **Markdown Parsing** - GitHub-flavored via marked.js
- **Beautiful Typography** - Newsreader serif for readability

### Navigation
- **Project Switcher** - Dropdown menu and dedicated projects page
- **Keyboard Shortcuts** - Vim-style navigation (j/k, /, ?, p, h)
- **Collapsible Folders** - Organized file tree with filtering
- **In-Document TOC** - Right sidebar with scroll spy

### Code & Diagrams
- **Syntax Highlighting** - Prism.js with Tomorrow Night theme
- **Mermaid Diagrams** - Flowcharts, sequence diagrams, and more
- **Open in Editor** - One-click to edit in VS Code/Cursor

### Projects
- **Multi-Project** - Switch between projects without restarting
- **Project Cards** - Visual grid with file counts and last accessed
- **Persistent State** - Projects saved to `~/.vmd/projects.json`

## Architecture

```mermaid
graph TB
    subgraph Server["Node.js Server"]
        Express[Express HTTP]
        WS[WebSocket]
        Chokidar[File Watcher]
        Marked[Markdown Parser]
    end

    subgraph Browser["Browser Client"]
        UI[Magazine UI]
        Prism[Syntax Highlighting]
        Mermaid[Diagram Renderer]
        Nav[Keyboard Navigation]
    end

    subgraph Storage["Storage"]
        Projects[(~/.vmd/projects.json)]
        Files[(.md files)]
    end

    Files -->|watch| Chokidar
    Chokidar -->|change event| WS
    WS -->|push update| Browser
    Express -->|serve| UI
    Marked -->|parse| Express
    Projects -->|load/save| Server
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `/` | Focus search |
| `j` / `k` | Navigate up/down |
| `Enter` | Open selected |
| `Esc` | Clear/close |
| `p` | Projects page |
| `h` | Back to reader |
| `?` | Show help |

## Usage

```bash
# View current directory
npm start

# View a specific directory
npm start ~/projects/my-app

# View with auto-open browser
npm run dev
```

## Project Structure

```
vmd/
├── src/
│   ├── server.js      # Express + WebSocket server
│   └── cli.js         # CLI entry point
├── public/
│   ├── index.html     # Single-page app
│   └── themes/        # Built-in themes
├── example/           # Demo project
└── package.json
```

## Mermaid Diagrams

VMD renders mermaid code blocks as diagrams:

~~~markdown
```mermaid
flowchart LR
    A[Write Markdown] --> B[VMD Renders]
    B --> C[Beautiful Output]
```
~~~

Supported types: flowcharts, sequence diagrams, class diagrams, state diagrams, ER diagrams, Gantt charts, pie charts, and more.

## Tech Stack

- **Server**: Node.js, Express, WebSocket (ws)
- **File Watching**: chokidar
- **Markdown**: marked.js
- **Syntax**: Prism.js
- **Diagrams**: Mermaid.js
- **Styling**: Tailwind CSS (CDN)
- **Fonts**: Google Fonts (Newsreader, Inter)

## License

MIT
