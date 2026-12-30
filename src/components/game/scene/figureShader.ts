/** Verformt das Szenenbild an den Punkten eines `FigureRig`. Alles in Bildpixeln. */
export const FIGURE_VERTEX = `
attribute vec2 a;
uniform vec4 uArea;
varying vec2 vP;
void main() {
  vP = uArea.xy + a * uArea.zw;
  gl_Position = vec4(a.x * 2.0 - 1.0, 1.0 - a.y * 2.0, 0.0, 1.0);
}`;

export const FIGURE_FRAGMENT = `
precision highp float;
varying vec2 vP;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform vec4 uArea;
uniform vec4 uEye[2];      // Augenwinkel links.xy, rechts.xy
uniform vec4 uLid;         // oben/unten Auge 1, oben/unten Auge 2
uniform vec4 uMouth;       // Mundwinkel links.xy, rechts.xy
uniform vec3 uJaw;         // Durchhang, Kinn, Hals
uniform vec4 uHead;        // Mitte, Radien
uniform vec2 uNeck;
uniform vec4 uBody;
uniform float uStill;
uniform vec2 uLips;        // offen (px), rund
uniform vec3 uLook;        // Lider, Blick x, Blick y
uniform vec4 uPose;        // Atem (px), Drehung, Kopf x, Kopf y
uniform float uBrow;
uniform float uK;          // Größe des Gesichts, 1 = Zimmer 5011
uniform float uPx;         // Bildpixel je gezeichnetem Pixel
uniform float uSmile;      // 1: Mund ist offen gemalt, die Zahnreihe bleibt stehen
uniform float uDeep;       // 1: tief liegende Augen, Lid aus der Haut darunter
uniform float uSoft;       // weicher Rand des Ausschnitts, 0 bei Freistellern

float inside(vec2 p, vec4 e, float a, float b) {
  return 1.0 - smoothstep(a, b, length((p - e.xy) / e.zw));
}

vec2 eye(vec2 q, vec4 c, vec2 lid, inout float shade, inout vec3 skin) {
  vec2 mid = 0.5 * (c.xy + c.zw);
  vec2 ax = c.zw - c.xy;
  float hw = 0.5 * length(ax);
  ax = normalize(ax);
  vec2 ay = vec2(-ax.y, ax.x);
  vec2 d = q - mid;
  float u = dot(d, ax) / hw;
  float v = dot(d, ay);
  if (abs(u) > 1.6 || abs(v) > 22.0 * uK) return q;
  float arc = max(0.0, 1.0 - u * u);
  float top = -lid.x * arc;
  float bottom = lid.y * arc;

  // Braue
  v += uBrow * uK * exp(-u * u * 1.2) * exp(-pow((v / uK + 13.0) / 5.0, 2.0));

  // Lid: Haut zwischen Lidfalte und Lidrand nach unten ziehen
  float crease = top - 4.5 * uK;
  float edge = mix(top, bottom - 0.8 * arc, uLook.x);
  // Wimpernlinie am Lidrand
  float lash = max(uK, 0.8 * uPx);
  float line = 0.5 * uLook.x * smoothstep(0.1, 0.45, arc) * exp(-pow((v - edge + 0.7 * lash) / lash, 2.0));
  if (v > crease && v < edge) {
    shade = 1.0 - 0.10 * uLook.x * arc;
    // Tief liegende Augen haben kaum Lid: Haut von unterhalb des Auges einblenden
    float deep = uDeep * smoothstep(0.0, 0.5, uLook.x) * smoothstep(0.0, 0.3, arc) * smoothstep(top - 1.5 * uK, top + 3.0 * uK, v);
    if (deep > 0.0) skin = vec3(mid + ax * u * hw + ay * (bottom + 1.8 * uK + 0.5 * (edge - v)), deep);
    v = crease + (v - crease) * (top - crease) / max(edge - crease, 0.01);
  } else if (v >= edge && v < bottom) {
    // Blick: Iris im offenen Teil des Auges verschieben
    float w = arc * (1.0 - pow(abs(v) / max(lid.y, lid.x), 2.0));
    u -= uLook.y * uK * w / hw;
    v -= uLook.z * uK * max(w, 0.0);
  }
  shade *= 1.0 - line;
  return mid + ax * u * hw + ay * v;
}

void main() {
  vec2 p = vP;

  // Atmen: Schultern und Kopf heben sich, Hände und Tisch bleiben liegen
  float body = inside(p, uBody, 0.7, 1.05) * (1.0 - smoothstep(uStill - 0.73 * uBody.w, uStill, p.y));
  float head = inside(p, uHead, 0.82, 1.2);
  vec2 q = p;
  q.y += uPose.x * max(body, 0.85 * head);
  vec2 r = p - uNeck;
  vec2 turn = vec2(-r.y, r.x) * uPose.y;
  // Unter dem Kinn läuft die Kopfbewegung in den Hals aus
  float neckFade = 1.0 - smoothstep(uJaw.y - 6.0 * uK, uNeck.y + 10.0 * uK, p.y);
  q -= head * neckFade * (turn + uPose.zw);

  float shade = 1.0;
  vec3 skin = vec3(0.0);
  q = eye(q, uEye[0], uLid.xy, shade, skin);
  q = eye(q, uEye[1], uLid.zw, shade, skin);

  // Mund
  vec2 mid = 0.5 * (uMouth.xy + uMouth.zw);
  float hw = 0.5 * (uMouth.z - uMouth.x);
  float open = uLips.x;
  float soft = max(0.5 * uK, 0.6 * uPx);
  float inner = 0.0;
  float teeth = 0.0;
  if (q.y > mid.y - 16.0 * uK && q.y < uJaw.z && abs(q.x - mid.x) < 2.2 * hw) {
    float near = 1.0 - smoothstep(0.55, 1.5, length((q - mid) / vec2(1.25 * hw, 16.0 * uK)));
    q.x = mid.x + (q.x - mid.x) * (1.0 + 0.2 * uLips.y * near);
    float u = (q.x - mid.x) / hw;
    float arc = max(0.0, 1.0 - u * u);
    float line = mix(uMouth.y, uMouth.w, 0.5 * (u + 1.0)) + uJaw.x * arc;
    float gap = open * pow(max(0.0, 1.0 - 2.1 * u * u), 0.8);
    float up = 0.18 * gap * (1.0 - uSmile);
    float low = gap - 0.18 * gap;
    float y = q.y;
    inner = smoothstep(line - up - soft, line - up + soft, y) *
            (1.0 - smoothstep(line + low - soft, line + low + soft, y)) *
            smoothstep(0.3 * uK, 1.2 * uK, gap);
    teeth = (1.0 - uSmile) * smoothstep(1.8 * uK, 3.6 * uK, gap) * (1.0 - smoothstep(0.25, 0.55, abs(u))) *
            (1.0 - smoothstep(0.2 * gap, 0.2 * gap + uK, y - (line - up)));
    if (y >= line) {
      float chinWide = 0.75 * open * exp(-u * u * 0.55);
      float drop = mix(low, chinWide, smoothstep(line + low + uK, line + low + 14.0 * uK, y));
      drop *= 1.0 - smoothstep(uJaw.y - 2.0 * uK, uJaw.z, y);
      q.y = max(line + 0.2 * uK, y - drop);
    } else {
      q.y = min(line - 0.2 * uK, y + up * (1.0 - smoothstep(2.0 * uK, 9.0 * uK, line - y)));
    }
  }

  vec4 paint = texture2D(uTex, q / uSize);
  vec3 col = mix(paint.rgb, 0.88 * texture2D(uTex, skin.xy / uSize).rgb, 0.85 * skin.z) * shade;
  vec3 dark = mix(vec3(0.11, 0.045, 0.04), vec3(0.40, 0.34, 0.30), teeth);
  col = mix(col, dark, inner);

  // Am Rand des Ausschnitts weich ins unveränderte Bild übergehen
  vec2 e = min(vP - uArea.xy, uArea.xy + uArea.zw - vP);
  float a = uSoft > 0.0 ? smoothstep(0.0, uSoft, min(e.x, e.y)) : 1.0;
  gl_FragColor = vec4(col, paint.a) * a;
}`;
