class AddScriptCleverGirl{

    
    static async injectHandlerScript(context){
        await context.addInitScript(`
            (function() {
              // Map : element -> { type -> [handlers] }
              window.__eventRegistry = window.__eventRegistry || new WeakMap();
            
              const origAdd = EventTarget.prototype.addEventListener;
              EventTarget.prototype.addEventListener = function(type, handler, options) {
                try {
                  // store handler
                  let map = window.__eventRegistry.get(this);
                  if (!map) {
                    map = Object.create(null);
                    window.__eventRegistry.set(this, map);
                  }
                  if (!map[type]) map[type] = [];
                  map[type].push({ handler, options });
                } catch (e) {
                  // ignore any weird cross-origin or frozen objects
                }
                return origAdd.call(this, type, handler, options);
              };
            
              // helper pour invoquer les handlers enregistrés sur un element
              window.__invokeHandlers = function(target, type, event) {
                try {
                  const map = window.__eventRegistry.get(target);
                  if (!map || !map[type]) return 0;
                  const list = map[type].slice(); // clone
                  for (const rec of list) {
                    try {
                      rec.handler.call(target, event);
                    } catch (e) {
                      console.error('handler invoke error', e);
                    }
                  }
                  return list.length;
                } catch (e) {
                  return 0;
                }
              };
            
              // API publique : replay submit (selector optional)
              window.__replaySubmit = function(selector) {
                // créer un faux event submit
                const ev = new Event('submit', { bubbles: true, cancelable: true });
                ev.synthetic = true; // marque que c'est synthétique si besoin
                let total = 0;
            
                if (selector) {
                  const el = document.querySelector(selector);
                  if (el) total += window.__invokeHandlers(el, 'submit', ev);
                } else {
                  // 1) tenter sur tous les forms
                  const forms = Array.from(document.querySelectorAll('form'));
                  for (const f of forms) total += window.__invokeHandlers(f, 'submit', ev);
                  // 2) fallback : tenter sur document
                  total += window.__invokeHandlers(document, 'submit', ev);
                  // 3) fallback : trouver éléments avec type=submit et invoquer click handlers
                  const submits = Array.from(document.querySelectorAll('button[type=submit], input[type=submit], [role=button]'));
                  for (const b of submits) total += window.__invokeHandlers(b, 'click', new MouseEvent('click', { bubbles: true }));
                }
            
                return total;
              };
            
              // helper pour invoquer des handlers de type custom (ex: ngSubmit)
              window.__replayEvent = function(type, selector) {
                const ev = new Event(type, { bubbles: true, cancelable: true });
                let total = 0;
                if (selector) {
                  const el = document.querySelector(selector);
                  if (el) total += window.__invokeHandlers(el, type, ev);
                } else {
                  const els = Array.from(document.querySelectorAll('*'));
                  for (const el of els) total += window.__invokeHandlers(el, type, ev);
                }
                return total;
              };
            })();  
        `);
    }
}  
module.exports = AddScriptCleverGirl;
   