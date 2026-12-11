(() => {
  const coffeeGrid = document.getElementById("coffee-grid");
  const leaderboardList = document.getElementById("leaderboard-list");
  const totalVotesEl = document.getElementById("total-votes");
  const errorBanner = document.getElementById("error-banner");
  const errorMessageEl = document.getElementById("error-message");
  const dismissErrorBtn = document.getElementById("dismiss-error");
  const statusAnnouncer = document.getElementById("status-announcer");

  // Track in-flight vote requests by coffee ID to prevent accidental double-submits
  const pendingVotes = new Set();

  // Map coffee names to coffee-themed icons
  const COFFEE_ICONS = {
    Espresso: "☕",
    Cappuccino: "🥛",
    Latte: "🤎",
    Americano: "🫖",
    Mocha: "🍫",
  };

  function showError(message) {
    errorMessageEl.textContent = message;
    errorBanner.hidden = false;
  }

  function hideError() {
    errorBanner.hidden = true;
  }

  dismissErrorBtn.addEventListener("click", hideError);

  function getIconForCoffee(name) {
    return COFFEE_ICONS[name] || "☕";
  }

  function formatVoteLabel(votes) {
    return votes === 1 ? "vote" : "votes";
  }

  /**
   * Compute the highest positive vote count so ties for first place
   * are all highlighted, while 0-vote ties on initial load are not.
   */
  function getHighestPositiveVotes(items) {
    const maxVotes = items.reduce((max, item) => Math.max(max, item.votes), 0);
    return maxVotes > 0 ? maxVotes : null;
  }

  /**
   * Render the coffee voting cards sorted by the server's descending order.
   */
  function renderCoffeeCards(items, highestVotes) {
    coffeeGrid.replaceChildren();
    coffeeGrid.setAttribute("aria-busy", "false");

    items.forEach((item) => {
      const isLeader = highestVotes !== null && item.votes === highestVotes;

      const card = document.createElement("article");
      card.className = isLeader ? "coffee-card is-leader" : "coffee-card";
      card.dataset.coffeeId = String(item.id);

      // Card header: emoji + coffee name + optional leader trophy badge
      const header = document.createElement("header");
      header.className = "card-header";

      const titleGroup = document.createElement("div");
      titleGroup.className = "coffee-title-group";

      const emoji = document.createElement("span");
      emoji.className = "coffee-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = getIconForCoffee(item.name);

      const title = document.createElement("h3");
      title.className = "coffee-name";
      title.textContent = item.name;

      titleGroup.append(emoji, title);
      header.appendChild(titleGroup);

      if (isLeader) {
        const badge = document.createElement("span");
        badge.className = "leader-badge";
        badge.textContent = "🏆 Leader";
        header.appendChild(badge);
      }

      // Card content: current vote count
      const stats = document.createElement("div");
      stats.className = "vote-stats";

      const countSpan = document.createElement("span");
      countSpan.className = "vote-count";
      countSpan.textContent = String(item.votes);

      const labelSpan = document.createElement("span");
      labelSpan.className = "vote-label";
      labelSpan.textContent = formatVoteLabel(item.votes);

      stats.append(countSpan, labelSpan);

      // Card footer: native Vote button
      const footer = document.createElement("footer");
      footer.className = "card-footer";

      const voteBtn = document.createElement("button");
      voteBtn.type = "button";
      voteBtn.className = "vote-btn";
      voteBtn.textContent = pendingVotes.has(item.id)
        ? "Voting..."
        : `Vote for ${item.name}`;
      voteBtn.disabled = pendingVotes.has(item.id);
      voteBtn.addEventListener("click", () => handleVote(item.id));

      footer.appendChild(voteBtn);
      card.append(header, stats, footer);
      coffeeGrid.appendChild(card);
    });
  }

  /**
   * Render the leaderboard sorted by highest votes, handling ties properly.
   */
  function renderLeaderboard(items, highestVotes) {
    leaderboardList.replaceChildren();

    const totalVotes = items.reduce((sum, item) => sum + item.votes, 0);
    totalVotesEl.textContent = String(totalVotes);

    let currentRank = 0;
    let previousVotes = null;

    items.forEach((item, index) => {
      // Standard competition ranking: tied items share the same rank number
      if (item.votes !== previousVotes) {
        currentRank = index + 1;
        previousVotes = item.votes;
      }

      const isLeader = highestVotes !== null && item.votes === highestVotes;

      const row = document.createElement("li");
      row.className = isLeader ? "leaderboard-row is-leader" : "leaderboard-row";

      const rankBadge = document.createElement("span");
      rankBadge.className = "rank-badge";
      rankBadge.textContent = isLeader ? "🏆" : `#${currentRank}`;
      if (isLeader) {
        rankBadge.setAttribute("aria-label", "First place");
      }

      const info = document.createElement("div");
      info.className = "leaderboard-info";

      const nameLine = document.createElement("div");
      nameLine.className = "leaderboard-name-line";

      const icon = document.createElement("span");
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = getIconForCoffee(item.name);

      const nameText = document.createElement("span");
      nameText.textContent = item.name;

      nameLine.append(icon, nameText);

      const progressTrack = document.createElement("div");
      progressTrack.className = "progress-track";
      progressTrack.setAttribute("aria-hidden", "true");

      const progressFill = document.createElement("div");
      progressFill.className = "progress-fill";
      const percentage = totalVotes > 0 ? (item.votes / totalVotes) * 100 : 0;
      progressFill.style.inlineSize = `${percentage.toFixed(1)}%`;

      progressTrack.appendChild(progressFill);
      info.append(nameLine, progressTrack);

      const votesCol = document.createElement("span");
      votesCol.className = "leaderboard-votes";
      votesCol.textContent = `${item.votes} ${formatVoteLabel(item.votes)}`;

      row.append(rankBadge, info, votesCol);
      leaderboardList.appendChild(row);
    });
  }

  /**
   * Fetch all coffee items from the server and re-render both views.
   */
  async function loadCoffees() {
    try {
      const response = await fetch("/items", {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const items = await response.json();
      const highestVotes = getHighestPositiveVotes(items);

      renderCoffeeCards(items, highestVotes);
      renderLeaderboard(items, highestVotes);
    } catch (error) {
      coffeeGrid.setAttribute("aria-busy", "false");
      showError("Could not load coffee items. Please refresh or check the server.");
      console.error("Failed to fetch /items:", error);
    }
  }

  /**
   * Send a POST request to /items/<id>/vote and refresh the UI from server data.
   */
  async function handleVote(coffeeId) {
    // Prevent accidental duplicate submissions while a request is in flight
    if (pendingVotes.has(coffeeId)) {
      return;
    }

    pendingVotes.add(coffeeId);
    hideError();

    // Immediately reflect disabled state on the clicked button
    const activeCard = coffeeGrid.querySelector(`[data-coffee-id="${coffeeId}"]`);
    const activeButton = activeCard ? activeCard.querySelector(".vote-btn") : null;
    if (activeButton) {
      activeButton.disabled = true;
      activeButton.textContent = "Voting...";
    }

    try {
      const response = await fetch(`/items/${coffeeId}/vote`, {
        method: "POST",
        headers: { Accept: "application/json" },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const serverMsg = data.error || `Request failed with status ${response.status}`;
        throw new Error(serverMsg);
      }

      // Announce updated vote count for assistive technology
      statusAnnouncer.textContent = `${data.name} now has ${data.votes} ${formatVoteLabel(data.votes)}.`;

      // Refresh the entire list and leaderboard using authoritative server data
      await loadCoffees();
    } catch (error) {
      showError(`Vote failed: ${error.message}`);
      console.error("Vote error:", error);
    } finally {
      pendingVotes.delete(coffeeId);
      // Re-enable the button if loadCoffees() did not already re-render it
      const currentCard = coffeeGrid.querySelector(`[data-coffee-id="${coffeeId}"]`);
      const currentBtn = currentCard ? currentCard.querySelector(".vote-btn") : null;
      if (currentBtn && currentBtn.disabled) {
        currentBtn.disabled = false;
        const nameEl = currentCard.querySelector(".coffee-name");
        currentBtn.textContent = `Vote for ${nameEl ? nameEl.textContent : "Coffee"}`;
      }
    }
  }

  // Load initial coffee ratings once the DOM is ready
  document.addEventListener("DOMContentLoaded", loadCoffees);
})();
