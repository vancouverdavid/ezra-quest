#!/usr/bin/env python3
"""Puts the shared controller code (gamepad.js) and each game's controller set-up into the game files.
Run again after changing gamepad.js: it replaces what it put in before."""
import re, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = open(os.path.join(ROOT, 'gamepad.js')).read()
L0, L1 = '<!-- EQPAD -->', '<!-- /EQPAD -->'
C0, C1 = '/*EQPAD-CFG*/', '/*/EQPAD-CFG*/'

CFG = {
'seabreaker': r"""
{const padKeys=new Set();const padKey=(c,on)=>{if(on&&!padKeys.has(c)){padKeys.add(c);input.keys.add(c)}else if(!on&&padKeys.has(c)){padKeys.delete(c);input.keys.delete(c)}};
const hold=f=>({down:()=>{input[f]=true},up:()=>{input[f]=false}});
EQPad.init({
  playing:()=>state==='play',
  keys:{a:hold('fire'),rt:hold('fire'),x:hold('mg'),lt:hold('mg'),b:'KeyG',y:'KeyR',lb:'KeyQ',rb:'KeyE',start:'Escape',select:'KeyC'},
  help:[['ls','Drive and steer (in the jet: point where to fly)'],['rs','Aim the guns (no right stick? they aim themselves)'],['a','Fire (or right trigger)'],['x','Machine guns (or left trigger)'],['b','Decoy, bomb, torpedo'],['y','Sonar ping, flares'],['lb','Sub: dive · Destroyer: SAM · Jet: slower'],['rb','Sub: rise · Jet: faster / launch'],['start','Pause'],['select','Camera behind you']],
  helpNoRight:[['Aim','The guns aim at the nearest enemy by themselves']],
  frame(S,dt){
    const air=P.air,mx=S.mx,my=S.my,inv=save.invert?-1:1;
    if(air){input.pad=false;if(mx||my){aimYaw=wrap(aimYaw-mx*1.6*dt);aimPitch=clamp(aimPitch-my*1.15*dt*inv,AIM_LO(),AIM_HI());lastMouse=T}padKey('KeyW',!!S.btn.rb);padKey('KeyS',!!S.btn.lb)}
    else{input.pad=!!(mx||my);input.px=mx;input.py=my;padKey('KeyW',false);padKey('KeyS',false)}
    if(S.rmag>0){aimYaw=wrap(aimYaw-S.rx*2.3*dt*save.sens);aimPitch=clamp(aimPitch-S.ry*1.3*dt*save.sens*inv,AIM_LO(),AIM_HI());lastMouse=T}
    else if(!S.hasRight&&!air&&ship){let best=null,bd=1e9;for(const e of enemies){if(e.dead||e.flee)continue;const dx=e.pos.x-P.pos.x,dz=e.pos.z-P.pos.z,d=Math.hypot(dx,dz);if(d>720)continue;const off=Math.abs(wrap(yawOf(dx,dz)-P.yaw));const sc=d+off*260;if(sc<bd){bd=sc;best=e}}
      const want=best?yawOf(best.pos.x-P.pos.x,best.pos.z-P.pos.z):P.yaw;aimYaw=wrap(aimYaw+clamp(wrap(want-aimYaw),-2.4*dt,2.4*dt));aimPitch=lerp(aimPitch,best?-.05:-.12,Math.min(1,dt*3))}
  }
});}
""",
'landbreaker': r"""
{const hold=(on,off)=>({down:on,up:off});
EQPad.init({
  playing:()=>game.state==='play',
  keys:{a:hold(()=>{input.fire=true;input.queued=.45},()=>{input.fire=false}),rt:hold(()=>{input.fire=true;input.queued=.45},()=>{input.fire=false}),
        x:hold(()=>{input.mg=true},()=>{input.mg=false}),lt:hold(()=>{input.mg=true},()=>{input.mg=false}),b:'KeyG',y:'KeyR',select:'KeyM',start:'Escape'},
  help:[['ls','Drive: the tank heads where you push'],['rs','Turn the turret'],['lb','Turn the turret left (rb: right)'],['a','Fire (or right trigger)'],['x','Machine gun (or left trigger)'],['b','Smoke'],['y','Air strike'],['select','Map'],['start','Pause']],
  frame(S,dt){
    if(S.mx||S.my){input.stick.id='pad';input.stick.x=S.mx;input.stick.y=S.my}else if(input.stick.id==='pad'){input.stick.id=null;input.stick.x=input.stick.y=0}
    if(S.rmag>0)turnAim(S.rx*dt*640*.0026,S.ry*dt*640*.0022);
    const t=(S.btn.rb?1:0)-(S.btn.lb?1:0);if(t)turnAim(t*dt*560*.0026,0);
  }
});}
""",
'skybreaker': r"""
EQPad.init({
  playing:()=>game.state==='playing',
  keys:{a:'Space',rt:'Space',x:'KeyJ',lt:'KeyJ',b:'KeyB',y:'KeyF',lb:'ShiftLeft',rb:'ShiftLeft',start:'Escape'},
  help:[['ls','Fly'],['a','Guns (or right trigger)'],['x','Missile (or left trigger)'],['b','Bomb'],['y','Flares'],['lb','Barrel roll (either shoulder)'],['start','Pause']],
  frame(S){if(input.stickId===null||input.stickId==='pad'){if(S.mx||S.my){input.stickId='pad';input.sx=S.mx;input.sy=-S.my}else if(input.stickId==='pad'){input.stickId=null;input.sx=input.sy=0}}}
});
""",
'spire-runner': r"""
EQPad.init({
  playing:()=>state==='playing',
  stickKeys:{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'},
  keys:{a:'Space',x:'KeyF',rt:'KeyF',b:'KeyB',rb:'KeyB',lt:'KeyB',start:'Escape'},
  help:[['ls','Change lanes, climb and dive (or D-pad)'],['a','Barrel roll'],['x','Missile (or right trigger)'],['b','Afterburner (or right shoulder)'],['start','Pause']]
});
""",
'jeff': r"""
EQPad.init({
  playing:()=>running&&!paused,
  keys:{a:'Space',rt:'Space',y:'KeyH',lt:'KeyH',b:'KeyE',x:'KeyE',start:'KeyP'},
  help:[['ls','Walk (or D-pad)'],['a','Attack (or right trigger)'],['y','Heal (or left trigger)'],['b','Pick up (or left button)'],['start','Pause']]
});
""",
'high-ground': r"""
{const cyc=d=>{let i=ORDER.indexOf(state.sel);if(i<0)i=0;else i=(i+d+ORDER.length)%ORDER.length;state.sel=ORDER[i];ui()};
EQPad.init({
  playing:()=>state.screen==='game',
  cursor:()=>true,
  keys:{start:'Space',y:'KeyE',b:'KeyM',lb:{down:()=>cyc(-1)},rb:{down:()=>cyc(1)}},
  help:[['ls','Move the pointer (it speeds up as you hold)'],['a','Hold to draw troops · press buttons'],['lb','Previous troop (rb: next)'],['y','Eraser'],['b','Mine'],['start','Fight! / pause']]
});}
""",
}

