<!doctype html>
<!-- Сборка из template.tpl, src/*.js, ../poem.md и ../timings.json: python3 build.py -->
<html lang="ru" data-resolution="landscape">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=1920, height=1080">
    <script src="lib/gsap.min.js"></script>
    <script src="lib/motion.js"></script>
    <style>
      @font-face { font-family: Summit; src: local('Georgia Italic'), local('Georgia-Italic'); font-style: italic }
      @font-face { font-family: Summit; src: local('Georgia') }
      * { margin: 0; box-sizing: border-box }
      html, body, #main { width: 1920px; height: 1080px; overflow: hidden; background: #041429 }
      #main { position: relative; color: #fff9de; text-align: center; font-family: Summit, serif }
      #landscape { position: absolute; inset: 0; z-index: 0 }
      .verse, .title { position: absolute; inset: 0; z-index: 1; pointer-events: none }
      .type { position: absolute; left: 0; width: 100%; text-shadow: 0 3px 4px #041327, 0 2px 18px #011426 }
      .verse .type { top: 827px; font: italic 106px/132px Summit, serif }
      .title .type { top: 619px }
      .type > span { display: block }
      .credit { font-size: 53px; line-height: 72px; letter-spacing: 1px }
      .name { font: italic 146px/175px Summit, serif }
      .byline { font-size: 44px; line-height: 70px; color: #ffe6aa }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-width="1920" data-height="1080" data-start="0" data-duration="{{TOTAL}}" data-fps="30">
      <canvas id="landscape" width="1920" height="1080" class="clip" data-start="0" data-duration="{{TOTAL}}" data-track-index="0" data-track-kind="graphics" data-layout-allow-overlap></canvas>
      {{CLIPS}}
      <audio id="music" class="clip" src="assets/music.wav" data-start="0" data-duration="{{TOTAL}}" data-track-index="3" data-volume="1"></audio>
      <audio id="voice" class="clip" src="assets/voice.mp3" data-start="{{INTRO}}" data-duration="{{VOICE}}" data-track-index="4" data-volume="1"></audio>
    </div>
    <script>const CFG = {{CFG}};</script>
    <script src="src/paint.js"></script>
    <script src="src/valley.js"></script>
    <script src="src/road.js"></script>
    <script src="src/dew.js"></script>
    <script src="src/comet.js"></script>
    <script>
{{JS}}
    </script>
  </body>
</html>
