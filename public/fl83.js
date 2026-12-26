/*! WebGL fluid — MIT License, Copyright (c) 2017 Pavel Dobryakov, adapted by Thomas Kabalin; ASB changes (c) @asbhaibsr. Full license: /g/fluid/LICENSE.txt */
window.ASBFluid=function(m,Ee){var g={};function Re(){let n=O(m.clientWidth),U=O(m.clientHeight);return m.width!=n||m.height!=U?(m.width=n,m.height=U,!0):!1}function O(n){let U=window.devicePixelRatio||1;return Math.floor(n*U)}function pe(n){function U(){this.id=-1,this.texcoordX=0,this.texcoordY=0,this.prevTexcoordX=0,this.prevTexcoordY=0,this.deltaX=0,this.deltaY=0,this.down=!1,this.moved=!1,this.color=[30,0,300]}let M=[],k=[];M.push(new U);const{gl:t,ext:h}=ge(m);De()&&(n.DYE_RESOLUTION=Math.min(n.DYE_RESOLUTION,512)),h.supportLinearFiltering||(n.DYE_RESOLUTION=512,n.SHADING=!1,n.BLOOM=!1,n.SUNRAYS=!1);function ge(e){const i={alpha:!0,depth:!1,stencil:!1,antialias:!1,preserveDrawingBuffer:!1};let r=e.getContext("webgl2",i);const o=!!r;o||(r=e.getContext("webgl",i)||e.getContext("experimental-webgl",i));let a,u;o?(r.getExtension("EXT_color_buffer_float"),u=r.getExtension("OES_texture_float_linear")):(a=r.getExtension("OES_texture_half_float"),u=r.getExtension("OES_texture_half_float_linear")),r.clearColor(0,0,0,1);const l=o?r.HALF_FLOAT:a.HALF_FLOAT_OES;let c,s,S;return o?(c=D(r,r.RGBA16F,r.RGBA,l),s=D(r,r.RG16F,r.RG,l),S=D(r,r.R16F,r.RED,l)):(c=D(r,r.RGBA,r.RGBA,l),s=D(r,r.RGBA,r.RGBA,l),S=D(r,r.RGBA,r.RGBA,l)),{gl:r,ext:{formatRGBA:c,formatRG:s,formatR:S,halfFloatTexType:l,supportLinearFiltering:u}}}function D(e,i,r,o){if(!Se(e,i,r,o))switch(i){case e.R16F:return D(e,e.RG16F,e.RG,o);case e.RG16F:return D(e,e.RGBA16F,e.RGBA,o);default:return null}return{internalFormat:i,format:r}}function Se(e,i,r,o){let a=e.createTexture();e.bindTexture(e.TEXTURE_2D,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,i,4,4,0,r,o,null);let u=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,u),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,a,0),e.checkFramebufferStatus(e.FRAMEBUFFER)==e.FRAMEBUFFER_COMPLETE}function De(){return/Mobi|Android/i.test(navigator.userAgent)}function gt(){let e=N(n.CAPTURE_RESOLUTION),i=p(e.width,e.height,h.formatRGBA.internalFormat,h.formatRGBA.format,h.halfFloatTexType,t.NEAREST);he(i);let r=Ae(i);r=ye(r,i.width,i.height);let a=_e(r,i.width,i.height).toDataURL();be("fluid.png",a),URL.revokeObjectURL(a)}function Ae(e){t.bindFramebuffer(t.FRAMEBUFFER,e.fbo);let i=e.width*e.height*4,r=new Float32Array(i);return t.readPixels(0,0,e.width,e.height,t.RGBA,t.FLOAT,r),r}function ye(e,i,r){let o=new Uint8Array(e.length),a=0;for(let u=r-1;u>=0;u--)for(let l=0;l<i;l++){let c=u*i*4+l*4;o[c+0]=C(e[a+0])*255,o[c+1]=C(e[a+1])*255,o[c+2]=C(e[a+2])*255,o[c+3]=C(e[a+3])*255,a+=4}return o}function C(e){return Math.min(Math.max(e,0),1)}function _e(e,i,r){let o=document.createElement("canvas"),a=o.getContext("2d");o.width=i,o.height=r;let u=a.createImageData(i,r);return u.data.set(e),a.putImageData(u,0,0),o}function be(e,i){let r=document.createElement("a");r.download=e,r.href=i,document.body.appendChild(r),r.click(),document.body.removeChild(r)}class Fe{constructor(i,r){this.vertexShader=i,this.fragmentShaderSource=r,this.programs=[],this.activeProgram=null,this.uniforms=[]}setKeywords(i){let r=0;for(let a=0;a<i.length;a++)r+=pt(i[a]);let o=this.programs[r];if(o==null){let a=d(t.FRAGMENT_SHADER,this.fragmentShaderSource,i);o=oe(this.vertexShader,a),this.programs[r]=o}o!=this.activeProgram&&(this.uniforms=ae(o),this.activeProgram=o)}bind(){t.useProgram(this.activeProgram)}}class T{constructor(i,r){this.uniforms={},this.program=oe(i,r),this.uniforms=ae(this.program)}bind(){t.useProgram(this.program)}}function oe(e,i){let r=t.createProgram();return t.attachShader(r,e),t.attachShader(r,i),t.linkProgram(r),t.getProgramParameter(r,t.LINK_STATUS)||console.trace(t.getProgramInfoLog(r)),r}function ae(e){let i=[],r=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let o=0;o<r;o++){let a=t.getActiveUniform(e,o).name;i[a]=t.getUniformLocation(e,a)}return i}function d(e,i,r){i=Ue(i,r);const o=t.createShader(e);return t.shaderSource(o,i),t.compileShader(o),t.getShaderParameter(o,t.COMPILE_STATUS)||console.trace(t.getShaderInfoLog(o)),o}function Ue(e,i){if(i==null)return e;let r="";return i.forEach(o=>{r+="#define "+o+`
`}),r+e}const x=d(t.VERTEX_SHADER,`
    precision highp float;

    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform vec2 texelSize;

    void main () {
        vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.0);
        vR = vUv + vec2(texelSize.x, 0.0);
        vT = vUv + vec2(0.0, texelSize.y);
        vB = vUv - vec2(0.0, texelSize.y);
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`),Le=d(t.VERTEX_SHADER,`
    precision highp float;

    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform vec2 texelSize;

    void main () {
        vUv = aPosition * 0.5 + 0.5;
        float offset = 1.33333333;
        vL = vUv - texelSize * offset;
        vR = vUv + texelSize * offset;
        gl_Position = vec4(aPosition, 0.0, 1.0);
    }
`),Be=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform sampler2D uTexture;

    void main () {
        vec4 sum = texture2D(uTexture, vUv) * 0.29411764;
        sum += texture2D(uTexture, vL) * 0.35294117;
        sum += texture2D(uTexture, vR) * 0.35294117;
        gl_FragColor = sum;
    }
