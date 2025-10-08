/*
Author : VinceMatsui (Ork3l1n)
https://fr.linkedin.com/in/vincent-fourcade-341535197
*/
const fs = require('fs');
const { chromium } = require('playwright');
const CheckDomCleverGirl = require('./class/CheckDomCleverGirl.js');
const BuildRequestCleverGirl = require('./class/BuildRequestCleverGirl.js');
const AttacksCleverGirl = require('./class/AttacksCleverGirl.js');
// const AddScriptCleverGirl = require('./class/AddScriptCleverGirl.js');//code mort on verra
const UserinterfaceCleverGirl = require('./class/UserinterfaceCleverGirl.js');
AttacksCleverGirl.init();
const domChecker = new CheckDomCleverGirl();
var   screenshot_enabled = false;// argu
var   PROXY = false;
var   HEADLESS = false;
var   DEVTOOLS = true;
var   TIME  = 1000;
var   url_target_custom   = null;
var   checker = false;
var   headersFile = null;
var   cookiesFile = null;
var   nossl       = false;
var   fallbackurl = "http://example.fr"
var   all         = false;
function getRandomInt(max) {
  return Math.floor(Math.random() * max);
}
const help    = `Usage: node main.js [options]

Modes:
  -r, --req <file>            Load a raw HTTP request file (Burp-style) for replay
  --checker                   Run in "checker" mode against target URLs
  --show_payloads             Show payloads value (can be past in Burp list)
    --urls <file>             File containing target URLs (one per line)
    -u, --target_url_custom <url>   Single target URL (for checker or url to check with "burp request")
    --headers <file>          Optional headers file (key: value per line)
    --cookies <file>          Optional cookies file (name=value per line)

Options:
  -o, --outdir <dir>          Output directory (default: OUT)
  -t, --time <ms>             Delay between requests (milliseconds)
  -p, --proxy <url>           Proxy URL (http://host:port)
  -a, --all                   All param will be tested (-a/--all true)
  --screenshot                Enable screenshots (default: off)
  --headless                  Run browser in headless mode (default: off)
  --devtools <true|false>     Open DevTools with the browser (default: false)
  -h, --help                  Show this help message
  --nossl                     Force to HTTP
  --fallbackurl               page for sending POST requests when the target does not accept GET (risk of failure via CORS)(default http://example.fr)

Examples:
  node main.js -r request.txt -o results
  node main.js --checker --urls urls.txt --headers headers.txt --cookies cookies.txt
  node main.js --checker -u https://target.com -p http://127.0.0.1:8080 --headless
  node main.js --checker -u https://target.com -p http://127.0.0.1:8080 -u https://example.fr

Notes:
  • In request mode (-r), the tool replays and modifies HTTP requests.
  • In checker mode, it enumerates and tests URLs with optional headers/cookies.
  • Interactive param selection lets you choose which parameters to fuzz.
  • Default fake headers/cookies are used if no files are provided.
`;
const banner2 = `
⠀⠀⠀⠀⣠⣶⣶⠶⠖⠒⠒⠦⣄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⢠⠞⠁⠙⠏⢀⣀⣠⣤⣤⢬⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⡰⠃⠀⠐⠒⠉⠉⠉⠉⠉⠉⣩⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣀⣀⡀⠀⠀⠀⠀⠀⠀⠀
⢀⠃⠀⠀⠀⠀⠀⠀⣀⣀⠤⠚⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡤⠒⣉⠥⠄⠀⠩⠽⢶⣤⣀⠀⠀⠀
⢸⠀⠀⠀⠀⣼⠛⠉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡴⢋⡴⠋⠀⠀⠀⠀⠀⠀⠀⠈⠙⠳⢦⡀
⠘⠀⠀⠀⠀⢿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⠊⢠⠞⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⡇⠀⠀⠀⠀⠑⢤⣀⣀⣀⣠⠤⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡴⠁⢠⡏⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⢿⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉⠂⠤⣀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⠤⠒⠁⠀⣰⠏⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠘⣷⠀⠀⠀⠀⠀⠀⠠⣀⠀⠀⠀⠀⠀⠀⠈⠉⠒⠒⠒⠒⠒⠂⠉⠁⠀⠀⠀⢀⡴⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠹⣆⠀⠀⣄⠀⠀⠀⠈⠑⢄⠀⠀⠀⡴⠀⠀⠀⢄⠀⠀⠀⠀⠀⠀⠀⢀⡴⠋⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠙⢦⡀⠈⠑⠢⢤⡤⠄⠀⢱⠀⢰⠁⠀⠀⠀⠈⢆⠀⠀⣀⡠⠔⠚⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⢰⠏⢹⣶⠒⣋⡥⣤⡄⠊⠁⠀⢸⡆⠀⠀⠀⠀⣸⠶⠋⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⢿⣿⣿⣿⡀⠘⣿⣶⡷⢤⢄⣀⠀⡇⠀⠀⠀⠀⢼⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠙⠻⠿⢧⠱⣤⡼⣧⡞⠀⢾⡉⠻⢦⡀⠀⠀⠈⠓⠲⢄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠈⠒⠛⢿⡁⠀⠀⠠⡇⠀⠀⠙⣄⠀⠀⠀⠀⠈⢣⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠙⠢⣄⠀⠑⢄⠀⠀⠈⠓⠤⢄⣀⣀⡀⢣⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣼⠃⢀⠼⠀⠀⠀⠀⠀⠀⠀⠀⠹⡀⢣⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣀⡤⢋⣍⣴⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡇⠀⢣⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⢰⣟⢻⠋⢿⠭⠋⡾⠋⠀⠀⠀⠀⠀⠀⠀⠀⠀⢴⣿⣰⠀⡎⠣⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠈⣉⡙⠒⢚⣒⠚⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠙⣿⡧⠻⠤⠿⡷⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀

CleverGirl - the raptor is smart and sharp my lord !
`;
const banner = `
....................................................................................................
..................................*+--==-=***+*=:...................................................
...............................%=-=----======++++****...............................................
............................#===--=-===========++++++*#.............................................
.........................++----====+*%#**=++++=++++++*+#............................................
.......................*-----===+*@**+*.*+***+=+===+++++*-..........................................
....................==----======@@+.:=*..#*+++**#=+++++++#..........................................
..................+=-=--=======**+@@=-*.:*+++*+***+=++++++=.........................................
.................%-=--=======+*#:=--:-+-#=++++=:***++=++++%.........................................
................----+====+-+****#**+==+=++==+==-**++=+==++*.........................................
................@--+==========+=+++++++========+-#++*++++++.........................................
................*-=============================+:-++*=++++*.........................................
................+-==========================--+=++***=++++%.........................................
................*======================----*#+===***+*=++++.........................................
................%================-----=*#+=+===-+++*++=++*:.........................................
...................%+++==-==#+:.....+%===-======+-*+*-+++#..........................................
.....................=-...............%=--=====+=*++#-+++#..........................................
......................................=+--===+-=+-#*=++++*..........................................
......................................:*=-=====+=*+*=*++++..........................................
......................................=+--====+=+-***-=++=..........................................
......................................@=-========***-+=+++..........................................
.....................................:+--=====+-*+++#=+++*%.........................................
...................................*+*=--======-+++++*=++++@........................................
...................................=+=---======+++=**+=++++*:.......................................
..................................:+*--=*==+===+==+-++=*=+++*.......................................
.................................=-===+++-**+=+-++++#**+-+=+#:......................................
.................................=*==*##=+==+*+=#+=+=+++**+-+@......................................
..................................#==+-:*=*#=--#=+=#------%+++%-....................................
.................................:====+==========#-=-====-=+#=++%...................................
..................................*==-==========*============#+++@..................................
...............................#-=*-============*-============+*++%.................................
..............................*-===+-=-========*-=============+==+*@................................
..............................*======---=======%-=============+=+*++%...............................
..............................*-===*-=--=======+=============+==+=++*+..............................
..............................*-===#==--======================+-*+*+++%:..............@=............
..............................:=-==+=----======--==============++**=+===*#..........*=+.............
...............................*-===*==---=====+-=============++-***=+++====%#=-+%#--==.............
................................%-==+=----=====@-============++++-*+++**=+==-====-+=++..............
.................................*-=+*+---=====+-=-=========++%=+++==**+*+*==+**==+*-...............
..................:+............+#%==++#==-=====#-==========++#===++==-+==+====+++@.................
.................+====..-#@#--=*==*++=++**%==+%+-=+=========++**++=======+=+===+#=..................
................#%#+==--=====**#+=+===------================++*#+++++++=+++++*%-....................
................+=*%%=++**#%%%%=#===++++++++++++++++++++++++++%##%%%%@@@@@%#=.::....................
..............:.:.-:::.::-:===+*+#***+++-#*+***#===+=+*+#+**+==+:+*++++-:-:..-......................
......................:..:.:.::.:-:::-::----=--:-=::-----:-:=-:--:---...............................
        .-~   \`-.
       /  .-~~-.  \\
       /  /      \\  \\
      /| |        | |
     / | |  RIP   | |
    /  | |  MULDO | |
   (___| |________|_|
     CleverGirl - the raptor that knows tactics
`;
var randomInt = getRandomInt(9);
if(randomInt > 4){
  console.log(banner);
}
else{
  console.log(banner2);
}
////// PARSING FICHIER
// ----------------- Parsing de la requête Burp / initialisation des constantes -----------------
const path = require('path');
const { type } = require('os');
/* 
Liste des  options à faire 
- donner une url cible puor chercher les canary => OKay
- donner la liste des paramètres (on injecte dans tous ou pas ) => oKAY
- check sans rejeu de requête sur une liste d'url => Okay
*/
const argv = require('minimist')(process.argv.slice(2), { string: [
  'r',
  'o',
  'screenshot', 
  't',
  'p', 
  'headless', 
  'devtools', 
  'u', 
  'checker', 
  'urls', 
  'help', 
  'headers', 
  'cookies',
  'nossl',
  'fallbackurl',
  'show_payloads',
  'a'

], 
  alias: { 
    r: 'req', 
    o: 'outdir', 
    screenshot:'screenshot', 
    t:'time',
    p:'proxy',
    headless:'headless',
    devtools:'devtools',
    u:'target_url_custom',
    checker:'checker',
    urls:'urls',
    help:'help',
    headers:'headers',
    cookies:'cookies',
    nossl:'nossl',
    fallbackurl:'fallbackurl',
    show_payloads:'show_payloads',
    a:'all'
  } });


