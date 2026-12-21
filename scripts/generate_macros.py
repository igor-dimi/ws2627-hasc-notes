"""Wrap the shared TeX definitions for MathJax in Quarto books and Reveal.js."""
from html import escape
from pathlib import Path

# Both Quarto projects call this script, each from its own working directory.
ROOT = Path(__file__).resolve().parents[1]
MATH = ROOT / "shared" / "mathematics"


def main():
    tex = (MATH / "macros.tex").read_text(encoding="utf-8").strip()
    if not tex:
        raise SystemExit("No definitions found in shared/mathematics/macros.tex")

    # The template keeps the definitions out of the book's search index.
    # Place them before the first equation in the page or the slide deck.
    block = rf"""<template id="hasc-macro-template">
<div id="hasc-macros" style="display:none" aria-hidden="true">
\[
{escape(tex, quote=False)}
\]
</div>
</template>
<script>
  (document.querySelector(".reveal") || document.body)
    .prepend(document.getElementById("hasc-macro-template").content);
</script>
"""

    # Leave the timestamp alone when a preview reruns an unchanged build.
    target = MATH / "macros.html"
    if not target.exists() or target.read_text(encoding="utf-8") != block:
        target.write_text(block, encoding="utf-8")


if __name__ == "__main__":
    main()
