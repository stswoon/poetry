<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Осень — Михаил Юрьевич Лермонтов</title>
<style>
body{margin:0;background:#111119}
#vinyl{position:relative;width:1920px;height:1080px;overflow:hidden}
canvas{position:absolute;inset:0}
.verse{position:absolute;top:800px;left:160px;width:1600px;height:160px;z-index:2;
  white-space:nowrap;text-align:center;color:#fff4d6;font:bold 78px/160px "Trebuchet MS",Arial,sans-serif;
  text-shadow:0 4px 2px #090910;-webkit-text-stroke:10px #0a0a13;paint-order:stroke fill}
.verse span{display:inline-block}
</style>
<script src="lib/gsap.min.js"></script>
<script src="lib/motion.js"></script>
</head>
<body>
<main id="vinyl" data-composition-id="vinyl" data-start="0" data-duration="@@duration" data-width="1920" data-height="1080">
<canvas id="disc" class="clip" width="1920" height="1080" data-start="0" data-duration="@@duration" data-track-index="0" data-track-kind="graphics" data-layout-allow-overlap></canvas>
@@cards
<audio id="voice" class="clip" src="assets/voice.mp3" data-start="@@intro" data-duration="@@voice" data-track-index="2"></audio>
<audio id="music" class="clip" src="assets/music.wav" data-start="0" data-duration="@@duration" data-track-index="3"></audio>
</main>
<script>const cues=@@cues, duration=@@duration</script>
<script src="src/record.js"></script>
<script src="src/field.js"></script>
<script src="src/plough.js"></script>
<script src="src/fox.js"></script>
<script src="src/film.js"></script>
<script>
frame(0)
const clock={get seconds(){return 0},set seconds(t){frame(t)}}
const tl=gsap.timeline({paused:true})
tl.to(clock,{seconds:duration,duration,ease:'none'},0)
window.__timelines=window.__timelines||{}
window.__timelines["vinyl"]=tl
</script>
</body>
</html>
