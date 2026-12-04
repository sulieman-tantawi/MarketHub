# Full Project Preview

This development-only route uses the actual frontend screens imported from the team's feature branches, with an in-browser fixture transport. It never forwards requests to a database, server or external API. Checkout, order history, fulfillment and the cart support simulated interactions. Product, inventory, analytics, monitoring and admin data are samples. Team management writes are disabled in this preview.

## Start locally

From the preview worktree:

```powershell
Set-Location 'C:\Users\Home Pc\MarketHub-Full-Project-Preview\frontend'
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5188 --strictPort
```

Open [http://127.0.0.1:5188/preview/](http://127.0.0.1:5188/preview/). Navigation lets you inspect every screen directly. To try login, use `customer@preview.invalid`, `merchant@preview.invalid` or `admin@preview.invalid` with password `market-demo`. Use the prefilled card buttons on the checkout page. The fixture store is 1 and fixture product IDs include 101 and 102. Reloading resets the fixtures.

Sources include Bana's Auth and Cart screens, Sulieman's Product Management, Inventory, Analytics and Monitoring screens, and the improved checkout/payment and order screens. Theme source is `feature/shared-theme` at `40b5779`. The storefront branch matched the starter tree; storefront views, product details, search, filters, and store access management have no preview implementation.

The preview and its transport are excluded from production builds. The normal app entry still uses its existing authentication and API interfaces.