def inject(game):
    path = os.path.join(ROOT, 'games', game, 'index.html')
    s = open(path).read()
    s = re.sub(re.escape(L0) + r'.*?' + re.escape(L1) + r'\n?', '', s, flags=re.S)
    s = re.sub(re.escape(C0) + r'.*?' + re.escape(C1) + r'\n?', '', s, flags=re.S)
    lib = L0 + '\n<script>\n' + LIB + '\n</script>\n' + L1 + '\n'
    i = s.find('</head>'); assert i > 0
    s = s[:i] + lib + s[i:]
    cfg = C0 + CFG[game].strip() + C1 + '\n'
    # put the set-up at the end of the game's main script (inside its outer { } block when there is one)
    end = s.rfind('</script>')
    body = s[:end].rstrip()
    if body.endswith('}') and re.search(r'<script>\s*\{', s[s.rfind('<script', 0, end):end + 1]):
        k = body.rfind('}')
        s = body[:k] + cfg + '}\n' + s[end:]
    else:
        s = body + '\n' + cfg + s[end:]
    open(path, 'w').write(s)
    print('ok', game)

def page(name, cfg):
    path = os.path.join(ROOT, name)
    s = open(path).read()
    s = re.sub(re.escape(L0) + r'.*?' + re.escape(L1) + r'\n?', '', s, flags=re.S)
    block = L0 + '\n<script>\n' + LIB + '\n' + cfg + '\n</script>\n' + L1 + '\n'
    i = s.rfind('</body>'); s = s[:i] + block + s[i:]
    open(path, 'w').write(s); print('ok', name)

if __name__ == '__main__':
    for g in (sys.argv[1:] or list(CFG)):
        inject(g)
    page('index.html', "EQPad.init({playing:()=>false,help:[['ls','Pick a game (or D-pad)'],['a','Play it']]});")
