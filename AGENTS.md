
# SAFI AI SPA Builder — Agent Instructions

## Project goal
Build a local AI-powered SPA builder using existing React templates.

Users interact through an HTML chat interface, request changes
to a SPA's JSON configuration, and view the result in a preview.

## Existing projects
- safi-root-template/template
- kolkata-coffee-temp/template
- safi-chat

Do not rewrite or delete these existing projects.

## Architecture
- Backend: Node.js, TypeScript, Express
- AI: OpenAI API, called only from the backend
- Frontend: HTML, CSS, vanilla JavaScript
- Templates: Existing React/Vite projects
- Storage: Local filesystem for drafts
- Validation: Ajv and JSON Schema

## Core workflow
1. User selects a template.
2. Backend creates a new SPA instance from a valid example config.
3. User requests a change through chat.
4. AI proposes structured configuration changes.
5. Backend validates and applies allowed changes.
6. Backend saves the updated draft JSON.
7. Preview reloads and displays the changes.

## Rules
- Inspect existing template code before making assumptions.
- Reuse existing JSON structures and rendering mechanisms.
- Never modify template source to satisfy a normal user edit.
- Never let the AI execute arbitrary shell commands.
- Never let the AI access arbitrary filesystem paths.
- Validate all configurations before saving.
- Keep API keys on the server.
- Keep existing safi-chat functionality unchanged.
- Make small, testable changes.
- Explain architectural decisions before large refactors.

## Development order
1. Inspect both templates.
2. Implement template registry.
3. Implement config CRUD and validation.
4. Implement preview integration.
5. Implement AI editing tools.
6. Implement HTML chat UI.
7. Add publishing after the local workflow works.
