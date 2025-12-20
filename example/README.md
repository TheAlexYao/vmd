---
title: Welcome to VMD
author: Alex Yao
date: 2025-12-20
tags: [documentation, markdown, tutorial]
---

# Welcome to VMD

This is an example project demonstrating **Visual Markdown** features.

## Features

### Live Reload
Edit your markdown files and see changes instantly. No refresh needed.

### Keyboard Navigation
Navigate efficiently with vim-style shortcuts:

| Key | Action |
|-----|--------|
| `/` | Focus search |
| `j` / `k` | Navigate files |
| `Enter` | Open selected |
| `p` | Projects page |
| `?` | Show all shortcuts |

### Syntax Highlighting

VMD highlights code blocks with Prism.js:

```javascript
// JavaScript example
async function fetchData(url) {
  const response = await fetch(url);
  return response.json();
}
```

```python
# Python example
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)
```

```swift
// Swift example
struct ContentView: View {
    @State private var count = 0

    var body: some View {
        Button("Count: \(count)") {
            count += 1
        }
    }
}
```

### Mermaid Diagrams

VMD renders mermaid diagrams beautifully:

```mermaid
flowchart LR
    A[Write Markdown] --> B[VMD Watches]
    B --> C[Renders Beautifully]
    C --> D[Live Updates]
    D --> A
```

#### Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant VMD
    participant Browser

    User->>VMD: Edit .md file
    VMD->>Browser: WebSocket update
    Browser->>Browser: Re-render content
    Browser-->>User: See changes instantly
```

#### Architecture

```mermaid
graph TB
    subgraph Server
        Express[Express Server]
        WS[WebSocket]
        Watch[File Watcher]
    end

    subgraph Client
        UI[Magazine UI]
        Prism[Syntax Highlighting]
        Mermaid[Diagrams]
    end

    Watch -->|file change| WS
    WS -->|push| Client
    Express -->|serve| Client
```

## Task Lists

VMD renders task lists with style:

- [x] Create the server
- [x] Add live reload
- [x] Implement syntax highlighting
- [x] Add mermaid support
- [x] Build project switcher
- [ ] Add more themes
- [ ] World domination

## Blockquotes

> "The best tools are the ones that get out of your way."
> — Every developer, probably

## Tables

| Feature | Status | Notes |
|---------|--------|-------|
| Live Reload | Done | WebSocket-based |
| Themes | Done | 5 built-in |
| Syntax Highlighting | Done | Prism.js |
| Mermaid Diagrams | Done | v10 |
| Keyboard Nav | Done | Vim-style |
| Open in Editor | Done | VS Code/Cursor |

---

*Happy documenting!*
