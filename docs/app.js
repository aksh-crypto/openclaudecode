const REPOSITORY = 'aksh-crypto/openclaudecode';
const ISSUE_REPOSITORY = 'openclaudecode/openclaudecode';
const GITHUB_REPOSITORY_URL = `https://github.com/${REPOSITORY}`;
const GITHUB_ISSUE_URL = `https://github.com/${ISSUE_REPOSITORY}`;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  })[character]);
}

function getComplaints() {
  try { return JSON.parse(localStorage.getItem('nagarMitraComplaints') || '[]'); }
  catch { return []; }
}

function setupModal() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  const form = document.getElementById('complaint-form');
  const categorySelect = document.getElementById('category');
  const locationInput = document.getElementById('location');
  const toast = document.getElementById('toast');

  function openModal(category) {
    if (category) categorySelect.value = category;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => categorySelect.focus(), 220);
  }

  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-modal]').forEach(button =>
    button.addEventListener('click', () => openModal()));
  document.querySelectorAll('[data-category]').forEach(card =>
    card.addEventListener('click', () => openModal(card.dataset.category)));
  document.getElementById('close-modal')?.addEventListener('click', closeModal);
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });

  document.getElementById('use-location')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      locationInput.placeholder = 'Location access is not supported';
      return;
    }
    locationInput.value = 'Detecting your location...';
    navigator.geolocation.getCurrentPosition(
      position => { locationInput.value = `${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`; },
      () => { locationInput.value = ''; locationInput.placeholder = 'Allow location access or enter area'; },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  });

  form?.addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const complaints = getComplaints();
    const reference = `NM${2842 + complaints.length}`;
    complaints.unshift({ ...data, reference, createdAt: new Date().toISOString(), status: 'Saved locally' });
    localStorage.setItem('nagarMitraComplaints', JSON.stringify(complaints));

    const title = encodeURIComponent(`[${data.category}] ${data.location}`);
    const body = encodeURIComponent(
      `## Civic issue report\n\n**Reference:** ${reference}\n**Severity:** ${data.severity}\n**Location:** ${data.location}\n\n${data.description}\n\nSubmitted through Nagar Mitra.`
    );
    const issueUrl = `https://github.com/${ISSUE_REPOSITORY}/issues/new?title=${title}&body=${body}`;
    const toastText = document.getElementById('toast-text');
    const toastIssue = document.getElementById('toast-issue');
    toastText.textContent = `Saved on this device as ${reference}`;
    toastIssue.href = issueUrl;
    toastIssue.textContent = 'Continue on GitHub issue tracker →';
    closeModal();
    toast.classList.add('show');
    form.reset();

    window.location.replace(issueUrl);
  });
}

async function loadRepositoryStats() {
  const elements = {
    issues: document.getElementById('stat-open-issues'),
    forks: document.getElementById('stat-forks'),
    local: document.getElementById('stat-local')
  };
  if (!Object.values(elements).some(Boolean)) return;

  try {
    const response = await fetch(`https://api.github.com/repos/${REPOSITORY}`, {
      headers: { 'Accept': 'application/vnd.github+json' }
    });
    if (!response.ok) throw new Error('GitHub request failed');
    const repo = await response.json();
    if (elements.issues) elements.issues.textContent = String(repo.open_issues_count);
    if (elements.forks) elements.forks.textContent = String(repo.forks_count);
  } catch {
    if (elements.issues) elements.issues.textContent = 'Unavailable';
    if (elements.forks) elements.forks.textContent = 'Unavailable';
  }
  if (elements.local) elements.local.textContent = String(getComplaints().length);
}

async function loadIssues() {
  const list = document.getElementById('issue-list');
  if (!list) return;
  const filter = document.getElementById('issue-filter');
  const state = filter?.value || 'open';
  list.innerHTML = '<div class="loading">Loading live issues from GitHub...</div>';

  try {
    const response = await fetch(`https://api.github.com/repos/${ISSUE_REPOSITORY}/issues?state=${state}&per_page=30`, {
      headers: { 'Accept': 'application/vnd.github+json' }
    });
    if (!response.ok) throw new Error('GitHub request failed');
    const issues = (await response.json()).filter(issue => !issue.pull_request);

    if (!issues.length) {
      list.innerHTML = `<div class="empty-state"><strong>No ${state} issues found.</strong><br><br><a class="button" href="${GITHUB_ISSUE_URL}/issues/new">Create an issue</a></div>`;
      const count = document.getElementById('issue-count');
      if (count) count.textContent = `0 ${state} issues`;
      return;
    }
    const count = document.getElementById('issue-count');
    if (count) count.textContent = `${issues.length} ${state} issue${issues.length === 1 ? '' : 's'} loaded`;

    list.innerHTML = issues.map(issue => {
      const date = new Date(issue.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
      return `<a class="issue-card" href="${escapeHtml(issue.html_url)}">
        <div>
          <div class="issue-meta">
            <span class="issue-state ${issue.state === 'closed' ? 'closed' : ''}">${escapeHtml(issue.state)}</span>
            <span>#${issue.number}</span>
          </div>
          <h2>${escapeHtml(issue.title)}</h2>
          <p>Opened ${date} by ${escapeHtml(issue.user.login)} · ${issue.comments} comments</p>
        </div>
        <span aria-hidden="true">View issue →</span>
      </a>`;
    }).join('');
  } catch {
    const count = document.getElementById('issue-count');
    if (count) count.textContent = 'Live issue data unavailable';
    list.innerHTML = `<div class="empty-state"><strong>Live issue data could not be loaded.</strong><p>Open the issue tracker directly for current information.</p><a class="button" href="${GITHUB_ISSUE_URL}/issues">View GitHub issues</a></div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setupModal();
  loadRepositoryStats();
  loadIssues();
  document.getElementById('issue-filter')?.addEventListener('change', loadIssues);

  const heroArt = document.querySelector('.hero-art');
  const mapStage = document.querySelector('.map-stage');
  if (heroArt && mapStage && window.matchMedia('(pointer:fine)').matches) {
    heroArt.addEventListener('pointermove', event => {
      const rect = heroArt.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      mapStage.style.transform = `rotate(-2deg) translate(${x * 8}px, ${y * 8}px)`;
    });
    heroArt.addEventListener('pointerleave', () => {
      mapStage.style.transform = 'rotate(-2deg)';
    });
  }
});
