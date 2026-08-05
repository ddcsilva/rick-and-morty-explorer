# Rick and Morty Explorer

[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Angular Material 22](https://img.shields.io/badge/Angular_Material-22-0F62FE?logo=materialdesign&logoColor=white)](https://material.angular.dev/)

Aplicação web responsiva para explorar personagens de Rick and Morty e manter personagens próprios no navegador. O projeto combina dados públicos da API com um CRUD local, sem alterar os registros oficiais.

## Funcionalidades

- listagem paginada e busca com debounce na Rick and Morty API;
- criação, edição e exclusão de personagens locais;
- persistência compatível com os dados existentes no `localStorage`;
- estados de carregamento, vazio e erro com opção de tentar novamente;
- interface responsiva, acessível por teclado e compatível com movimento reduzido.

Personagens vindos da API são somente leitura. Personagens criados pelo usuário ficam disponíveis apenas no navegador em que foram salvos.

## Stack

- Angular 22 com standalone components, signals, `httpResource` e Signal Forms;
- Angular Material 22 e SCSS com Material Design 3;
- TypeScript 6 e RxJS;
- Vitest, jsdom, ESLint, Stylelint e Prettier.

## Executando localmente

Requisito recomendado: [Node.js 22.22.3](https://nodejs.org/).

```bash
git clone https://github.com/ddcsilva/challenge-angular-ibm.git
cd challenge-angular-ibm
npm ci
npm start
```

A aplicação estará disponível em `http://localhost:4200`.

## Scripts

| Comando                 | Descrição                                  |
| ----------------------- | ------------------------------------------ |
| `npm start`             | inicia o servidor de desenvolvimento       |
| `npm run build`         | gera o build de produção                   |
| `npm test`              | executa os testes unitários                |
| `npm run test:coverage` | executa os testes com cobertura V8         |
| `npm run lint`          | valida TypeScript, templates e SCSS        |
| `npm run format`        | formata os arquivos com Prettier           |
| `npm run format:check`  | verifica a formatação sem modificar código |

## Arquitetura

O shell e a configuração global ficam em `src/app`. O domínio está concentrado em `src/app/characters`, com cada conceito próximo do próprio template, estilo e teste. Um store escopado às rotas coordena API e estado, enquanto a persistência fica isolada em um serviço próprio. Os estilos usam SCSS encapsulado e BEM-lite.

## Créditos

Dados e imagens fornecidos pela [Rick and Morty API](https://rickandmortyapi.com/). Desenvolvido por [Danilo Silva](https://github.com/ddcsilva).
