(function() {
  var searchInput = document.querySelector('.search-input');
  var autocompleteList = document.querySelector('.autocomplete-list');
  var repoList = document.querySelector('.repo-list');
  var currentRepos = Array();
  var addedIds = {};

  function debounce(fn, delay) {
    var timerId;
    return function() {
      var context = this;
      var args = Array.prototype.slice.call(arguments);
      clearTimeout(timerId);
      timerId = setTimeout(function() {
        fn.apply(context, args);
      }, delay);
    };
  }

  function fetchRepos(query) {
    var xhr = new XMLHttpRequest();
    var url =
      'https://' +
      'api.' +
      'github.com' +
      '/search/repositories?q=' +
      encodeURIComponent(query) +
      '&per_page=5';

    xhr.open('GET', url, true);
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4 && xhr.status === 200) {
        var data = JSON.parse(xhr.responseText);
        currentRepos = data.items || Array();
        renderAutocomplete(currentRepos);
      }
    };
    xhr.send();
  }

  function renderAutocomplete(repos) {
    autocompleteList.innerHTML = '';
    for (var i = 0; i < repos.length; i++) {
      var li = document.createElement('li');
      li.className = 'autocomplete-item';
      li.textContent = repos[i].name;
      li.setAttribute('data-index', i);
      autocompleteList.appendChild(li);
    }
  }

  function addRepoCard(repo) {
    if (!repo || addedIds[repo.id]) {
      return;
    }

    addedIds[repo.id] = true;

    var li = document.createElement('li');
    li.className = 'repo-card';
    li.setAttribute('data-repo-id', repo.id);
    li.innerHTML =
      '<div class="repo-info">' +
        '<div>Name: ' + repo.name + '</div>' +
        '<div>Owner: ' + repo.owner.login + '</div>' +
        '<div>Stars: ' + repo.stargazers_count + '</div>' +
      '</div>' +
      '<button type="button" class="repo-remove-btn"></button>';
    repoList.appendChild(li);
  }

  var debouncedSearch = debounce(function(e) {
    var value = e.target.value.trim();
    if (!value) {
      autocompleteList.innerHTML = '';
      currentRepos = Array();
      return;
    }
    fetchRepos(value);
  }, 400);

  searchInput.addEventListener('input', debouncedSearch);

  autocompleteList.addEventListener('click', function(e) {
    if (e.target.classList.contains('autocomplete-item')) {
      var idx = Number(e.target.getAttribute('data-index'));
      addRepoCard(currentRepos[idx]);
      searchInput.value = '';
      autocompleteList.innerHTML = '';
      currentRepos = Array();
    }
  });

  repoList.addEventListener('click', function(e) {
    if (e.target.classList.contains('repo-remove-btn')) {
      var card = e.target.parentElement;
      var repoId = card.getAttribute('data-repo-id');
      delete addedIds[repoId];
      repoList.removeChild(card);
    }
  });
})();