if(argv.a){
    all = true;
  }
if(argv.show_payloads){
  AttacksCleverGirl.payloadsXSS.forEach((payloadXSS)=>{
    console.log(payloadXSS[1]);
  });
  process.exit();
} 
if(argv.help){
  console.log(help);
  process.exit();
}
if(argv.nossl){
  nossl = true;
}
if(argv.checker){
  if(!argv.u && !argv.urls){
    console.error('Usage: node main.js --checker  true -urls urls.txt/-u http://example.fr [--headers headers.txt, --cookies cookies.txt]');
    process.exit(1);
  }else{
    checker = true;
  }
}
if(argv.headers){
  headersFile = argv.headers[0];
}
if(argv.cookies){
  cookiesFile = argv.cookies[0]
}
// fichier req en argument -r req.txt
const REQ_FILE = argv.r;  
if(argv.t){
  TIME = parseInt(argv.t);// check ici si int 
}
if(argv.u){
    try{
      url_target_custom = new URL(argv.u);
    }
    catch(e){
      console.error("Erro with url custom"+ e.message);
    }
}
if(argv.headless){
  HEADLESS = true;
}
if(argv.devtools){
  DEVTOOLS = argv.devtools;
}
if(argv.p){
  PROXY = argv.p // TODO verification url correct ici 
}
if(argv.fallbackurl){
  fallbackurl = argv.fallbackurl[0];
}
if(argv.screenshot){
  screenshot_enabled = true;
}