`),we=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    uniform sampler2D uTexture;

    void main () {
        gl_FragColor = texture2D(uTexture, vUv);
    }
`),Pe=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    uniform float value;

    void main () {
        gl_FragColor = value * texture2D(uTexture, vUv);
    }
`),Ne=d(t.FRAGMENT_SHADER,`
    precision mediump float;

    uniform vec4 color;

    void main () {
        gl_FragColor = color;
    }
`),Oe=d(t.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float aspectRatio;

    #define SCALE 25.0

    void main () {
        vec2 uv = floor(vUv * SCALE * vec2(aspectRatio, 1.0));
        float v = mod(uv.x + uv.y, 2.0);
        v = v * 0.1 + 0.8;
        gl_FragColor = vec4(vec3(v), 1.0);
    }
`),Me=`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform sampler2D uBloom;
    uniform sampler2D uSunrays;
    uniform sampler2D uDithering;
    uniform vec2 ditherScale;
    uniform vec2 texelSize;

    vec3 linearToGamma (vec3 color) {
        color = max(color, vec3(0));
        return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0));
    }

    void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;

    #ifdef SHADING
        vec3 lc = texture2D(uTexture, vL).rgb;
        vec3 rc = texture2D(uTexture, vR).rgb;
        vec3 tc = texture2D(uTexture, vT).rgb;
        vec3 bc = texture2D(uTexture, vB).rgb;

        float dx = length(rc) - length(lc);
        float dy = length(tc) - length(bc);

        vec3 n = normalize(vec3(dx, dy, length(texelSize)));
        vec3 l = vec3(0.0, 0.0, 1.0);

        float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
        c *= diffuse;
    #endif

    #ifdef BLOOM
        vec3 bloom = texture2D(uBloom, vUv).rgb;
    #endif

    #ifdef SUNRAYS
        float sunrays = texture2D(uSunrays, vUv).r;
        c *= sunrays;
    #ifdef BLOOM
        bloom *= sunrays;
    #endif
    #endif

    #ifdef BLOOM
        float noise = texture2D(uDithering, vUv * ditherScale).r;
        noise = noise * 2.0 - 1.0;
        bloom += noise / 255.0;
        bloom = linearToGamma(bloom);
        c += bloom;
    #endif

        float a = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c, a);
    }
`,Ce=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform vec3 curve;
    uniform float threshold;

    void main () {
        vec3 c = texture2D(uTexture, vUv).rgb;
        float br = max(c.r, max(c.g, c.b));
        float rq = clamp(br - curve.x, 0.0, curve.y);
        rq = curve.z * rq * rq;
        c *= max(rq, br - threshold) / max(br, 0.0001);
        gl_FragColor = vec4(c, 0.0);
    }
