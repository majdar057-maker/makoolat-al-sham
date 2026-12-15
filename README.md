# مأكولات الشام | Independent ordering prototype

Four HTTPS-ready responsive interfaces in `dist`: customer (`./`), delivery (`./delivery/`), cashier/sales (`./sales/`) and global admin (`./admin/`). `dist` is the actual static publishing root, all asset paths are relative for GitHub Pages.

The default preview is **not the restaurant's ordering service**. It uses synthetic stock, prices, driver names and delivery addresses. Open all four routes in the same browser profile to test the full transaction; a separate browser/device will not see these preview orders. Do not enter real information. The branch directory, small logo and the available dish photos come from the restaurant's publicly listed [site](https://makoolatsham.com/), not an authenticated BeeOrder catalogue. The user-provided screenshots were design references only and none of their personal information is in the site.

## Local validation

- `npm run check` checks the preview logic.
- `supabase/ISOLATED-PROJECT.md` describes provisioning a new independent Supabase project and testing branch roles and assignments.
- `dist/cloud.js` starts with **blank** credentials. It must not be pointed at the existing XO project, even in development. It contains no production tokens.
- The prototype has in-site order events; operating-system push, SMS verification and payment integration are not enabled.

## GitHub Pages release

Create a new repository (never Xo or a different existing site). Give the approved installation write access, push this source, and publish `dist` via a static Pages workflow. Do not commit any server key. Test all four links after release, and retain the demo banner until real prices, permission and cross-device role tests are approved.
