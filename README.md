# Cl3v3G1rl

**Cl3v3G1rl** (pronounced *Clever Girl*) is a lightweight automation & audit toolkit for finding XSS Injection points.  
It replays raw requests (Burp-style), fuzzes parameters one-by-one with payload lists, simulates front-end submissions (Playwright), and checks the DOM for injected canaries.

>  Use only on systems you are authorized to test (scope of a bug-bounty, lab, or your own infrastructure).

---

## Table of contents

- [Quick install](#quick-install)
- [What it does](#what-it-does)
- [CLI usage & examples](#cli-usage--examples)
  - [Request replay mode (`-r`)](#request-replay-mode--r)
  - [Checker mode (`--checker`, `-u`, `--urls`)](#checker-mode---checker--u--urls)
- [Headers & cookies files format](#headers--cookies-files-format)
- [PHP results viewer](#php-results-viewer)
- [`convert.php` â€” Burp XML â†’ requests](#convertphp--burp-xml--requests)
- [Typical workflow](#typical-workflow)
- [Troubleshooting & tips](#troubleshooting--tips)
- [Development notes](#development-notes)
- [Security & responsible use](#security--responsible-use)
- [License](#license)

---

## Quick install

**Requirements**

- Node.js 18+ (or a recent LTS)
- npm or yarn
- Playwright (Chromium) â€” used to simulate real browser behavior
- PHP (optional, for the small UI viewer)

**Install**

```bash
git clone <your-repo-url> Cl3v3G1rl
cd Cl3v3G1rl

npm install
# install Playwright browsers (Chromium)
npx playwright install --with-deps
```

---

## What it does

- Parses raw HTTP requests (Burp-style) and builds mutated requests (one parameter at a time).
- Replays requests in a real browser context (Playwright) or simulates front-end submission by filling inputs and submitting forms.
- Optionally monkeypatches `fetch`/`XMLHttpRequest` as a fallback to force specific payloads.
- Runs a DOM checker (canary search) inside the page to detect HTML/script/style/attribute injections.
- Emits JSON results and optional screenshots. A simple PHP viewer can load and display findings.

---

## CLI usage & examples

Show help (colorful banner):

```bash
node main.js --help
```

### Request replay (single raw request)

Replay and fuzz a single Burp-style raw request file:

```bash
node main.js -r samples/request.raw -o OUT --screenshot --headless
```

- `-r, --req <file>`: Burp-style raw request file to parse & replay
- `-o, --outdir <dir>`: output directory for JSON + screenshots
- `--screenshot`: enable screenshots
- `--headless`: run browser headless

### Checker mode â€” single target URL

Run checker against a single URL (fills inputs, triggers handlers, checks DOM):

```bash
node main.js --checker -u https://target.example.com --headers conf/headers.txt --cookies conf/cookies.txt
```

- `--checker`: enable checker mode
- `-u, --target_url_custom <url>`: single target URL
- `--headers <file>`: optional headers file
- `--cookies <file>`: optional cookies file

### Checker mode â€” list of URLs

Provide a text file with one URL per line:

```bash
node main.js --checker --urls targets/urls.txt --headers conf/headers.txt
```

`targets/urls.txt` example:

```
https://app.local/test1
https://api.example/test2
http://localhost:8080/page
```

### Other useful flags

- `-t, --time <ms>`: delay between requests (milliseconds)  
- `-p, --proxy <url>`: route traffic via proxy (eg. `http://127.0.0.1:8080`)  
- `--devtools <true|false>`: open DevTools for debugging  
- `--help, -h`: show help

---

## Headers & cookies files format

**Headers file** (supported formats)

- Plain text lines:
  ```
  User-Agent: Mozilla/5.0 (...)
  Accept: */*
  ```
- Or JSON:
  ```json
  { "User-Agent": "CleverGirl/1.0", "Accept": "*/*" }
  ```

**Cookies file** (supported formats)

- Single-line cookie header:
  ```
  a=1; b=2
  ```
- Or multiple lines:
  ```
  a=1
  b=2
  ```
- Or JSON:
  ```json
  { "a": "1", "b": "2" }
  ```

If headers/cookies files are not provided, the tool uses harmless defaults to avoid breaking flow:
- Default header: `X-CleverGirl: 1`
- Default cookie: `clevergirl=orkelin`

The tool exposes:
- `ORIGINAL_HEADERS` (object)
- `COOKIES_OBJ` (object of nameâ†’value)
- `COOKIES_ARRAY` (array ready for Playwright `context.addCookies()`)

---

## PHP results viewer

A small PHP page (`server.php` or `index.php`) reads output JSON files (results) and displays a table of findings.

**Start the PHP built-in server**:

```bash
# serve server.php at 127.0.0.1:8000
php -S 127.0.0.1:8000 server.php
```

**Provide results directory to the viewer**

`php -S` can't pass CLI args to the script. Use either:

1. Query string:
   ```
   http://127.0.0.1:8000/server.php?path=/absolute/path/to/results
   ```
2. Environment variable:
   ```bash
   JSON_PATH=/absolute/path/to/results php -S 127.0.0.1:8000 server.php
   ```

The viewer shows one line per detected injection with: type, parameter, payload, element/tag, URL, and a popup to view/copy the raw request.

---

## `convert.php` â€” Burp XML â†’ request files

If you exported requests from Burp into an XML file, `convert.php` helps extract per-request raw files or a JSON bundle consumable by Cl3v3G1rl.

**Example**:

```bash
php convert.php burp-export.xml ./burp_requests
```

What `convert.php` does:
- parses the Burp XML,
- extracts raw HTTP requests and metadata,
- writes per-request files (e.g. `req-0001.raw`) or a JSON file for batch processing.

After conversion you can feed the generated files to the tool:

```bash
for f in ./burp_requests/*.raw; do
  node main.js -r "$f" -o results
done
```

---

## Typical workflow

1. Capture traffic with Burp or save raw requests.
2. (Optional) Convert Burp XML:
   ```bash
   php convert.php burp-export.xml ./burp_requests
   ```
3. Single request replay:
   ```bash
   node main.js -r samples/request.raw -o results
   ```
4. Batch processing (converted requests):
   ```bash
   for f in ./burp_requests/*.raw; do
     node main.js -r "$f" -o results
   done
   ```
5. Or run the checker against a list of URLs:
   ```bash
   node main.js --checker --urls targets/urls.txt --headers conf/headers.txt
   ```
6. Launch the PHP viewer:
   ```bash
   JSON_PATH=$(pwd)/results php -S 127.0.0.1:8000 server.php
   # open http://127.0.0.1:8000/?path=... in your browser
   ```

---

## Troubleshooting & tips

- **ERR_CERT_AUTHORITY_INVALID**  
  - `buildFullUrlFromParsed()` may reconstruct the URL using `https`. If you hit TLS errors in Playwright:
    - use `ignoreHTTPSErrors: true` for dev; or
    - add a trusted local cert (mkcert) or import your proxy CA into the system cert store.
    - use --nossl
- **Playwright logs from page.evaluate**  
  - `console.log()` inside `page.evaluate()` runs in the browser. To see those messages in Node:
    ```js
    page.on('console', msg => console.log('[PAGE]', msg.type(), msg.text()));
    ```
- **React controlled inputs**  
  - Setting `el.value = 'x'` may not update React state. Use `page.type()` (simulate typing), or set `.value` then dispatch proper `InputEvent`.
- **CORS**  
  - `fetch()` in the page obeys CORS. `page.request.fetch()` bypasses CORS checks but won't run client JS handlers.
- **Headers filtering**  
  - The tool filters some browser-managed headers (e.g. `User-Agent`, `Te`). If you need a header tested, include it explicitly in your headers file.

---

## Development notes

- Entry point: `main.js` (CLI)
- Helper modules:
  - `BuildRequestCleverGirl.js` â€” parsing & building requests
  - `CheckDomCleverGirl.js` â€” DOM analysis logic
  - `AttacksCleverGirl.js` â€” payload lists
  - `convert.php` â€” Burp XML converter
  - `server.php` â€” results viewer
- Tests: create fixtures for common frontends (static HTML, jQuery, React, Vue) and write Playwright tests for end-to-end flows.

---

## Security & responsible use

- Only test targets you are authorized to test.
- Be careful with rate limits and DoS risk.
- Do not store sensitive credentials in plain files.
- Follow the disclosure policy of each program when reporting issues.

---

## License

MIT (or choose your preferred license). Add a `LICENSE` file if needed.

---

If you want, I can:
- create the `README.md` file in your repo branch for you,
- add a small `examples/` folder with sample inputs,
- provide a `Makefile` with common commands (convert, run single, run batch, start viewer).
