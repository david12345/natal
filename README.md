# Nevadinhos

Um jogo de Natal do género Lemmings, para browser e Android. Os duendes caíram do trenó e só sabem andar em frente. Dá-lhes ferramentas e controla uma nuvem de neve para os levares a casa.

A neve é simulada floco a floco e serve para quatro coisas: enche buracos, amortece quedas, congela lagos e apaga lareiras. Não atravessa telhados.

São 12 níveis. O mapa é a árvore de Natal, que se vai acendendo com o teu progresso.

## Jogar

**Browser:** `python3 -m http.server -d web` e abre <http://localhost:8000>. A pasta `web/` é estática e sem dependências: serve em qualquer alojamento, incluindo o GitHub Pages. Em HTTPS, depois da primeira visita, também funciona sem rede.

**Android (8.0 ou superior):** copia `dist/nevadinhos.apk` para o telemóvel e abre-o. O Android pede autorização para instalar aplicações dessa origem.

| Tecla | Ação |
|---|---|
| 1 a 8 | escolher ferramenta |
| Espaço | parar o tempo (podes dar ferramentas na mesma) |
| F | avançar depressa |
| R | recomeçar |
| Esc | menu |

## Código

- `web/js/engine.js`: simulação determinística, sem DOM
- `web/js/levels.js`: níveis, cada um com uma solução executável (o botão «Mostra-me» usa-a)
- `web/js/paint.js`, `sprites.js`, `render.js`: terreno, píxel-art e luzes, tudo desenhado em código
- `web/js/audio.js`: canções tradicionais e efeitos sintetizados
- `web/js/main.js`: interface e progresso
- `android/`: janela de ecrã inteiro que empacota a pasta `web/`

## Testar e compilar

```sh
node --test tests/*.test.js      # joga os 12 níveis e confirma que têm solução
cd android && ./gradlew assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk ../dist/nevadinhos.apk
```

O APK é assinado com a chave de desenvolvimento que está no repositório. Para publicar na Play Store é preciso uma chave própria e privada.

Letra: [Jersey 15](https://fonts.google.com/specimen/Jersey+15), licença em `web/fonts/LICENSE.txt`.
