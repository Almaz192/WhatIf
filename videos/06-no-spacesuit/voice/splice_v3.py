# voice v3 = voice v2 cut in silences at whole frames + the new lines (raw_mike_v3, atempo 1.09). Run from voice/.
import numpy as np, json, subprocess
SR=48000; FR=SR//30
rd=lambda p:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','48000','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
a=rd('voice_v2.wav'); n=rd('_v3_t.wav'); T=1.09
rms=lambda x: np.sqrt(np.mean(x[np.abs(x)>0.005]**2))
s=lambda t:int(t/T*SR)
def edge(x,k=480):
    x=x.copy(); r=np.linspace(0,1,k); x[:k]*=r; x[-k:]*=r[::-1]; return x
def new(t0,t1): return edge(n[s(t0):s(t1)])
def old(f0,f1): return edge(a[f0*FR:f1*FR],240)
g=rms(a)/rms(n); print('gain dB',20*np.log10(g))
def pad(x,lead,tail_to=None):
    x=np.concatenate([np.zeros(lead*FR),x]); L=int(np.ceil(len(x)/FR)); return np.concatenate([x,np.zeros(L*FR-len(x))])
myth=np.concatenate([new(0.0,4.14), np.zeros(int(.16*SR)), new(4.40,7.22)])*g
woke=new(13.2,15.725)*g
for f in (126,127,1203,1306,2019,2167,2308): print(f,'rms dB',round(20*np.log10(np.sqrt(np.mean(a[f*FR-400:f*FR+400]**2))+1e-9),1))
parts=[('old',0,126),('new',pad(myth,2)),('old',127,1203),('old',1306,2019),('old',2167,2308),('new',pad(woke,2)),]
out=[];pos=0;edl=[]
for p in parts:
    x=old(p[1],p[2]) if p[0]=='old' else p[1]
    edl.append([p[0],pos,pos+len(x)//FR]+(list(p[1:3]) if p[0]=='old' else [])); out.append(x); pos+=len(x)//FR
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar','48000','-i','-','-c:a','pcm_s24le','voice_v3.wav'],input=np.concatenate(out).astype(np.float32).tobytes(),check=True); json.dump(edl,open('edl_v3.json','w')); print(edl,pos/30)
