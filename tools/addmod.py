#!/usr/bin/env python3
"""Puts a new root module lcNN.js inline in app.html right after the module named by --after (default lc122), and adds its
init() / afterRender(route) calls right after that module's (9.93.0). Run once per new module; afterwards tools/modsync.py keeps it equal.
  python3 tools/addmod.py lc123 [--after lc122]"""
import sys
name=sys.argv[1]; after=sys.argv[sys.argv.index('--after')+1] if '--after' in sys.argv else 'lc122'
N=name.upper(); A=after.upper()
s=open('app.html',encoding='utf-8').read()
if '/*@@module '+name+'*/' in s: print('already inline',name); sys.exit(0)
src=open(name+'.js').read().rstrip('\n')
end='/*@@end '+after+'*/'; i=s.index(end)+len(end)
s=s[:i]+'\n'+src+s[i:]
ar='try{if(typeof '+A+'!=="undefined")'+A+'.afterRender(route)}catch(e){}'
assert ar in s, 'afterRender hook of '+after+' not found'
s=s.replace(ar, ar+'try{if(typeof '+N+'!=="undefined")'+N+'.afterRender(route)}catch(e){}',1)
it='try{if(typeof '+A+'!=="undefined")'+A+'.init()}catch(e){console.error(e)}'
assert it in s, 'init of '+after+' not found'
s=s.replace(it, it+'try{if(typeof '+N+'!=="undefined")'+N+'.init()}catch(e){console.error(e)}',1)
open('app.html','w',encoding='utf-8').write(s); print('inline',name,'after',after)
