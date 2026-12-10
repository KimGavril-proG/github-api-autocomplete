const searchInput = document.querySelector('.search-input');
const autocompleteList = document.querySelector('.autocomplete-list');
const repoList = document.querySelector('.repo-list');

const API_HOST = 'api.' + 'github.com';
const API_ROUTE = '/search/repositories';

const state = new Proxy(
  { suggestions: Array(), savedRepos: Array() },
  {
    set(target, prop, value) {
      if (prop === 'savedRepos') {
        const seen = new Set();
        value = value.filter((repo) => {
          if (!repo || seen.has(repo.id)) return false;
          seen.add(repo.id);
          return true;
        });
      }

      target[prop] = value;

      if (prop === 'suggestions') {
        const nodes = value.map((repo, idx) => {
          const li = document.createElement('li');
          li.className = 'autocomplete-item';
          li.textContent = repo.name;
          li.dataset.idx = idx | 0;
          return li;
        });
        autocompleteList.replaceChildren(...nodes);
      }

      if (prop === 'savedRepos') {
        const cards = value.map((repo, idx) => {
          const li = document.createElement('li');
          li.className = 'repo-card';
          li.innerHTML = `
            <div>
              <div>Name: ${repo.name}</div>
              <div>Owner: ${repo.owner.login}</div>
              <div>Stars: ${repo.stargazers_count}</div>
            </div>
            <button type="button" class="repo-remove-btn" data-idx="${idx | 0}"></button>
          `;
          return li;
        });
        repoList.replaceChildren(...cards);
      }

      return true;
    }
  }
);

let timer = 0;
searchInput.addEventListener('input', (e) => {
  clearTimeout(timer);
  const query = e.target.value.trim();
  if (!query) {
    state.suggestions = Array();
    return;
  }
  timer = setTimeout(async () => {
    const url = `https://${API_HOST}${API_ROUTE}?q=${encodeURIComponent(query)}&per_page=5`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    state.suggestions = data.items || Array();
  }, 400);
});

autocompleteList.addEventListener('click', (e) => {
  if (!e.target.matches('.autocomplete-item')) return;
  const idx = e.target.dataset.idx | 0;
  const picked = state.suggestions[idx];
  if (picked) {
    state.savedRepos = Array(...state.savedRepos, picked);
  }
  searchInput.value = '';
  state.suggestions = Array();
});

repoList.addEventListener('click', (e) => {
  if (!e.target.matches('.repo-remove-btn')) return;
  const idx = e.target.dataset.idx | 0;
  state.savedRepos = state.savedRepos.filter((_, i) => i !== idx);
});
