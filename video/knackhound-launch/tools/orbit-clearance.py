import math, itertools
names=["Claude","Claude Code","ChatGPT","Codex","Gemini","Gemini CLI","Antigravity","Cursor","GitHub Copilot","Windsurf","Cline","Zed"]
W=[len(n)*17.5+52 for n in names]; H=66
def S(t):
    u=min(t/3.5,1); e=-(math.cos(math.pi*u)-1)/2; return 1+0.25*e
def score(radii,tilt,cy,offs):
    worst=1e9
    for i in range(0,71):
        t=i*0.05; s_=S(t)
        R=[]
        for k in range(12):
            ri=k//4; r=radii[ri]; w=(12,-8,5)[ri]
            a=math.radians((k%4)*90+offs[ri]+w*t); d=(math.sin(a)+1)/2; sc=(0.84+0.16*d)*s_
            x=960+r*math.cos(a)*s_; y=cy+r*tilt*math.sin(a)*s_
            R.append((x,y,W[k]*sc/2,H*sc/2,k*0.25+0.2<=t))
        for A,B in itertools.combinations(R,2):
            if A[4] and B[4]:
                worst=min(worst,max(abs(A[0]-B[0])-(A[2]+B[2]),abs(A[1]-B[1])-(A[3]+B[3])))
        obs=[(960,cy,75*s_,75*s_,True),(960,160,420,60,True),(960,937,727,40,t>=2.5)]
        for A in R:
            if not A[4]: continue
            for O in obs:
                if O[4]: worst=min(worst,max(abs(A[0]-O[0])-(A[2]+O[2]),abs(A[1]-O[1])-(A[3]+O[3])))
            worst=min(worst,min(A[0]-A[2]-30, 1890-(A[0]+A[2])))
    return worst
best=[]
for radii in [(240,400,560),(260,420,580),(250,410,570)]:
  for tilt in (0.42,0.46,0.5):
    for cy in (560,575,590):
      b=None
      for o0 in range(0,90,10):
        for o1 in range(0,90,10):
          for o2 in range(0,90,10):
            s=score(radii,tilt,cy,(o0,o1,o2))
            if b is None or s>b[0]: b=(s,(o0,o1,o2))
      best.append((b[0],radii,tilt,cy,b[1]))
best.sort(reverse=True)
for x in best[:6]: print(x)
