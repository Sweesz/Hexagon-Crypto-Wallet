# Hexagon Wallet — Brand Typography

Typography follows `Материалы/Макет визуального оформления.jpg`: condensed black headlines, serif editorial copy, small monospace labels and handwritten annotations.

### 1. Accent Font: `Oswald`
- **Family**: `Oswald`, weight 700, with Cyrillic support
- **Token**: `var(--font-accent)` / `var(--font-display)`
- **Role**: Hero headlines, section headings and the printed ribbon.
- **Source**: Google Fonts stylesheet in `index.html`; system fallbacks are Arial Narrow and Impact. The reference's original display font is not included in the supplied materials.

### 2. Standard Font: `IBM Plex Sans`
- **Family**: `IBM Plex Sans`, weights 400–700, with Cyrillic support
- **Token**: `var(--font-standard)` / `var(--font-sans)`
- **Role**: Interface labels, body text, buttons, modals, cards.
- **Source**: Google Fonts stylesheet in `index.html`, with system UI fallbacks.

### 3. Editorial and supporting type
- **Georgia** (`--font-editorial`): introductory copy, article descriptions and the large recovery-word count.
- **Caveat**, weight 700 (`--font-handwritten`): the `your keys!` annotation, loaded through the same Google Fonts stylesheet.
- **System monospace** (`--font-mono`): dateline, edition details and small technical labels.

Font tokens live in `src/styles/tokens.css`. No local font files are required. The white page and warm yellow masthead are deliberate adaptations of the reference requested by the user.
