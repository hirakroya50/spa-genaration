
---
name: spa-builder
description: Inspect and extend the SAFI JSON-driven React SPA builder.
---

# SPA Builder Skill

Use this skill when implementing or modifying template
registration, JSON editing, preview, or publishing.

## Step 1: Inspect
Read the existing template's:
- package.json
- src directory
- JSON configuration files
- configuration loading logic
- Vite configuration

Determine which configuration fields are supported.

## Step 2: Plan
Identify:
- Required backend changes
- Required frontend changes
- Existing functionality that must remain unchanged
- Validation and security requirements

## Step 3: Implement
Make the smallest working change.

Prefer:
- One shared template registry
- One config service
- One preview service
- Explicit AI tool definitions

## Step 4: Verify
Test:
- Valid configuration
- Invalid configuration
- Missing template
- Invalid instance ID
- Preview updates
- Existing template behavior

## Step 5: Report
Summarize:
- Files changed
- How to run the feature
- What was tested
- Remaining limitations
