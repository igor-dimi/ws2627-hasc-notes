// For x = (c,s), A = diag(1,3). This function knows nothing about the DOM.
(() => {
  function sample(c, s, choice) {
    const rho = c*c + 3*s*s;
    const theta = choice === "rayleigh" ? rho : Number(choice);
    const ax = [c, 3*s], tx = [theta*c, theta*s];
    const r = [ax[0] - tx[0], ax[1] - tx[1]];
    return {
      rho, theta, ax, tx, r,
      norm: Math.hypot(...r), dot: c*r[0] + s*r[1],
      angle: Math.atan2(s, c)*180/Math.PI
    };
  }

  function build(host, options, id) {
    let choice = options.theta;                    // private to this occurrence
    const unit = a => [Math.cos(a*Math.PI/180), Math.sin(a*Math.PI/180)];
    const fmt = n => (Math.abs(n) < 0.0005 ? 0 : n).toFixed(3);
    const get = selector => host.querySelector(selector);
    host.innerHTML = `
      <div class="rg-card" role="group" aria-label="Eigenpair residual for the diagonal matrix with entries 1 and 3">
        <div class="rg-plot">
          <div class="jxgbox" id="${id}" aria-hidden="true"></div>
          <div class="rg-inset">A = diag(1, 3)</div>
        </div>
        <div class="rg-controls">
          <div class="rg-row rg-hint">
            <span>Drag <i>x</i> along the arc</span>
            <button type="button" class="rg-reset">Reset</button>
          </div>
          <div class="rg-angle">
            <span class="rg-row"><span>Angle α</span><output></output></span>
            <input type="range" min="0" max="90" step="1" aria-label="Angle in degrees">
          </div>
          <div class="rg-theta">
            <span class="rg-row"><span>Scalar θ</span><output></output></span>
            <input type="range" min="1" max="3" step="0.01" aria-label="Trial scalar theta">
          </div>
          <div class="rg-options" role="group" aria-label="Choose theta">
            <button type="button" value="1">θ = 1</button>
            <button type="button" value="3">θ = 3</button>
            <button type="button" value="rayleigh">θ = ρ(x)</button>
          </div>
          <div class="rg-readings" aria-live="polite" aria-atomic="true">
            <div class="rg-pair">
              <div><span>‖r‖₂</span><strong class="rg-norm"></strong></div>
              <div><span>xᵀr</span><strong class="rg-dot"></strong></div>
            </div>
            <div class="rg-status"></div>
          </div>
        </div>
      </div>`;

    const angle = get(".rg-angle input"), scalar = get(".rg-theta input");
    const buttons = host.querySelectorAll(".rg-options button");
    const teal = "#00746c", blue = "#174785", purple = "#7241a4", orange = "#be4517";
    const board = JXG.JSXGraph.initBoard(id, {
      boundingbox: [-0.38, 3.52, 3.52, -0.38], keepaspectratio: true,
      axis: false, grid: false, showCopyright: false, showNavigation: false,
      showInfobox: false, pan: {enabled: false}, zoom: {enabled: false},
      keyboard: {enabled: false}, resize: {enabled: true, throttle: 25},
      renderer: "svg"
    });
    board.suspendUpdate();
    const base = {name: "", fixed: true, withLabel: false, highlight: false};
    const draw = (kind, parents, attrs) => board.create(kind, parents, {...base, ...attrs});
    const point = (a,b) => draw("point", [a,b], {visible: false});
    const label = (a, b, text, color, scale = 1) =>
      draw("text", [a,b,text], {
        display: "internal", parse: false, anchorX: "middle", anchorY: "middle",
        fontSize: () => Math.max(14, board.canvasWidth*0.052) * scale,
        strokeColor: color, cssClass: scale < 1 ? "rg-tick" : "rg-symbol",
        layer: 9
      });

    // The only draggable object is x. Moving it cannot change its length.
    const O = point(0,0), e1 = point(1,0), e2 = point(0,1);
    for (let k = 0; k <= 3; k++) {
      const style = {strokeColor: k ? "#dbe6ec" : "#91aab9", strokeWidth: k ? 1 : 1.6, layer: 1};
      draw("segment", [[0,k],[3.22,k]], style);
      draw("segment", [[k,0],[k,3.22]], style);
      if (k) {
        label(k, -0.19, String(k), "#547080", 0.76);
        label(-0.19, k, String(k), "#547080", 0.76);
      }
    }
    const arc = draw("arc", [O,e1,e2], {strokeColor: teal, strokeWidth: 2.4,
      dash: 2, fillOpacity: 0, layer: 2});
    const x = board.create("glider", [...unit(options.angle), arc], {
      name: "", withLabel: false, size: 7, fillColor: teal, strokeColor: "white",
      strokeWidth: 2, highlightFillColor: "#00a398", highlightStrokeColor: teal,
      showInfobox: false, layer: 9, tabindex: -1
    });

    // Functions, not numbers, make these endpoints follow the glider.
    const now = () => sample(x.X(), x.Y(), choice);
    const Ax = point(() => now().ax[0], () => now().ax[1]);
    const Tx = point(() => now().tx[0], () => now().tx[1]);
    const tip = {type: 2, size: 4};
    const arrow = (from, to, color, layer, extra = {}) =>
      draw("segment", [from,to], {strokeColor: color, strokeWidth: 3.2,
        lastArrow: tip, layer, ...extra});
    const guide = point(() => 3.24*x.X(), () => 3.24*x.Y());
    draw("segment", [O,guide], {strokeColor: "#a99cbd", dash: 2, strokeWidth: 1.7, layer: 2});
    arrow(O, Ax, blue, 3);
    arrow(O, Tx, purple, 4, {dash: 2});
    arrow(O, x, teal, 5);
    arrow(Tx, Ax, orange, 6, {strokeWidth: 4, visible: () => now().norm > 1e-8});
    draw("point", [() => Tx.X(), () => Tx.Y()], {size: 4, face: "diamond",
      strokeColor: purple, fillColor: "white", strokeWidth: 2.5, layer: 7});

    // A small right-angle mark at the foot of the projection. It shrinks away
    // near the eigenvectors, where the residual has no direction.
    function corner(i,j) {
      const d = Math.min(0.13, now().norm/3);
      return [Tx.X() - d*(i*x.X() + j*x.Y()), Tx.Y() + d*(-i*x.Y() + j*x.X())];
    }
    const square = [[1,0],[1,1],[0,1]];
    const path = axis => square.map(([i,j]) => corner(i,j)[axis]);
    draw("curve", [[0,0,0],[0,0,0]], {
      strokeColor: "#425e6c", strokeWidth: 1.7, layer: 7,
      visible: () => Math.abs(now().dot)<1e-9 && now().norm>0.08
    }).updateDataArray = function () { this.dataX = path(0); this.dataY = path(1); };

    label(() => x.X()+0.215, () => x.Y()-0.085, "x", teal);
    label(() => Math.max(0.16, Ax.X()-0.14), () => Ax.Y()+0.20, "Ax", blue);
    label(() => Tx.X()+0.245, () => Tx.Y()+(now().theta < 1.38 ? 0.14 : -0.06), "θx", purple);
    label(() => (Ax.X()+Tx.X())/2+0.15, () => (Ax.Y()+Tx.Y())/2+0.135,
      () => now().norm > 0.5 ? "r" : "", orange);

    function readout() {
      const v = now();
      angle.value = v.angle;
      scalar.value = v.theta;
      get(".rg-angle output").value = +v.angle.toFixed(1) + "°";
      get(".rg-theta output").value = fmt(v.theta);
      angle.setAttribute("aria-valuetext", v.angle.toFixed(1) + " degrees");
      scalar.setAttribute("aria-valuetext", fmt(v.theta));
      buttons.forEach(b => b.setAttribute("aria-pressed", b.value === choice));
      get(".rg-norm").textContent = fmt(v.norm);
      get(".rg-dot").textContent = fmt(v.dot);
      get(".rg-status").textContent = v.norm < 1e-9 ? "r = 0  ·  Exact eigenpair" :
        Math.abs(v.dot) < 1e-9 ? "r ⟂ x  ·  Minimum length" :
        "ρ(x) = " + fmt(v.rho);
    }
    function rotate(degrees) {
      x.moveTo(unit(degrees), 0);
      board.update();
    }
    angle.oninput = () => rotate(angle.valueAsNumber);
    scalar.oninput = () => { choice = scalar.value; board.update(); };
    buttons.forEach(b => b.onclick = () => { choice = b.value; board.update(); });
    get(".rg-reset").onclick = () => { choice = options.theta; rotate(options.angle); };
    board.on("update", readout);
    board.unsuspendUpdate();
    readout();
    return board;
  }

  window.HASCGeometry.mountAll("residual", build);
})();
