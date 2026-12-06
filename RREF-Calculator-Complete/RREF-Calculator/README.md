# RREF Calculator - Flower Shop Edition

## 1. Add your image files

Copy your original image assets into `static/images/` using these exact filenames:

- `background.jpg`
- `background2.1.jpg`
- `background3.jpg`
- `background4.jpg`
- `scis1.jpg`
- `bike4.1.png`

The HTML and CSS/JS preserve the supplied flower-shop design. The uploaded files did not include the image assets themselves, so add them from your original project.

## 2. Open in VS Code

Open this `RREF-Calculator` folder in VS Code.

## 3. Create and activate a virtual environment (recommended)

Windows PowerShell:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\Activate.ps1
```

## 4. Install packages

```powershell
py -m pip install -r requirements.txt
```

## 5. Run locally

```powershell
py app.py
```

Open `http://127.0.0.1:5000` in your browser.

Do not open `index.html` directly; Flask must serve the page so the API endpoint works.

## 6. Deploy to Render

Push this folder to a GitHub repository, then create a new **Web Service** in Render and connect that repository. Render can use the included `render.yaml` settings.

## Input format

Enter whole numbers, decimals, or fractions such as `1/2` and `-3/4`. Matrix dimensions are limited to 1 through 6 rows and columns.
