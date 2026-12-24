"""Write the requested initial view to stdout, as SVG for browsers or PDF for TeX."""

from math import cos, sin, radians, hypot
import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Arc

TEAL, BLUE, PURPLE, ORANGE = "#00746c", "#174785", "#7241a4", "#be4517"
INK, MUTED = "#143649", "#456271"


def figure(degrees, choice):
    c, s = cos(radians(degrees)), sin(radians(degrees))
    rho = c*c + 3*s*s
    theta = rho if choice == "rayleigh" else float(choice)
    x, ax, tx = (c, s), (c, 3*s), (theta*c, theta*s)
    r = (ax[0] - tx[0], ax[1] - tx[1])
    norm, dot = hypot(*r), c*r[0] + s*r[1]
    fig = plt.figure(figsize=(8, 4.1))
    plot = fig.add_axes([.015, .04, .48, .92], aspect="equal")
    plot.set(xlim=(-.34, 3.5), ylim=(-.34, 3.5))
    plot.set_axis_off()
    for k in range(4):
        color = "#dbe6ec" if k else "#91aab9"
        plot.plot([0, 3.2], [k, k], color=color, lw=1, zorder=-1)
        plot.plot([k, k], [0, 3.2], color=color, lw=1, zorder=-1)
        if k:
            plot.text(k, -.21, str(k), ha="center", va="center", color=MUTED, fontsize=11)
            plot.text(-.21, k, str(k), ha="center", va="center", color=MUTED, fontsize=11)
    plot.add_patch(Arc((0, 0), 2, 2, theta1=0, theta2=90, ls="--", lw=1.5, color=TEAL))
    plot.plot([0, 3.24*c], [0, 3.24*s], color="#a99cbd", ls=":", lw=1.4)

    def arrow(start, end, color, z, style="-"):
        plot.annotate("", xy=end, xytext=start, zorder=z,
                      arrowprops=dict(arrowstyle="-|>", color=color, mutation_scale=15,
                                      lw=2.2, ls=style, shrinkA=0, shrinkB=0))
    origin = (0, 0)
    arrow(origin, ax, BLUE, 2)
    arrow(origin, tx, PURPLE, 3, "--")
    arrow(origin, x, TEAL, 4)
    if norm > 1e-8:
        arrow(tx, ax, ORANGE, 5)
    plot.plot(*tx, marker="D", color=PURPLE, mfc="white", mew=1.5, ms=5, zorder=6)
    plot.plot(*x, marker="o", color=TEAL, mec="white", ms=10, zorder=7)
    if abs(dot) < 1e-9 and norm > .08:
        d = min(.14, norm/3)
        corners = [(tx[0]-d*(i*c+j*s), tx[1]+d*(-i*s+j*c)) for i, j in [(1,0),(1,1),(0,1)]]
        plot.plot(*zip(*corners), color=MUTED, lw=1.3, zorder=5)

    def label(a, b, text, color):
        plot.text(a, b, text, ha="center", va="center", color=color, fontsize=15, zorder=8,
                  bbox=dict(fc="white", ec="none", pad=.25, alpha=.92))
    label(c+.19, s-.10, r"$x$", TEAL)
    label(max(.18, ax[0]-.14), ax[1]+.20, r"$Ax$", BLUE)
    label(tx[0]+.26, tx[1]+(.15 if theta < 1.38 else -.045), r"$\theta x$", PURPLE)
    if norm > .5:
        label((ax[0]+tx[0])/2+.16, (ax[1]+tx[1])/2+.14, r"$r$", ORANGE)

    def fmt(n):
        return f"{0 if abs(n) < .0005 else n:.3f}"
    fig.add_artist(plt.Line2D([.52, .52], [.12,.88], color="#c6d9e2", lw=1.1))
    fig.text(.57, .81, r"$A=\mathrm{diag}(1,3)$", color=INK, fontsize=17)
    fig.text(.57, .66, rf"$\alpha={degrees:g}^\circ$", color=TEAL, fontsize=16)
    formula = r"\theta=\rho(x)=" if choice == "rayleigh" else r"\theta="
    fig.text(.57, .54, f"${formula}{fmt(theta)}$", color=PURPLE, fontsize=16)
    fig.text(.57, .39, rf"$\|r\|_2={fmt(norm)}$", color=ORANGE, fontsize=16)
    fig.text(.57, .27, rf"$x^Tr={fmt(dot)}$", color=INK, fontsize=16)
    note = "Exact eigenpair" if norm < 1e-9 else (
        r"$r\perp x$   Minimum length" if abs(dot) < 1e-9 else rf"$\rho(x)={fmt(rho)}$")
    fig.text(.57, .13, note, color=MUTED, fontsize=13)
    return fig


if __name__ == "__main__":
    fmt, angle, theta = sys.argv[1:]
    with plt.rc_context({"svg.hashsalt": "hasc-residual", "pdf.fonttype": 42}):
        fig = figure(float(angle), theta)
        fig.savefig(sys.stdout.buffer, format=fmt,
                    metadata={"Date": None} if fmt == "svg" else {"CreationDate": None})
        plt.close(fig)
