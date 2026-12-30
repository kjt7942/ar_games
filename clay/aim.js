// 조준점 추적: 손의 위치와 속도를 함께 추정한다. 가만히 있거나 고르게 움직이면 잡음을 강하게 누르고, 어긋남이 한쪽으로 쌓이면(실제로 방향을 바꾼 것) 바로 따라간다.
// 단위는 어깨너비. CALM/QUICK: 새 측정값을 믿는 정도(가만히/급할 때), NOISE: 인식 오차로 보는 크기, LEAD: 카메라와 인식이 늦는 만큼 앞당기는 시간(초)
export const TUNE = { CALM: .22, QUICK: .7, NOISE: .035, LEAD: .1 };
export function tracker(tune = TUNE) {
  const { CALM, QUICK, NOISE, LEAD } = tune; let s = null;
  return {
    // z: 이번에 인식한 손 위치, t: 시각(초). 인식 결과가 새로 나올 때만 부른다
    see(z, t) {
      const dt = s ? t - s.t : 1; if (dt <= 0) return;
      if (dt > .4) { s = { x: z.x, y: z.y, vx: 0, vy: 0, ex: 0, ey: 0, t }; return; }
      const px = s.x + s.vx * dt, py = s.y + s.vy * dt, rx = z.x - px, ry = z.y - py, k = 1 - Math.exp(-dt / .07);
      s.ex += (rx - s.ex) * k; s.ey += (ry - s.ey) * k;   // 잡음은 서로 지워지고 실제 움직임은 남는다
      const h = Math.max(0, Math.min(1, (Math.hypot(s.ex, s.ey) / NOISE - .6) / 2)), a = 1 - (1 - (CALM + (QUICK - CALM) * h)) ** (dt * 20), b = a * a / (2 - a);
      s = { ...s, x: px + a * rx, y: py + a * ry, vx: s.vx + b * rx / dt, vy: s.vy + b * ry / dt, t };
    },
    // 지금 손이 있을 자리. 인식이 끊겨도 멀리 흘러가지 않게 앞당기는 시간을 제한한다
    at(t) {
      if (!s) return null;
      const v = Math.hypot(s.vx, s.vy), f = Math.min(.2, t - s.t + LEAD) * Math.min(1, v / .25);   // 거의 멈췄으면 앞당기지 않는다
      return { x: s.x + s.vx * f, y: s.y + s.vy * f };
    },
    clear() { s = null; }
  };
}
