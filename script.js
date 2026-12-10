class GitHubAutocompleteApp {
  constructor({ inputSelector, autocompleteSelector, listSelector, debounceMs = 400 }) {
    this.input = document.querySelector(inputSelector);
    this.autocompleteList = document.querySelector(autocompleteSelector);
    this.repoList = document.querySelector(listSelector);

    if (!this.input || !this.autocompleteList || !this.repoList) {
      throw new Error('Обязательные DOM-элементы приложения не найдены');
    }

    this.apiOrigin = 'https://' + 'api.' + 'github.com';
    this.apiPath = '/search/repositories';

    const parsedDelay = Number(debounceMs);
    this.debounceMs = Number.isFinite(parsedDelay) && parsedDelay >= 0 ? parsedDelay : 400;

    this.searchCache = new Map();
    this.savedRepos = new Map();
    this.abortController = null;

    this.init();
  }

  debounce(fn, delay) {
    let timerId = null;
    return function(...args) {
      globalThis.clearTimeout(timerId);
      timerId = globalThis.setTimeout(() => {
        Reflect.apply(fn, this, args);
      }, delay);
    };
  }

  init() {
    const debouncedSearch = this.debounce((e) => this.handleInput(e), this.debounceMs);
    this.input.addEventListener('input', debouncedSearch);
    this.repoList.addEventListener('click', (e) => this.handleRemoveClick(e));
  }

  async handleInput(e) {
    const query = e.target.value.trim().toLowerCase();

    if (!query) {
      if (this.abortController) {
        this.abortController.abort();
        this.abortController = null;
      }
      this.clearAutocomplete();
      return;
    }

    if (this.searchCache.has(query)) {
      this.renderAutocomplete(this.searchCache.get(query));
      return;
    }

    if (this.abortController) {
      this.abortController.abort();
    }
    const controller = new AbortController();
    this.abortController = controller;

    try {
      const url = new URL(this.apiPath, this.apiOrigin);
      url.searchParams.set('q', query);
      url.searchParams.set('per_page', '5');

      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28'
        }
      });

      if (response.status === 403 || response.status === 429) {
        this.renderStatusMessage('Превышен лимит GitHub API. Подождите 1 минуту.');
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const data = await response.json();
      const items = Array.isArray(data?.items) ? data.items : Array();

      this.searchCache.set(query, items);
      this.renderAutocomplete(items);
    } catch (error) {
      if (error.name !== 'AbortError') {
        this.renderStatusMessage('Ошибка сети при загрузке данных');
      }
    } finally {
      if (this.abortController === controller) {
        this.abortController = null;
      }
    }
  }

  renderStatusMessage(text) {
    this.clearAutocomplete();
    const li = document.createElement('li');
    li.className = 'autocomplete-item';
    li.style.cursor = 'default';
    li.textContent = text;
    this.autocompleteList.append(li);
  }

  renderAutocomplete(repos) {
    this.clearAutocomplete();

    if (repos.length === 0) {
      this.renderStatusMessage('Ничего не найдено');
      return;
    }

    const fragment = document.createDocumentFragment();

    repos.forEach((repo) => {
      const li = document.createElement('li');
      li.className = 'autocomplete-item';
      li.textContent = repo?.name ?? 'Без названия';
      li.addEventListener('click', () => this.selectRepository(repo));
      fragment.append(li);
    });

    this.autocompleteList.append(fragment);
  }

  selectRepository(repo) {
    const repoId = repo?.id;

    if (repoId !== undefined && !this.savedRepos.has(repoId)) {
      this.savedRepos.set(repoId, repo);
      this.renderRepoCard(repo);
    }

    this.input.value = '';
    this.clearAutocomplete();
  }

  renderRepoCard(repo) {
    const li = document.createElement('li');
    li.className = 'repo-card';
    li.dataset.repoId = String(repo.id);

    const infoContainer = document.createElement('div');
    const lines = Array(
      `Name: ${repo?.name ?? 'unknown'}`,
      `Owner: ${repo?.owner?.login ?? 'unknown'}`,
      `Stars: ${repo?.stargazers_count ?? 0}`
    );

    lines.forEach((lineText) => {
      const row = document.createElement('div');
      row.textContent = lineText;
      infoContainer.append(row);
    });

    const removeBtn = document.createElement('button');
    removeBtn.className = 'repo-remove-btn';
    removeBtn.type = 'button';
    removeBtn.setAttribute('aria-label', `Удалить ${repo?.name ?? 'репозиторий'}`);

    li.append(infoContainer, removeBtn);
    this.repoList.append(li);
  }

  handleRemoveClick(e) {
    const removeBtn = e.target.closest('.repo-remove-btn');
    if (!removeBtn) return;

    const card = removeBtn.closest('.repo-card');
    if (!card) return;

    const repoId = Number(card.dataset.repoId);
    this.savedRepos.delete(repoId);
    card.remove();
  }

  clearAutocomplete() {
    this.autocompleteList.replaceChildren();
  }
}

new GitHubAutocompleteApp({
  inputSelector: '.search-input',
  autocompleteSelector: '.autocomplete-list',
  listSelector: '.repo-list',
  debounceMs: 400
});
