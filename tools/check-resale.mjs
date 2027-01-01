import {resaleFeeds} from '../backend/resale.mjs';
import {readResale} from '../backend/resale-reader.mjs';
for(const source of ['TechEnclave','Sparexo']){
  const feed=resaleFeeds.find(f=>f.source===source);
  try{
    const rows=feed.parse(await readResale(feed));
    console.log(source,rows.length,'prices');
    if(!rows.length)process.exitCode=1;
  }catch(error){console.error(source,error.message);process.exitCode=1}
}
