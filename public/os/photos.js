/* GENERATED FILE — DO NOT EDIT.
    Built by ~/.claude/skills/client-updates-page/console/build.py
    Edit the templates in that skill, then re-run:
      python3 ~/.claude/skills/client-updates-page/console/build.py updates-console.json
    Anything changed here is lost on the next build. */
/* Photo picker for the client console ("uploads": true in updates-console.json).
 *
 * Every photo is re-drawn on a canvas and saved as a new JPEG (longest side
 * <= 2000 px, quality 0.85) BEFORE it leaves the phone. Re-encoding drops all
 * EXIF, including GPS, so a customer's home location never reaches us, and it
 * turns iPhone HEIC into JPEG wherever the browser can read HEIC at all.
 *
 * Server side: the client's Worker, /api/uploads (Access-gated, private R2).
 *   TegoraPhotos.picker(el, {label, consent})  -> {count(), upload(kind, parent), reset()}
 *   TegoraPhotos.gallery(el, kind, parent, label)  shows photos already sent
 */
window.TegoraPhotos = (function () {
  var MAX = 10, EDGE = 2000, QUALITY = 0.85, MAX_BYTES = 10 * 1024 * 1024;
  var UNSUPPORTED = 'This photo format isn’t supported — please choose a JPG or PNG.';
  var n = 0;
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function decode(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); });
    }
    return new Promise(function (ok, fail) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () { URL.revokeObjectURL(u); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(u); fail(new Error('decode')); };
      img.src = u;
    });
  }

  /** File -> Promise<Blob> (clean JPEG). Rejects with a message a client can read. */
  function encode(file) {
    return decode(file).then(function (bmp) {
      var w = bmp.width, h = bmp.height;
      if (!w || !h) throw new Error(UNSUPPORTED);
      var s = Math.min(1, EDGE / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); // PNG transparency -> white, not black
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      if (bmp.close) bmp.close();
      return new Promise(function (ok, fail) {
        c.toBlob(function (b) {
          if (!b) return fail(new Error(UNSUPPORTED));
          if (b.size > MAX_BYTES) return fail(new Error('That photo is too large, even after shrinking it. Please choose another.'));
          ok(b);
        }, 'image/jpeg', QUALITY);
      });
    }, function () { throw new Error(UNSUPPORTED); });
  }

  function picker(el, opts) {
    opts = opts || {};
    var id = 'ph' + (++n), items = [], busy = false;
    el.classList.add('ph');
    el.innerHTML =
      '<label class="ph-add" for="' + id + '"><input type="file" id="' + id + '" accept="image/*" multiple />'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/></svg>'
      + '<span>' + esc(opts.button || 'Add photos') + '</span></label>'
      + '<ul class="ph-list" aria-label="Photos to send"></ul>'
      + (opts.consent ? '<label class="ph-consent"><input type="checkbox" /> OK to use these photos on our website and Google profile</label>' : '')
      + '<p class="ph-note">Location data is removed from each photo before it&rsquo;s sent. Up to ' + MAX + '.</p>'
      + '<p class="ph-status" role="status" aria-live="polite"></p>';
    var input = el.querySelector('input[type=file]'), list = el.querySelector('.ph-list'), status = el.querySelector('.ph-status');
    function say(t, bad) { status.textContent = t || ''; status.classList.toggle('is-err', !!bad); }

    function draw() {
      list.innerHTML = items.map(function (it, i) {
        return '<li><img src="' + it.url + '" alt="Photo ' + (i + 1) + ' for ' + esc(opts.label || 'this') + '" />'
          + '<button type="button" class="ph-rm" data-i="' + i + '" aria-label="Remove photo ' + (i + 1) + '">&times;</button></li>';
      }).join('');
    }
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.ph-rm'); if (!b || busy) return;
      var i = +b.getAttribute('data-i');
      URL.revokeObjectURL(items[i].url); items.splice(i, 1); draw(); say('Photo removed.');
      var next = list.querySelectorAll('.ph-rm')[Math.min(i, items.length - 1)];
      (next || input).focus();
    });
    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || []); input.value = '';
      if (!files.length) return;
      var room = MAX - items.length, skipped = Math.max(0, files.length - room);
      files = files.slice(0, Math.max(0, room));
      var bad = 0;
      say('Preparing ' + files.length + ' photo' + (files.length === 1 ? '' : 's') + '…');
      files.reduce(function (p, f) {
        return p.then(function () {
          return encode(f).then(function (b) { items.push({ blob: b, url: URL.createObjectURL(b) }); draw(); },
                                function () { bad++; });
        });
      }, Promise.resolve()).then(function () {
        var msg = [];
        if (bad) msg.push(UNSUPPORTED);
        if (skipped) msg.push('Up to ' + MAX + ' photos: ' + skipped + ' not added.');
        say(msg.length ? msg.join(' ') : items.length + ' photo' + (items.length === 1 ? '' : 's') + ' ready to send.', !!msg.length);
      });
    });

    return {
      count: function () { return items.length; },
      consent: function () { var c = el.querySelector('.ph-consent input'); return !!(c && c.checked); },
      /** Upload one by one. Resolves with the number sent; rejects on the first failure. */
      upload: function (kind, parent) {
        var consent = this.consent() ? 1 : 0, done = 0;
        busy = true; input.disabled = true;
        return items.reduce(function (p, it, i) {
          return p.then(function () {
            say('Uploading photo ' + (i + 1) + ' of ' + items.length + '…');
            return fetch('/api/uploads?kind=' + encodeURIComponent(kind) + '&parent=' + encodeURIComponent(parent) + '&consent=' + consent,
              { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'image/jpeg' }, body: it.blob })
              .then(function (r) {
                if (!r.ok) return r.json().catch(function () { return {}; }).then(function (d) { throw new Error(d.error || 'upload failed'); });
                done++;
              });
          });
        }, Promise.resolve()).then(function () { busy = false; input.disabled = false; items.splice(0, done).forEach(function (it) { URL.revokeObjectURL(it.url); }); draw(); say(done ? done + ' photo' + (done === 1 ? '' : 's') + ' sent.' : ''); return done; },
          function (e) { busy = false; input.disabled = false; items.splice(0, done).forEach(function (it) { URL.revokeObjectURL(it.url); }); draw(); e.sent = done; say('A photo didn’t upload (' + e.message + '). The rest are still here; try again.', true); throw e; });
      },
      reset: function () { items.forEach(function (it) { URL.revokeObjectURL(it.url); }); items = []; draw(); var c = el.querySelector('.ph-consent input'); if (c) c.checked = false; }
    };
  }

  /** Thumbnails of photos already sent (each opens full size in a new tab). */
  function gallery(el, kind, parent, label) {
    return fetch('/api/uploads?kind=' + encodeURIComponent(kind) + '&parent=' + encodeURIComponent(parent), { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : { uploads: [] }; })
      .then(function (d) {
        var u = d.uploads || []; if (!u.length) return 0;
        el.innerHTML = '<ul class="ph-list ph-list--sent">' + u.map(function (x, i) {
          var src = '/api/uploads/file?key=' + encodeURIComponent(x.key);
          return '<li><a href="' + src + '" target="_blank" rel="noopener"><img loading="lazy" src="' + src + '" alt="Photo ' + (i + 1) + ' for ' + esc(label || 'this') + '" /></a></li>';
        }).join('') + '</ul>';
        return u.length;
      }).catch(function () { return 0; });
  }

  return { picker: picker, gallery: gallery, encode: encode, MAX: MAX };
})();
