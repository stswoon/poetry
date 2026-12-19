<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>На севере диком стоит одиноко… — Генрих Гейне</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#101235}
#dream{position:relative;width:1920px;height:1080px;overflow:hidden;color:#fff9eb;font:bold 78px/1 "Courier New",monospace;text-align:center}
canvas{position:absolute;inset:0;width:1920px;height:1080px;image-rendering:pixelated}
.verse,.title{position:absolute;left:0;width:100%;white-space:nowrap;z-index:2}
.verse{top:832px;height:248px;line-height:220px;background:#101235;border:24px solid #101235;border-top-width:12px;box-shadow:inset 0 6px #ad94e8,inset 0 -6px #ad94e8;text-shadow:4px 4px #453778}
.title{top:574px;height:506px;padding-top:42px;background:#101235;border-top:8px solid #ad94e8}
.name{font-size:114px;letter-spacing:1px;color:#fff9e6;text-shadow:0 7px #684a99;margin:17px auto 28px}
.author{font-size:58px;color:#ffd691}
.credit{font-size:50px;color:#c5dfff}
</style>
<script src="lib/gsap.min.js"></script>
<script src="lib/motion.js"></script>
</head>
<body>
<main id="dream" data-composition-id="dream" data-width="1920" data-height="1080" data-start="0" data-duration="@@duration">
<canvas id="world" class="clip" width="480" height="270" data-start="0" data-duration="@@duration" data-track-index="0" data-track-kind="graphics" data-layout-allow-overlap></canvas>
@@cards
<audio id="voice" class="clip" src="assets/voice.mp3" data-start="@@intro" data-duration="@@voice" data-track-index="2"></audio>
<audio id="music" class="clip" src="assets/music.wav" data-start="0" data-duration="@@duration" data-track-index="3"></audio>
</main>
<script>
const cues=@@cues, duration=@@duration;
</script>
<script src="src/pixels.js"></script>
<script src="src/north.js"></script>
<script src="src/desert.js"></script>
<script src="src/film.js"></script>
<script>
frame(0)
const clock={get seconds(){return 0},set seconds(t){frame(t)}}
const tl=gsap.timeline({paused:true})
tl.to(clock,{seconds:duration,duration,ease:'none'},0)
window.__timelines=window.__timelines||{}
window.__timelines["dream"]=tl
</script>
</body>
</html>
