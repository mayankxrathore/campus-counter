# Campus Counter

A mobile-friendly billing and inventory app for a campus stationery shop. Add products to a bill, track stock, and print receipts, all from your browser.

**[Try the live demo →](https://mayankxrathore.github.io/campus-counter/)** · Built by **Mayank Rathore**

## What you can do

- **Counter:** Search the shelf, adjust quantities, and see the total update in rupees. Buttons respond to taps, and the total animates when it changes. The app respects your device’s reduced-motion setting.
- **Stock:** Add products, edit prices and quantities, and spot low-stock and sold-out items.
- **Receipts:** Complete a sale to update stock and save a numbered receipt. Open or print a past receipt from the **Receipts** tab.

## Try a sample sale

1. Add **1 Practical notebook** and **2 Blue gel pens**. The total is **₹85.00**.
2. Select **Complete sale**. The app saves the receipt and updates stock.
3. On a fresh demo, **Stock** will now show **17 notebooks** and **30 pens**. Open **Receipts** to see or print the bill.

## Run locally

Open the project folder in VS Code and run:

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Then open [http://localhost:8000](http://localhost:8000). Use `python` instead of `py` if needed. No build step or backend is required.

## How it works

Built with HTML, CSS, JavaScript, and IndexedDB. Inventory and receipts stay in the current browser, not in a shared database. Clearing site data removes those records. Prices are calculated in whole paise, and saved receipts retain the prices at the time of sale.

Run the billing tests with Node.js 18 or newer:

```sh
node --test billing.test.js
```
