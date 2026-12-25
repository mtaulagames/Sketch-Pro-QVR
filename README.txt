# SketchPro – QVR Property Inspection and Valuation

## Files
- index.html, style.css, script.js: application source
- manifest.json, sw.js, icon-house.svg: installability and offline shell
- QVR FINAL.xlsx: the original supplied valuation workbook template (included unchanged)

## Simple measured sketching
1. Start or load a QVR code, then open Sketches and tap New building.
2. Enter one wall length in metres.
3. Choose its direction (right, down, left or up), then tap Add wall.
4. Repeat around the outside of the building, returning to the starting point. Example: 8 m right, 6 m down, 8 m left, 6 m up.
5. Tap Save building sketch. The enclosed area is calculated from the entered dimensions. A boundary that does not return to its starting point has no closed area.
6. Veranda sides can be added using the veranda drawing tool. Dotted open sides and solid closed sides are displayed separately; choose the appropriate 0.3, 0.5 or 0.9 factor.

## Drafts and exports
- Save as draft stores the complete current QVR inspection on this device.
- Export PDF report exports the current QVR record.
- Export all drafts to Excel creates one workbook for all saved QVR records, using the supplied workbook's two-sheet structure.
- Download all records creates a JSON backup for moving/restoring the complete local database.

## Publish / install
Keep all files in one folder and do not rename QVR FINAL.xlsx. Publish the folder contents to GitHub Pages or another HTTPS host, then open the site in Chrome on Android and choose Install app / Add to Home screen. Excel/PDF libraries load from CDNs and need an internet connection for export.

## Important
Drafts are stored in the browser on the device and do not automatically sync between phones. Verify dimensions and calculated areas before using them in a professional valuation.
