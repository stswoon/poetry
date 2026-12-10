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
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #6fb4d6; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #6fb4d6; }
      #scene { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
      #fontwarm { position: absolute; left: -99999px; top: 0; white-space: nowrap; }
      @font-face { font-family: "IMP"; font-weight: 400; src: url("assets/fonts/impact.ttf") format("truetype"); }
      @font-face { font-family: "MPR"; font-weight: 800; src: url("assets/fonts/mplusr-800.woff2") format("woff2"); }
      .f1 { font-family: "IMP"; }
      .f2 { font-family: "MPR"; font-weight: 800; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{{TOTAL}}" data-width="1920" data-height="1080">
      <canvas id="scene" width="1920" height="1080" data-layout-allow-overflow></canvas>
      <div id="fontwarm" data-layout-allow-overflow><span class="f1">ИЛИАДА ГОМЕР ПЕСНЬ XXII КРУГ 0123 СИЛЬНЫЙ МНОГО СИЛЬНЕЙШИЙ КИИ! ВЖУХ! ЗЕВС ГЕРА АФИНА АПОЛЛОН ГЕРМЕС</span><span class="f2">{{ALLTEXT}} Гомер · перевод В. Вересаева · песнь XXII · отрывок · в мирное время</span></div>
      {{VOICE}}
      {{MUSIC}}
    </div>
    <script>const CFG = {{CFG}};</script>
    <script>
{{JS}}
    </script>
  </body>
</html>
