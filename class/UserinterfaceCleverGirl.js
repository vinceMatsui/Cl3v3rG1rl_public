const readline = require('readline');

class UserinterfaceCleverGirl{

      /**
   * Retourne le nom du param et sa valeur selon le format reçu.
   * Supporte plusieurs formats : tableau, objet, clé/valeur…
   * REFACTO CODE EN DOUBLE DANS DEUX CLASSES
   */
  static normalizeParam(param) {
    if (!param) return { name: null, value: null };
    if (Array.isArray(param)) return { name: String(param[0]), value: param[1] };
    if (typeof param === 'object') {
      if (param.name !== undefined) return { name: String(param.name), value: param.value };
      if (param.key !== undefined && param.originalValue !== undefined) {
        return { name: String(param.key), value: param.originalValue };
      }
      if (param.key !== undefined) return { name: String(param.key), value: param.value };
      if (param[0] !== undefined) return { name: String(param[0]), value: param[1] };
    }
    return { name: String(param), value: null };
  }


    static async promptChooseParams(paramEntries) {
        if (!Array.isArray(paramEntries) || paramEntries.length === 0) {
        return [];
        }
    
        // Affiche la liste numérotée
        console.log('\nParamètres détectés :');
        paramEntries.forEach(([name, value], idx) => {
        console.log(`${idx + 1}) ${name} = ${value}`);
        });
    
        console.log('\nChoisissez les paramètres à tester :');
        console.log('- Entrez une liste de nombres séparés par des virgules : ex. "1,3,6"');
        console.log('- Ou des intervalles : ex. "2-4,7"');
        console.log('- "all" ou Entrée vide pour tout sélectionner');
        process.stdout.write('Votre choix > ');
    
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    
        const answer = await new Promise(resolve => {
        rl.on('line', line => {
            resolve(line.trim());
        });
        });
    
        rl.close();
    
        const input = (answer || '').trim().toLowerCase();
        if (input === '' || input === 'all' || input === '*') {
        // Tous les paramètres
        return paramEntries.slice();
        }
    
        // Parse input like "1,3,5-8"
        const tokens = input.split(/\s*,\s*/).filter(Boolean);
        const chosenIndexes = new Set();
    
        for (const tok of tokens) {
        // intervalle "m-n"
        const m = tok.match(/^(\d+)\s*-\s*(\d+)$/);
        if (m) {
            let a = parseInt(m[1], 10);
            let b = parseInt(m[2], 10);
            if (isNaN(a) || isNaN(b)) continue;
            if (a > b) [a, b] = [b, a];
            for (let i = a; i <= b; i++) {
            if (i >= 1 && i <= paramEntries.length) chosenIndexes.add(i - 1); // store 0-based
            }
            continue;
        }
        // simple number
        const n = parseInt(tok, 10);
        if (!isNaN(n) && n >= 1 && n <= paramEntries.length) {
            chosenIndexes.add(n - 1);
        } else {
            console.warn(`Token ignoré: "${tok}" (pas un index valide)`);
        }
        }
    
        // Si rien de valide choisi, on renvoie tout (safe default)
        if (chosenIndexes.size === 0) {
        console.warn('Aucun index valide sélectionné — on garde tous les paramètres par défaut.');
        return paramEntries.slice();
        }
    
        // Construire le tableau filtré
        const filtered = Array.from(chosenIndexes)
        .sort((a, b) => a - b)
        .map(i => paramEntries[i]);
    
        return filtered;
    }


    static async promptChooseParamsPost(paramObjects) {
        if (!Array.isArray(paramObjects) || paramObjects.length === 0) {
          return [];
        }
    
        console.log('\nParamètres détectés :');
        paramObjects.forEach((param, idx) => {
          const { name, value } = this.normalizeParam(param);
          console.log(`${idx + 1}) ${name} = ${value}`);
        });
    
        console.log('\nChoisissez les paramètres à tester :');
        console.log('- "1,3,6" pour des numéros précis');
        console.log('- "2-4" pour un intervalle');
        console.log('- "all" ou Entrée pour tous');
        process.stdout.write('Votre choix > ');
    
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        const answer = await new Promise(resolve => rl.on('line', line => resolve(line.trim())));
        rl.close();
    
        const input = (answer || '').trim().toLowerCase();
        if (input === '' || input === 'all' || input === '*') {
          return paramObjects.slice();
        }
    
        const tokens = input.split(/\s*,\s*/).filter(Boolean);
        const chosenIndexes = new Set();
    
        for (const tok of tokens) {
          const m = tok.match(/^(\d+)\s*-\s*(\d+)$/);
          if (m) {
            let a = parseInt(m[1], 10);
            let b = parseInt(m[2], 10);
            if (a > b) [a, b] = [b, a];
            for (let i = a; i <= b; i++) {
              if (i >= 1 && i <= paramObjects.length) chosenIndexes.add(i - 1);
            }
            continue;
          }
          const n = parseInt(tok, 10);
          if (!isNaN(n) && n >= 1 && n <= paramObjects.length) {
            chosenIndexes.add(n - 1);
          } else {
            console.warn(`Token ignoré: "${tok}"`);
          }
        }
    
        if (chosenIndexes.size === 0) {
          console.warn('Aucun index valide sélectionné — on garde tous les paramètres.');
          return paramObjects.slice();
        }
    
        return Array.from(chosenIndexes).sort((a, b) => a - b).map(i => paramObjects[i]);
      }
}
module.exports = UserinterfaceCleverGirl;
