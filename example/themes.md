---
title: Theme System
author: Alex Yao
date: 2025-12-20
tags: [design, tutorial]
---

# Theme System

VMD supports 12 beautiful themes out of the box.

## Available Themes

| Theme | Style | Best For |
|-------|-------|----------|
| default | Warm cream | General reading |
| paper | Soft gray | Distraction-free |
| midnight | Deep purple | Night owls |
| forest | Dark green | Nature lovers |
| rose | Soft pink | Light preference |
| neon | Cyberpunk cyan | Tech aesthetic |
| mono | Pure B&W | Minimal focus |
| coffee | Brown tones | Cozy reading |
| nord | Arctic blue | Code-focused |
| sunset | Warm orange | Evening sessions |
| ocean | Deep teal | Calm vibes |
| lavender | Soft purple | Creative work |

## CSS Variables

Themes work by overriding CSS custom properties:

```css
:root {
  --color-paper: #faf8f4;    /* Background */
  --color-ink: #1a1a1a;      /* Text */
  --color-muted: #6b6b6b;    /* Secondary text */
  --color-accent: #c54b2a;   /* Links, highlights */
  --color-subtle: #e8e4de;   /* Borders */
  --color-warm: #f5f0e8;     /* Card backgrounds */
  --color-code-bg: #1a1a1a;  /* Code blocks */
  --color-code-text: #f0ede8;
}
```

## Creating Custom Themes

1. Create a new CSS file in `public/themes/`
2. Override the CSS variables in `:root`
3. The theme will automatically appear in the dropdown

**Tip:** Start by copying an existing theme and adjusting the colors.