`),Ie=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;

    void main () {
        vec4 sum = vec4(0.0);
        sum += texture2D(uTexture, vL);
        sum += texture2D(uTexture, vR);
        sum += texture2D(uTexture, vT);
        sum += texture2D(uTexture, vB);
        sum *= 0.25;
        gl_FragColor = sum;
    }
`),ze=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform float intensity;

    void main () {
        vec4 sum = vec4(0.0);
        sum += texture2D(uTexture, vL);
        sum += texture2D(uTexture, vR);
        sum += texture2D(uTexture, vT);
        sum += texture2D(uTexture, vB);
        sum *= 0.25;
        gl_FragColor = sum * intensity;
    }
`),Xe=d(t.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;

    void main () {
        vec4 c = texture2D(uTexture, vUv);
        float br = max(c.r, max(c.g, c.b));
        c.a = 1.0 - min(max(br * 20.0, 0.0), 0.8);
        gl_FragColor = c;
    }
`),Ge=d(t.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float weight;

    #define ITERATIONS 16

    void main () {
        float Density = 0.3;
        float Decay = 0.95;
        float Exposure = 0.7;

        vec2 coord = vUv;
        vec2 dir = vUv - 0.5;

        dir *= 1.0 / float(ITERATIONS) * Density;
        float illuminationDecay = 1.0;

        float color = texture2D(uTexture, vUv).a;

        for (int i = 0; i < ITERATIONS; i++)
        {
            coord -= dir;
            float col = texture2D(uTexture, coord).a;
            color += col * illuminationDecay * weight;
            illuminationDecay *= Decay;
        }

        gl_FragColor = vec4(color * Exposure, 0.0, 0.0, 1.0);
    }
`),Ye=d(t.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform vec2 point;
    uniform float radius;

    void main () {
        vec2 p = vUv - point.xy;
        p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        vec3 base = texture2D(uTarget, vUv).xyz;
        gl_FragColor = vec4(base + splat, 1.0);
    }
`),He=d(t.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform vec2 dyeTexelSize;
    uniform float dt;
    uniform float dissipation;

    vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
        vec2 st = uv / tsize - 0.5;

        vec2 iuv = floor(st);
        vec2 fuv = fract(st);

        vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
        vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
        vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
        vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);

        return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }

    void main () {
    #ifdef MANUAL_FILTERING
        vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
        vec4 result = bilerp(uSource, coord, dyeTexelSize);
    #else
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = texture2D(uSource, coord);
    #endif
        float decay = 1.0 + dissipation * dt;
        gl_FragColor = result / decay;
    }`,h.supportLinearFiltering?null:["MANUAL_FILTERING"]),Ve=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;

    void main () {
        float L = texture2D(uVelocity, vL).x;
        float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y;
        float B = texture2D(uVelocity, vB).y;

        vec2 C = texture2D(uVelocity, vUv).xy;
        if (vL.x < 0.0) { L = -C.x; }
        if (vR.x > 1.0) { R = -C.x; }
        if (vT.y > 1.0) { T = -C.y; }
        if (vB.y < 0.0) { B = -C.y; }

        float div = 0.5 * (R - L + T - B);
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
`),ke=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;

    void main () {
        float L = texture2D(uVelocity, vL).y;
        float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x;
        float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B;
        gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
    }
