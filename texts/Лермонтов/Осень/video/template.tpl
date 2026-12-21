<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Осень — Михаил Юрьевич Лермонтов</title>
<style>
body{margin:0;background:#111119}
#manga{position:relative;width:1920px;height:1080px;overflow:hidden}
canvas{position:absolute;inset:0}
.verse{position:absolute;top:800px;left:160px;width:1600px;height:160px;z-index:2;
  white-space:nowrap;text-align:center;color:#101017;font:italic 900 83px/160px "Arial",sans-serif;
  letter-spacing:-2px;-webkit-text-stroke:1.4px #101017}
.verse span{display:inline-block}
</style>
<script src="lib/gsap.min.js"></script>
<script src="lib/motion.js"></script>
</head>
<body>
<main id="manga" data-composition-id="manga" data-start="0" data-duration="@@duration" data-width="1920" data-height="1080">
<canvas id="page" class="clip" width="1920" height="1080" data-start="0" data-duration="@@duration" data-track-index="0" data-track-kind="graphics" data-layout-allow-overlap></canvas>
@@cards
<audio id="voice" class="clip" src="assets/voice.mp3" data-start="@@intro" data-duration="@@voice" data-track-index="2"></audio>
<audio id="music" class="clip" src="assets/music.wav" data-start="0" data-duration="@@duration" data-track-index="3"></audio>
</main>
<script>const cues=@@cues, duration=@@duration</script>
<script src="src/ink.js"></script>
<script src="src/field.js"></script>
<script src="src/plough.js"></script>
<script src="src/eye.js"></script>
<script src="src/fox.js"></script>
<script src="src/film.js"></script>
<script>
frame(0)
const clock={get seconds(){return 0},set seconds(t){frame(t)}}
const tl=gsap.timeline({paused:true})
tl.to(clock,{seconds:duration,duration,ease:'none'},0)
window.__timelines=window.__timelines||{}
window.__timelines["manga"]=tl
</script>
</body>
</html>
