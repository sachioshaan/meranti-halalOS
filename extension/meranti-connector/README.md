# MERANTI Connector PoC — Chrome extension (Manifest V3)

**Mock portal only. Synthetic data only. Not a production connector.**

This extension fills the fictional **MOCK MYeHALAL — SIMULATED TRAINING ENVIRONMENT** form (`/mock-portal/`)
from a transfer package that a Halal Executive approved in MERANTI. It cannot run on any other site.

## Install (developer mode)
1. Run the demo locally: `node tests/serve.mjs 8096` (from the repository root).
2. Open `chrome://extensions`, switch on **Developer mode**, click **Load unpacked**, choose `extension/meranti-connector/`.
3. Open `http://localhost:8096/mock-portal/` (form v1; `?form=v2` for the other version).

## Use
1. In MERANTI (`http://localhost:8096/`): AI Assistant → MERANTI Assistant → **Open Browser Connector Demo**, select an application in
   “Approved for filing”, prepare the mapping, confirm the transfer, then **Download transfer package**.
2. Click the extension icon to open the side panel, choose the downloaded package, choose the mock portal tab, **Read the form and preview**.
3. Tick the fields, tick the confirmation, **Fill selected fields**. The panel re-reads the form and shows verified / failed / skipped.
4. On the mock form's Review page, use **Save draft** (local only). MERANTI Sync can then compare the saved values.

## Security boundaries
- `host_permissions`: only `http://localhost/mock-portal/*` and `http://127.0.0.1/mock-portal/*` (any port). No all-sites access, no government domain.
  A hosted Preview origin is **not** included: add its exact `/mock-portal/*` pattern only after it is approved.
- Permissions: `sidePanel` only. No `cookies`, `storage`, `tabs`, `scripting`, `webRequest`. No remote code: every script is packaged.
- Messages: the service worker accepts only messages from this extension's side panel, checks the target tab URL, the message type and the
  package (format, version 1, `simulated: true`, form version, field and column allowlists, size limits, MERANTI approval).
  The content script accepts only messages from this extension.
- Only fields listed in the package's MERANTI approval can be selected; existing different values need an explicit overwrite tick.
- The extension never reads MERANTI's localStorage or any page other than the mock portal, keeps no data, and never submits anything.

`adapter.js` and `fieldmaps.js` are byte-identical copies of `public/connector/` (checked by `tests/extension.e2e.mjs`).
