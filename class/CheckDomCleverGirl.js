
class CheckDomCleverGirl {

  returnValue;
  httpAction;
  paramsValue;
  typeInjection; 
  payload; 
  currentParamName;
  idOnglet;
  paramsInitiaux;
  headersFromBG;



   async check(page, canary, typeInjection, paramName) {
    var returnArray = {found : false}
    this.typeInjection = typeInjection;
    if(this.typeInjection === "htmlInjection"){
        const ret = await this.checkForHTMLInjections(page, canary, paramName); 
        if(ret.length > 0){
            return ret;
        }else{
            return null;
        }
      }
      else if(this.typeInjection === "scriptInjection"){
        const ret1 = await this.checkForScriptInjections(page, canary, paramName); 
        const ret2 = await this.checkForStyleInjections(page, canary, paramName); 
        if(ret2.length > 0 || ret1.length > 0){
            Array.prototype.push.apply(ret1,ret2); 
            return ret1;
        }else{
            return null;
        }

      }
      else if(this.typeInjection === "templateInjection"){
        const numericValueForSearch = 66666;//note permettre les modification de ça via un fichier de conf par exemple
        const ret3 = await this.checkForSpecificNumericValue(page, numericValueForSearch, paramName);
        if(ret3.length > 0){
            return ret3;
        }else{
            return null;
        }
      }
      else if(this.typeInjection === "attributeInjection"){
        const ret4 = await this.checkForInvalidAttributes(page, canary, paramName);
        if(ret4.length > 0){
            return ret4;
        }else{
            return null;
        }
      }
      else if (this.typeInjection  === "attributeInjectionClassId") {
        const ret5 = await this.checkForClassOrId(page, canary, paramName, "class");
        const ret6 = await this.checkForClassOrId(page, canary, paramName, "id");
        if(ret5.length > 0 || ret6.length > 0){
            Array.prototype.push.apply(ret5,ret6); 
            return ret5;
        }else{
            return null;
        }
      }
      else{
        return null;//mettre une condition là mais normalement y'a pas de raison d'arriver ici
      }
  }

  constructor(httpAction, paramsValue, typeInjection, payload, currentParamName, idOnglet, paramsInitiaux){
     this.httpAction        = httpAction;
     this.paramsValue       = paramsValue;
     this.typeInjection     = typeInjection; 
     this.payload           = payload; 
     this.currentParamName  = currentParamName;
     this.idOnglet          = idOnglet;
     this.paramsInitiaux    = paramsInitiaux;
     this.headersFromBG     = "";
}



    isHtmlEscaped(value) {
        const unescaped = value
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'");
        return unescaped !== value;
    }

    async checkForStyleInjections(page, targetText, paramName) {
        try {
          return await page.evaluate((args) => {
            const { targetText, paramName } = args;
            const results = [];
      
            // helpers côté navigateur
            const isHtmlEscaped = (value) => {
              const specialChars = ['&', '<', '>', '"', "'"];
              return !specialChars.some(char => value.includes(char));
            };
      
            const styles = document.querySelectorAll('style, [style]');
            styles.forEach(styleElement => {
              const styleContent = styleElement.tagName.toLowerCase() === 'style'
                ? styleElement.innerHTML || styleElement.textContent
                : styleElement.getAttribute('style');
      
              if (styleContent && styleContent.includes(targetText)) {
                if (!isHtmlEscaped(styleContent)) {
                  results.push({
                    type: "StyleInjection",
                    paramName,
                    text: styleContent,
                    element: styleElement.outerHTML,
                    url: window.location.href
                  });
                }
              }
            });
            return results;
          }, {targetText, paramName});
        } catch (e) {
          return [];
        }
    }

