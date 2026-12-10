const searchInput = document.querySelector('.search-input');
const autocompleteList = document.querySelector('.autocomplete-list');
const repoList = document.querySelector('.repo-list');
const addedRepoIds = new Set();

const API_HOST = 'api.' + 'github.com';
const API_ROUTE = '/search/repositories';

const debounce = (fn, debounceTime = 400) => {
  let timerId = null;
  return function(...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => {
      fn.apply(this, args);
    }, debounceTime);
  };
};

const clearAutocomplete = () => {
  autocompleteList.innerHTML = '';
};

const createRepoCard = (repo) => {
  if (!repo || addedRepoIds.has(repo.id)) {
    return;
  }

  addedRepoIds.add(repo.id);

  const card = document.createElement('li');
  card.classList.add('repo-card');
  card.dataset.repoId = String(repo.id);

  const info = document.createElement('div');
  info.innerHTML = `
    <div>Name: ${repo.name}</div>
    <div>Owner: ${repo.owner.login}</div>
    <div>Stars: ${repo.stargazers_count}</div>
  `;

  const removeBtn = document.createElement('button');
  removeBtn.classList.add('repo-remove-btn');
  removeBtn.type = 'button';

  card.append(info, removeBtn);
  repoList.append(card);
};

const renderAutocomplete = (items) => {
  clearAutocomplete();
  items.forEach((repo) => {
    const item = document.createElement('li');
    item.classList.add('autocomplete-item');
    item.textContent = repo.name;

    item.addEventListener('click', () => {
      createRepoCard(repo);
      searchInput.value = '';
      clearAutocomplete();
    });

    autocompleteList.append(item);
  });
};

const searchRepositories = (query) => {
  const url = `https://${API_HOST}${API_ROUTE}?q=${encodeURIComponent(query)}&per_page=5`;

  fetch(url)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      renderAutocomplete(data.items || Array());
    })
    .catch((err) => {
      console.error('Ошибка поиска:', err);
    });
};

const handleInput = debounce((e) => {
  const query = e.target.value.trim();
  if (!query) {
    clearAutocomplete();
    return;
  }
  searchRepositories(query);
}, 400);

searchInput.addEventListener('input', handleInput);

repoList.addEventListener('click', (e) => {
  if (e.target.matches('.repo-remove-btn')) {
    const card = e.target.closest('.repo-card');
    addedRepoIds.delete(Number(card.dataset.repoId));
    card.remove();
  }
});
