// Run only the public feed reader, never a GitHub runner or a local web server.
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdirSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,dirname} from 'node:path';

const label='com.wealthora.resale';
const folder=join(homedir(),'Library/Application Support/Wealthora/resale');
const plist=join(homedir(),'Library/LaunchAgents',label+'.plist');
const domain='gui/'+process.getuid();
const log=join(homedir(),'Library/Logs',label+'.log');
const node=execFileSync('which',['node'],{encoding:'utf8'}).trim();
const config={
  Label:label,
  ProgramArguments:[node,join(folder,'resale-sync.mjs'),'--send'],
  EnvironmentVariables:{PATH:'/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin'},
  WorkingDirectory:folder,
  StartCalendarInterval:[8,20].map(Hour=>({Hour,Minute:5})),
  RunAtLoad:true,
  StandardOutPath:log,StandardErrorPath:log
};
const xml=execFileSync('plutil',['-convert','xml1','-o','-','-'],{input:JSON.stringify(config)});
const mode=process.argv[2];
if(mode==='--print')process.stdout.write(xml);
else if(mode==='--install'||mode==='--remove'){
  if(mode==='--install'){
    execFileSync(node,['--input-type=module','-e',"if(typeof import.meta.main!=='boolean')throw Error('Use Node 24.2 or newer')"]);
    execFileSync('gh',['auth','status','--hostname','github.com'],{env:{HOME:homedir(),...config.EnvironmentVariables}});
    mkdirSync(folder,{recursive:true,mode:0o700});
    mkdirSync(dirname(plist),{recursive:true});
    for(const file of ['resale-sync','resale-reader','resale-batch','resale','other-feeds']){
      copyFileSync(new URL('../backend/'+file+'.mjs',import.meta.url),join(folder,file+'.mjs'));
    }
  }
  if(existsSync(plist)){
    try{execFileSync('launchctl',['print',domain+'/'+label],{stdio:'ignore'})}
    catch{rmSync(plist)}
    if(existsSync(plist))execFileSync('launchctl',['bootout',domain,plist]);
  }
  if(mode==='--install'){
    writeFileSync(plist,xml,{mode:0o600});
    execFileSync('launchctl',['bootstrap',domain,plist]);
    console.log('Schedule installed. Check',log);
  }else{
    rmSync(plist,{force:true});
    rmSync(folder,{force:true,recursive:true});
  }
}else throw Error('Choose --print, --install or --remove');
