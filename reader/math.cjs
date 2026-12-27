// 构建时排版，阅读时不用请求远程脚本。公式错误直接报告来源。
const fs = require('node:fs');
const typeset = require('katex');
const expressions=JSON.parse(fs.readFileSync(0,'utf8'));
let ok=true;
const html=expressions.map(([source, equation, displayMode])=>{
  try{
    return typeset.renderToString(equation, {displayMode,strict:"ignore", trust:false, throwOnError:true,output:'htmlAndMathml'});
  }catch(error){
    console.error(source,equation,error.message);
    ok=false;
    return '';
  }
});
if(!ok)process.exit(1);
process.stdout.write(JSON.stringify(html));
