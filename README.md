# Kore Sources Vault

Catalogo completo do Eng_source dentro do Kore: 711 entradas (415 skills, 265 repositorios, 31 MCPs).

## O que faz

- Busca por nome, repo, categoria e descricao.
- Filtro por tipo (repo/skill/mcp) e por categoria (29 categorias, com contagem).
- Abre o GitHub, copia `git clone` e baixa o ZIP de cada fonte.
- Paginacao de 60 em 60 sem carregar tudo na tela.

## Dados

`data/sources.json` e gerado por `node src/build.mjs` a partir de
`<Eng_source>/src/ui/catalogs.js` e servido por
`/api/plugins/asset?id=kore-sources&path=data/sources.json`.

## Daemon

Requer a rota `GET /api/plugins/asset` do Kore >= 1.0.16.

## Instalação

Este plugin não vem embutido no Kore. Instale a partir de `kore-plugins`:

```powershell
cd C:\Users\Ryan\Documents\Work\Comp500\kore-plugins
node install.mjs --id kore-sources
```

Remover: `node install.mjs --remove --id kore-sources`.