`),We=d(t.FRAGMENT_SHADER,`
    precision highp float;
    precision highp sampler2D;

    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float curl;
    uniform float dt;

    void main () {
        float L = texture2D(uCurl, vL).x;
        float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x;
        float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;

        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        force *= curl * C;
        force.y *= -1.0;

        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity += force * dt;
        velocity = min(max(velocity, -1000.0), 1000.0);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
`),Ke=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;

    void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        float C = texture2D(uPressure, vUv).x;
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + B + T - divergence) * 0.25;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
`),qe=d(t.FRAGMENT_SHADER,`
    precision mediump float;
    precision mediump sampler2D;

    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;

    void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
`),v=(t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),t.STATIC_DRAW),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),t.STATIC_DRAW),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.enableVertexAttribArray(0),(e,i=!1)=>{e==null?(t.viewport(0,0,t.drawingBufferWidth,t.drawingBufferHeight),t.bindFramebuffer(t.FRAMEBUFFER,null)):(t.viewport(0,0,e.width,e.height),t.bindFramebuffer(t.FRAMEBUFFER,e.fbo)),i&&(t.clearColor(0,0,0,1),t.clear(t.COLOR_BUFFER_BIT)),t.drawElements(t.TRIANGLES,6,t.UNSIGNED_SHORT,0)});function St(){let e=t.checkFramebufferStatus(t.FRAMEBUFFER);e!=t.FRAMEBUFFER_COMPLETE&&console.trace("Framebuffer error: "+e)}let E,f,W,K,A,q,b=[],I,ne,ue=Ze("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==");const w=new T(Le,Be),le=new T(x,we),j=new T(x,Pe),fe=new T(x,Ne),ce=new T(x,Oe),z=new T(x,Ce),P=new T(x,Ie),X=new T(x,ze),se=new T(x,Xe),J=new T(x,Ge),y=new T(x,Ye),R=new T(x,He),Q=new T(x,Ve),Z=new T(x,ke),L=new T(x,We),G=new T(x,Ke),Y=new T(x,qe),_=new Fe(x,Me);function me(){let e=N(n.SIM_RESOLUTION),i=N(n.DYE_RESOLUTION);const r=h.halfFloatTexType,o=h.formatRGBA,a=h.formatRG,u=h.formatR,l=h.supportLinearFiltering?t.LINEAR:t.NEAREST;t.disable(t.BLEND),E==null?E=$(i.width,i.height,o.internalFormat,o.format,r,l):E=ve(E,i.width,i.height,o.internalFormat,o.format,r,l),f==null?f=$(e.width,e.height,a.internalFormat,a.format,r,l):f=ve(f,e.width,e.height,a.internalFormat,a.format,r,l),W=p(e.width,e.height,u.internalFormat,u.format,r,t.NEAREST),K=p(e.width,e.height,u.internalFormat,u.format,r,t.NEAREST),A=$(e.width,e.height,u.internalFormat,u.format,r,t.NEAREST),je(),Je()}function je(){let e=N(n.BLOOM_RESOLUTION);const i=h.halfFloatTexType,r=h.formatRGBA,o=h.supportLinearFiltering?t.LINEAR:t.NEAREST;q=p(e.width,e.height,r.internalFormat,r.format,i,o),b.length=0;for(let a=0;a<n.BLOOM_ITERATIONS;a++){let u=e.width>>a+1,l=e.height>>a+1;if(u<2||l<2)break;let c=p(u,l,r.internalFormat,r.format,i,o);b.push(c)}}function Je(){let e=N(n.SUNRAYS_RESOLUTION);const i=h.halfFloatTexType,r=h.formatR,o=h.supportLinearFiltering?t.LINEAR:t.NEAREST;I=p(e.width,e.height,r.internalFormat,r.format,i,o),ne=p(e.width,e.height,r.internalFormat,r.format,i,o)}function p(e,i,r,o,a,u){t.activeTexture(t.TEXTURE0);let l=t.createTexture();t.bindTexture(t.TEXTURE_2D,l),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,u),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,u),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texImage2D(t.TEXTURE_2D,0,r,e,i,0,o,a,null);let c=t.createFramebuffer();t.bindFramebuffer(t.FRAMEBUFFER,c),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,l,0),t.viewport(0,0,e,i),t.clear(t.COLOR_BUFFER_BIT);let s=1/e,S=1/i;return{texture:l,fbo:c,width:e,height:i,texelSizeX:s,texelSizeY:S,attach(F){return t.activeTexture(t.TEXTURE0+F),t.bindTexture(t.TEXTURE_2D,l),F}}}function $(e,i,r,o,a,u){let l=p(e,i,r,o,a,u),c=p(e,i,r,o,a,u);return{width:e,height:i,texelSizeX:l.texelSizeX,texelSizeY:l.texelSizeY,get read(){return l},set read(s){l=s},get write(){return c},set write(s){c=s},swap(){let s=l;l=c,c=s}}}function Qe(e,i,r,o,a,u,l){let c=p(i,r,o,a,u,l);return le.bind(),t.uniform1i(le.uniforms.uTexture,e.attach(0)),v(c),c}function ve(e,i,r,o,a,u,l){return e.width==i&&e.height==r||(e.read=Qe(e.read,i,r,o,a,u,l),e.write=p(i,r,o,a,u,l),e.width=i,e.height=r,e.texelSizeX=1/i,e.texelSizeY=1/r),e}function Ze(e){let i=t.createTexture();t.bindTexture(t.TEXTURE_2D,i),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.REPEAT),t.texImage2D(t.TEXTURE_2D,0,t.RGB,1,1,0,t.RGB,t.UNSIGNED_BYTE,new Uint8Array([255,255,255]));let r={texture:i,width:1,height:1,attach(a){return t.activeTexture(t.TEXTURE0+a),t.bindTexture(t.TEXTURE_2D,i),a}},o=new Image;return o.onload=()=>{r.width=o.width,r.height=o.height,t.bindTexture(t.TEXTURE_2D,i),t.texImage2D(t.TEXTURE_2D,0,t.RGB,t.RGB,t.UNSIGNED_BYTE,o)},o.src=e,r}function $e(){let e=[];n.SHADING&&e.push("SHADING"),n.BLOOM&&e.push("BLOOM"),n.SUNRAYS&&e.push("SUNRAYS"),_.setKeywords(e)}$e(),me(),Te(parseInt(Math.random()*20)+5);let ee=Date.now(),H=0;var B=!0,de=Date.now()+(n.IDLE_MS||9e3);function te(){de=Date.now()+(n.IDLE_MS||9e3),!B&&g.on&&!document.hidden&&(B=!0,ee=Date.now(),requestAnimationFrame(re))}g.on=!0,g.visible=function(e){g.on=!!e,e?te():B=!1},g.stop=function(){g.on=!1,B=!1},re();function re(){if(!B)return;if(Date.now()>de){B=!1;return}const e=et();Re()&&me(),tt(e),rt(),n.PAUSED||it(e),he(null),requestAnimationFrame(re)}function et(){let e=Date.now(),i=(e-ee)/1e3;return i=Math.min(i,.016666),ee=e,i}function tt(e){n.COLORFUL&&(H+=e*n.COLOR_UPDATE_SPEED,H>=1&&(H=Et(H,0,1),M.forEach(i=>{i.color=ie()})))}function rt(){k.length>0&&Te(k.pop()),M.forEach(e=>{e.moved&&(e.moved=!1,ft(e))})}function it(e){t.disable(t.BLEND),Z.bind(),t.uniform2f(Z.uniforms.texelSize,f.texelSizeX,f.texelSizeY),t.uniform1i(Z.uniforms.uVelocity,f.read.attach(0)),v(K),L.bind(),t.uniform2f(L.uniforms.texelSize,f.texelSizeX,f.texelSizeY),t.uniform1i(L.uniforms.uVelocity,f.read.attach(0)),t.uniform1i(L.uniforms.uCurl,K.attach(1)),t.uniform1f(L.uniforms.curl,n.CURL),t.uniform1f(L.uniforms.dt,e),v(f.write),f.swap(),Q.bind(),t.uniform2f(Q.uniforms.texelSize,f.texelSizeX,f.texelSizeY),t.uniform1i(Q.uniforms.uVelocity,f.read.attach(0)),v(W),j.bind(),t.uniform1i(j.uniforms.uTexture,A.read.attach(0)),t.uniform1f(j.uniforms.value,n.PRESSURE),v(A.write),A.swap(),G.bind(),t.uniform2f(G.uniforms.texelSize,f.texelSizeX,f.texelSizeY),t.uniform1i(G.uniforms.uDivergence,W.attach(0));for(let r=0;r<n.PRESSURE_ITERATIONS;r++)t.uniform1i(G.uniforms.uPressure,A.read.attach(1)),v(A.write),A.swap();Y.bind(),t.uniform2f(Y.uniforms.texelSize,f.texelSizeX,f.texelSizeY),t.uniform1i(Y.uniforms.uPressure,A.read.attach(0)),t.uniform1i(Y.uniforms.uVelocity,f.read.attach(1)),v(f.write),f.swap(),R.bind(),t.uniform2f(R.uniforms.texelSize,f.texelSizeX,f.texelSizeY),h.supportLinearFiltering||t.uniform2f(R.uniforms.dyeTexelSize,f.texelSizeX,f.texelSizeY);let i=f.read.attach(0);t.uniform1i(R.uniforms.uVelocity,i),t.uniform1i(R.uniforms.uSource,i),t.uniform1f(R.uniforms.dt,e),t.uniform1f(R.uniforms.dissipation,n.VELOCITY_DISSIPATION),v(f.write),f.swap(),h.supportLinearFiltering||t.uniform2f(R.uniforms.dyeTexelSize,E.texelSizeX,E.texelSizeY),t.uniform1i(R.uniforms.uVelocity,f.read.attach(0)),t.uniform1i(R.uniforms.uSource,E.read.attach(1)),t.uniform1f(R.uniforms.dissipation,n.DENSITY_DISSIPATION),v(E.write),E.swap()}function he(e){n.BLOOM&&nt(E.read,q),n.SUNRAYS&&(ut(E.read,E.write,I),lt(I,ne,1)),e==null||!n.TRANSPARENT?(t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.enable(t.BLEND)):t.disable(t.BLEND),n.TRANSPARENT||ot(e,xt(n.BACK_COLOR)),at(e)}function ot(e,i){fe.bind(),t.uniform4f(fe.uniforms.color,i.r,i.g,i.b,1),v(e)}function Dt(e){ce.bind(),t.uniform1f(ce.uniforms.aspectRatio,m.width/m.height),v(e)}function at(e){let i=e==null?t.drawingBufferWidth:e.width,r=e==null?t.drawingBufferHeight:e.height;if(_.bind(),n.SHADING&&t.uniform2f(_.uniforms.texelSize,1/i,1/r),t.uniform1i(_.uniforms.uTexture,E.read.attach(0)),n.BLOOM){t.uniform1i(_.uniforms.uBloom,q.attach(1)),t.uniform1i(_.uniforms.uDithering,ue.attach(2));let o=Rt(ue,i,r);t.uniform2f(_.uniforms.ditherScale,o.x,o.y)}n.SUNRAYS&&t.uniform1i(_.uniforms.uSunrays,I.attach(3)),v(e)}function nt(e,i){if(b.length<2)return;let r=i;t.disable(t.BLEND),z.bind();let o=n.BLOOM_THRESHOLD*n.BLOOM_SOFT_KNEE+1e-4,a=n.BLOOM_THRESHOLD-o,u=o*2,l=.25/o;t.uniform3f(z.uniforms.curve,a,u,l),t.uniform1f(z.uniforms.threshold,n.BLOOM_THRESHOLD),t.uniform1i(z.uniforms.uTexture,e.attach(0)),v(r),P.bind();for(let c=0;c<b.length;c++){let s=b[c];t.uniform2f(P.uniforms.texelSize,r.texelSizeX,r.texelSizeY),t.uniform1i(P.uniforms.uTexture,r.attach(0)),v(s),r=s}t.blendFunc(t.ONE,t.ONE),t.enable(t.BLEND);for(let c=b.length-2;c>=0;c--){let s=b[c];t.uniform2f(P.uniforms.texelSize,r.texelSizeX,r.texelSizeY),t.uniform1i(P.uniforms.uTexture,r.attach(0)),t.viewport(0,0,s.width,s.height),v(s),r=s}t.disable(t.BLEND),X.bind(),t.uniform2f(X.uniforms.texelSize,r.texelSizeX,r.texelSizeY),t.uniform1i(X.uniforms.uTexture,r.attach(0)),t.uniform1f(X.uniforms.intensity,n.BLOOM_INTENSITY),v(i)}function ut(e,i,r){t.disable(t.BLEND),se.bind(),t.uniform1i(se.uniforms.uTexture,e.attach(0)),v(i),J.bind(),t.uniform1f(J.uniforms.weight,n.SUNRAYS_WEIGHT),t.uniform1i(J.uniforms.uTexture,i.attach(0)),v(r)}function lt(e,i,r){w.bind();for(let o=0;o<r;o++)t.uniform2f(w.uniforms.texelSize,e.texelSizeX,0),t.uniform1i(w.uniforms.uTexture,e.attach(0)),v(i),t.uniform2f(w.uniforms.texelSize,0,e.texelSizeY),t.uniform1i(w.uniforms.uTexture,i.attach(0)),v(e)}function ft(e){let i=e.deltaX*n.SPLAT_FORCE,r=e.deltaY*n.SPLAT_FORCE;xe(e.texcoordX,e.texcoordY,i,r,e.color)}function Te(e){for(let i=0;i<e;i++){const r=ie();r.r*=10,r.g*=10,r.b*=10;const o=Math.random(),a=Math.random(),u=1e3*(Math.random()-.5),l=1e3*(Math.random()-.5);xe(o,a,u,l,r)}}function xe(e,i,r,o,a){y.bind(),t.uniform1i(y.uniforms.uTarget,f.read.attach(0)),t.uniform1f(y.uniforms.aspectRatio,m.width/m.height),t.uniform2f(y.uniforms.point,e,i),t.uniform3f(y.uniforms.color,r,o,0),t.uniform1f(y.uniforms.radius,ct(n.SPLAT_RADIUS/100)),v(f.write),f.swap(),t.uniform1i(y.uniforms.uTarget,E.read.attach(0)),t.uniform3f(y.uniforms.color,a.r,a.g,a.b),v(E.write),E.swap()}function ct(e){let i=m.width/m.height;return i>1&&(e*=i),e}var V=M[0];g.move=function(e,i){var r=m.getBoundingClientRect(),o=O(e-r.left),a=O(i-r.top);V.down||st(V,-1,o,a),mt(V,o,a),te()},g.up=function(){vt(V)},g.burst=function(e){k.push(e||5),te()};function st(e,i,r,o){e.id=i,e.down=!0,e.moved=!1,e.texcoordX=r/m.width,e.texcoordY=1-o/m.height,e.prevTexcoordX=e.texcoordX,e.prevTexcoordY=e.texcoordY,e.deltaX=0,e.deltaY=0,e.color=ie()}function mt(e,i,r){e.prevTexcoordX=e.texcoordX,e.prevTexcoordY=e.texcoordY,e.texcoordX=i/m.width,e.texcoordY=1-r/m.height,e.deltaX=dt(e.texcoordX-e.prevTexcoordX),e.deltaY=ht(e.texcoordY-e.prevTexcoordY),e.moved=Math.abs(e.deltaX)>0||Math.abs(e.deltaY)>0}function vt(e){e.down=!1}function dt(e){let i=m.width/m.height;return i<1&&(e*=i),e}function ht(e){let i=m.width/m.height;return i>1&&(e/=i),e}function ie(){var e=n.HUES||[Math.random()],i=e[Math.random()*e.length|0]+(Math.random()-.5)*.03;let r=Tt((i+1)%1,.85,1);var o=n.INTENSITY||.15;return r.r*=o,r.g*=o,r.b*=o,r}function Tt(e,i,r){let o,a,u,l,c,s,S,F;switch(l=Math.floor(e*6),c=e*6-l,s=r*(1-i),S=r*(1-c*i),F=r*(1-(1-c)*i),l%6){case 0:o=r,a=F,u=s;break;case 1:o=S,a=r,u=s;break;case 2:o=s,a=r,u=F;break;case 3:o=s,a=S,u=r;break;case 4:o=F,a=s,u=r;break;case 5:o=r,a=s,u=S;break}return{r:o,g:a,b:u}}function xt(e){return{r:e.r/255,g:e.g/255,b:e.b/255}}function Et(e,i,r){let o=r-i;return o==0?i:(e-i)%o+i}function N(e){let i=t.drawingBufferWidth/t.drawingBufferHeight;i<1&&(i=1/i);let r=Math.round(e),o=Math.round(e*i);return t.drawingBufferWidth>t.drawingBufferHeight?{width:o,height:r}:{width:r,height:o}}function Rt(e,i,r){return{x:i/e.width,y:r/e.height}}function pt(e){if(e.length==0)return 0;let i=0;for(let r=0;r<e.length;r++)i=(i<<5)-i+e.charCodeAt(r),i|=0;return i}}return pe(Ee),g};
