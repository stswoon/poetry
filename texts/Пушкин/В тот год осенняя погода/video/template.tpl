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
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #0c0c0f; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #0c0c0f; }
      #scene { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
      #fontwarm { position: absolute; left: -9999px; top: 0; }
      @font-face { font-family: "STitle"; src: local("Copperplate-Bold"), local("Copperplate Bold"); }
      @font-face { font-family: "SLine"; src: local("Baskerville"), local("Baskerville-Regular"); }
      @font-face { font-family: "SSub"; src: local("Baskerville-Italic"), local("Baskerville Italic"); }
      .f1 { font-family: "STitle"; }
      .f2 { font-family: "SLine"; }
      .f3 { font-family: "SSub"; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{{TOTAL}}" data-width="1920" data-height="1080">
      <canvas id="scene" width="1920" height="1080" data-layout-allow-overflow></canvas>
      <div id="fontwarm" data-layout-allow-overflow><span class="f1">В ТОТ ГОД ОСЕННЯЯ ПОГОДА… ОКТЯБРЬ НОЯБРЬ ДЕКАБРЬ ЯНВАРЯ 3 А. С. Пушкин</span><span class="f2">{{ALLTEXT}}</span><span class="f3">А. С. Пушкин · из романа «Евгений Онегин»</span></div>
      {{VOICE}}
      {{MUSIC}}
    </div>
    <script>const CFG = {{CFG}};</script>
    <script>
{{JS}}
    </script>
  </body>
</html>
