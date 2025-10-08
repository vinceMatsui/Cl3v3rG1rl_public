class BuildRequestCleverGirl{

    constructor(){

    }

    static parseRawRequestFallback(raw) {
      const lines = raw.split(/\r\n|\n|\r/);
      const first = lines.shift();
      const m = first && first.match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\S+)\s+HTTP\/\d/i);
      if (!m) throw new Error('Impossible de parser la première ligne (METHOD PATH HTTP/1.1): ' + first);
      const method = m[1].toUpperCase();
      const path = m[2];
    
      const headers = {};
      const bodyLines = [];
      let inBody = false;
      for (const ln of lines) {
        if (!inBody) {
          if (ln.trim() === '') { inBody = true; continue; }
          const idx = ln.indexOf(':');
          if (idx === -1) continue;
          const hn = ln.slice(0, idx).trim();
          const hv = ln.slice(idx + 1).trim();
          headers[hn] = hv;
        } else {
          bodyLines.push(ln);
        }
      }
      const body = bodyLines.join('\n');
      return { method, path, headers, body };
    }

    static preview(value) {
      return String(value).slice(0, 50);
    }
    
    
    static extractPostParams(rawOrParsed, forcedType = null) {
      let parsed = null;
      if (typeof rawOrParsed === 'string') {
      try { parsed = parseRawRequest(rawOrParsed); } catch (e) { parsed = { method: 'POST', path: '/', headers: {}, body: rawOrParsed }; }
      } 
      else if (rawOrParsed && typeof rawOrParsed === 'object') { 
        parsed = rawOrParsed; 
      }
      else {
        return [];
      }
      if (!parsed || parsed.method !== 'POST') return [];
      const headers = {};
      for (const [k, v] of Object.entries(parsed.headers || {})) headers[String(k).toLowerCase()] = v;
      const body = parsed.body || '';
      const type = forcedType || detectPostBodyTypeFromParsed(parsed);
      if (!type) return [];
      switch (type) {
      case 'JSON': return this.extractJSONParams(body);
      case 'FORM_URLENCODE': return this.extractFormUrlencodedParams(body);
      // case 'MULTIPART_FORMDATA': return extractMultipartParams(parsed);
      // case 'XML': return extractXMLParams(body); 
      default:
        return "default"
      // fallback: try form parsing then single body
      if (body && body.indexOf('=') !== -1) return extractFormUrlencodedParams(body);
      if (body && body.length > 0) return [{ id: this.makeId(1), key: 'body', path: 'body', type: 'text', subtype: 'string', originalValue: body, rawPreview: this.preview(body), isFile: false, filename: null, contentType: headers['content-type'] || null }];
      return [];
       }
      }

      static extractJSONParams(body) {
        const bodyParam = this.extractBody(body);
        try {
          const obj = JSON.parse(bodyParam);
      
          const results = [];
      
          // Fonction récursive pour parcourir tout l'objet
          function traverse(current, prefix = "") {
            if (typeof current === "object" && current !== null && !Array.isArray(current)) {
              // Objet : parcours des clés
              for (const key in current) {
                traverse(current[key], prefix ? `${prefix}.${key}` : key);
              }
            } else if (Array.isArray(current)) {
              // Tableau : indexe chaque valeur
              current.forEach((item, idx) => {
                traverse(item, `${prefix}[${idx}]`);
              });
            } else {
              // Valeur primitive : on push une paire clé/valeur
              results.push({ key: prefix, value: current });
            }
          }
      
          traverse(obj);
          return results; // toujours un tableau compatible avec forEach
        } catch (e) {
          console.warn("Erreur de parsing JSON du body : " + e);
          return [];
        }
      }

      static makeId(counter) { return `p${counter}`; }

      // Extrait juste le body d'une requête burp
      static extractBody(raw) {
        if (!raw || typeof raw !== 'string') return '';
        const parts = raw.split(/(?:\r\n|\n|\r){2}/);

        if (parts.length <= 1) {
          return raw.trim();
        }
        const separatorMatch = raw.match(/(?:\r\n|\n|\r){2}/);
        const separator = separatorMatch ? separatorMatch[0] : '\n\n';// TODO faudra voir pour les cara spéciaux comme img dans ce typ de requête
        return parts.slice(1).join(separator).trim();
  }

      static extractFormUrlencodedParams(body) {
        body = this.extractBody(body);
        const res = [];
        let counter = 0;
        try {
        const pairs = new URLSearchParams(body);
        for (const [k, v] of pairs.entries()) {
        res.push({ id: this.makeId(++counter), key: k, path: k, type: 'form', subtype: 'string', originalValue: v, rawPreview: this.preview(v), isFile: false, filename: null, contentType: null });
        }
        return res;
        } catch (e) {
        const parts = String(body).split('&');
        for (const p of parts) {
        const idx = p.indexOf('=');
        const k = idx === -1 ? p : decodeURIComponent(p.slice(0, idx));
        const v = idx === -1 ? '' : decodeURIComponent(p.slice(idx + 1));
        res.push({ id: this.makeId(++counter), key: k, path: k, type: 'form', subtype: 'string', originalValue: v, rawPreview: this.preview(v), isFile: false, filename: null, contentType: null });
        }
        return res;
        }
      }

    // helpers: parse raw HTTP request
    static parseRawRequest(raw) {
      const lines = raw.split(/\r\n|\n|\r/);
      const first = lines.shift();
      const m = first && first.match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\S+)\s+HTTP\/\d/i);
      if (!m) throw new Error('Impossible de parser la première ligne (METHOD PATH HTTP/1.1) : ' + first);
      const method = m[1].toUpperCase();
      const path = m[2];

      const headers = {};
      const bodyLines = [];
      let inBody = false;
      for (const ln of lines) {
        if (!inBody) {
          if (ln.trim() === '') {
            inBody = true;
            continue;
          }
          const idx = ln.indexOf(':');
          if (idx === -1) continue;
          const hn = ln.slice(0, idx).trim();
          const hv = ln.slice(idx + 1).trim();
          headers[hn] = hv;
        } else {
          bodyLines.push(ln);
        }
      }
      const body = bodyLines.join('\n');
      return { method, path, headers, body };//return { method, path, headers, body, rawHead: head };
    }

    static filterHeadersWhitelist(origHeaders) {
      if (!origHeaders || typeof origHeaders !== 'object') return {};
      const whitelist = new Set([
        'accept',
        'accept-language',
        'referer',
        'origin',
        'content-type',
        'content-language',
        'authorization',        // attention : sensible, à utiliser uniquement si nécessaire
        'x-requested-with',
        'x-csrf-token',
        'x-wp-nonce',
        'x-xsrf-token',
        'x-forwarded-for',     // utile parfois pour reproduire contexte proxy
        'dnt',                 // Do Not Track
        'sec-fetch-dest',
        'sec-fetch-mode',
        'sec-fetch-site',
        'sec-fetch-user'
      ]);
      const safe = {};
      for (const [k, v] of Object.entries(origHeaders)) {
        if (!k) continue;
        const key = String(k).toLowerCase().trim();
        if (!v && v !== 0) continue; // ignore undefined/null/empty values
        // supprimer retours chariot / caractères de contrôle
        let value = String(v).replace(/[\r\n]+/g, ' ').trim();
        if (value.length === 0) continue;
    
        // On gère User-Agent séparément (via page.setUserAgent)
        if (key === 'user-agent') continue;
    
        // règle : accepter si dans la liste blanche ou si header custom commençant par x-
        if (whitelist.has(key) || key.startsWith('x-')) {
          safe[key] = value;
        }
      }
      return safe;
    }


    /**
* - 'UNKNOWN' (content-type inconnu mais méthode POST)
* - false si ce n'est pas une requête POST
*
* La méthode essaie d'abord d'utiliser le header Content-Type si présent,
* puis retombe sur des heuristiques basées sur le corps (ex: JSON commence par { ou [ , XML par '<?xml' ou '<tag').
*/
static detectPostBodyType(raw) {
    if (!raw || typeof raw !== 'string') return false;
    let parsed;

    try {
    parsed = this.parseRawRequest(raw);
    } catch (e) {
    // si on ne peut pas parser, on ne peut pas décider
    return false;
    }

    if (!parsed || parsed.method !== 'POST') return false;
    const headers = {};
    for (const [k, v] of Object.entries(parsed.headers || {})) {
    headers[k.toLowerCase()] = v;
    }

    const ct = (headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const body = parsed.body || '';
    // Check header-driven detection first
    if (ct) {
      if (ct === 'application/x-www-form-urlencoded') return 'FORM_URLENCODE';
      if (ct === 'multipart/form-data') return 'MULTIPART_FORMDATA';
      if (ct === 'application/json' || ct === 'application/vnd.api+json') return 'JSON';
      if (ct === 'application/xml' || ct === 'text/xml' || ct === 'application/soap+xml') return 'XML';
      if (ct === 'text/plain') return 'TEXT';
      if (ct === 'application/octet-stream') return 'OCTET_STREAM';
      // common JSON-ish types
      if (ct.endsWith('+json')) return 'JSON';
      if (ct.endsWith('+xml')) return 'XML';
      // if it's a form-like but not standard, treat as unknown form
      if (ct.startsWith('text/') && body.indexOf('=') !== -1) return 'FORM_URLENCODE';
    }
    
    // Heuristics when Content-Type is missing or unhelpful
    const trimmed = body.trim();
    // Empty body — could be a POST without body (e.g. used for toggles)
    if (trimmed.length === 0) return 'UNKNOWN';
    // JSON: starts with { or [ and parses
    if (/^[\[{]/.test(trimmed)) {
      try {
      JSON.parse(trimmed);
      return 'JSON';
      } catch (e) {
      // peut être pas du JSON valide, mais si ça commence par { ou [, on privilégie JSON
      return 'JSON';
        }
    }
    // XML: begins with <?xml or <tag
    if (/^<\?xml/i.test(trimmed) || /^<([a-zA-Z\-]+)(\s|>)/.test(trimmed)) {
    return 'XML';
    }
    // multipart detection by boundary in body (rare without header) or presence of ----
    if (/^----/.test(trimmed) || /boundary=/.test(body)) {
    return 'MULTIPART_FORMDATA';
    }
    // form-urlencode heuristics: key=val(&key2=val2)* and no raw json/xml markers
    if (/^[^\s=]+=[^\s=]+(&[^\s=]+=.*)*$/.test(trimmed) || trimmed.includes('=') && trimmed.includes('&')) {
    return 'FORM_URLENCODE';
    }
    // binary blob detection: presence of many non-printable chars
    const nonPrintable = (body.match(/[^\x09\x0A\x0D\x20-\x7E]/g) || []).length;
    if (nonPrintable > Math.max(1, body.length * 0.1)) return 'OCTET_STREAM';
    // If it's text-like (newlines, equals, key: value...), classify as TEXT
    if (/\n/.test(body) || /: /.test(body) || /^[A-Za-z0-9 ,.;:\-_'"()\[\]]+$/.test(trimmed)) {
    return 'TEXT';
    }
    return 'UNKNOWN';
  }




  /**
 * Retourne le nom du param et sa valeur selon le format reçu.
 * Supporte : ["name","value"], { name:.., value:.. }, { key:.., value:.. }, {0:..,1:..}
 */
static normalizeParam(param) {
  if (!param) return { name: null, value: null };
  if (Array.isArray(param)) return { name: String(param[0]), value: param[1] };
  // objet
  if (typeof param === 'object') {
    if (param.name !== undefined) return { name: String(param.name), value: param.value };
    if (param.key !== undefined) return { name: String(param.key), value: param.value };
    if (param[0] !== undefined) return { name: String(param[0]), value: param[1] };
  }
  // sinon, treat as simple string name
  return { name: String(param), value: null };
 }


/**
 * Remplace la valeur d'un chemin JSON (dot ou bracket) dans un objet, crée clés si nécessaire.
 * path examples: "user.name", "user[address][city]"
 */
static setJsonValueByPath(obj, path, newValue) {
  if (!path) return false;
  // normalize bracket notation to dot: foo[bar][baz] -> foo.bar.baz
  const bracketToDot = path.replace(/\[(\w+)\]/g, '.$1');
  const parts = bracketToDot.split('.').filter(Boolean);
  let cur = obj;
  for (let i = 0; i < parts.length; i++) {
    const key = parts[i];
    if (i === parts.length - 1) {
      cur[key] = newValue;
      return true;
    } else {
      if (cur[key] === undefined || cur[key] === null) {
        // create object to descend
        cur[key] = {};
      } else if (typeof cur[key] !== 'object') {
        // collision, overwrite with object
        cur[key] = {};
      }
      cur = cur[key];
    }
  }
  return false;
 }


 /**
 * Remplace le body dans rawReq par newBody. Met à jour le header Content-Length si présent.
 * Respecte les CRLF existants.
 */
static replaceBodyInRaw(rawReq, newBody) {
  // console.log(newBody);
  // console.log(rawReq);
  const parts = rawReq.split(/(?:\r\n|\n|\r){2}/);
  //rebuild raw

  return parts[0] + '\r\n\n\r' + newBody;
 }


 /**
 * Fonction principale : renvoie rawReq modifié (string)
 *
 * params:
 *   rawReq: la requête brute (string)
 *   typePost: 'form'|'json' (valeurs issues de votre detectPostBodyType)
 *   param: param courant (array or object as returned by extractPostParams)
 *   payload: string à injecter
 *
 * retourne : modifiedRawReq (string)
 */
static buildModifiedRawRequest(rawReq, typePost, param, payload, counter) {
  const { name: paramName } = this.normalizeParam(param);
  if (!paramName) return rawReq; // rien à faire

  // parse raw to headers/body
  // séparation headers / body
  const sepCRLF = rawReq.indexOf('\r\n\r\n') !== -1 ? '\r\n\r\n' : '\n\n';
  const parts = rawReq.split(sepCRLF);
  const bodyPart = parts.slice(1).join(sepCRLF); // en cas de sep multiple
  // récupérer content-type header si présent


  // Choix selon typePost (préférence typePost, sinon content-type header)


  if (typePost === 'FORM_URLENCODE') { //FORM_URLENCODE JSON XML MULTIPART_FORMDATA
    // partse URLFormEncoded body
    try {
      const qs = new URLSearchParams(bodyPart || '');
      // si multiple keys same name, URLSearchParams keeps them; on remplace toutes les occurrences par le payload (comportement configurable)
      // ici on remplace la première occurrence, et laisse les autres inchangées : on peut aussi remplacer toutes si tu préfères
      if (qs.has(paramName)) {
        // remplacer *toutes* occurrences (boucle)
        const newQs = new URLSearchParams();
        for (const [k, v] of qs.entries()) {  
          // console.log("Le k:"+k+"  : le paraName:"+paramName);
          if (k === paramName){
            newQs.append(k, payload);
          } 
          else {
            newQs.append(k, v);
          }
        }
        const newBody = newQs.toString();
        return this.replaceBodyInRaw(rawReq, newBody);
      } else {
        // si absent, on ajoute le param
        qs.append(paramName, payload);
        return this.replaceBodyInRaw(rawReq, qs.toString());
      }
    } catch (e) {
      // console.log("erreur "+e);
      // fallback : simple replacement of first occurrence of paramName=oldvalue
      const re = new RegExp('(' + paramName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + ')=([^&\\s]*)');
      if (re.test(bodyPart)) {
        const newBody = bodyPart.replace(re, `$1=${encodeURIComponent(payload)}`);
        return this.replaceBodyInRaw(rawReq, newBody);
      } else {
        // append
        const joiner = bodyPart && bodyPart.length ? '&' : '';
        const newBody = (bodyPart || '') + joiner + `${encodeURIComponent(paramName)}=${encodeURIComponent(payload)}`;//todo ici problem peut etre de double encodage url
        return this.replaceBodyInRaw(rawReq, newBody);
      }
    }
  } else if(typePost === 'JSON') { // json TODO NOTE ICI IL FAUDRA VOIR LES REMPLACEMENTS DES AUTRES
    return this.rebuildRawWithJsonParam(rawReq, param, payload);
  }
 }



 //////////////////
 /**
 * Reconstruit rawReq en modifiant la valeur JSON située à keyPath par newValue.
 * - rawReq : string (requête brute)
 * - keyPath: string ex: "user.name" ou "user[profile][0].city"
 * - newValue: valeur à insérer (peut être string/number/boolean/null/object/array)
 *
 * Retour : rawReq modifié (string). En cas d'erreur, renvoie rawReq inchangé.
 */
static rebuildRawWithJsonParam(rawReq, keyPath, newValue) {
  try {
    // 1) extraire le body (si tu as déjà extractBody, utilise-le ; sinon on fait un fallback)
    let bodyPart = null;
    if (typeof this.extractBody === 'function') {
      try {
        bodyPart = this.extractBody(rawReq);
      } catch (e) {
        bodyPart = null;
      }
    }
    // fallback extraction simple : split headers/body
    if (bodyPart === null) {
      const sep = rawReq.indexOf('\r\n\r\n') !== -1 ? '\r\n\r\n' : '\n\n';
      const parts = rawReq.split(sep);
      bodyPart = parts.slice(1).join(sep);
    }
    if (!bodyPart || bodyPart.trim().length === 0) {
      // rien à modifier
      return rawReq;
    }
    // 2) parser le JSON
    let json;
    try {
      json = JSON.parse(bodyPart);
    } catch (e) {
      // body n'est pas un JSON valide -> on ne touche pas
      console.warn("Erreur de parsing de json dans rebuildRawWithJsonParam"+e);
      return rawReq;
    }
    keyPath.value = newValue;
    eval("json." + keyPath.key+" = newValue"); 
    const newBody = JSON.stringify(json);
    return this.replaceBodyInRaw(rawReq, newBody);
  
  } catch (e) {
    // en cas d'erreur, ne rien toucher
    console.warn("Erreur dans la reconstruction de la requête JSON"+ e);
    return rawReq;
  }
  }


  static setJsonValue(root, path, value) {
    const normalized = path.replace(/\[(\d+)\]/g, '.$1').replace(/\[(["']?)([^\]"']+)\1\]/g, '.$2');
    const parts = normalized.split('.').filter(Boolean);
    let cur = root;
    let parent = null;
    let parentKey = null;
    for (let i = 0; i < parts.length; i++) {
      const key = parts[i];
      const idx = key.match(/^\d+$/) ? Number(key) : null;
      const isLast = (i === parts.length - 1);

      if (isLast) {
        if (idx !== null) {
          if (!Array.isArray(cur)) {
            // replace cur in parent with array if possible
            if (parent && parentKey !== null) {
              parent[parentKey] = [];
              cur = parent[parentKey];
            } else {
              // root not array and no parent -> cannot set numeric index reliably
              parent = null;
            }
          }
          cur[idx] = value;
        } else {
          cur[key] = value;
        }
        return true;
      }

      // prepare next
      if (idx !== null) {
        // numeric index
        if (!Array.isArray(cur[key])) {
          // if cur is array-like and key is number, treat differently
          if (Array.isArray(cur) && typeof key === 'number') {
            // cur is array, descend by index
            if (cur[key] === undefined) cur[key] = {};
            parent = cur;
            parentKey = key;
            cur = cur[key];
          } else {
            // create array at cur[key]
            if (cur[key] === undefined) cur[key] = [];
            else if (!Array.isArray(cur[key])) cur[key] = [];
            parent = cur;
            parentKey = key;
            cur = cur[key];
          }
        } else {
          parent = cur;
          parentKey = key;
          cur = cur[key];
        }
      } else {
        // string key
        if (cur[key] === undefined || cur[key] === null || typeof cur[key] !== 'object') {
          cur[key] = {};
        }
        parent = cur;
        parentKey = key;
        cur = cur[key];
      }
    }
    return false;
  }




  /**
 * Exécute dans la page un fetch reproduisant la rawReq (form / json supported).
 * static method to paste into BuildRequestCleverGirl (or other util class).
 *
 * @param {Page} page - Playwright Page instance
 * @param {string} rawReq - requête brute (raw HTTP)
 * @param {string} typePost - 'form' | 'json' | autodetect via headers/body
 * @returns {object} { ok: boolean, status: number|null, statusText: string|null, textSnippet: string|null, error: string|null }
 */
static async sendRawRequestFromPage(page, rawReq, typePost = '') {
  // parse raw request (minimal and resilient)
  try {
    const parsed = this.parseRawRequest(rawReq);
    // construct URL from Host header + path
    const hostHeader = parsed.headers['Host'] || parsed.headers['host'];
    if (!hostHeader) {
      return { ok: false, status: null, statusText: null, textSnippet: null, error: 'Host header absent' };
    }
    const scheme = (hostHeader.includes('localhost') || hostHeader.includes('127.0.0.1')) ? 'http' : 'https';
    let url;
    try {
      url = new URL(parsed.path, `${scheme}://${hostHeader}`).toString();
    } catch (e) {
      url = `${scheme}://${hostHeader}${parsed.path}`;
    }

    // headers -> normalize to plain object acceptable by fetch
    const headersObj = {};
    for (const [k, v] of Object.entries(parsed.headers || {})) {
      // skip hop-by-hop or problematic headers that browser manages
      const lower = k.toLowerCase();
      if (['host', 'content-length', 'connection', 'upgrade-insecure-requests'].includes(lower)) continue;
      headersObj[k] = v;
    }

    // determine effective type
    const ct = parsed.headers['Content-Type'] || parsed.headers['content-type'] || '';
    const effectiveType = (typePost && typePost.toLowerCase().includes('json'))
      || (ct.toLowerCase().includes('json')) ? 'json' : (typePost === 'form' || ct.includes('application/x-www-form-urlencoded') ? 'form' : (typePost || 'form'));

    // prepare body to pass into page.evaluate (must be serializable)
    let fetchBody = parsed.body || '';
    if (effectiveType === 'json') {
      // try to ensure body is a JSON string
      try {
        // if it's already JSON parseable, keep stringified canonical form
        const o = JSON.parse(fetchBody || '{}');
        fetchBody = JSON.stringify(o);
        headersObj['Content-Type'] = headersObj['Content-Type'] || 'application/json';
      } catch (e) {
        // leave as-is
      }
    } else if (effectiveType === 'form') {
      headersObj['Content-Type'] = headersObj['Content-Type'] || 'application/x-www-form-urlencoded';
      // ensure body is string (it already is)
      fetchBody = parsed.body || '';
    }

    // Now inject into page: we pass a plain payload containing url, method, headersObj, fetchBody
    const resp = await page.evaluate(async (opts) => {
      try {
        // convert headers object to Headers instance
        const h = new Headers();
        for (const [k, v] of Object.entries(opts.headers || {})) {
          // skip undefineds
          if (v === undefined || v === null) continue;
          h.append(k, String(v));
        }
        // choose body usage: if empty and method GET/HEAD, omit body
        const fetchOptions = { method: opts.method, headers: h, credentials: 'include' };
        if (opts.method !== 'GET' && opts.method !== 'HEAD') {
          // For form data we send the string as-is (application/x-www-form-urlencoded)
          fetchOptions.body = opts.body;
        }

        const response = await fetch(opts.url, fetchOptions);
        const text = await response.text().catch(() => '');
        // return only a small snippet to avoid huge cross-context data
        return { ok: response.ok, status: response.status, statusText: response.statusText, textSnippet: text ? text.slice(0, 2000) : '' };
      } catch (err) {
        return { ok: false, status: null, statusText: null, textSnippet: null, error: String(err) };
      }
    }, { url, method: parsed.method, headers: headersObj, body: fetchBody });

    return resp;
  } catch (err) {
    return { ok: false, status: null, statusText: null, textSnippet: null, error: String(err) };
  }
}

static async sendModifiedRequest(page, rawReq, typePost, TARGET_URL ,context, fallbackUrl,checkTarget = 'post') {
  const parsed = this.parseRawRequestFallback(rawReq);
  const safeHeaders = this.filterHeadersWhitelist(parsed.headers);
  // const url = `${parsed.headers['Host'].startsWith('http') ? '' : 'http://'}${parsed.headers['Host']}${parsed.path}`; // code mort à vérifier poruquoi on faisait ce truc
  try { await page.setExtraHTTPHeaders(safeHeaders); } catch(e) {
    console.log("Erreur dans extratHTTPHeaders")
    console.log(e);
    exit();
  }
  const url = TARGET_URL;
  const response = await context.request.get(url, { timeout: 10000 });
  if (response.ok()) {
    // safe to navigate
    await page.goto(url, { waitUntil: 'networkidle', timeout: 20000 });
  } else {
    // fallback
    console.warn("Error navigating to the target page for sending script injection. Navigating to a fallBackUrl and try to inject script in page." );
    console.warn("FallBack url is "+fallbackUrl);
    console.warn("Consider that with CORS this will probably fail");
    await page.goto(fallbackUrl, { waitUntil: 'networkidle', waitUntil: 'domcontentloaded' });
  }
 
  // helper pour détecter si du texte ressemble à du HTML
  const looksLikeHTML = (txt) => /<(?!\?xml|!)[a-z]+(\s[^>]*)?>.*?<\/[a-z]+>|<(?!\?xml|!)[a-z]+(\s[^>]*)?\/?>/i.test(txt);

  // === Cas 1 : checkTarget = post + FORM_URLENCODED ===
  if (checkTarget === 'post' && typePost === 'FORM_URLENCODE') {
    return await page.evaluate(({ url, headers, body }) => {
      return new Promise((resolve) => {
        try {
          // construire un formulaire invisible
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = url;

          // splitter body style foo=bar&baz=qux
          body.split('&').forEach(pair => {
            const [k, v] = pair.split('=');
            if (!k) return;
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = decodeURIComponent(k.trim());
            input.value = decodeURIComponent(v || '');
            form.appendChild(input);
          });

          document.body.appendChild(form);
          form.submit(); // navigation réelle
          resolve({ status: 'navigated', target: url });
        } catch (e) {
          resolve({ error: String(e) });
        }
      });
    }, { url, headers: safeHeaders, body: parsed.body });
  }
  // === Cas 2 : checkTarget = post + JSON ===
  if (checkTarget === 'post' && typePost === 'JSON') {
    //test d'injection via du front dynamique
      // Remplir les inputs à partir du JSON et déclencher le submit sur le formulaire présent
  const result = await page.evaluate(async ({ url, headers, body }) => {
    try {
      // Parse safe du JSON (body vient du rawReq)
      let payload;
      try {
        payload = JSON.parse(body);
      } catch (e) {
        return { submitted: false, reason: 'invalid_json', error: String(e) };
      }

      // Fonction utilitaire pour dispatcher des events utiles (compat frameworks)
      const fireEventsForElement = (el) => {
        try {
          // focus, set value déjà fait avant d'appeler
          el.dispatchEvent(new Event('input', { bubbles: true, cancelable: true, composed: true }));
          el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true, composed: true }));
          // un keyup léger pour certains frameworks
          el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
        } catch (e) {
          // ignore
        }
      };

      // Remplir les éléments correspondants aux clés du JSON
      const filledElements = [];
      for (const [key, value] of Object.entries(payload)) {
        // priorité: id, puis name, puis data-name
        let el = document.getElementById(key) || document.querySelector(`[name="${key}"]`) || document.querySelector(`[data-name="${key}"]`);
        if (!el) {
          // essayer aussi inputs dont l'attribut name contient la clé (cas complexes)
          el = document.querySelector(`input[name*="${key}"], textarea[name*="${key}"], select[name*="${key}"]`);
        }
        if (!el) continue;

        const tag = (el.tagName || '').toLowerCase();
        // gérer types usuels
        if (tag === 'input' || tag === 'textarea' || tag === 'select') {
          // si checkbox/radio -> cocher si valeur truthy / correspondante
          const type = (el.getAttribute('type') || '').toLowerCase();
          if (type === 'checkbox') {
            el.checked = Boolean(value);
          } else if (type === 'radio') {
            // sélectionner l'input radio du même name avec cette value
            const radios = document.querySelectorAll(`input[type="radio"][name="${el.name}"]`);
            radios.forEach(r => { if (r.value == value) r.checked = true; });
          } else {
            el.focus && el.focus();
            el.value = (value === null || value === undefined) ? '' : String(value);
          }
          fireEventsForElement(el);
          filledElements.push(el);
        } else {
          // pour autres éléments on tente d'écrire dans textContent (rare)
          try { el.textContent = String(value); } catch (e) {}
          fireEventsForElement(el);
          filledElements.push(el);
        }
      }

      // trouver le formulaire à soumettre : priorité #jsonForm, sinon closest form d'un champ rempli, sinon premier form
      let form = document.getElementById('jsonForm') || null;
      if (!form && filledElements.length > 0) {
        form = filledElements[0].closest ? filledElements[0].closest('form') : null;
      }
      if (!form) form = document.querySelector('form');

      if (!form) {
        return { submitted: false, reason: 'no_form_found' };
      }

      // Soumission "propre" : requestSubmit si dispo, sinon tenter click sur bouton submit, sinon dispatch submit
      try {
        if (typeof form.requestSubmit === 'function') {
          form.requestSubmit();
        } else {
          // préférer cliquer sur un bouton de type submit s'il existe (pour déclencher handlers attachés au click)
          const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
          if (submitBtn) {
            submitBtn.click();
          } else {
            // fallback : dispatch submit event (peut être empêché par preventDefault dans handler)
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            // si aucun handler appele fetch (rare), forcer form.submit() – attention : bypass JS handlers
            // form.submit();
          }
        }
        return { submitted: true, filled: filledElements.length };
      } catch (e) {
        return { submitted: false, reason: 'submit_error', error: String(e) };
      }
    } catch (err) {
      return { submitted: false, reason: 'evaluate_error', error: String(err) };
    }
  }, { url, headers: safeHeaders, body: parsed.body });
    //test d'injection via du front dynamique 
    // détection si on a du HTML inattendu
    if (result && result.body && looksLikeHTML(result.body)) {
      console.warn(`[WARN] JSON request to ${url} returned HTML – possible DOM injection surface.`);
    }

    return result;
  }

  // === Cas 3 : checkTarget = current OU urls (fallback générique fetch) === // code mort ici 
  /* return await page.evaluate(async ({ url, headers, body }) => {
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers,
        body,
        credentials: 'include'
      });
      const text = await resp.text();
      return { status: resp.status, body: text, contentType: resp.headers.get('content-type') || '' };
    } catch (e) {
      return { error: String(e) };
    }
  }, { url, headers: safeHeaders, body: parsed.body });*/
  }

  
  /**
 * Utils simples de parsing
 */
static tryParseJSONMaybe(txt) {
  if (!txt) return null;
  const t = txt.trim();
  if (!t) return null;
  if (t[0] === '{' || t[0] === '[') {
    try { return JSON.parse(t); } catch(e) { return null; }
  }
  return null;
}
  // Mécanisme utilisé lors de checker, peu de logique de le laisser ici !! à reprendre
  static parseCookiesText(text) {
    // returns object { name: value, ... }
    const obj = {};
    if (!text) return obj;
    // try JSON first
    const j = this.tryParseJSONMaybe(text);
    if (j && typeof j === 'object') {
      // if array of cookies
      if (Array.isArray(j)) {
        for (const it of j) {
          if (it.name && it.value) obj[it.name] = it.value;
        }
      } else {
        // object key->value
        for (const k of Object.keys(j)) obj[k] = j[k];
      }
      return obj;
    }
  
    // If text contains ';' like "a=1; b=2"
    if (text.includes(';')) {
      text.split(/;\s*/).forEach(pair => {
        const idx = pair.indexOf('=');
        if (idx === -1) return;
        const name = pair.slice(0, idx).trim();
        const value = pair.slice(idx + 1).trim();
        if (name) obj[name] = value;
      });
      return obj;
    }
  
    // If file has multiple lines of key=value
    const lines = text.split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith('#') || line.startsWith('//')) continue;
      const idx = line.indexOf('=');
      if (idx !== -1) {
        const name = line.slice(0, idx).trim();
        const value = line.slice(idx + 1).trim();
        if (name) obj[name] = value;
      } else {
        // maybe it's a single cookie header (no semicolon) like "a=1"
        const eq = line.indexOf('=');
        if (eq !== -1) {
          const name = line.slice(0, eq).trim();
          const value = line.slice(eq + 1).trim();
          if (name) obj[name] = value;
        }
      }
    }
    return obj;
  }
  // Mécanisme utilisé lors de checker, peu de logique de le laisser ici !! à reprendre
  static parseHeadersText(text) {
    const headers = {};
    if (!text) return headers;
    // split lines and parse "Name: value" or "Name=Value"
    const lines = text.split(/\r?\n/);
    for (let raw of lines) {
      raw = raw.trim();
      if (!raw) continue;
      // ignore comments
      if (raw.startsWith('#') || raw.startsWith('//')) continue;
      // If it's a single-line like "name: value"
      const colonIndex = raw.indexOf(':');
      if (colonIndex !== -1) {
        const name = raw.slice(0, colonIndex).trim();
        const value = raw.slice(colonIndex + 1).trim();
        if (name) headers[name] = value;
        continue;
      }
      // fallback: key=value
      const eqIndex = raw.indexOf('=');
      if (eqIndex !== -1) {
        const name = raw.slice(0, eqIndex).trim();
        const value = raw.slice(eqIndex + 1).trim();
        if (name) headers[name] = value;
        continue;
      }
      // otherwise maybe it's a cookie-like single header string; ignore
    }
    return headers;
  }
  
}
module.exports = BuildRequestCleverGirl;