    async checkForScriptInjections(page, targetText, paramName) {
 
        try {
          return await page.evaluate((args) => {
            const { targetText, paramName } = args;
            const results = [];
      
            // helpers côté navigateur
            const isQuoteEscaped = (value) => {
              const doubleQuoteEscaped = value.includes('"') ? value.includes('&quot;') : true;
              const singleQuoteEscaped = value.includes("'") ? value.includes('&#39;') : true;
              return doubleQuoteEscaped && singleQuoteEscaped;
            };
      
            const scripts = document.querySelectorAll('script');
            scripts.forEach(script => {
              const scriptContent = script.innerHTML || script.textContent;
      
              if (scriptContent && scriptContent.includes(targetText)) {
                if (!isQuoteEscaped(scriptContent)) {
                  results.push({
                    type: "ScriptInjection",
                    paramName:paramName,
                    text: scriptContent,
                    element: script.outerHTML,
                    url: window.location.href
                  });
                }
              }
            });
            return results;
          }, {targetText, paramName});
        } catch (e) {
          return []; // log ici
        }
    }


    async checkForClassOrId(page, canary, paramName, type) {
        const name = canary;
        try {
            return await page.evaluate((args) => {
              const {name, paramName, type } = args;
              const results = [];
                 // Vérifier le type d'élément à rechercher
                if (type === 'class') {
                    // Rechercher les éléments avec la classe spécifiée
                    const elements = document.getElementsByClassName(name);
                    if (elements.length > 0) {
                        console.warn(`Des éléments avec la classe "${name}" existent dans le DOM:`, elements);
                        results.push({
                            type: "ClassInjection",
                            paramName: paramName,
                            element: element.tagName,
                            url: window.location.href
                          }); 
                    } else {
                        console.log(`Aucun élément avec la classe "${name}" trouvé.`);
                    }
                } else if (type === 'id') {

                    // Rechercher l'élément avec l'ID spécifié
                    const element = document.getElementById(name);
                    if (element) {
                        console.warn(`L'élément avec l'ID "${name}" existe dans le DOM:`, element);
                        results.push({
                            type: "IdInjection",
                            paramName: paramName,
                            element: element.tagName,
                            url: window.location.href
                          });
                    } else {
                        console.log(`Aucun élément avec l'ID "${name}" trouvé.`);
                    }
                } else {
                    console.error('Type non valide. Utilisez "class" ou "id".');
                }
            return results;
            },{name, paramName, type});
        }catch(e){
            return [];// log ici
        }
    }

    async checkForInvalidAttributes(page, injectedAttribute, paramName) {
        try{
            return await page.evaluate((args) => {
                // Sélectionner toutes les balises du DOM
                const {injectedAttribute, paramName} = args;
                const results =[];
                const elements = document.querySelectorAll('*');
                elements.forEach(element => {
                    // Parcourir tous les attributs de chaque élément
                    Array.from(element.attributes).forEach(attr => {
                        const attrName = attr.name;
            
                        // Vérifier si l'attribut correspond à l'attribut injecté
                        if (attrName === injectedAttribute) {
                            console.warn(`Un attribut potentiellement injecté a été détecté: "${injectedAttribute}" sur l'élément:`, element);
                            results.push({
                                type: "AttributInjection",
                                paramName: paramName,
                                element: element.tagName,
                                url: window.location.href
                              });
                        }
                    });
                });
                return results;
            }, {injectedAttribute, paramName});
        }
        catch(e){

        }   
    }

    isQuoteEscaped(value) {
        // Vérifier si la valeur contient des quotes non échappées
        const doubleQuoteEscaped = value.includes('"') ? value.includes('&quot;') : true;
        const singleQuoteEscaped = value.includes("'") ? value.includes('&#39;') : true;
        return doubleQuoteEscaped && singleQuoteEscaped;
    }

    // Fonction d'échappement HTML
    isHtmlEscaped(value) {
        // Ici, on vérifie si les caractères spéciaux sont échappés
        const specialChars = ['&', '<', '>', '"', "'"];
        return !specialChars.some(char => value.includes(char));
    }