if (!REQ_FILE && checker === false) {
  console.error('Usage: node main.js -r req.txt || -checker true -urls urls.txt/-u url  [-o outdir, --screenshot true, -t time, --headless true, --devtools true/false, --checker true]');
  process.exit(1);
}
// OUT_DIR par défaut ou passé en -o // il faudra réécrire les conditions précédentes sosu cette forme plus légère
const OUT_DIR = argv.o || 'OUT';
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

if (!fs.existsSync(REQ_FILE) &&  checker === false) {
  console.error('Fichier req introuvable:', REQ_FILE);
  process.exit(2);
}

/**
 * Fallback parser local minimal (si BuildRequestCleverGirl.parseRawRequest non dispo).
 * Retourne { method, path, headers: {K:V,...}, body }
 */
// ###############################################PARSING FICHIER RAWREQ
var METHOD           = "";
var ORIGINAL_HEADERS = null;
var COOKIES_OBJ      = null;
var TARGET_URL       = null;
var  cookieRaw       = null;
var cookies          = [];  
var rawReq           = null;
var scheme           = '';
var hostHeader       = null;
var urls_checker     = [];

// read raw
if(checker === false){
  rawReq = fs.readFileSync(REQ_FILE, 'utf8');
  let parsed = null;
  if (BuildRequestCleverGirl && typeof BuildRequestCleverGirl.parseRawRequest === 'function') {
    try {
      parsed = BuildRequestCleverGirl.parseRawRequest(rawReq);
    } catch (e) {
      console.warn('BuildRequestCleverGirl.parseRawRequest a échoué, fallback au parser local:', e.message);
      parsed = BuildRequestCleverGirl.parseRawRequestFallback(rawReq);
    }
  } else {
    parsed = BuildRequestCleverGirl.parseRawRequestFallback(rawReq);
  }
  
  // Construire TARGET_URL à partir du Host + path (robuste)
  hostHeader = parsed.headers['Host'] || parsed.headers['host'];
  if (!hostHeader) {
    console.error('Host header absent dans la requête. Imposible de construire TARGET_URL.');
    process.exit(3);
  }

  scheme = 'https';
  if(hostHeader.includes('localhost') || hostHeader.includes('127.0.0.1') || nossl == true){
    scheme = 'http';
  }
  try {
    TARGET_URL = new URL(parsed.path, `${scheme}://${hostHeader}`).toString();
  } catch (e) {
    console.warn("Error with the urls construction "+e.message);
    TARGET_URL = `${scheme}://${hostHeader}${parsed.path}`;
  }

  // Méthode HTTP
  METHOD = parsed.method || 'GET';
  // ORIGINAL_HEADERS (tel que parsé)
  ORIGINAL_HEADERS = parsed.headers || {};
  // COOKIES_OBJ : clé->valeur extraites de l'en-tête Cookie (si présente)
  COOKIES_OBJ = {};
  cookieRaw = parsed.headers['Cookie'] || parsed.headers['cookie'] || '';
  if (cookieRaw && cookieRaw.length) {
    cookieRaw.split(/;\s*/).forEach(pair => {
      const idx = pair.indexOf('=');
      if (idx === -1) return;
      const name = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      if (name) COOKIES_OBJ[name] = value;
    });
  }
  
  // COOKIES : format Playwright pour context.addCookies(...)
  try {
    const urlDomain = (new URL(TARGET_URL)).hostname;
    for (const [k, v] of Object.entries(COOKIES_OBJ)) {
      cookies.push({ name: k, value: v, domain: urlDomain, path: '/' });
    }
  } catch (e) {
    console.warn("URL malformée"+ e.message);
    // si URL malformée, on laisse cookies vide
  }  
}
else{
  //############### CHECKER ICI
  METHOD = 'GET';
  if(url_target_custom){
    urls_checker.push(url_target_custom);
  }
  else{
    try{
      const URLS_FILE = path.join(__dirname, argv.urls[0]);
      const rawData = fs.readFileSync(URLS_FILE, 'utf8');
      const lines = rawData.split(/\r?\n/);
      var urls_checker = [];
    
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue; // ignorer lignes vides
        try {
          // Si c'est une URL valide, on push
          new URL(trimmed);
          urls_checker.push(trimmed);
        } catch (e) {
          console.warn(`Ligne ignorée (pas une URL valide) : ${trimmed}`);
        }
      }
    }
    catch(e){
      console.error("Error during reading urls file"+e.message);
    }
  }
  // headers
  if (headersFile && fs.existsSync(headersFile)) {
    try {
      const raw = fs.readFileSync(headersFile, 'utf8');
      // try JSON
      const parsed = BuildRequestCleverGirl.tryParseJSONMaybe(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        // normalize keys -> use as-is
        ORIGINAL_HEADERS = { ...parsed };
      } else {
        // parse text lines
        ORIGINAL_HEADERS = BuildRequestCleverGirl.parseHeadersText(raw);
      }
    } catch (e) {
      console.warn('Impossible de lire headers file, fallback:', e.message);
      ORIGINAL_HEADERS = {};
    }
  } else {
    // fallback header neutre pour éviter crash plus tard
    ORIGINAL_HEADERS = { 'X-CleverGirl': '1', 'Accept': '*/*' };
  }
  // 2) cookies
  if (cookiesFile && fs.existsSync(cookiesFile)) {
    try {
      const raw = fs.readFileSync(cookiesFile, 'utf8');
      COOKIES_OBJ = BuildRequestCleverGirl.parseCookiesText(raw);
    } catch (e) {
      console.warn('Impossible de lire cookies file, fallback:', e.message);
      COOKIES_OBJ = {};
    }
  } else {
    // fallback cookie
    COOKIES_OBJ = { 'clevergirl': 'orkelin' };
  }

  // 3) if ORIGINAL_HEADERS does not include Cookie, but we have COOKIES_OBJ, set Cookie header for requests
  if ((!ORIGINAL_HEADERS['Cookie'] && !ORIGINAL_HEADERS['cookie']) && Object.keys(COOKIES_OBJ).length > 0) {
    const cookieHeader = Object.entries(COOKIES_OBJ).map(([k,v]) => `${k}=${v}`).join('; ');
    ORIGINAL_HEADERS['Cookie'] = cookieHeader;
  }

  // 4) build COOKIES_ARRAY for Playwright (basic: domain guessed from target or left out)
  COOKIES_ARRAY = Object.entries(COOKIES_OBJ).map(([name, value]) => ({ name, value }));  
}



