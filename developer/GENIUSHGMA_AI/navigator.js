export const MENU_TREE = [
  {
    id: "workspace",
    label: "AI Workspace",
    expanded: true,
    children: [
      { label: "My Projects", tab: "projectsView", badge: "Live" },
      { label: "Create New Project", tab: "createView", badge: "+ New" },
      { label: "Live Text + Voice Tester", tab: "assistantView", badge: "Voice" }
    ]
  },
  {
    id: "explore",
    label: "Explore & Templates",
    children: [
      { label: "Browse Templates", href: "./explore.html", badge: "Public" },
      { label: "WhatsApp Helpers", href: "./explore.html#whatsapp" },
      { label: "Store & Payment Bots", href: "./explore.html#store" }
    ]
  },
  {
    id: "cloud",
    label: "Developer & Cloud",
    children: [
      { label: "API Keys Vault", href: "../API-KEYS/vault.html" },
      { label: "Billing & Subscription", href: "../Subscription/billing.html" },
      { label: "Account & Profile", href: "./profile.html", badge: "Edit" }
    ]
  },
  {
    id: "home",
    label: "Platform",
    children: [
      { label: "Back to Home", href: "../../index.html" }
    ]
  }
];

export function initNavigator({ onSwitchTab, onSearch } = {}) {
  const trigger = document.getElementById("menuTriggerBtn");
  const drawer = document.getElementById("menuDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const treeRoot = document.getElementById("drawerTreeRoot");
  const searchInput = document.getElementById("drawerSearchInput");

  function setDrawer(open) {
    if (drawer) drawer.classList.toggle("open", open);
    if (backdrop) backdrop.classList.toggle("open", open);
    if (trigger) {
      trigger.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", String(open));
    }
  }

  if (trigger) {
    trigger.addEventListener("click", () => {
      const isOpen = drawer && drawer.classList.contains("open");
      setDrawer(!isOpen);
    });
  }
  if (backdrop) backdrop.addEventListener("click", () => setDrawer(false));

  if (treeRoot) {
    treeRoot.innerHTML = "";
    MENU_TREE.forEach((branch) => {
      const nodeEl = document.createElement("div");
      nodeEl.className = "tree-node" + (branch.expanded ? " is-expanded" : "");

      const row = document.createElement("button");
      row.type = "button";
      row.className = "tree-row";
      row.innerHTML = `<span>${branch.label}</span><span class="tree-chevron">&#9654;</span>`;
      row.addEventListener("click", () => nodeEl.classList.toggle("is-expanded"));

      const childrenWrap = document.createElement("div");
      childrenWrap.className = "tree-children";
      const inner = document.createElement("div");
      inner.className = "tree-children-inner";

      (branch.children || []).forEach((leaf) => {
        const badgeHtml = leaf.badge ? `<span class="drawer-badge">${leaf.badge}</span>` : "";
        if (leaf.tab && typeof onSwitchTab === "function") {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "tree-leaf";
          btn.innerHTML = `<span>${leaf.label}</span>${badgeHtml}`;
          btn.addEventListener("click", () => {
            onSwitchTab(leaf.tab);
            setDrawer(false);
          });
          inner.appendChild(btn);
        } else if (leaf.href) {
          const a = document.createElement("a");
          a.href = leaf.href;
          a.className = "tree-leaf";
          a.innerHTML = `<span>${leaf.label}</span>${badgeHtml}`;
          inner.appendChild(a);
        }
      });

      childrenWrap.appendChild(inner);
      nodeEl.appendChild(row);
      nodeEl.appendChild(childrenWrap);
      treeRoot.appendChild(nodeEl);
    });
  }

  if (searchInput && typeof onSearch === "function") {
    searchInput.addEventListener("input", (e) => onSearch(e.target.value.trim().toLowerCase()));
  }

  return { setDrawer };
}
