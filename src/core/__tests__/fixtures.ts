/** 匿名化的豆瓣条目页结构夹具，仅保留解析所需字段，不含真实页面内容 */
export const MOVIE_HTML = `
<!doctype html>
<html>
<head>
  <title>示例影片 (2020) - 豆瓣</title>
  <meta property="og:title" content="示例影片 (2020) - 豆瓣">
</head>
<body>
  <div id="content">
    <h1><span property="v:itemreviewed">示例影片</span> <span class="year">(2020)</span></h1>
    <div id="info">
      <span class="pl">导演:</span> <a href="#">示例导演</a><br>
      <span class="pl">又名:</span> 示例别名一 / 示例别名二<br>
      <span class="pl">IMDb:</span> tt0000000<br>
    </div>
    <div class="related-info">
      <h2><a href="#">示例影片的剧情简介 · · · · · ·</a></h2>
    </div>
  </div>
</body>
</html>
`

export const MOVIE_MINIMAL_HTML = `
<!doctype html>
<html>
<head><title>极简影片 - 豆瓣</title></head>
<body>
  <div id="content">
    <h1><span>极简影片</span></h1>
    <div class="related-info"><h2><span>极简影片的剧情简介 · · · · · ·</span></h2></div>
  </div>
</body>
</html>
`

export const BOOK_HTML = `
<!doctype html>
<html>
<head>
  <title>示例图书 - 豆瓣</title>
  <meta property="og:title" content="示例图书 - 豆瓣">
</head>
<body>
  <div id="content">
    <h1><span property="v:itemreviewed">示例图书</span></h1>
    <div id="info">
      <span class="pl">作者:</span> 示例作者<br>
      <span class="pl">出版年:</span> 2019-05<br>
      <span class="pl">ISBN:</span> 9780000000000<br>
    </div>
  </div>
</body>
</html>
`

export const MUSIC_HTML = `
<!doctype html>
<html>
<head><title>示例专辑 - 豆瓣</title></head>
<body>
  <div id="content">
    <h1><span property="v:itemreviewed">示例专辑</span></h1>
    <div id="info">
      <span class="pl">表演者:</span> 示例音乐人<br>
      <span class="pl">发行日期:</span> 2018-08-08<br>
    </div>
  </div>
</body>
</html>
`