    // Fonction pour vérifier tout le DOM
    async checkForHTMLInjections(page, targetText, paramName) {
        try{
            return page.evaluate((args) => {
                const { targetText, paramName } = args;
                const elements = document.querySelectorAll('*');
                var injectionPoints = [];
                alert("ici");
                elements.forEach(element => {
                    // Exclure les balises <script> et <style>
                    if (element.tagName.toLowerCase() === 'script' || element.tagName.toLowerCase() === 'style') {
                        return;
                    }

                    //afin de vérifier uniquement nos injections on sélectionnes nos balises
                    if (element.tagName.toLowerCase() === 'a' || element.tagName.toLowerCase() === 'h6' || element.tagName.toLowerCase() === 'b')  {
                        // Vérifie si l'élément a un contenu texte qui pourrait être échappé
                        if (element.childNodes.length > 0) {
                            element.childNodes.forEach(node => {
                                if (node.nodeType === Node.TEXT_NODE) {
                                    // Vérifier le texte du nœud
                                    const textContent = node.textContent;
            
                                    // Vérifier si le texte du nœud correspond à targetText
                                    if (textContent.includes(targetText)) {
                                        const elementParent = element.parentElement;
                                        //TODO ici mettre une sauvegarde, avec le nom du paramètre, l'url etc...
                                        console.warn(`Le texte "${textContent}" n'est pas échappé correctement dans l'élément:`, element);
                                        return injectionPoints.push({
                                            type: "HTMLInjection",
                                            parameter_injected:paramName, 
                                            element_injected:element.tagName,
                                            url: window.location.href
                                        });
                                    }
                                }
                            });
                        }
                    }
                    });
                return injectionPoints;
            },
            { targetText,
            paramName}
            );
        }
        catch(e){
            return null;//mettre des logs ici pour les erreurs
        }
    }


    async checkForSpecificNumericValue(page, expectedValue, paramName) {
        try{
            return await page.evaluate((args) => {
                   // Sélectionner toutes les balises du DOM
                const results = [];
                const { expectedValue, paramName } = args;
                const elements = document.querySelectorAll('*');
                const numericPattern = /\d+/; // Regex pour trouver des nombres
                elements.forEach(element => {
                    // Vérifier le texte contenu dans l'élément
                    const textContent = element.textContent;
                    const foundNumbersInText = textContent.match(numericPattern);
            
                    if (foundNumbersInText) {
                        foundNumbersInText.forEach(number => {
                            const numericValue = parseInt(number, 10);
                            // Comparer la valeur trouvée avec la valeur attendue
                            if (numericValue === expectedValue) {
                                console.warn(`Valeur numérique trouvée et correspondante dans le contenu textuel de l'élément:`, element, `=>`, numericValue);
                                results.push({
                                    type: "TemplateInjection",
                                    paramName: paramName,
                                    text: textContent,
                                    element: element.tagName,
                                    url: window.location.href
                                  });
                            }
                        });
                    }
                    // Vérifier les attributs de chaque élément
                    Array.from(element.attributes).forEach(attr => {
                        const attrValue = attr.value;
                        const foundNumbersInAttr = attrValue.match(numericPattern);
                        const attrName = attr.name;  // Nom de l'attribut
                        // Vérifier si le nom de l'attribut contient une chaîne spécifique (ex: 'toto')
                          if (attrName.includes(expectedValue)) {
                              console.warn(`Nom d'attribut suspect trouvé: "${attrName}" dans l'élément:`, element);
                            results.push({
                                type: "TemplateInjection",
                                paramName: paramName,
                                text: textContent,
                                element: element.tagName,
                                url: window.location.href
                              });
                        }
            
                         if (foundNumbersInAttr) {
                             foundNumbersInAttr.forEach(number => {
                                const numericValue = parseInt(number, 10);
                                // Comparer la valeur trouvée avec la valeur attendue
                                if (numericValue === expectedValue) {
                                    console.warn(`Valeur numérique trouvée et correspondante dans l'attribut "${attr.name}" de l'élément:`, element, `=>`, numericValue);
                                    results.push({
                                        type: "TemplateInjection",
                                        paramName: paramName,
                                        text: textContent,
                                        element: element.tagName,
                                        url: window.location.href
                                      });
                                }
                            });
                        }
                    });
                });
            return results;
            },{expectedValue, paramName});
        }catch(e){
            return ["erreur ici ? ", { message: e.message, stack: e.stack, name: e.name }];// metttre logs ici poru les erreurs ?
        }
    }

}
module.exports = CheckDomCleverGirl;