// expose les variables/constantes pour le reste du script
console.log('Parsed request ->', METHOD, TARGET_URL);
console.log('Headers keys:', Object.keys(ORIGINAL_HEADERS));
console.log('Cookies found:', Object.keys(COOKIES_OBJ).length);
console.log('OUT_DIR =', OUT_DIR);
////////////////////////// ###############################PARSING FICHIER

// Configuration générée
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR);

const targetText = 'orkelin';

(async () => {
  var browser = null;
  if(PROXY !== false){
    browser = await chromium.launch({ headless: HEADLESS, devtools: DEVTOOLS,  proxy: {
      server: PROXY,
    } });
  }else{
    browser = await chromium.launch({ headless: HEADLESS, devtools: DEVTOOLS});
  }

  const context = await browser.newContext({ignoreHTTPSErrors:true});
  // await AddScriptCleverGirl.injectHandlerScript(context);// code mort on garde pour l'instant
  if (cookies.length) await context.addCookies(cookies);
  const page = await context.newPage();
  
  // set basic headers (filtering out Host/Content-Length which are hop-by-hop)
  
  const headersUnfiltered = Object.assign({}, ORIGINAL_HEADERS || {});
  const headers = BuildRequestCleverGirl.filterHeadersWhitelist(headersUnfiltered);

  try { await page.setExtraHTTPHeaders(headers); } catch(e) {
    console.log("Erreur dans extratHTTPHeaders")
    console.log(e);
    exit();
  }
  let result = { url: TARGET_URL, method: METHOD, detected: false, details: null, points_of_injection:[], rawReq:rawReq };
  if(checker === true){
    try{
      // on va boucler ici sur le tableaux des urls à tester 
      for(const url_to_test of urls_checker){
        await page.goto(url_to_test.toString(), { waitUntil: 'networkidle',  waitUntil: 'domcontentloaded' }); // 'networkidle' attend que le réseau soit calme
        await page.waitForTimeout(TIME);
        const res = await domChecker.check(page, targetText, "from checker unable to determinate type (hardcoded)", "from checker unable to determinate param");
        await page.waitForTimeout(TIME);
        if(res !== null){
          result.points_of_injection.push(res);
          result.detected = true;
          if (result.detected && screenshot_enabled === true) {
            if (!fs.existsSync(OUT_DIR + '/screenshots')) fs.mkdirSync(OUT_DIR + '/screenshots', { recursive: true });
            const shot = OUT_DIR + '/screenshots/detected_' + Date.now() + '.png';
            await page.screenshot({ path: shot, fullPage: true });
            result.screenshot = shot;
          }
        }
      }
    }
    catch(e){
      console.error(e.message);
    }
  }
  else{
    try {
      if (METHOD === 'GET') {
        // Ici on procède aux boucles de tests des variable
        const url = new URL(TARGET_URL);
        const urlsTotests = [];
        // Récupérer les noms de variables GET
        const paramEntries = Array.from(url.searchParams.entries());
        // ici avant la boucle virer du tableau les paramètres qu'on ne veut pas. On propsoe la liste des params et on garde que ceux qui ont été accepté.
        if(all === true){
          var chosen = paramEntries;
        }
        else{
          var chosen = await UserinterfaceCleverGirl.promptChooseParams(paramEntries);
        }
        chosen.forEach((paramNames)=>{
            paramName           = paramNames[0];
            paramValueToReplace = paramNames[1];
  
            AttacksCleverGirl.payloadsXSS.forEach((payloadXSS)=>{
              let typeInjection  = payloadXSS[0];
              let valueInjection = payloadXSS[1];
              const u = new URL(TARGET_URL);
              u.searchParams.set(paramName, valueInjection);
              urlsTotests.push({
                url: u.toString(),
                paramName: paramName,
                originalValue: paramValueToReplace,
                payload: valueInjection,
                typeInjection: typeInjection
              });
            })
          }
        );
        if (urlsTotests.length === 0) {
          console.warn("Pas de paramètre GET à tester");
        }
        else{
          for (const t of urlsTotests) {
            try {
              // console.log(`Test -> param=${t.param} payload=${t.payload} payloadType=${t.payloadType}`);
              await page.goto(t.url, { waitUntil: 'networkidle', waitUntil: 'domcontentloaded' }); // 'networkidle' attend que le réseau soit calme
              await page.waitForTimeout(TIME);
              const res = await domChecker.check(page, targetText, t.typeInjection, t.paramName);
              await page.waitForTimeout(TIME);
              //###### CUSTOM URL CETTE PARTIE NECESSITE REFACTO
              if(url_target_custom !== null){
                await page.goto(url_target_custom.toString(), { waitUntil: 'networkidle', waitUntil: 'domcontentloaded' }); // 'networkidle' attend que le réseau soit calme
                await page.waitForTimeout(TIME);
                res = await domChecker.check(page, targetText, t.typeInjection, t.paramName);
                await page.waitForTimeout(TIME);
                await page.waitForTimeout(TIME);
                if(res2 !== null){
                  result.points_of_injection.push(res2);
                  if (screenshot_enabled === true) {
                    if (!fs.existsSync(OUT_DIR + '/screenshots')) fs.mkdirSync(OUT_DIR + '/screenshots', { recursive: true });
                    const shot = OUT_DIR + '/screenshots/detected_' + Date.now() + '.png';
                    await page.screenshot({ path: shot, fullPage: true });
                    result.screenshot = shot;
                  }
                }
              }
              if(res !== null){
                result.points_of_injection.push(res);
                result.detected = true;
                if (result.detected && screenshot_enabled === true) {
                  if (!fs.existsSync(OUT_DIR + '/screenshots')) fs.mkdirSync(OUT_DIR + '/screenshots', { recursive: true });
                  const shot = OUT_DIR + '/screenshots/detected_' + Date.now() + '.png';
                  await page.screenshot({ path: shot, fullPage: true });
                  result.screenshot = shot;
                }
              }
            } catch (err) {
              console.error('Erreur lors du test', t, err && err.message ? err.message : err);
            }
          }
        }
      //  ##########POST METHOD##############
      } else {
        // console.log(rawReq);
        const typePost = BuildRequestCleverGirl.detectPostBodyType(rawReq);
        const paramsPost = BuildRequestCleverGirl.extractPostParams(rawReq,typePost);//pour l'instant ne gère qu ele formurlencode
        var count = 1;
        var counter = 1;
        // ici avant la boucle virer du tableau les paramètres qu'on ne veut pas. On propsoe la liste des params et on garde que ceux qui ont été accepté.
        var chosen = paramsPost;
        if(all === true){
          var chosen = paramsPost;
        }else{
          var chosen = await UserinterfaceCleverGirl.promptChooseParamsPost(paramsPost);
        }
        for (const param of chosen) {

          for (const payloadXSS of AttacksCleverGirl.payloadsXSS) {
          count++;
          const rawReqModified = BuildRequestCleverGirl.buildModifiedRawRequest(rawReq, typePost, param, payloadXSS[1], counter);
          BuildRequestCleverGirl.sendModifiedRequest(page, rawReqModified, typePost, TARGET_URL, context, fallbackurl);// voir ici pour les options
          await page.waitForTimeout(TIME);
          const res = await domChecker.check(page, targetText, payloadXSS[0], param);
          await page.waitForTimeout(TIME);
              //###### CUSTOM URL CETTE PARTIE NECESSITE REFACTO CODE EN DOUBLE
          if(url_target_custom !== null){
            await page.goto(url_target_custom.toString(), { waitUntil: 'networkidle', waitUntil: 'domcontentloaded' }); // 'networkidle' attend que le réseau soit calme
            await page.waitForTimeout(TIME);
            const res2 = await domChecker.check(page, targetText, payloadXSS[0], param);
            await page.waitForTimeout(TIME);
            if(res2 !== null){
              result.points_of_injection.push(res2);
              if (screenshot_enabled === true) {
                if (!fs.existsSync(OUT_DIR + '/screenshots')) fs.mkdirSync(OUT_DIR + '/screenshots', { recursive: true });
                const shot = OUT_DIR + '/screenshots/detected_' + Date.now() + '.png';
                await page.screenshot({ path: shot, fullPage: true });
                result.screenshot = shot;
              }
            }
          }
          if(res !== null){
            result.points_of_injection.push(res);
            result.detected = true;
            if (result.detected && screenshot_enabled === true) {
              if (!fs.existsSync(OUT_DIR + '/screenshots')) fs.mkdirSync(OUT_DIR + '/screenshots', { recursive: true });
              const shot = OUT_DIR + '/screenshots/detected_' + Date.now() + '.png';
              await page.screenshot({ path: shot, fullPage: true });
              result.screenshot = shot;
            }
          }
          }
        }
      } 
    } catch (e) {
      result.details = { error: String(e) };
    }
  }
  console.log(JSON.stringify(result, null, 2));
  fs.writeFileSync(OUT_DIR + '/result_'+Date.now()+'.json', JSON.stringify(result, null, 2));
  console.log('Result written to', OUT_DIR + '/result.json');
  await browser.close();
})();
