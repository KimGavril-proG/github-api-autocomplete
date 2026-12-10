const searchInput = document.querySelector('.search-input');
const autocompleteList = document.querySelector('.autocomplete-list');
const repoList = document.querySelector('.repo-list');
const addedRepoIds = new Set();

const API_ORIGIN = 'https://' + 'api.' + 'github.com';
const API_ROUTE = '/search/repositories';

let currentController = null;

const debounce = (fn, delay = 400) => {
  let timerId = null;
  return function(...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => Reflect.apply(fn, this, args), delay);
  };
};

const renderAutocomplete = (repos) => {
  const fragment = document.createDocumentFragment();

  repos.forEach((repo) => {
    const li = document.createElement('li');
    li.className = 'autocomplete-item';
    li.textContent = repo.name;
    li.addEventListener('click', () => {
      addRepository(repo);
      searchInput.value = '';
      autocompleteList.replaceChildren();
    });
    fragment.append(li);
  });

  autocompleteList.replaceChildren(fragment);
};

const addRepository = ({ id, name, owner: { login }, stargazers_count }) => {
  if (id === undefined || addedRepoIds.has(id)) {
    return;
  }

  addedRepoIds.add(id);

  const li = document.createElement('li');
  li.className = 'repo-card';
  li.dataset.repoId = String(id);

  const info = document.createElement('div');
  const nameDiv = document.createElement('div');
  const ownerDiv = document.createElement('div');
  const starsDiv = document.createElement('div');

  nameDiv.textContent = `Name: ${name}`;
  ownerDiv.textContent = `Owner: ${login}`;
  starsDiv.textContent = `Stars: ${stargazers_count}`;
  info.append(nameDiv, ownerDiv, starsDiv);

  const btn = document.createElement('button');
  btn.className = 'repo-remove-btn';
  btn.type = 'button';

  li.append(info, btn);
  repoList.append(li);
};

const fetchRepositories = async (query) => {
  if (currentController) {
    currentController.abort();
  }
  currentController = new AbortController();

  try {
    const url = new URL(API_ROUTE, API_ORIGIN);
    url.searchParams.set('q', query);
    url.searchParams.set('per_page', '5');

    const response = await fetch(url, { signal: currentController.signal });
    if (!response.ok) throw new Error(`Status: ${response.status}`);

    const { items = Array() } = await response.json();
    renderAutocomplete(items);
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('GitHub API error:', error);
    }
  }
};

searchInput.addEventListener(
  'input',
  debounce((e) => {
    const query = e.target.value.trim();
    if (!query) {
      autocompleteList.replaceChildren();
      return;
    }
    fetchRepositories(query);
  }, 400)
);

repoList.addEventListener('click', (e) => {
  const btn = e.target.closest('.repo-remove-btn');
  if (!btn) return;

  const card = btn.closest('.repo-card');
  addedRepoIds.delete(Number(card.dataset.repoId));
  card.remove();
});
