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

float inside(vec2 p, vec4 e, float a, float b) {
  return 1.0 - smoothstep(a, b, length((p - e.xy) / e.zw));
}

vec2 eye(vec2 q, vec4 c, vec2 lid, inout float shade) {
  vec2 mid = 0.5 * (c.xy + c.zw);
  vec2 ax = c.zw - c.xy;
  float hw = 0.5 * length(ax);
  ax = normalize(ax);
  vec2 ay = vec2(-ax.y, ax.x);
  vec2 d = q - mid;
  float u = dot(d, ax) / hw;
  float v = dot(d, ay);
  if (abs(u) > 1.6 || abs(v) > 22.0) return q;
  float arc = max(0.0, 1.0 - u * u);
  float top = -lid.x * arc;
  float bottom = lid.y * arc;

  // Braue
  v += uBrow * exp(-u * u * 1.2) * exp(-pow((v + 13.0) / 5.0, 2.0));

  // Lid: Haut zwischen Lidfalte und Lidrand nach unten ziehen
  float crease = top - 4.5;
  float edge = mix(top, bottom - 0.8 * arc, uLook.x);
  if (v > crease && v < edge) {
    shade = 1.0 - 0.10 * uLook.x * arc;
    // Wimpernlinie am Lidrand
    shade *= 1.0 - 0.55 * uLook.x * smoothstep(0.1, 0.45, arc) * smoothstep(edge - 1.9, edge - 0.3, v);
    v = crease + (v - crease) * (top - crease) / max(edge - crease, 0.01);
  } else if (v >= edge && v < bottom) {
    // Blick: Iris im offenen Teil des Auges verschieben
    float w = arc * (1.0 - pow(abs(v) / max(lid.y, lid.x), 2.0));
    u -= uLook.y * w / hw;
    v -= uLook.z * max(w, 0.0);
  }
  return mid + ax * u * hw + ay * v;
}

void main() {
  vec2 p = vP;

  // Atmen: Schultern und Kopf heben sich, Hände und Tisch bleiben liegen
  float body = inside(p, uBody, 0.7, 1.05) * (1.0 - smoothstep(uStill - 110.0, uStill, p.y));
  float head = inside(p, uHead, 0.82, 1.2);
  vec2 q = p;
  q.y += uPose.x * max(body, 0.85 * head);
  vec2 r = p - uNeck;
  vec2 turn = vec2(-r.y, r.x) * uPose.y;
  // Unter dem Kinn läuft die Kopfbewegung in den Hals aus
  float neckFade = 1.0 - smoothstep(uJaw.y - 6.0, uNeck.y + 10.0, p.y);
  q -= head * neckFade * (turn + uPose.zw);

  float shade = 1.0;
  q = eye(q, uEye[0], uLid.xy, shade);
  q = eye(q, uEye[1], uLid.zw, shade);

  // Mund
  vec2 mid = 0.5 * (uMouth.xy + uMouth.zw);
  float hw = 0.5 * (uMouth.z - uMouth.x);
  float open = uLips.x;
  float inner = 0.0;
  float teeth = 0.0;
  if (q.y > mid.y - 16.0 && q.y < uJaw.z && abs(q.x - mid.x) < 2.2 * hw) {
    float near = 1.0 - smoothstep(0.55, 1.5, length((q - mid) / vec2(1.25 * hw, 16.0)));
    q.x = mid.x + (q.x - mid.x) * (1.0 + 0.2 * uLips.y * near);
    float u = (q.x - mid.x) / hw;
    float arc = max(0.0, 1.0 - u * u);
    float line = mix(uMouth.y, uMouth.w, 0.5 * (u + 1.0)) + uJaw.x * arc;
    float gap = open * pow(max(0.0, 1.0 - 2.1 * u * u), 0.8);
    float up = 0.18 * gap;
    float low = 0.82 * gap;
    float y = q.y;
    inner = smoothstep(line - up - 0.5, line - up + 0.5, y) *
            (1.0 - smoothstep(line + low - 0.5, line + low + 0.5, y)) *
            smoothstep(0.3, 1.2, gap);
    teeth = smoothstep(1.8, 3.6, gap) * (1.0 - smoothstep(0.25, 0.55, abs(u))) *
            (1.0 - smoothstep(0.2 * gap, 0.2 * gap + 1.0, y - (line - up)));
    if (y >= line) {
      float chinWide = 0.75 * open * exp(-u * u * 0.55);
      float drop = mix(low, chinWide, smoothstep(line + low + 1.0, line + low + 14.0, y));
      drop *= 1.0 - smoothstep(uJaw.y - 2.0, uJaw.z, y);
      q.y = max(line + 0.2, y - drop);
    } else {
      q.y = min(line - 0.2, y + up * (1.0 - smoothstep(2.0, 9.0, line - y)));
    }
  }

  vec3 col = texture2D(uTex, q / uSize).rgb * shade;
  vec3 dark = mix(vec3(0.11, 0.045, 0.04), vec3(0.40, 0.34, 0.30), teeth);
  col = mix(col, dark, inner);

  // Am Rand des Ausschnitts weich ins unveränderte Bild übergehen
  vec2 e = min(vP - uArea.xy, uArea.xy + uArea.zw - vP);
  float a = smoothstep(0.0, 14.0, min(e.x, e.y));
  gl_FragColor = vec4(col * a, a);
}`;
