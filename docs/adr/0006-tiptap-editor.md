# 0006. TipTap rich-text editor

- Status: Accepted
- Date: 2026-10-07 (`5de01fb`)

## Context

The sermon editor went through several designs: four section textareas, side-by-side Arabic/English, a continuous scroll, and a single plain textarea. Khatibs wanted basic formatting and text alignment, and Arabic text wrapped badly.

## Decision

Use TipTap (ProseMirror) with StarterKit, Underline and TextAlign in `src/components/RichEditor.tsx`. Content is stored as HTML. Concurrent edits are detected by comparing the loaded version with the saved one, with a "Save anyway" option.

## Consequences

- Good RTL/Arabic behaviour after wrapping fixes (`b361f6e`).
- HTML must be treated as untrusted when rendered elsewhere (emails escape it).
- Initial editor load fired change events that caused false conflicts; fixed in `e309761` and `40ff4ac`.
- TipTap supports Yjs, so real-time co-editing is possible later.

## Alternatives considered

- **Plain textarea / Markdown:** simplest, but no alignment and poor for non-technical users.
- **Lexical, Slate, Quill:** viable; TipTap had the best docs and extension set.
