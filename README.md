# Rick and Morty Explorer

[![CI](https://github.com/ddcsilva/rick-and-morty-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/ddcsilva/rick-and-morty-explorer/actions/workflows/ci.yml)
![Angular 22](https://img.shields.io/badge/Angular-22-57606A?style=flat)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-57606A?style=flat)
![Angular Material 22](https://img.shields.io/badge/Angular%20Material-22-57606A?style=flat)

Search the Rick and Morty catalog, check a character’s origin and episode count, and create your own characters in the same interface. The public catalog is read-only. Your collection stays in the current browser.

[Getting started](#getting-started) · [Try the app](#try-the-app) · [Tests](#tests) · [Origin and credits](#origin-and-credits)

![The Portuguese character catalog with a search field and cards for Rick, Morty, Summer and Beth](docs/screenshots/catalog.png)

## Features

- Search by name across both collections. Local matches appear immediately. The API search starts after a 300 ms pause.
- Browse pages, open a character and return to the same search and page.
- Create and edit local characters with field validation. A confirmation dialog protects against accidental deletion.
- Keep using local records when the API fails. Retry a failed request or wait if the service reports a rate limit.
- Navigate with the keyboard, skip the header and use the interface with reduced motion.

## Getting started

Use Node.js 24.15.0 or later in the 24.x line, or Node.js 22.22.3 or later in the 22.x line, with npm. The project includes the Angular CLI. The public catalog requires internet access. No API key or separate backend is required.

```sh
git clone https://github.com/ddcsilva/rick-and-morty-explorer.git
cd rick-and-morty-explorer
npm ci
npm start
```

Open [localhost:4200](http://localhost:4200). The app redirects to `/characters`. The interface is in Brazilian Portuguese.

## Try the app

1. Enter `Smith` in **Buscar personagens** and open **Morty Smith**. The detail view shows the read-only label **Personagem da API · somente leitura**.
2. Return to the list, clear the search and choose **Criar personagem**. Enter `Luna Vega` in **Nome** and `Humanoide` in **Espécie**, then submit.
3. Reload the detail page. The record persists, and **Editar** and **Excluir** are available. Choose **Excluir** and then **Cancelar** to keep it.

![Luna Vega’s local record with edit and delete actions](docs/screenshots/local.png)

<details>
<summary>See the creation form on a phone</summary>

<img src="docs/screenshots/form-mobile.png" width="320" alt="Mobile form for Luna Vega with name, status, gender, species and optional type" />

</details>

## How it works

| Area           | Implementation                                                                                                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigation     | Angular Router lazy-loads standalone components for the list, details, creation and editing.                                                                                            |
| State and HTTP | A route-scoped [CharacterStore](src/app/characters/character-store.ts) combines Angular signals, RxJS and `httpResource`. It cancels obsolete requests and applies a 15-second timeout. |
| Persistence    | [CharacterStorage](src/app/characters/character-storage.ts) validates saved records, reads the original storage keys and checks for changes from other tabs before saving.              |
| Interface      | Angular Material, Signal Forms and component-scoped SCSS provide the controls, validation feedback and responsive layout.                                                               |

Local records live in `localStorage` for the current browser profile and site origin. Clearing site data removes them. If a different tab changes the collection, reload before saving again. Search terms are sent to the public API, including when you search for a local name.

## Tests

The Vitest suite runs in jsdom with Angular’s HTTP testing utilities and Material component harnesses. It covers navigation, search cancellation, API failures, storage conflicts, form validation and the delete dialog without calling the live API.

```sh
npm test
npm run test:coverage
npm run lint
npm run format:check
npm run build
```

[CI](.github/workflows/ci.yml) checks formatting, ESLint, Stylelint, coverage and the production build on pull requests and pushes to `main`. Coverage thresholds are 100% per file for statements, branches, functions and lines in the configured TypeScript and template sources. Run `npm run format` to apply Prettier. The production site is generated in `dist/angular-challenge/browser/`.

## Origin and credits

[Danilo Silva](https://github.com/ddcsilva) developed the original Angular 18 application for an IBM frontend developer practical assessment, as documented in the [first README](https://github.com/ddcsilva/rick-and-morty-explorer/blob/18d3183fc7e45325fb14c98b7d0c4ecef661dc20/README.md). The repository was originally named `challenge-angular-ibm`. The [Angular 22 migration](https://github.com/ddcsilva/rick-and-morty-explorer/commit/0ec4548) came later.

The [Rick and Morty API](https://rickandmortyapi.com/) supplies the catalog data and character images.

The first README identifies the project license as MIT. The repository history contains no separate `LICENSE` file.
