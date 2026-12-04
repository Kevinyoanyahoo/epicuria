// Habillage du quartier 3D : titre, mini-carte ronde, boutons et indication.

const CSS = `
#epDistHud{position:fixed;inset:0;z-index:19;pointer-events:none;font-family:var(--ep-font,'Outfit',sans-serif)}
#epDistHud .epTitle{position:absolute;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);
  padding:8px 18px;border-radius:999px;background:rgba(18,12,26,.74);border:1px solid rgba(233,195,122,.35);
  color:#f9e6ba;font-size:13px;font-weight:700;letter-spacing:.05em;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);white-space:nowrap}
#epDistHud .mini{position:absolute;left:14px;bottom:calc(16px + env(safe-area-inset-bottom));width:132px}
#epDistHud .mini canvas{width:132px;height:132px;border-radius:50%;display:block;box-shadow:0 12px 34px rgba(0,0,0,.55)}
#epDistHud .mini .cap{margin-top:6px;text-align:center;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#c8bcd6}
#epDistHud .btns{position:absolute;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:auto}
#epDistHud button{font-family:inherit;border-radius:13px;padding:11px 15px;font-size:13.5px;font-weight:700;cursor:pointer;
  border:1px solid rgba(233,195,122,.45);background:linear-gradient(180deg,rgba(41,31,58,.95),rgba(22,16,34,.95));color:#f7f2e6;
  box-shadow:0 10px 26px rgba(0,0,0,.45);transition:background .15s,border-color .15s,transform .1s}
#epDistHud button:hover{background:rgba(233,195,122,.18);border-color:rgba(233,195,122,.7)}
#epDistHud button:active{transform:scale(.97)}
#epDistHud button.go{background:linear-gradient(180deg,#f9e6ba,#e9c37a);color:#1b1226;border-color:rgba(0,0,0,.2)}
#epDistHud .hint{position:absolute;left:50%;bottom:calc(170px + env(safe-area-inset-bottom));transform:translateX(-50%);
  padding:7px 14px;border-radius:999px;background:rgba(18,12,26,.78);border:1px solid rgba(233,195,122,.42);
  color:#f9e6ba;font-weight:600;font-size:12.5px;letter-spacing:.02em;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  opacity:0;transition:opacity .25s;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}
#epDistHud .hint.on{opacity:1}
#twJoy{position:fixed;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;border:1px solid rgba(233,195,122,.45);background:rgba(20,15,31,.3);display:none;z-index:20;pointer-events:none}
#twJoyKnob{position:absolute;left:50%;top:50%;width:42px;height:42px;border-radius:50%;background:rgba(233,195,122,.8);transform:translate(-50%,-50%)}
@media (max-width:760px){
  #epDistHud .mini{width:106px}
  #epDistHud .mini canvas{width:106px;height:106px}
  #epDistHud button{padding:10px 13px;font-size:12.5px}
  #epDistHud .epTitle{font-size:11.5px;padding:7px 13px}
}
`;

export function createOverlay({ title, onMap, onCareer, onCity, onExit }) {
  if (!document.getElementById('epDistCss')) {
    const st = document.createElement('style');
    st.id = 'epDistCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const root = document.createElement('div');
  root.id = 'epDistHud';
  root.innerHTML = `
    <div class="epTitle">${title}</div>
    <div class="mini"><canvas id="epDistMap" width="160" height="160"></canvas><div class="cap">Quartier</div></div>
    <div class="btns">
      <button type="button" id="epDistMapBtn">Carte du quartier</button>
      <button type="button" id="epDistCityBtn">Ma ville</button>
      <button type="button" id="epDistCareerBtn">Ma carrière</button>
      <button type="button" class="go" id="epDistExitBtn">Quitter le quartier</button>
    </div>
    <div class="hint" id="epDistHint"></div>`;
  document.body.appendChild(root);

  const btnMap = root.querySelector('#epDistMapBtn');
  const btnCareer = root.querySelector('#epDistCareerBtn');
  const btnCity = root.querySelector('#epDistCityBtn');
  const btnExit = root.querySelector('#epDistExitBtn');
  const hint = root.querySelector('#epDistHint');
  if (onMap) btnMap.onclick = onMap;
  if (onCareer) btnCareer.onclick = onCareer;
  if (onCity) btnCity.onclick = onCity;
  if (onExit) btnExit.onclick = onExit;

  const cv = root.querySelector('#epDistMap');
  const g = cv.getContext('2d');
  const W = 160;
  const C = W / 2;
  const R = 72;
  const SCALE = R / 44;

  return {
    root,
    setHint(text) {
      if (!text) {
        hint.classList.remove('on');
        return;
      }
      if (hint.textContent !== text) hint.textContent = text;
      hint.classList.add('on');
    },
    draw({ px, pz, rot, spots, next, t }) {
      g.clearRect(0, 0, W, W);
      g.beginPath();
      g.arc(C, C, R, 0, Math.PI * 2);
      g.fillStyle = 'rgba(15,10,22,.74)';
      g.fill();
      g.strokeStyle = 'rgba(233,195,122,.5)';
      g.lineWidth = 2;
      g.stroke();

      // esplanade
      g.beginPath();
      g.arc(C, C, 30 * SCALE, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(233,195,122,.22)';
      g.lineWidth = 1;
      g.stroke();

      // tours et lieux
      spots.forEach((s) => {
        const x = C + s.x * SCALE;
        const y = C + s.z * SCALE;
        const big = s.kind === 'tower';
        g.fillStyle = s.color || '#c9b189';
        g.globalAlpha = big ? 0.95 : 0.8;
        g.fillRect(x - (big ? 5 : 3), y - (big ? 5 : 3), big ? 10 : 6, big ? 10 : 6);
        g.globalAlpha = 1;
        if (s.id === next) {
          const pulse = 4 + Math.sin(t * 4) * 2;
          g.beginPath();
          g.arc(x, y, 8 + pulse, 0, Math.PI * 2);
          g.strokeStyle = '#ffe9a8';
          g.lineWidth = 2;
          g.stroke();
        }
      });

      // joueur
      const px2 = C + px * SCALE;
      const py2 = C + pz * SCALE;
      g.save();
      g.translate(px2, py2);
      g.rotate(Math.PI - rot);
      g.beginPath();
      g.moveTo(0, -7);
      g.lineTo(5, 6);
      g.lineTo(0, 3);
      g.lineTo(-5, 6);
      g.closePath();
      g.fillStyle = '#f9e6ba';
      g.fill();
      g.strokeStyle = '#1b1226';
      g.lineWidth = 1.4;
      g.stroke();
      g.restore();
    },
    dispose() {
      root.remove();
    },
  };
}