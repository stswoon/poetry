<!doctype html>
<!-- Собрано build.py из template.tpl и src/*.js — правьте их, не этот файл. -->
<html lang="ru" data-resolution="landscape">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="lib/gsap.min.js"></script>
    <script src="lib/motion.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #ffe1a8; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #ffe1a8; }
      #scene { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
      #fontwarm { position: absolute; left: -9999px; top: 0; }
      @font-face { font-family: "AB"; font-weight: 400; src: url("assets/fonts/arial-black.ttf") format("truetype"); }
      @font-face { font-family: "TB"; font-weight: 400; src: url("assets/fonts/trebuchet-bold.ttf") format("truetype"); }
      .f1 { font-family: "AB"; }
      .f2 { font-family: "TB"; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{{TOTAL}}" data-width="1920" data-height="1080">
      <canvas id="scene" width="1920" height="1080" data-layout-allow-overflow></canvas>
      <div id="fontwarm" data-layout-allow-overflow><span class="f1">ЛИСИЦА И ВИНОГРАД И. А. КРЫЛОВ · 1808 ПОПЫТКА 0123456789:/ УРОВЕНЬ НЕ ПРОЙДЕН ВЫСОКО! КЛАЦ! ПРЫГ! ×16</span><span class="f2">{{ALLTEXT}} И. А. Крылов · 1808</span></div>
      {{VOICE}}
      {{MUSIC}}
    </div>
    <script>const CFG = {{CFG}};</script>
    <script>
{{JS}}
    </script>
  </body>
</html>
