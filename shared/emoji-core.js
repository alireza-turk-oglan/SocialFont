/** @format */

(function () {
  const FAMILY = "iOSEmoji";
  const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u;

  window.startIosEmoji = function ({ text = false, imgScope = null } = {}) {
    function fixElement(el) {
      if (!el || el.nodeType !== 1 || el.dataset.iosEmoji) return;
      const fam = getComputedStyle(el).fontFamily;
      el.style.setProperty("font-family", `${FAMILY}, ${fam}`, "important");
      el.dataset.iosEmoji = "1";
    }

    function fixTextNode(node) {
      if (EMOJI.test(node.nodeValue || "")) fixElement(node.parentElement);
    }

    async function fixImg(img) {
      if (imgScope && !img.closest(imgScope)) return;
      const alt = img.alt || img.getAttribute("aria-label") || "";
      if (!alt || !EMOJI.test(alt)) return;
      if (img.dataset.iosSrc && img.src === img.dataset.iosSrc) return;
      try {
        await document.fonts.load(`64px ${FAMILY}`, alt);
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const ctx = c.getContext("2d");
        ctx.font = `100px ${FAMILY}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(alt, 64, 70);
        const url = c.toDataURL("image/png");
        img.dataset.iosSrc = url;
        img.removeAttribute("srcset");
        img.src = url;
      } catch (e) {}
    }

    function scan(root) {
      if (root.nodeType === 3) return text ? fixTextNode(root) : undefined;
      if (root.nodeType !== 1) return;
      if (root.tagName === "IMG") fixImg(root);
      root.querySelectorAll?.("img").forEach(fixImg);
      if (text) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) fixTextNode(n);
      }
    }

    const queue = new Set();
    let scheduled = false;
    function enqueue(node) {
      queue.add(node);
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        const items = [...queue];
        queue.clear();
        scheduled = false;
        items.forEach(scan);
      });
    }

    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "childList") m.addedNodes.forEach(enqueue);
        else if (m.type === "characterData" && text) enqueue(m.target);
        else if (m.type === "attributes") enqueue(m.target);
      }
    }).observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: text,
      attributes: true,
      attributeFilter: ["src"],
    });

    scan(document.body);
  };
})();
