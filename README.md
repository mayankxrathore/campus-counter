# Campus Counter

Built by **Mayank Rathore**.

A small billing and inventory app for a campus stationery shop. It runs entirely in the browser with HTML, CSS, JavaScript and IndexedDB. Six sample products let you try a sale immediately.

## Run on Windows

Extract the project, open its folder in VS Code and run this command in the terminal:

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Visit http://localhost:8000. If your Python launcher is named python, use python in place of py.

## Try a sale

1. Add a practical notebook and two blue gel pens. The bill should total ₹85.
2. Select **Complete sale**. The app saves a numbered receipt, reduces stock and opens the printable receipt.
3. Open **Stock**. The sample notebook now has 17 units and the pen has 30. Edit a quantity to 5 to see the low-stock alert, or add a new item.
4. Refresh and open **Receipts** to see the saved sale. Changing a product price later keeps earlier receipt prices intact.

## How it works

- `index.html` and `style.css` define the counter, stock room, receipt view and print layout.
- `app.js` handles the interface and IndexedDB transactions. Checkout reads current stock, checks the cart and saves the sale with the inventory update.
- `domain.js` calculates bills in integer paise. Each receipt stores a snapshot of the item names, quantities and prices.
- `node --test billing.test.js` runs the billing checks with Node.js 18 or newer.

The app saves data in this browser for this site address. The cart lasts for the current page session. Clearing site data removes saved inventory and receipts. A published demo gives each visitor their own sample shop.

## Publish on GitHub

Create an empty repository named `campus-counter`. Upload the extracted files with `index.html` and `README.md` in the repository root, then commit. For a live demo, open **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, and save.
