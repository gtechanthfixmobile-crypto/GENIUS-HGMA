import { store } from "./state.js";

function createTreeNode(label, children = [], opts = {}) {
  const node = document.createElement("div");
  node.className = "tree-node" + (opts.expanded ? " is-expanded" : "");

  const row = document.createElement("button");
  row.type = "button";
  row.className = "tree-row";
  row.setAttribute("aria-expanded", String(Boolean(opts.expanded)));

  const titleSpan = document.createElement("span");
  titleSpan.textContent = label;

  const rightWrap = document.createElement("span");
  rightWrap.style.display = "inline-flex";
  rightWrap.style.alignItems = "center";
  rightWrap.style.gap = "0.45rem";

  if (opts.badge) {
    const badge = document.createElement("span");
    badge.className = "drawer-badge";
    badge.textContent = opts.badge;
    rightWrap.appendChild(badge);
  }

  const chevron = document.createElement("span");
  chevron.className = "tree-chevron";
  chevron.textContent = "▸";
  rightWrap.appendChild(chevron);

  row.append(titleSpan, rightWrap);

  const childrenWrap = document.createElement("div");
  childrenWrap.className = "tree-children";

  const childrenInner = document.createElement("div");
  childrenInner.className = "tree-children-inner";

  children.forEach((child) => childrenInner.appendChild(child));
  childrenWrap.appendChild(childrenInner);

  row.addEventListener("click", () => {
    const next = !node.classList.contains("is-expanded");
    node.classList.toggle("is-expanded", next);
    row.setAttribute("aria-expanded", String(next));
  });

  node.append(row, childrenWrap);
  return node;
}

function createLeafButton(label, onSelect, metaText = "") {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "tree-leaf";

  const left = document.createElement("span");
  left.textContent = label;
  btn.appendChild(left);

  if (metaText) {
    const right = document.createElement("span");
    right.className = "drawer-badge";
    right.textContent = metaText;
    btn.appendChild(right);
  }

  btn.addEventListener("click", onSelect);
  return btn;
}

function createLeafLink(label, href, external = false) {
  const link = document.createElement("a");
  link.className = "tree-leaf";
  link.href = href;
  link.textContent = label;
  if (external) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  return link;
}

export function initNavigator(options = {}) {
  const drawer = document.getElementById("menuDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const trigger = document.getElementById("menuTriggerBtn");
  const treeRoot = document.getElementById("drawerTreeRoot");
  const searchInput = document.getElementById("drawerSearchInput");

  if (!drawer || !backdrop || !trigger || !treeRoot) return;

  function setDrawerOpen(open) {
    drawer.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    trigger.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", String(open));
  }

  trigger.addEventListener("click", () => {
    setDrawerOpen(!drawer.classList.contains("open"));
  });

  backdrop.addEventListener("click", () => setDrawerOpen(false));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("open")) {
      setDrawerOpen(false);
    }
  });

  function renderTree(filterText = "") {
    const q = filterText.trim().toLowerCase();
    treeRoot.innerHTML = "";

    const workspaceLeaves = [
      createLeafButton("My Projects", () => {
        if (options.onSwitchTab) options.onSwitchTab("projectsView");
        setDrawerOpen(false);
      }),
      createLeafButton("Create New Project", () => {
        if (options.onSwitchTab) options.onSwitchTab("createView");
        setDrawerOpen(false);
      }),
      createLeafButton("Live Text + Voice", () => {
        if (options.onSwitchTab) options.onSwitchTab("assistantView");
        setDrawerOpen(false);
      }),
      createLeafButton("Workspace Settings", () => {
        if (options.onSwitchTab) options.onSwitchTab("settingsView");
        setDrawerOpen(false);
      })
    ];

    const matchingProjects = store.projects.filter(
      (p) => !q || `${p.name} ${p.channel} ${p.visibility}`.toLowerCase().includes(q)
    );

    const projectLeaves = matchingProjects.length
      ? matchingProjects.map((proj) =>
          createLeafButton(
            proj.name,
            () => {
              if (options.onSwitchTab) options.onSwitchTab("projectsView");
              if (options.onSelectProject) options.onSelectProject(proj);
              setDrawerOpen(false);
            },
            proj.visibility
          )
        )
      : [createLeafButton("No matching projects", () => {}, "0")];

    const pageLeaves = [
      createLeafLink("Home Overview", "../../index.html"),
      createLeafLink("Explore Public Projects", "./explore.html"),
      createLeafLink("Developer Profile", "./profile.html"),
      createLeafLink("Billing & Quotas", "../Subscription/billing_subscription.html"),
      createLeafLink("Sign Up / Sign In", "../../HOW-TO-REGISTER/auth.html")
    ];

    const partnerLeaves = [
      createLeafLink("Gomution", "https://gomution.pages.dev", true),
      createLeafLink("G-Tech AnthoFlock", "https://g-tech-antho-flock.netlify.app", true)
    ];

    treeRoot.append(
      createTreeNode("AI Lab Views", workspaceLeaves, { expanded: true }),
      createTreeNode("Connected Projects", projectLeaves, {
        expanded: true,
        badge: String(matchingProjects.length)
      }),
      createTreeNode("Workspace Pages", pageLeaves, { expanded: false }),
      createTreeNode("Ecosystem Partners", partnerLeaves, { expanded: false })
    );
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const q = searchInput.value;
      renderTree(q);
      if (options.onSearch) options.onSearch(q.trim().toLowerCase());
    });
  }

  store.subscribe(() => renderTree(searchInput ? searchInput.value : ""));
  renderTree("");
}
