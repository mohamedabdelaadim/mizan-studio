/* Ripple: the pointer drops water rings that push the pixels outward. Also the "pond ripple". Original code, WebGL.
   fxRipple(img, { strength: 1, speed: 0.55, gap: 70, auto: 0 })   auto = seconds between self-made drops (pond)
   Touch: tap or drag. Canvas shows only while rings are alive. Reduced motion or no WebGL: plain photo. */
function fxRipple(img, opts) {
  const o = Object.assign({ strength: 1, speed: 0.55, gap: 70, auto: 0 }, opts);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start = () => {
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl");
    if (!gl) return;
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;pointer-events:none;display:none";
    img.parentNode.style.position ||= "relative";
    img.after(cv);
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D img;uniform vec2 cover;uniform float asp,k,speed;uniform vec3 drop[6];
      void main(){vec2 off=vec2(0.);float light=0.;
      for(int i=0;i<6;i++){float age=drop[i].z;if(age<0.||age>2.2)continue;vec2 d=(v-drop[i].xy)*vec2(asp,1.);float r=length(d);float x=r-age*speed;
        float w=sin(x*75.)*exp(-x*x*180.)*(1.-age/2.2);off+=(d/(r+.001))*w;light+=w;}
      vec3 c=texture2D(img,(v-.5)*cover+.5-off*k).rgb;gl_FragColor=vec4(c+light*.12,1.);}`));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch { cv.remove(); return; }
    const u = (n) => gl.getUniformLocation(pr, n);
    gl.uniform1f(u("k"), 0.028 * o.strength);
    gl.uniform1f(u("speed"), o.speed);
    const drops = [], data = new Float32Array(18);
    let raf = 0, seen = false, last = null;
    new ResizeObserver(() => {
      const w = img.offsetWidth, h = img.offsetHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
      Object.assign(cv.style, { left: img.offsetLeft + "px", top: img.offsetTop + "px", width: w + "px", height: h + "px", borderRadius: getComputedStyle(img).borderRadius });
      cv.width = w * dpr; cv.height = h * dpr;
      gl.viewport(0, 0, cv.width, cv.height);
      const a = w / h, b = img.naturalWidth / img.naturalHeight;
      gl.uniform2f(u("cover"), a < b ? a / b : 1, a < b ? 1 : b / a);
      gl.uniform1f(u("asp"), a);
    }).observe(img);
    const step = (now) => {
      let alive = false;
      for (let i = 0; i < 6; i++) {
        const d = drops[i], age = d ? (now - d[2]) / 1000 : 9;
        data.set(d && age < 2.2 ? [d[0], d[1], Math.max(0, age)] : [0, 0, -1], i * 3);
        alive ||= age < 2.2;
      }
      gl.uniform3fv(u("drop[0]"), data);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cv.style.display = alive ? "block" : "none";
      raf = alive ? requestAnimationFrame(step) : 0;
    };
    const add = (x, y) => {
      drops.unshift([x, y, performance.now()]);
      drops.length = Math.min(drops.length, 6);
      if (!raf) { cv.style.display = "block"; raf = requestAnimationFrame(step); }
    };
    const host = img.parentNode;
    const move = (e, force) => {
      const b = img.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (!force && last && Math.hypot(x - last[0], y - last[1]) < o.gap) return;
      last = [x, y];
      add(x / b.width, y / b.height);
    };
    host.addEventListener("pointermove", (e) => move(e), { passive: true });
    host.addEventListener("pointerdown", (e) => move(e, true), { passive: true });
    if (o.auto) {
      new IntersectionObserver((es) => (seen = es[0].isIntersecting)).observe(img);
      setInterval(() => seen && !document.hidden && add(0.15 + Math.random() * 0.7, 0.2 + Math.random() * 0.6), o.auto * 1000);
    }
  };
  img.complete && img.naturalWidth ? start() : img.addEventListener("load", start, { once: true });
}

export default fxRipple;
