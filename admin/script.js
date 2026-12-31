document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.getElementById('rsvp-tbody');
  const emptyState = document.getElementById('empty-state');
  const searchInput = document.getElementById('search-input');
  const exportBtn = document.getElementById('export-csv-btn');
  const filterBtns = document.querySelectorAll('.filter-btn');

  let activeFilter = 'all';

  function loadRsvps() {
    try {
      return JSON.parse(localStorage.getItem('cs_all_rsvps') || '[]');
    } catch (_) {
      return [];
    }
  }

  function saveRsvps(list) {
    try {
      localStorage.setItem('cs_all_rsvps', JSON.stringify(list));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function updateStats(all) {
    // Strictly mutually exclusive counts: "both" is NOT counted in "only wedding" or "only reception"
    const both = all.filter((r) => r.attending === 'yes' && r.eventScope === 'both');
    const weddingOnly = all.filter((r) => r.attending === 'yes' && r.eventScope === 'yavatmal');
    const receptionOnly = all.filter((r) => r.attending === 'yes' && r.eventScope === 'pune');
    const declined = all.filter((r) => r.attending === 'no');

    const sumGuests = (arr) => arr.reduce((acc, r) => acc + (Number(r.guests) || 0), 0);

    document.getElementById('count-both').textContent = String(both.length);
    document.getElementById('guests-both').textContent = `${sumGuests(both)} total guests`;

    document.getElementById('count-wedding').textContent = String(weddingOnly.length);
    document.getElementById('guests-wedding').textContent = `${sumGuests(weddingOnly)} total guests`;

    document.getElementById('count-reception').textContent = String(receptionOnly.length);
    document.getElementById('guests-reception').textContent = `${sumGuests(receptionOnly)} total guests`;

    document.getElementById('count-declined').textContent = String(declined.length);
  }

  function scopeLabel(r) {
    if (r.attending === 'no' || r.eventScope === 'none') return { text: 'Declined', cls: 'badge-none' };
    if (r.eventScope === 'both') return { text: 'Both (Wedding & Reception)', cls: 'badge-both' };
    if (r.eventScope === 'yavatmal') return { text: 'Only Wedding', cls: 'badge-yavatmal' };
    return { text: 'Only Reception', cls: 'badge-pune' };
  }

  function render() {
    const all = loadRsvps();
    updateStats(all);

    const query = searchInput.value.trim().toLowerCase();
    const filtered = all.filter((r) => {
      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'none' ? r.attending === 'no' : r.attending === 'yes' && r.eventScope === activeFilter);
      const matchesQuery = !query || (r.name || '').toLowerCase().includes(query);
      return matchesFilter && matchesQuery;
    });

    tbody.textContent = '';
    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }
    emptyState.classList.add('hidden');

    filtered.forEach((r) => {
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.textContent = r.name || 'Guest';

      const tdCat = document.createElement('td');
      const badge = document.createElement('span');
      const info = scopeLabel(r);
      badge.className = `badge ${info.cls}`;
      badge.textContent = info.text;
      tdCat.appendChild(badge);

      const tdGuests = document.createElement('td');
      tdGuests.textContent = r.attending === 'no' ? '0' : String(r.guests || 1);

      const tdSource = document.createElement('td');
      tdSource.textContent = r.source || '—';

      const tdAction = document.createElement('td');
      const delBtn = document.createElement('button');
      delBtn.className = 'del-btn';
      delBtn.type = 'button';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        const next = loadRsvps().filter((item) => item.id !== r.id);
        saveRsvps(next);
        render();
      });
      tdAction.appendChild(delBtn);

      tr.append(tdName, tdCat, tdGuests, tdSource, tdAction);
      tbody.appendChild(tr);
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-filter');
      render();
    });
  });

  searchInput.addEventListener('input', render);

  exportBtn.addEventListener('click', () => {
    const all = loadRsvps();
    const rows = [['Name', 'Category', 'Guests', 'Source', 'Submitted At']];
    all.forEach((r) => {
      rows.push([
        `"${(r.name || '').replace(/"/g, '""')}"`,
        `"${scopeLabel(r).text}"`,
        String(r.attending === 'no' ? 0 : (r.guests || 1)),
        `"${r.source || ''}"`,
        `"${r.createdAt || ''}"`,
      ]);
    });
    const csv = rows.map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chinmay-shreya-rsvps.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  render();
});
