(() => {
  'use strict';

  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  
  function stableHash(str) {
      let hash = 5381;
      for (let i = 0; i < str.length; i++) {
          hash = ((hash << 5) + hash) + str.charCodeAt(i);
      }
      return (hash >>> 0).toString(16);
  }

  const rawToString = Function.prototype.toString;
  const disguise = new Map();
  
  const native = (fn, name) => {
      disguise.set(fn, `function ${name}() { [native code] }`);
      return fn;
  };
  
  Function.prototype.toString = new Proxy(rawToString, {
      apply(target, thisArg, args) {
          if (disguise.has(thisArg)) {
              return disguise.get(thisArg);
          }
          const result = Reflect.apply(target, thisArg, args);
          if (typeof result === 'string' && result.includes('[native code]')) {
              const name = thisArg.name || '';
              if (thisArg === rawToString || thisArg === Function.prototype.toString) {
                  return 'function toString() { [native code] }';
              }
              return `function ${name}() { [native code] }`;
          }
          return result;
      }
  });
  
  Function.prototype.toString.toString = new Proxy(rawToString, {
      apply() {
          return 'function toString() { [native code] }';
      }
  });

  const jamCanvasPixels = (canvas) => {
      if (canvas.width === 0 || canvas.height === 0) return canvas;
      try {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = canvas.width;
          tempCanvas.height = canvas.height;
          const tempCtx = tempCanvas.getContext('2d');
          tempCtx.drawImage(canvas, 0, 0);
          
          const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
          const data = imageData.data;
          
          for (let i = 0; i < data.length; i += 4) {
              if (Math.random() > 0.95) {
                  data[i]     = Math.max(0, Math.min(255, data[i]     + randomInt(-2, 2)));
                  data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + randomInt(-2, 2)));
                  data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + randomInt(-2, 2)));
              }
          }
          tempCtx.putImageData(imageData, 0, 0);
          return tempCanvas;
      } catch (e) {
          return canvas;
      }
  };

  const nativeToDataURL = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function(type, quality) {
      const jammedCanvas = jamCanvasPixels(this);
      const nativeResult = nativeToDataURL.apply(jammedCanvas, arguments);
      const seed = "fixed_canvas_seed_2026"; 
      const finalResult = nativeResult.substring(0, nativeResult.length - 10) + stableHash(nativeResult + seed);
      return finalResult;
  };
  HTMLCanvasElement.prototype.toDataURL.toString = function() { return 'function toDataURL() { [native code] }'; };

  const nativeToBlob = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function(callback, type, quality) {
      const jammedCanvas = jamCanvasPixels(this);
      return nativeToBlob.call(jammedCanvas, callback, type, quality);
  };

  const hookWebGLParam = function(originalFunc) {
      return function(parameter) {
          if (parameter === 37445) return 'Intel Inc.'; 
          if (parameter === 37446) return 'Intel Iris OpenGL Engine'; 
          return originalFunc.call(this, parameter);
      };
  };

  if (window.WebGLRenderingContext) {
      const origGetParam = window.WebGLRenderingContext.prototype.getParameter;
      window.WebGLRenderingContext.prototype.getParameter = hookWebGLParam(origGetParam);
  }
  if (window.WebGL2RenderingContext) {
      const origGetParam2 = window.WebGL2RenderingContext.prototype.getParameter;
      window.WebGL2RenderingContext.prototype.getParameter = hookWebGLParam(origGetParam2);
  }

  const navigatorOverrides = {
      hardwareConcurrency: 8,
      deviceMemory: 8,
      platform: 'Win32',
      languages: ['en-US', 'en'],
      maxTouchPoints: 0
  };

  for (const [key, value] of Object.entries(navigatorOverrides)) {
      try {
          Object.defineProperty(Navigator.prototype, key, {
              get: function() { return value; },
              configurable: true
          });
      } catch (e) {}
  }

  const screenOverrides = {
      width: 1920,
      height: 1080,
      availWidth: 1920,
      availHeight: 1040,
      colorDepth: 24,
      pixelDepth: 24
  };

  for (const [key, value] of Object.entries(screenOverrides)) {
      try {
          Object.defineProperty(Screen.prototype, key, {
              get: function() { return value; },
              configurable: true
          });
      } catch (e) {}
  }

  if (window.AudioBuffer) {
      const originalGetChannelData = AudioBuffer.prototype.getChannelData;
      AudioBuffer.prototype.getChannelData = function(channel) {
          const data = originalGetChannelData.call(this, channel);
          for (let i = 0; i < data.length; i += 100) {
              data[i] += (Math.random() - 0.5) * 0.0000001; 
          }
          return data;
      };
  }

  if (window.AudioContext || window.webkitAudioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const originalCreateOscillator = AudioCtx.prototype.createOscillator;
      
      AudioCtx.prototype.createOscillator = native(function createOscillator() {
          const osc = originalCreateOscillator.apply(this, arguments);
          const originalStart = osc.start;
          osc.start = native(function start(when) {
              return originalStart.call(this, when || 0); 
          }, 'start');
          osc.start.toString = function() { return 'function start() { [native code] }'; };
          return osc;
      }, 'createOscillator');
      AudioCtx.prototype.createOscillator.toString = function() { return 'function createOscillator() { [native code] }'; };
  }

  if (window.speechSynthesis) {
      const jpVoices = [
          {
              default: true,
              lang: "ja-JP",
              localService: true,
              name: "Microsoft Nanami - Japanese (Japan)",
              voiceURI: "Microsoft Nanami - Japanese (Japan)"
          },
          {
              default: false,
              lang: "ja-JP",
              localService: true,
              name: "Microsoft Ichiro - Japanese (Japan)",
              voiceURI: "Microsoft Ichiro - Japanese (Japan)"
          },
          {
              default: false,
              lang: "ja-JP",
              localService: false,
              name: "Google 日本語",
              voiceURI: "Google 日本語"
          }
      ];

      const originalGetVoices = SpeechSynthesis.prototype.getVoices;
      SpeechSynthesis.prototype.getVoices = native(function getVoices() {
          return jpVoices;
      }, 'getVoices');
      SpeechSynthesis.prototype.getVoices.toString = function() { return 'function getVoices() { [native code] }'; };

      setTimeout(() => {
          const event = new Event('voiceschanged');
          window.speechSynthesis.dispatchEvent(event);
      }, 50);
  }

  const targetTimezone = 'America/Los_Angeles';

  try {
      const OriginalDateTimeFormat = Intl.DateTimeFormat;
      const targetOffset = 480;

      const dateTimeFormatHandler = {
          construct(target, args) {
              let [locales, options] = args;
              options = options || {};
              options.timeZone = targetTimezone;
              return new target(locales, options);
          },
          apply(target, thisArg, args) {
              let [locales, options] = args;
              options = options || {};
              options.timeZone = targetTimezone;
              return target.apply(thisArg, [locales, options]);
          }
      };

      Intl.DateTimeFormat = new Proxy(OriginalDateTimeFormat, dateTimeFormatHandler);

      const originalResolvedOptions = OriginalDateTimeFormat.prototype.resolvedOptions;
      OriginalDateTimeFormat.prototype.resolvedOptions = function() {
          const result = originalResolvedOptions.apply(this, arguments);
          result.timeZone = targetTimezone;
          return result;
      };

      Date.prototype.getTimezoneOffset = function() {
          return targetOffset;
      };

      const originalDateToString = Date.prototype.toString;
      Date.prototype.toString = function() {
          const str = originalDateToString.apply(this, arguments);
          return str.replace(/GMT[+-]\d{4} \(.+\)/, `GMT-0800 (Pacific Standard Time)`);
      };

      const originalToLocaleString = Date.prototype.toLocaleString;
      Date.prototype.toLocaleString = function(locales, options) {
          options = options || {};
          options.timeZone = targetTimezone;
          return originalToLocaleString.call(this, locales, options);
      };
  } catch (e) {
      console.error("Timezone Spoof failed:", e);
  }

  if (window.__cjkFontGuardInstalled) return;
  window.__cjkFontGuardInstalled = true;

  let enabled = true;

  const HIDDEN = [
      'microsoft yahei', 'ms yahei', 'yahei', '微软雅黑',
      'dengxian', '等线', 'simsun', 'nsimsun', '宋体', '新宋体',
      'simhei', '黑体', 'kaiti', 'stkaiti', '楷体', '华文楷体',
      'fangsong', 'stfangsong', '仿宋', '华文仿宋',
      'stheiti', '华文黑体', 'stsong', '华文宋体', 'stzhongsong', '华文中宋',
      'songti sc', 'songti tc', 'hiragino sans gb', '冬青黑体',
      'pingfang sc', '苹方-简', '苹方',
      'noto sans cjk sc', 'noto serif cjk sc',
      'source han sans sc', 'source han serif sc',
      '思源黑体', '思源宋体', 'wenquanyi', '文泉驿',
      'pingfang tc', 'pingfang hk', '苹方-繁', '苹方-港',
      'mingliu', 'pmingliu', '细明体', '新细明体', '細明體', '新細明體',
      'dfkai-sb', '标楷体', '標楷體', 'kaiti tc', 'kaiti hk',
      'microsoft jhenghei', '微软正黑体', '微軟正黑體',
      'arial unicode ms',
  ].map(s => s.toLowerCase());

  const isHiddenFamily = (fam) => {
      const f = String(fam).toLowerCase().replace(/["']/g, '').trim();
      return f !== '' && HIDDEN.some(h => f.includes(h));
  };

  const probe = document.createElement('i');

  const analyze = (value) => {
      probe.style.cssText = '';
      probe.style.font = value;
      const list = probe.style.fontFamily;
      if (!list) return null;
      const fams = list.split(',').map(s => s.trim());
      return { fams, kept: fams.filter(f => !isHiddenFamily(f)) };
  };

  const sanitizeFont = (value) => {
      if (typeof value !== 'string') return value;
      const r = analyze(value);
      if (!r || r.kept.length === r.fams.length) return value;
      probe.style.fontFamily = r.kept.length ? r.kept.join(', ') : 'serif';
      return probe.style.font;
  };

  const hookFontAccessor = (proto) => {
      const desc = Object.getOwnPropertyDescriptor(proto, 'font');
      if (!desc || !desc.get || !desc.set) return;
      const echo = new WeakMap();
      Object.defineProperty(proto, 'font', {
          get: native(function font() {
              return echo.has(this) ? echo.get(this) : desc.get.call(this);
          }, 'get font'),
          set: native(function font(v) {
              const s = String(v);
              desc.set.call(this, s);
              echo.set(this, desc.get.call(this));
              desc.set.call(this, enabled ? sanitizeFont(s) : s);
          }, 'set font'),
          enumerable: desc.enumerable,
          configurable: desc.configurable,
      });
  };
  hookFontAccessor(CanvasRenderingContext2D.prototype);
  if (typeof OffscreenCanvasRenderingContext2D !== 'undefined') {
      hookFontAccessor(OffscreenCanvasRenderingContext2D.prototype);
  }

  if (typeof FontFaceSet !== 'undefined') {
      const origCheck = FontFaceSet.prototype.check;
      FontFaceSet.prototype.check = native(function check(font, text) {
          if (enabled && typeof font === 'string') {
              const r = analyze(font);
              if (r && r.fams.length && r.kept.length === 0) return false;
              return origCheck.call(this, sanitizeFont(font), text);
          }
          return origCheck.call(this, font, text);
      }, 'check');

      const origLoad = FontFaceSet.prototype.load;
      FontFaceSet.prototype.load = native(function load(font, text) {
          if (enabled && typeof font === 'string') {
              const r = analyze(font);
              if (r && r.fams.length && r.kept.length === 0) return Promise.resolve([]);
              return origLoad.call(this, sanitizeFont(font), text);
          }
          return origLoad.call(this, font, text);
      }, 'load');
  }

  if (window.FontFace) {
      const RealFontFace = window.FontFace;
      window.FontFace = new Proxy(RealFontFace, {
          construct(target, args) {
              const src = args[1];
              if (enabled && typeof src === 'string' &&
                  HIDDEN.some(h => src.toLowerCase().includes(h))) {
                  args = [args[0], 'local("cjk-guard-blocked")', ...args.slice(2)];
              }
              return new target(...args);
          },
      });
  }

  window.addEventListener('__cjkFontGuardSet', (e) => { enabled = !!e.detail; });

  console.log('[Privacy Guard] 所有指纹防护功能已激活');
})();
