// Sketchfab Collection Search - content.js

(function () {
  "use strict";

  const LOAD_MORE_INTERVAL = 1400;
  const DEBOUNCE_DELAY = 200;

  // --- SHARED STATE ---
  let cachedCollections = [];
  let cacheLoaded = false;
  let suppressSuggestions = false; // prevents dropdown reappearing after selection

  // =====================================================================
  // PART 1 — LIST PAGE SEARCH BAR
  // Works on any page that has the grid-of-cards pattern: a profile's
  // Models tab, Collections tab, Likes tab, or the models list inside a
  // single collection. We no longer check the URL — we just look for the
  // grid itself, wherever it shows up.
  // =====================================================================

  let statusText = null;
  let searchInputEl = null;
  let allLoaded = false;
  let currentQuery = "";

  function getGrid() {
    const grid = document.querySelector(".c-grid__items.items");
    if (grid && grid.querySelectorAll(".c-grid__item.item").length > 0) return grid;
    return null;
  }

  function getCards() {
    return document.querySelectorAll(".c-grid__item.item");
  }

  function getCardName(card) {
    const link = card.querySelector("a.label[title]");
    return link ? link.getAttribute("title").toLowerCase() : "";
  }

  function getPageLoadMoreButton() {
    const popup = document.querySelector(".c-add-to-collection-popup");
    return Array.from(document.querySelectorAll("button")).find((btn) => {
      return (
        btn.textContent.trim().toLowerCase() === "load more" &&
        (!popup || !popup.contains(btn))
      );
    });
  }

  // Lock the search box while items are still loading, so people don't
  // search a partial list and think results are missing.
  function setLoadingLocked(locked) {
    if (searchInputEl) searchInputEl.disabled = locked;
    if (statusText) statusText.classList.toggle("sfcs-loading", locked);
  }

  function loadAllItems(onComplete) {
    if (allLoaded) { onComplete(); return; }
    setLoadingLocked(true);
    updateStatus(`Loading all items… (${getCards().length} loaded so far)`);
    function clickNext() {
      if (!document.getElementById("sfcs-wrapper")) return;
      const btn = getPageLoadMoreButton();
      if (btn) {
        btn.click();
        updateStatus(`Loading all items… (${getCards().length} loaded so far)`);
        setTimeout(clickNext, LOAD_MORE_INTERVAL);
      } else {
        allLoaded = true;
        setLoadingLocked(false);
        onComplete();
      }
    }
    setTimeout(clickNext, 600);
  }

  function filterCards(query) {
    const cards = getCards();
    const q = query.trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const name = getCardName(card);
      const show = q === "" || name.includes(q);
      card.style.display = show ? "" : "none";
      if (show) visible++;
    });
    if (q === "") updateStatus(`${cards.length} items — ready to search`);
    else if (visible === 0) updateStatus(`No results for "${query}"`);
    else updateStatus(`${visible} of ${cards.length} match`);
  }

  function updateStatus(msg) {
    if (statusText) statusText.textContent = msg;
  }

  function debounce(fn, delay) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  }

  function injectSearchBar(grid) {
    if (document.getElementById("sfcs-wrapper")) return false;

    const wrapper = document.createElement("div");
    wrapper.id = "sfcs-wrapper";

    const row = document.createElement("div");
    row.id = "sfcs-row";

    const input = document.createElement("input");
    input.type = "text";
    input.id = "sfcs-input";
    input.placeholder = "Search items...";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.value = currentQuery;
    input.disabled = !allLoaded;
    searchInputEl = input;

    const clearBtn = document.createElement("button");
    clearBtn.id = "sfcs-clear";
    clearBtn.textContent = "×";
    clearBtn.title = "Clear";
    clearBtn.style.display = currentQuery ? "block" : "none";

    statusText = document.createElement("div");
    statusText.id = "sfcs-status";
    statusText.classList.toggle("sfcs-loading", !allLoaded);
    statusText.textContent = allLoaded
      ? `${getCards().length} items — ready to search`
      : `Loading all items… (${getCards().length} loaded so far)`;

    row.appendChild(input);
    row.appendChild(clearBtn);
    wrapper.appendChild(row);
    wrapper.appendChild(statusText);
    grid.parentElement.insertBefore(wrapper, grid);

    if (allLoaded && currentQuery) filterCards(currentQuery);

    const handleInput = debounce(() => {
      currentQuery = input.value;
      clearBtn.style.display = currentQuery ? "block" : "none";
      if (allLoaded) filterCards(currentQuery);
    }, DEBOUNCE_DELAY);

    input.addEventListener("input", handleInput);
    clearBtn.addEventListener("click", () => {
      currentQuery = "";
      input.value = "";
      clearBtn.style.display = "none";
      filterCards("");
      input.focus();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        currentQuery = "";
        input.value = "";
        clearBtn.style.display = "none";
        filterCards("");
      }
    });

    return true;
  }

  function startSurvivalWatcher() {
    const observer = new MutationObserver(() => {
      if (!document.getElementById("sfcs-wrapper")) {
        const grid = getGrid();
        if (grid) injectSearchBar(grid);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function initListPage() {
    let attempts = 0;
    function waitAndInject() {
      // Give up after ~15s if no grid ever shows up (e.g. this page has no list).
      if (attempts++ > 50) return;
      const grid = getGrid();
      if (grid) {
        const didInject = injectSearchBar(grid);
        if (didInject) {
          startSurvivalWatcher();
          loadAllItems(() => {
            const total = getCards().length;
            updateStatus(`${total} items — ready to search`);
            if (currentQuery) filterCards(currentQuery);
          });
        }
      } else {
        setTimeout(waitAndInject, 300);
      }
    }
    waitAndInject();
  }

  // Sketchfab switches between tabs (Models / Collections / Likes) without
  // a full page reload. Watch the URL and reset everything when it changes,
  // so the search bar re-attaches to whatever new list just appeared.
  function watchForNavigation() {
    let lastUrl = location.href;
    setInterval(() => {
      if (location.href === lastUrl) return;
      lastUrl = location.href;

      const oldWrapper = document.getElementById("sfcs-wrapper");
      if (oldWrapper) oldWrapper.remove();
      statusText = null;
      searchInputEl = null;
      allLoaded = false;
      currentQuery = "";

      setTimeout(initListPage, 400); // let the new tab's content render first
    }, 500);
  }

  // =====================================================================
  // PART 2 — "ADD TO COLLECTION" POPUP ENHANCEMENT
  // =====================================================================

  async function fetchAllCollections() {
    if (cacheLoaded) return;

    try {
      let userUid = null;
      let username = null;

      const navUserLink = document.querySelector(
        'a[data-user][href*="/me"], a[data-user][class*="user"], a[data-user][class*="profile"], a[data-user][class*="avatar"]'
      );
      if (navUserLink) {
        userUid = navUserLink.getAttribute("data-user");
        const m = navUserLink.getAttribute("href").match(/sketchfab\.com\/([^/?#]+)/);
        if (m) username = m[1];
      }

      if (!userUid) {
        const anyAvatar = document.querySelector("a.card__footer__avatar[data-user][href]");
        if (anyAvatar) {
          userUid = anyAvatar.getAttribute("data-user");
          const m = anyAvatar.getAttribute("href").match(/sketchfab\.com\/([^/?#]+)/);
          if (m) username = m[1];
        }
      }

      if (!userUid) {
        const match = document.body.innerHTML.match(/data-user="([a-f0-9]{32})"/);
        if (match) userUid = match[1];
      }

      if (!userUid) return;

      let url = `https://sketchfab.com/i/collections?count=100&sort_by=-updatedAt&user=${userUid}`;
      const resp = await fetch(url, { credentials: "include" });
      if (!resp.ok) return;

      const data = await resp.json();
      if (!data.results) return;

      function parseCollection(c, uname) {
        return {
          uid: c.uid,
          name: c.name,
          slug: c.slug,
          modelCount: c.modelCount || 0,
          collectionUrl: `https://sketchfab.com/${uname}/collections/${c.slug}-${c.uid}`,
        };
      }

      const resolvedUsername = username || (data.results.length > 0 ? data.results[0].user.username : "me");
      cachedCollections = data.results.map((c) => parseCollection(c, resolvedUsername));

      let next = data.next;
      while (next && cachedCollections.length < 300) {
        const r2 = await fetch(next, { credentials: "include" });
        if (!r2.ok) break;
        const d2 = await r2.json();
        if (!d2.results) break;
        d2.results.forEach((c) => cachedCollections.push(parseCollection(c, resolvedUsername)));
        next = d2.next;
      }

      cacheLoaded = true;

    } catch (e) {
      // fail silently
    }
  }

  // --- AUTOCOMPLETE DROPDOWN ---

  function removeSuggestions() {
    document.querySelectorAll("#sfcs-suggestions").forEach(el => el.remove());
  }

  function showSuggestions(popup, searchInput, query) {
    removeSuggestions();

    const q = query.trim().toLowerCase();
    if (!q || !cacheLoaded) return;

    const matches = cachedCollections.filter((c) => c.name.toLowerCase().includes(q));
    if (matches.length === 0) return;

    const dropdown = document.createElement("div");
    dropdown.id = "sfcs-suggestions";

    const label = document.createElement("div");
    label.className = "sfcs-suggestion-label";
    label.textContent = "Possible Collections";
    dropdown.appendChild(label);

    matches.slice(0, 8).forEach((c) => {
      const row = document.createElement("div");
      row.className = "sfcs-suggestion-row";

      const name = document.createElement("span");
      name.className = "sfcs-suggestion-name";
      name.textContent = c.name;

      const count = document.createElement("span");
      count.className = "sfcs-suggestion-count";
      count.textContent = `${c.modelCount} model${c.modelCount !== 1 ? "s" : ""}`;

      row.appendChild(name);
      row.appendChild(count);

      row.addEventListener("mousedown", (e) => {
        e.preventDefault();
        suppressSuggestions = true;       // block observer from re-showing
        searchInput.value = c.name;
        removeSuggestions();
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        searchInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        searchInput.focus();
        setTimeout(() => { suppressSuggestions = false; }, 1500);
      });

      dropdown.appendChild(row);
    });

    // Attach to popup section to escape overflow:hidden parents
    const popupSection = popup.closest("section") || popup.parentElement;
    if (!popupSection) return;

    if (getComputedStyle(popupSection).position === "static") {
      popupSection.style.position = "relative";
    }

    const inputRect = searchInput.getBoundingClientRect();
    const sectionRect = popupSection.getBoundingClientRect();

    dropdown.style.position = "absolute";
    dropdown.style.top = (inputRect.bottom - sectionRect.top) + "px";
    dropdown.style.left = (inputRect.left - sectionRect.left) + "px";
    dropdown.style.width = inputRect.width + "px";
    dropdown.style.zIndex = "99999";

    popupSection.appendChild(dropdown);
  }

  function watchForPopup() {
    const observer = new MutationObserver(() => {
      const popup = document.querySelector(".c-add-to-collection-popup");

      if (popup && !popup.dataset.sfcsWatched) {
        popup.dataset.sfcsWatched = "true";
        fetchAllCollections();

        const searchInput = popup.querySelector(".c-add-to-collection-popup__search-input");
        if (!searchInput) return;

        // Show suggestions as user types
        const handleInput = debounce(() => {
          if (!suppressSuggestions) {
            showSuggestions(popup, searchInput, searchInput.value);
          }
        }, DEBOUNCE_DELAY);

        searchInput.addEventListener("input", handleInput);

        // Hide on blur
        searchInput.addEventListener("blur", () => {
          setTimeout(() => removeSuggestions(), 200);
        });

        // Re-run when Sketchfab's results update (e.g. after their search returns)
        // but skip if a suggestion was just selected
        const scrollable = popup.querySelector(".c-add-to-collection-popup__scrollable");
        if (scrollable) {
          const innerObserver = new MutationObserver(debounce(() => {
            if (suppressSuggestions) return;
            if (searchInput.value.trim()) {
              showSuggestions(popup, searchInput, searchInput.value);
            }
          }, 400));
          innerObserver.observe(scrollable, { childList: true, subtree: true });
        }
      }

      if (!popup) {
        removeSuggestions();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // =====================================================================
  // MAIN
  // =====================================================================
  function init() {
    watchForPopup();
    initListPage();
    watchForNavigation();
  }

  init();
})();