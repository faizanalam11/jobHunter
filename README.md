# Prefill

Chrome extension that fills application forms from a profile stored in the browser. Use it for jobs, internships, fellowships, grants, program and college applications, and similar forms. It never submits the form.

## Install Prefill

Install **Prefill** from the Chrome Web Store:

[https://chromewebstore.google.com/detail/olaaeanoakclfjgeoccjlpcpigihbipk](https://chromewebstore.google.com/detail/olaaeanoakclfjgeoccjlpcpigihbipk)

## Install from source (for development)

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select this repository folder (the one that contains `manifest.json`).

## Try the sample form

1. Click the Prefill icon.
2. Click **Load sample**, then **Save**. The sample profile is fake (`Alex Example`, `alex.example@example.com`).
3. Click **Sample**.
4. Click the Prefill icon again, then **Fill**.
5. Check the filled fields. Answer any extra questions, then save. Those answers are reused next time.
6. Submit only if you choose to. The extension does not click **Submit**.

The profile lives in `chrome.storage.local`. There is no account and no server.

## What this version fills

- Contact fields such as name, email, phone, and address
- Portfolio, LinkedIn, GitHub, and website links
- Experience and education in newest-first order, including aliases such as role/position/title, description/summary/responsibilities, and school/university/college
- Extra answers you saved from earlier forms

## What this version does not fill

- File uploads such as a resume
- Fields with no recognizable label or name
- Anything after fill: it never submits, logs in, or sends data to a server
