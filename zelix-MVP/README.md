# Zelix — MVP

**Sua cidade, mais conectada.** O cidadão aponta um problema urbano, a prefeitura organiza, encaminha e resolve, e todo mundo acompanha o andamento.

O MVP tem duas frentes, que compartilham os mesmos dados:

| Frente | Rota | O que faz |
| --- | --- | --- |
| **App do cidadão** (mobile) | `#/app` | Login/cadastro, início com mapa, nova denúncia em 3 etapas (local no mapa → categoria → detalhes e fotos), histórico com o andamento de cada solicitação, detalhe com linha do tempo, apoios, curtidas e comentários, perfil, ranking de bairros e conquistas. |
| **Painel da prefeitura** (desktop) | `#/admin` | Visão geral com indicadores, gráfico, categorias, bairros e demandas atrasadas (SLA); lista de solicitações com busca, filtros, paginação e exportação CSV; detalhe com etapas, histórico, observações internas, atribuir responsável, alterar prioridade, atualizar status, encaminhar e registrar resolução com evidências; mapa de ocorrências com filtros. |

> Abra o app e o painel em abas diferentes: uma denúncia enviada pelo cidadão aparece na hora no painel, e cada ação da prefeitura aparece na linha do tempo do cidadão.

## Como rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera a pasta dist/ (site estático)
```

Login de demonstração: deixe os campos em branco e clique em **Entrar** (cidadã *Mariana Silva*; gestora *Helena Martins*).

## Publicação

O site é 100% estático (rotas com `#`), então funciona em GitHub Pages, Netlify, Vercel ou qualquer hospedagem.
O workflow `.github/workflows/deploy.yml` publica no **GitHub Pages** a cada push na `main`. Para ativar, vá em *Settings → Pages → Source: GitHub Actions*.

## Stack

- React 19 + TypeScript + Vite
- React Router (HashRouter)
- Leaflet + OpenStreetMap (mapas e seleção de local; endereço por geocodificação reversa via Nominatim)
- CSS puro, sem framework, com variáveis do design system (azul `#1a5ce5`, marinho `#0b2e6b`)

## Estrutura

```
src/
  data/        tipos, constantes (categorias, status, prioridades, SLA), dados de demonstração e store
  components/  ícones, logo, badges, mapa, formatação
  citizen/     telas do app do cidadão
  admin/       telas do painel da prefeitura
  styles.css   estilos
```

## Dados

Neste MVP, os dados ficam no `localStorage` do navegador, com uma base de demonstração para Quixeramobim (CE). Em **Perfil → Configurações → Restaurar dados de demonstração** você volta ao estado inicial.
Para ir à produção, troque as funções de `src/data/store.ts` por chamadas a uma API (por exemplo Supabase ou Firebase). As telas não precisam mudar.

## Próximos passos sugeridos

- Backend real com autenticação (gov.br / Google) e armazenamento de fotos
- Notificações push quando o status muda
- Perfis por secretaria e permissões no painel
- Relatórios em PDF e indicadores de tempo médio de resolução
- PWA instalável e modo offline
