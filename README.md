# Sketchfab Collection Filter — Chrome Extension

Adds real-time filtering to any Sketchfab user's collections page, and smart autocomplete to the "Add to Collection" popup.

---

## Features

**Collections page**
- Search bar appears above your collections grid
- Filters collections instantly as you type
- Auto-loads all collections (bypasses "load more")
- Works on both `/collections` and `/subscriptions` pages
- Press Escape or × to clear

**Add to Collection popup**
- As you type, a dropdown shows matching collections from your full list
- Sketchfab's native search only does exact matches — ours matches anything containing your typed word
- Click a suggestion to fill it in and trigger Sketchfab's search

---

## Install locally (for testing)

1. Go to `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** → select this folder
4. Visit any Sketchfab collections page

---

## Publish to Chrome Web Store

1. Zip this entire folder
2. Go to https://chrome.google.com/webstore/devconsole
3. Pay the one-time $5 developer fee
4. Click **New Item** → upload the zip
5. Fill in the store listing:
   - **Name:** Sketchfab Collection Filter
   - **Short description:** Filter your Sketchfab collections instantly by name. Also adds smart autocomplete to the Add to Collection popup.
   - **Category:** Productivity
   - **Screenshots:** Before/after of the collections page filter, and the popup autocomplete
   - **Privacy policy URL:** host `privacy-policy.html` on GitHub Pages or Google Sites and paste the URL
6. Submit for review (usually 1–3 business days)

---

## Privacy

This extension collects no data. See `privacy-policy.html` for full details.
