const fs=require('fs'),esbuild=require('esbuild')
const art=JSON.parse(fs.readFileSync('index.html','utf8').match(/const art=(.*?});/)[1])
// Room, shelf and paper images from assets/ join the art map on every build.
for(const f of fs.readdirSync('assets'))if(/\.(webp|svg)$/.test(f))art[f.replace(/\.\w+$/,'')]='data:image/'+(f.endsWith('.svg')?'svg+xml':'webp')+';base64,'+fs.readFileSync('assets/'+f).toString('base64')
const js=esbuild.buildSync({entryPoints:['app.jsx'],write:false,bundle:true,minify:true,define:{'process.env.NODE_ENV':'"production"'}}).outputFiles[0].text
fs.writeFileSync('index.html','<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>tina’s journal book</title><style>'+fs.readFileSync('style.css','utf8')+fs.readFileSync('contours.css','utf8')+fs.readFileSync('books.css','utf8')+fs.readFileSync('passport/passport.css','utf8')+fs.readFileSync('binding.css','utf8')+fs.readFileSync('passport/study.css','utf8')+fs.readFileSync('desk.css','utf8')+'</style><div id="root"></div><script>const art='+JSON.stringify(art)+';'+js.replace(/<\/script/gi,'<\\/script')+'</script></html>')
